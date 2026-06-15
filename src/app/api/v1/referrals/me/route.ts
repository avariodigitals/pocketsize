import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, error } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

// GET current user's referral stats
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return error(new ValidationError("Unauthorized"));
    }

    const userId = session.user.id;

    // Find or create referral code
    let referralCode = await prisma.referral.findFirst({
      where: { referrerId: userId },
      orderBy: { createdAt: "desc" },
    });

    if (!referralCode) {
      const code = `PS${userId.slice(0, 6).toUpperCase()}`;
      referralCode = await prisma.referral.create({
        data: {
          referrerId: userId,
          code,
          status: "PENDING",
        },
      });
    }

    // Get all referrals by this user
    const referrals = await prisma.referral.findMany({
      where: { referrerId: userId },
      include: { referred: { select: { id: true, name: true, email: true, createdAt: true } } },
      orderBy: { createdAt: "desc" },
    });

    const totalSignups = referrals.filter((r: any) => r.referredId !== null).length;
    const qualifiedCount = referrals.filter((r: any) => r.status === "QUALIFIED" || r.status === "REWARDED").length;
    const rewardedCount = referrals.filter((r: any) => r.status === "REWARDED").length;

    // Calculate total commission
    let totalCommission = 0;
    for (const r of referrals) {
      if (r.status === "QUALIFIED" || r.status === "REWARDED") {
        totalCommission += Number(r.rewardAmount || 0);
      }
    }

    // Pending rewards
    const pendingRewards = referrals.filter((r: any) => r.status === "QUALIFIED" && r.rewardAmount).length;

    return success({
      code: referralCode.code,
      link: `${process.env.NEXT_PUBLIC_APP_URL || "https://pocketsize.io"}/register?ref=${referralCode.code}`,
      stats: {
        totalReferrals: referrals.length,
        totalSignups,
        qualifiedPurchases: qualifiedCount,
        rewardedCount,
        totalCommission,
        pendingRewards,
      },
      referrals: referrals.map((r: any) => ({
        id: r.id,
        code: r.code,
        status: r.status,
        rewardType: r.rewardType,
        rewardAmount: r.rewardAmount ? Number(r.rewardAmount) : null,
        qualifiedAt: r.qualifiedAt,
        createdAt: r.createdAt,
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
    return error(new Error("Failed to fetch referral stats"));
  }
}
