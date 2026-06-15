import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

// GET all referrals (admin/ops only)
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const role = session?.user?.role;
    if (!role) {
      return error(new ValidationError("Unauthorized"));
    }

    const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
    if (!isOps) {
      return error(new ValidationError("Forbidden"));
    }

    const referrals = await prisma.referral.findMany({
      include: {
        referrer: { select: { id: true, name: true, email: true } },
        referred: { select: { id: true, name: true, email: true, createdAt: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const totalReferrals = referrals.length;
    const totalSignups = referrals.filter((r: any) => r.referredId !== null).length;
    const qualifiedCount = referrals.filter((r: any) => r.status === "QUALIFIED" || r.status === "REWARDED").length;
    const rewardedCount = referrals.filter((r: any) => r.status === "REWARDED").length;
    const totalCommission = referrals.reduce((sum: number, r: any) => sum + ((r.status === "QUALIFIED" || r.status === "REWARDED") ? Number(r.rewardAmount || 0) : 0), 0);

    return success({
      stats: {
        totalReferrals,
        totalSignups,
        qualifiedPurchases: qualifiedCount,
        rewardedCount,
        totalCommission,
      },
      referrals: referrals.map((r: any) => ({
        id: r.id,
        code: r.code,
        status: r.status,
        rewardType: r.rewardType,
        rewardAmount: r.rewardAmount ? Number(r.rewardAmount) : null,
        qualifiedAt: r.qualifiedAt,
        createdAt: r.createdAt,
        referrer: r.referrer ? {
          id: r.referrer.id,
          name: r.referrer.name,
          email: r.referrer.email,
        } : null,
        referred: r.referred ? {
          id: r.referred.id,
          name: r.referred.name,
          email: r.referred.email,
          joinedAt: r.referred.createdAt,
        } : null,
      })),
    });
  } catch (err) {
    if (err instanceof ValidationError) return error(err);
    return error(new Error("Failed to fetch referrals"));
  }
}
