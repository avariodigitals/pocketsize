import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { BarChart3, Users, ShoppingBag, CreditCard, Gift, BookOpen, UserPlus, DollarSign } from "lucide-react";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function ReportsPage() {
  const session = await auth();
  const role = session?.user?.role;

  if (!role) return <div>Unauthorized</div>;

  const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  if (!isOps) return <div>Unauthorized</div>;

  const [
    totalOrders,
    totalPayments,
    totalCredits,
    totalLedgerEntries,
    totalReferrals,
    totalSignups,
    qualifiedReferrals,
    totalCommission,
    recentOrders,
    recentReferrals,
  ] = await Promise.all([
    prisma.quote.count({ where: { status: "APPROVED" } }),
    prisma.orderPayment.count({ where: { status: "SUCCESSFUL" } }),
    prisma.customerCredit.count(),
    prisma.ledgerEntry.count(),
    prisma.referral.count(),
    prisma.referral.count({ where: { referredId: { not: null } } }),
    prisma.referral.count({ where: { status: { in: ["QUALIFIED", "REWARDED"] } } }),
    prisma.referral.aggregate({
      where: { status: { in: ["QUALIFIED", "REWARDED"] } },
      _sum: { rewardAmount: true },
    }),
    prisma.quote.findMany({
      where: { status: "APPROVED" },
      include: { request: { select: { title: true, customerId: true } }, orderPayments: { select: { amount: true, status: true } } },
      orderBy: { approvedAt: "desc" },
      take: 5,
    }),
    prisma.referral.findMany({
      where: { referredId: { not: null } },
      include: { referrer: { select: { name: true, email: true } }, referred: { select: { name: true, email: true, createdAt: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const totalRevenue = await prisma.orderPayment.aggregate({
    where: { status: "SUCCESSFUL" },
    _sum: { amount: true },
  });

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">Operations Dashboard</h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
          Real-time overview of orders, payments, credits, ledger, and referrals.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ReportCard label="Total Orders" value={String(totalOrders)} icon={ShoppingBag} color="#00B8A9" href="/orders" />
        <ReportCard label="Total Revenue" value={`$${Number(totalRevenue._sum.amount || 0).toLocaleString()}`} icon={DollarSign} color="#0A1A2F" href="/payments" />
        <ReportCard label="Credits Issued" value={String(totalCredits)} icon={Gift} color="#00B8A9" href="/credits" />
        <ReportCard label="Ledger Entries" value={String(totalLedgerEntries)} icon={BookOpen} color="#0A1A2F" href="/ledger" />
        <ReportCard label="Referrals" value={String(totalReferrals)} icon={UserPlus} color="#00B8A9" href="/refer" />
        <ReportCard label="Signups" value={String(totalSignups)} icon={Users} color="#0A1A2F" href="/refer" />
        <ReportCard label="Qualified" value={String(qualifiedReferrals)} icon={CreditCard} color="#00B8A9" href="/refer" />
        <ReportCard label="Commission" value={`$${Number(totalCommission._sum.rewardAmount || 0).toLocaleString()}`} icon={DollarSign} color="#0A1A2F" href="/refer" />
      </div>

      {/* Recent Orders */}
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[15px] font-semibold text-[#0A1A2F]">Recent Orders</h2>
          <Link href="/orders" className="text-[13px] font-medium text-[#00B8A9] hover:underline">View all →</Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-[13px] text-[#94A3B8]">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E2E8F0]">
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Order</th>
                  <th className="text-right text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Amount</th>
                  <th className="text-right text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Paid</th>
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3">Approved</th>
                </tr>
              </thead>
              <tbody>
                {(recentOrders as any[]).map((o) => {
                  const totalPaid = (o.orderPayments || []).reduce((sum: number, p: any) => sum + (p.status === "SUCCESSFUL" ? Number(p.amount) : 0), 0);
                  return (
                    <tr key={o.id} className="border-b border-[#F1F5F9] last:border-0">
                      <td className="py-3 pr-4">
                        <p className="text-[13px] font-semibold text-[#0A1A2F]">{o.request?.title || "Untitled"}</p>
                        <p className="text-[12px] text-[#94A3B8]">Order {o.id.slice(0, 8)}</p>
                      </td>
                      <td className="py-3 pr-4 text-right text-[13px] text-[#0A1A2F]">{formatCurrency(Number(o.totalPrice))} {o.currency}</td>
                      <td className="py-3 pr-4 text-right text-[13px] text-[#059669]">{formatCurrency(totalPaid)}</td>
                      <td className="py-3 text-[13px] text-[#475569]">{o.approvedAt ? formatDate(o.approvedAt) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Referrals */}
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[15px] font-semibold text-[#0A1A2F]">Recent Signups</h2>
          <Link href="/refer" className="text-[13px] font-medium text-[#00B8A9] hover:underline">View all →</Link>
        </div>
        {recentReferrals.length === 0 ? (
          <p className="text-[13px] text-[#94A3B8]">No signups yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E2E8F0]">
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Referrer</th>
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Referred</th>
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Status</th>
                  <th className="text-right text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Reward</th>
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {(recentReferrals as any[]).map((r) => (
                  <tr key={r.id} className="border-b border-[#F1F5F9] last:border-0">
                    <td className="py-3 pr-4">
                      <p className="text-[13px] font-semibold text-[#0A1A2F]">{r.referrer?.name || "Unknown"}</p>
                      <p className="text-[12px] text-[#94A3B8]">{r.referrer?.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="text-[13px] font-semibold text-[#0A1A2F]">{r.referred?.name || "Unknown"}</p>
                      <p className="text-[12px] text-[#94A3B8]">{r.referred?.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#475569]">
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right text-[13px] font-semibold text-[#0A1A2F]">
                      {r.rewardAmount ? `$${Number(r.rewardAmount).toLocaleString()}` : "—"}
                    </td>
                    <td className="py-3 text-[13px] text-[#475569]">{r.referred?.createdAt ? formatDate(r.referred.createdAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function ReportCard({ label, value, icon: Icon, color, href }: { label: string; value: string; icon: React.ElementType; color: string; href: string }) {
  return (
    <Link
      href={href as "/dashboard"}
      className="block rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm hover:shadow-md transition-all"
    >
      <div className="h-10 w-10 rounded-[10px] flex items-center justify-center shrink-0 mb-3" style={{ backgroundColor: `${color}14` }}>
        <Icon className="h-5 w-5" style={{ color }} />
      </div>
      <p className="text-[13px] font-medium text-[#94A3B8] mb-1">{label}</p>
      <p className="text-[24px] font-bold text-[#0A1A2F] tracking-tight leading-none">{value}</p>
    </Link>
  );
}
