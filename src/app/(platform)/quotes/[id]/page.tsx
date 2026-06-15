import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import Link from "next/link";
import { ApprovalButtons } from "./approval-buttons";
import { WithdrawButton } from "./withdraw-button";
import { OverrideButton } from "./override-button";
import { getCustomerQuoteLabel } from "@/lib/status-labels";
import {
  ArrowLeft,
  FileText,
  Package,
  DollarSign,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
} from "lucide-react";

interface Props { params: { id: string } }

const STATUS_STYLES: Record<string, { bg: string; text: string; border: string; icon: React.ElementType }> = {
  SUBMITTED: { bg: "bg-[#F1F5F9]", text: "text-[#475569]", border: "border-[#E2E8F0]", icon: Clock },
  UNDER_REVIEW: { bg: "bg-[#FFFBEB]", text: "text-[#B45309]", border: "border-[#FEF3C7]", icon: AlertTriangle },
  APPROVED: { bg: "bg-[#ECFDF5]", text: "text-[#059669]", border: "border-[#D1FAE5]", icon: CheckCircle2 },
  REJECTED: { bg: "bg-[#FEF2F2]", text: "text-[#EF4444]", border: "border-[#FEE2E2]", icon: XCircle },
  WITHDRAWN: { bg: "bg-[#F1F5F9]", text: "text-[#94A3B8]", border: "border-[#E2E8F0]", icon: XCircle },
};

function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.UNDER_REVIEW;
  const Icon = style.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-semibold", style.bg, style.text, style.border)}>
      <Icon className="h-3.5 w-3.5" />
      {getCustomerQuoteLabel(status)}
    </span>
  );
}

