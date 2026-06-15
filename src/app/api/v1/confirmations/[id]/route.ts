import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StateMachineService } from "@/server/services/state-machine.service";

const OPS_ROLES = ["OPS_MANAGER", "OPS_ADMIN", "SUPER_ADMIN"];

// PATCH /api/v1/confirmations/:id
// Body: { action: "approve" | "reject" | "clarify", notes?: string }
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const confirmationId = params.id;
  const body = await req.json().catch(() => ({}));
  const { action, notes } = body;

  if (!action || !["approve", "reject", "clarify"].includes(action)) {
    return NextResponse.json({ error: "Invalid action. Use approve, reject, or clarify" }, { status: 400 });
  }

  const confirmation = await prisma.orderConfirmation.findUnique({
    where: { id: confirmationId },
  });
  if (!confirmation) return NextResponse.json({ error: "Confirmation not found" }, { status: 404 });

  const request = await prisma.procurementRequest.findUnique({
    where: { id: confirmation.requestId },
  });
  if (!request) return NextResponse.json({ error: "Request not found" }, { status: 404 });

  const isCustomer = request.customerId === session.user.id;
  const isOps = OPS_ROLES.includes(session.user.role as string);

  // Customer can approve/reject/clarify
  // Ops can update status if customer requested clarification
  if (!isCustomer && !isOps) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const stateMachine = new StateMachineService();

  if (action === "approve") {
    if (!isCustomer) {
      return NextResponse.json({ error: "Only the customer can approve" }, { status: 403 });
    }

    await prisma.orderConfirmation.update({
      where: { id: confirmationId },
      data: {
        status: "CUSTOMER_APPROVED",
        customerApprovedAt: new Date(),
        customerApprovedBy: session.user.id,
        customerNotes: notes || null,
      },
    });

    // Transition request to PENDING_BALANCE
    if (request.status === "ORDER_CONFIRMED") {
      await stateMachine.transition({
        entityType: "ProcurementRequest",
        entityId: request.id,
        to: "PENDING_BALANCE",
        trigger: "customer_approved",
        actorId: session.user.id,
        actorRole: session.user.role as string,
        actorType: "USER",
        metadata: { confirmationId, notes },
      });
    }

    return NextResponse.json({ message: "Order confirmed. Balance payment is now required." });
  }

  if (action === "reject") {
    if (!isCustomer) {
      return NextResponse.json({ error: "Only the customer can reject" }, { status: 403 });
    }

    await prisma.orderConfirmation.update({
      where: { id: confirmationId },
      data: {
        status: "CUSTOMER_REJECTED",
        customerApprovedAt: new Date(),
        customerApprovedBy: session.user.id,
        customerNotes: notes || null,
      },
    });

    return NextResponse.json({ message: "Order rejected. Operations team will be notified." });
  }

  if (action === "clarify") {
    if (!isCustomer) {
      return NextResponse.json({ error: "Only the customer can request clarification" }, { status: 403 });
    }

    await prisma.orderConfirmation.update({
      where: { id: confirmationId },
      data: {
        status: "CLARIFICATION_REQUESTED",
        customerNotes: notes || null,
      },
    });

    // Transition request back to IN_FULFILLMENT
    if (request.status === "ORDER_CONFIRMED") {
      await stateMachine.transition({
        entityType: "ProcurementRequest",
        entityId: request.id,
        to: "IN_FULFILLMENT",
        trigger: "clarification_needed",
        actorId: session.user.id,
        actorRole: session.user.role as string,
        actorType: "USER",
        metadata: { confirmationId, notes },
      });
    }

    return NextResponse.json({ message: "Clarification requested. We'll follow up shortly." });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
