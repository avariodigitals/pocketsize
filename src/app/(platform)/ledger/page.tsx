import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { BookOpen, CheckCircle2, Clock } from "lucide-react";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const ENTRY_TYPE_LABELS: Record<string, string> = {
  PAYMENT_RECEIVED: "Payment Received",
  DEPOSIT_RECEIVED: "Deposit Received",
  BALANCE_RECEIVED: "Balance Received",
  REFUND_CREDITED: "Refund Credited",
  REFUND_WITHDRAWN: "Refund Withdrawn",
  REFERRAL_REWARD: "Referral Reward",
  REFERRAL_WITHDRAWN: "Referral Withdrawn",
  SUPPLIER_SETTLEMENT: "Supplier Settlement",
  DISPATCH_SETTLEMENT: "Dispatch Settlement",
  REVENUE_RECOGNIZED: "Revenue Recognized",
  MANUAL_ADJUSTMENT: "Manual Adjustment",
  REVERSAL: "Reversal",
};

export default async function LedgerPage() {
  const session = await auth();
  const role = session?.user?.role;

  if (!role) return <div>Unauthorized</div>;
  const isFinance = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  if (!isFinance) return <div>Unauthorized</div>;

  const entries = await prisma.ledgerEntry.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const totalDebits = entries.reduce((sum: number, e: any) => sum + Number(e.amount), 0);
  const pendingApprovals = entries.filter((e: any) => !e.approvedAt).length;

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No ledger entries yet"
        description="Ledger entries will appear here as financial transactions are recorded."
      />
    );
  }

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">
          Internal Ledger
        </h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
          Financial source of truth for all transactions, settlements, and liabilities.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm">
          <p className="text-[13px] font-medium text-[#94A3B8] mb-1">Total Entries</p>
          <p className="text-[24px] font-bold text-[#0A1A2F]">{entries.length}</p>
        </div>
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm">
          <p className="text-[13px] font-medium text-[#94A3B8] mb-1">Total Volume</p>
          <p className="text-[24px] font-bold text-[#0A1A2F]">${totalDebits.toLocaleString()}</p>
        </div>
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm">
          <p className="text-[13px] font-medium text-[#94A3B8] mb-1">Pending Approval</p>
          <p className="text-[24px] font-bold text-[#F59E0B]">{pendingApprovals}</p>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#E2E8F0]">
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Type</th>
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Debit</th>
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Credit</th>
              <th className="text-right text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Amount</th>
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Reference</th>
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">Status</th>
              <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {(entries as any[]).map((e) => (
              <tr key={e.id} className="border-b border-[#F1F5F9] last:border-0">
                <td className="py-3 pr-4 text-[13px] font-medium text-[#0A1A2F]">
                  {ENTRY_TYPE_LABELS[e.entryType] || e.entryType}
                </td>
                <td className="py-3 pr-4 text-[13px] text-[#475569]">{e.debitAccount}</td>
                <td className="py-3 pr-4 text-[13px] text-[#475569]">{e.creditAccount}</td>
                <td className="py-3 pr-4 text-right text-[13px] font-semibold text-[#0A1A2F]">
                  {formatCurrency(Number(e.amount))} {e.currency}
                </td>
                <td className="py-3 pr-4 text-[12px] text-[#94A3B8]">
                  {e.referenceType ? `${e.referenceType}` : "—"}
                </td>
                <td className="py-3 pr-4">
                  {e.approvedAt ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-1 text-[11px] font-semibold text-[#059669]">
                      <CheckCircle2 className="h-3 w-3" /> Approved
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-1 text-[11px] font-semibold text-[#F59E0B]">
                      <Clock className="h-3 w-3" /> Pending
                    </span>
                  )}
                </td>
                <td className="py-3 text-[13px] text-[#475569]">{formatDate(e.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