export default async function QuoteDetailPage({ params }: Props) {
  const session = await auth();
  const role = session?.user?.role;

  const quote = await prisma.quote.findUnique({
    where: { id: params.id },
    include: { request: true, supplierOrg: true, items: true },
  });

  if (!quote) return <div className="p-8 text-center text-[#475569]">Quote not found</div>;

  const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  const isSupplier = role === "SUPPLIER";
  const isCustomer = role === "CUSTOMER";
  const canApprove = isOps && quote.status === "UNDER_REVIEW";
  const canWithdraw = isSupplier && (quote.status === "SUBMITTED" || quote.status === "UNDER_REVIEW");
  const canOverride = isOps && quote.approvalRequired === "override" && !quote.overrideReason && quote.status === "UNDER_REVIEW";

  return (
    <div className="max-w-6xl">
      {/* Back Link */}
      <Link
        href="/quotes"
        className="inline-flex items-center text-sm text-[#475569] hover:text-[#0A1A2F] transition-colors mb-4"
      >
        <ArrowLeft className="mr-1.5 h-4 w-4" />
        Back to Quotes
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
        <div>
          <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">
            Quote from {quote.supplierOrg?.name ?? "Unknown"}
          </h1>
          <p className="mt-1 text-[15px] text-[#475569]">
            For {quote.request?.title ?? "—"} · Submitted {formatDate(quote.createdAt)}
          </p>
        </div>
        <StatusBadge status={quote.status} />
      </div>

      {/* Two Column Layout */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left Column: 65% */}
        <div className="flex-1 lg:w-[65%] space-y-6">
          {/* Quote Summary */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4 flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#94A3B8]" />
              Quote Summary
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[13px] text-[#94A3B8] mb-1">Request</p>
                <p className="text-[#0A1A2F] font-medium">{quote.request?.title ?? "—"}</p>
              </div>
              <div>
                <p className="text-[13px] text-[#94A3B8] mb-1">Supplier</p>
                <p className="text-[#0A1A2F] font-medium">{quote.supplierOrg?.name ?? "—"}</p>
              </div>
              <div>
                <p className="text-[13px] text-[#94A3B8] mb-1">Valid Until</p>
                <p className="text-[#0A1A2F] font-medium">{quote.validUntil ? formatDate(quote.validUntil) : "No expiry"}</p>
              </div>
              <div>
                <p className="text-[13px] text-[#94A3B8] mb-1">Currency</p>
                <p className="text-[#0A1A2F] font-medium">{quote.currency}</p>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4 flex items-center gap-2">
              <Package className="h-4 w-4 text-[#94A3B8]" />
              Line Items
            </h2>
            <div className="space-y-0">
              {quote.items.map((it: { id: string; name: string; quantity: number; unitPrice: unknown; totalPrice: unknown }) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between py-3 border-b border-[#F1F5F9] last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[#0A1A2F]">{it.name}</span>
                    <span className="text-[13px] text-[#94A3B8]">x{it.quantity}</span>
                  </div>
                  <span className="text-sm text-[#475569]">{formatCurrency(Number(it.totalPrice))}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-[#F1F5F9] flex justify-between items-center">
              <span className="text-sm text-[#94A3B8]">Subtotal</span>
              <span className="text-lg font-bold text-[#0A1A2F]">{formatCurrency(Number(quote.supplierSubtotal))}</span>
            </div>
          </div>
        </div>

        {/* Right Column: 35% */}
        <div className="lg:w-[35%] space-y-6">
          {/* Financial Summary */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-[#94A3B8]" />
              Financial Summary
            </h2>

            {/* Customer Total */}
            <div className="mb-5">
              <p className="text-[13px] text-[#94A3B8] mb-1">Customer Total</p>
              <p className="text-[32px] font-bold text-[#0A1A2F] tracking-tight leading-none">
                {formatCurrency(Number(quote.totalPrice))}
              </p>
            </div>

            {/* Breakdown — Ops sees everything */}
            {isOps && (
              <div className="space-y-3 pt-4 border-t border-[#F1F5F9]">
                <div className="flex justify-between text-sm">
                  <span className="text-[#475569]">Supplier Cost</span>
                  <span className="text-[#0A1A2F] font-medium">{formatCurrency(Number(quote.supplierSubtotal))}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#475569]">Delivery</span>
                  <span className="text-[#0A1A2F] font-medium">{formatCurrency(Number(quote.deliveryAllocation))}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#475569]">Protection Reserve</span>
                  <span className="text-[#0A1A2F] font-medium">{formatCurrency(Number(quote.riskBuffer))}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#475569]">Our Fee</span>
                  <span className="text-[#00B8A9] font-medium">{formatCurrency(Number(quote.pocketSizePrice))} ({Number(quote.marginPercent)}%)</span>
                </div>
                <div className="pt-3 border-t border-[#F1F5F9] flex justify-between text-sm">
                  <span className="text-[#475569] font-medium">Net Profit</span>
                  <span className="text-[#0A1A2F] font-bold">{quote.netProfit !== null ? formatCurrency(Number(quote.netProfit)) : "—"}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#475569]">Net Margin</span>
                  <span className={cn(
                    "font-medium",
                    quote.netMarginPercent && Number(quote.netMarginPercent) >= 5 ? "text-[#059669]" : "text-[#F59E0B]"
                  )}>
                    {quote.netMarginPercent !== null ? `${Number(quote.netMarginPercent).toFixed(1)}%` : "—"}
                  </span>
                </div>
              </div>
            )}

            {/* Customer/Supplier simplified view */}
            {(isCustomer || isSupplier) && (
              <div className="pt-4 border-t border-[#F1F5F9] space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-[#475569]">Items Total</span>
                  <span className="text-[#0A1A2F] font-medium">{formatCurrency(Number(quote.supplierSubtotal))}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#475569]">Delivery</span>
                  <span className="text-[#0A1A2F] font-medium">{formatCurrency(Number(quote.deliveryAllocation))}</span>
                </div>
                <div className="pt-3 border-t border-[#F1F5F9] flex justify-between text-sm">
                  <span className="text-[#0A1A2F] font-semibold">Total</span>
                  <span className="text-[#0A1A2F] font-bold">{formatCurrency(Number(quote.totalPrice))}</span>
                </div>
              </div>
            )}
          </div>

          {/* Approval Card — Ops only */}
          {isOps && (
            <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4">Decision</h2>
              {quote.approvalRequired && (
                <div className="mb-4 rounded-[10px] bg-[#FFFBEB] border border-[#FEF3C7] px-4 py-3">
                  <p className="text-[13px] font-medium text-[#92400E]">Requires Approval</p>
                  <p className="text-[13px] text-[#B45309] mt-0.5">{quote.approvalRequired.replace("_", " ")}</p>
                </div>
              )}
              {quote.overrideReason && (
                <div className="mb-4 rounded-[10px] bg-[#FEF2F2] border border-[#FEE2E2] px-4 py-3">
                  <p className="text-[13px] font-medium text-[#EF4444]">Override Applied</p>
                  <p className="text-[13px] text-[#B91C1C] mt-0.5">{quote.overrideReason} by {quote.overriddenBy}</p>
                </div>
              )}
              <div className="space-y-3">
                {canApprove && <ApprovalButtons quoteId={quote.id} />}
                {canOverride && <OverrideButton quoteId={quote.id} />}
              </div>
            </div>
          )}

          {/* Actions Card */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-2">Actions</h2>
            {canWithdraw && <WithdrawButton quoteId={quote.id} />}
            <Link
              href="/quotes"
              className="flex items-center justify-center w-full h-[44px] rounded-xl border border-[#E2E8F0] text-[#475569] text-sm font-medium hover:bg-[#F8FAFC] transition-colors"
            >
              Back to Quotes
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
