import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { Gift, Wallet, Users } from "lucide-react";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const CREDIT_TYPE_LABELS: Record<string, string> = {
  REFUND: "Refund",
  REFERRAL: "Referral Reward",
  PROMOTIONAL: "Promotional Credit",
  MANUAL: "Manual Credit",
  REVERSAL: "Reversal",
};

const CREDIT_STATUS_STYLES: Record<string, { label: string; color: string; bg: string; border: string }> = {
  PENDING: { label: "Pending", color: "#2563EB", bg: "bg-[#EFF6FF]", border: "border-[#BFDBFE]" },
  AVAILABLE: { label: "Available", color: "#059669", bg: "bg-[#ECFDF5]", border: "border-[#D1FAE5]" },
  WITHDRAWN: { label: "Withdrawn", color: "#94A3B8", bg: "bg-[#F1F5F9]", border: "border-[#E2E8F0]" },
  EXPIRED: { label: "Expired", color: "#94A3B8", bg: "bg-[#F1F5F9]", border: "border-[#E2E8F0]" },
  CANCELLED: { label: "Cancelled", color: "#EF4444", bg: "bg-[#FEF2F2]", border: "border-[#FEE2E2]" },
};

export default async function CreditsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const role = session?.user?.role;

  if (!userId || !role) return <div>Unauthorized</div>;

  const isCustomer = role === "CUSTOMER";
  const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  if (!isCustomer && !isOps) return <div>Unauthorized</div>;

  if (isCustomer) {
    return <CustomerCredits userId={userId} />;
  }

  return <AdminCredits />;
}

async function CustomerCredits({ userId }: { userId: string }) {
  const credits = await prisma.customerCredit.findMany({
    where: { customerId: userId },
    orderBy: { createdAt: "desc" },
  });

  let refundBalance = 0;
  let referralBalance = 0;
  let promoBalance = 0;
  let pendingRewards = 0;

  for (const c of credits) {
    const amt = Number(c.amount);
    if (c.status === "AVAILABLE") {
      if (c.type === "REFUND") refundBalance += amt;
      if (c.type === "REFERRAL") referralBalance += amt;
      if (c.type === "PROMOTIONAL") promoBalance += amt;
    }
    if (c.status === "PENDING" && c.type === "REFERRAL") {
      pendingRewards += amt;
    }
  }

  const availableTotal = refundBalance + referralBalance + promoBalance;

  if (credits.length === 0) {
    return (
      <EmptyState
        icon={Gift}
        title="No credits yet"
        description="Refund credits and referral rewards will appear here once available."
      />
    );
  }

  const currency = credits[0]?.currency || "USD";

  return (
    <div className="max-w-6xl">
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">Credits & Rewards</h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
          Track refunds, referral rewards, and available credits.
        </p>
      </div>

      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm mb-6">
        <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-4">Available Credits</h2>
        <p className="text-[36px] font-bold text-[#0A1A2F] tracking-tight leading-none mb-4">
          {formatCurrency(availableTotal)} {currency}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-[10px] bg-[#F8FAFC] p-3">
            <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-1">Refund Balance</p>
            <p className="text-[15px] font-bold text-[#0A1A2F]">{formatCurrency(refundBalance)} {currency}</p>
          </div>
          <div className="rounded-[10px] bg-[#F8FAFC] p-3">
            <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-1">Referral Rewards</p>
            <p className="text-[15px] font-bold text-[#0A1A2F]">{formatCurrency(referralBalance)} {currency}</p>
          </div>
          <div className="rounded-[10px] bg-[#F8FAFC] p-3">
            <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-1">Pending Rewards</p>
            <p className="text-[15px] font-bold text-[#475569]">{formatCurrency(pendingRewards)} {currency}</p>
          </div>
        </div>
        {availableTotal > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="inline-flex items-center gap-2 h-[44px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold px-5 hover:bg-[#00A599] transition-colors disabled:opacity-50" disabled>
              <Wallet className="h-4 w-4" />
              Request Withdrawal
            </button>
            <span className="text-[13px] text-[#94A3B8] self-center">Withdrawals are processed within 3-5 business days.</span>
          </div>
        )}
      </div>

      <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-4">Credit History</h2>
      <div className="grid grid-cols-1 gap-3">
        {credits.map((c: any) => {
          const cfg = CREDIT_STATUS_STYLES[c.status] || CREDIT_STATUS_STYLES.PENDING;
          return (
            <div key={c.id} className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[#0A1A2F]">{CREDIT_TYPE_LABELS[c.type] || c.type}</p>
                  <p className="text-[13px] text-[#475569] mt-0.5">{c.description || "No description"} · {formatDate(c.createdAt)}</p>
                </div>
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shrink-0 self-start", cfg.bg, cfg.border)} style={{ color: cfg.color }}>
                  {cfg.label}
                </span>
              </div>
              <p className="text-[24px] font-bold text-[#0A1A2F] tracking-tight">{formatCurrency(Number(c.amount))} {c.currency}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

async function AdminCredits() {
  const credits = await prisma.customerCredit.findMany({
    include: { customer: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const totalCredits = credits.reduce((sum: number, c: any) => sum + Number(c.amount), 0);
  const availableTotal = credits.filter((c: any) => c.status === "AVAILABLE").reduce((sum: number, c: any) => sum + Number(c.amount), 0);
  const withdrawnTotal = credits.filter((c: any) => c.status === "WITHDRAWN").reduce((sum: number, c: any) => sum + Number(c.amount), 0);

  if (credits.length === 0) {
    return (
      <EmptyState icon={Gift} title="No credits in system" description="Credits will appear here once customers receive refunds or rewards." />
    );
  }

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">Credits & Rewards</h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">View all customer credits, refunds, and rewards across the platform.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm">
          <p className="text-[13px] font-medium text-[#94A3B8] mb-1">Total Credits Issued</p>
          <p className="text-[24px] font-bold text-[#0A1A2F]">${totalCredits.toLocaleString()}</p>
        </div>
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm">
          <p className="text-[13px] font-medium text-[#94A3B8] mb-1">Available Balance</p>
          <p className="text-[24px] font-bold text-[#059669]">${availableTotal.toLocaleString()}</p>
        </div>
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm">
          <p className="text-[13px] font-medium text-[#94A3B8] mb-1">Withdrawn</p>
          <p className="text-[24px] font-bold text-[#94A3B8]">${withdrawnTotal.toLocaleString()}</p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#E2E8F0]">
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Customer</th>
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Type</th>
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Status</th>
              <th className="text-right text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Amount</th>
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {(credits as any[]).map((c) => {
              const cfg = CREDIT_STATUS_STYLES[c.status] || CREDIT_STATUS_STYLES.PENDING;
              return (
                <tr key={c.id} className="border-b border-[#F1F5F9] last:border-0">
                  <td className="py-3 pr-4">
                    <p className="text-[13px] font-semibold text-[#0A1A2F]">{c.customer?.name || "Unknown"}</p>
                    <p className="text-[12px] text-[#94A3B8]">{c.customer?.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-[13px] text-[#475569]">{CREDIT_TYPE_LABELS[c.type] || c.type}</td>
                  <td className="py-3 pr-4">
                    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold", cfg.bg, cfg.border)} style={{ color: cfg.color }}>
                      {cfg.label}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-right text-[13px] font-semibold text-[#0A1A2F]">{formatCurrency(Number(c.amount))} {c.currency}</td>
                  <td className="py-3 text-[13px] text-[#475569]">{formatDate(c.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
