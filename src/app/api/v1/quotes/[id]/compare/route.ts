import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const role = session.user.role;
    const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
    if (!isOps) {
      return error(new ValidationError("Unauthorized"));
    }

    const request = await prisma.procurementRequest.findUnique({
      where: { id: params.id },
      include: {
        quotes: {
          include: { supplierOrg: true, items: true },
          orderBy: { createdAt: "desc" },
        },
        customer: true,
        organization: true,
      },
    });

    if (!request) return error(new ValidationError("Request not found"));

    const comparison = request.quotes.map((q: typeof request.quotes[0]) => ({
      id: q.id,
      supplier: q.supplierOrg?.name ?? "Unknown",
      status: q.status,
      itemCount: q.items.length,
      supplierSubtotal: Number(q.supplierSubtotal),
      deliveryAllocation: Number(q.deliveryAllocation),
      riskBuffer: Number(q.riskBuffer),
      platformMargin: Number(q.pocketSizePrice),
      marginPercent: Number(q.marginPercent),
      categoryMultiplier: Number(q.categoryMultiplier),
      customerTotal: Number(q.totalPrice),
      netProfit: q.netProfit ? Number(q.netProfit) : null,
      netMarginPercent: q.netMarginPercent ? Number(q.netMarginPercent) : null,
      budgetVariancePercent: q.budgetVariancePercent ? Number(q.budgetVariancePercent) : null,
      riskScore: q.riskScore,
      approvalRequired: q.approvalRequired,
      overrideReason: q.overrideReason,
      overriddenBy: q.overriddenBy,
      overriddenAt: q.overriddenAt,
      validUntil: q.validUntil,
      createdAt: q.createdAt,
    }));

    return success({
      requestId: request.id,
      requestTitle: request.title,
      budgetTotal: Number(request.budgetTotal),
      currency: request.budgetCurrency,
      quotes: comparison,
    });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch quote comparison"));
  }
}
