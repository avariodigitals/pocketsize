import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ValidationError } from "@/lib/errors";
import { StateMachineService } from "@/server/services/state-machine.service";

const OPS_ROLES = ["OPS_MANAGER", "OPS_ADMIN", "SUPER_ADMIN"];

// GET /api/v1/confirmations?requestId=...
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const requestId = searchParams.get("requestId");
  if (!requestId) return NextResponse.json({ error: "Missing requestId" }, { status: 400 });

  const confirmation = await prisma.orderConfirmation.findFirst({
    where: { requestId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ confirmation });
}

// POST /api/v1/confirmations
// Body: { quoteId, requestId, photos, quantityVerified, quantityNotes, supplierConfirmed, supplierNotes, specifications, notes }
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!OPS_ROLES.includes(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const { quoteId, requestId, photos, quantityVerified, quantityNotes, supplierConfirmed, supplierNotes, specifications, notes } = body;

  if (!quoteId || !requestId) {
    return NextResponse.json({ error: "quoteId and requestId are required" }, { status: 400 });
  }

  const request = await prisma.procurementRequest.findUnique({
    where: { id: requestId },
    include: { quotes: true },
  });
  if (!request) return NextResponse.json({ error: "Request not found" }, { status: 404 });

  // Only allow upload when in procurement/fulfillment
  if (!["PAYMENT_HELD", "IN_FULFILLMENT"].includes(request.status)) {
    return NextResponse.json({ error: "Cannot upload confirmation at this stage" }, { status: 409 });
  }

  // Upsert confirmation
  const confirmation = await prisma.orderConfirmation.upsert({
    where: { quoteId },
    create: {
      quoteId,
      requestId,
      photos: photos || [],
      quantityVerified: quantityVerified ?? false,
      quantityNotes: quantityNotes || null,
      supplierConfirmed: supplierConfirmed ?? false,
      supplierNotes: supplierNotes || null,
      specifications: specifications || null,
      notes: notes || null,
      uploadedBy: session.user.id,
    },
    update: {
      photos: photos || [],
      quantityVerified: quantityVerified ?? false,
      quantityNotes: quantityNotes || null,
      supplierConfirmed: supplierConfirmed ?? false,
      supplierNotes: supplierNotes || null,
      specifications: specifications || null,
      notes: notes || null,
      uploadedBy: session.user.id,
      status: "PENDING_REVIEW",
    },
  });

  // Transition request to ORDER_CONFIRMED
  const stateMachine = new StateMachineService();
  if (request.status === "IN_FULFILLMENT") {
    await stateMachine.transition({
      entityType: "ProcurementRequest",
      entityId: requestId,
      to: "ORDER_CONFIRMED",
      trigger: "confirmation_uploaded",
      actorId: session.user.id,
      actorRole: session.user.role as string,
      actorType: "USER",
      metadata: { confirmationId: confirmation.id },
    });
  }

  return NextResponse.json({ confirmation });
}
