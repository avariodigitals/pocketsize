import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

function isFinance(role: string) {
  return role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
}

// Get single ledger entry
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }
    if (!isFinance(session.user.role)) {
      return error(new ValidationError("Forbidden"));
    }

    const entry = await prisma.ledgerEntry.findUnique({
      where: { id: params.id },
    });

    if (!entry) {
      return error(new ValidationError("Ledger entry not found"));
    }

    return success({ entry });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch ledger entry"));
  }
}

// Approve a ledger entry
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }
    if (!isFinance(session.user.role)) {
      return error(new ValidationError("Forbidden"));
    }

    const body = await req.json();
    const { approvedBy } = body;

    const entry = await prisma.ledgerEntry.update({
      where: { id: params.id },
      data: {
        approvedBy: approvedBy || session.user.id,
        approvedAt: new Date(),
      },
    });

    return success({ entry });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to approve ledger entry"));
  }
}
