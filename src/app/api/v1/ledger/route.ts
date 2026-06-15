import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

// List ledger entries (ops / finance only)
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const role = session.user.role;
    const isFinance = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
    if (!isFinance) {
      return error(new ValidationError("Forbidden: finance role required"));
    }

    const { searchParams } = new URL(req.url);
    const entryType = searchParams.get("entryType");
    const referenceId = searchParams.get("referenceId");
    const account = searchParams.get("account");
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
    const offset = parseInt(searchParams.get("offset") || "0");

    const where: Record<string, unknown> = {};
    if (entryType) where.entryType = entryType;
    if (referenceId) where.referenceId = referenceId;
    if (account) {
      where.OR = [
        { debitAccount: account },
        { creditAccount: account },
      ];
    }

    const [entries, total] = await Promise.all([
      prisma.ledgerEntry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.ledgerEntry.count({ where }),
    ]);

    return success({ entries, total, limit, offset });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch ledger entries"));
  }
}

// Create a ledger entry (ops / finance only)
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const role = session.user.role;
    const isFinance = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
    if (!isFinance) {
      return error(new ValidationError("Forbidden: finance role required"));
    }

    const body = await req.json();
    const {
      debitAccount,
      creditAccount,
      amount,
      currency,
      entryType,
      referenceId,
      referenceType,
      description,
      metadata,
    } = body;

    if (!debitAccount || !creditAccount || !amount || !entryType) {
      return error(new ValidationError("debitAccount, creditAccount, amount, and entryType are required"));
    }

    const entry = await prisma.ledgerEntry.create({
      data: {
        debitAccount,
        creditAccount,
        amount,
        currency: currency || "USD",
        entryType,
        referenceId: referenceId || null,
        referenceType: referenceType || null,
        description: description || null,
        metadata: metadata || null,
      },
    });

    return success({ entry });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to create ledger entry"));
  }
}
