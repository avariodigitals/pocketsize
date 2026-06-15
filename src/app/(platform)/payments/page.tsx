import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { CreditCard, CheckCircle2, Clock, XCircle } from "lucide-react";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const PAYMENT_STATUS_STYLES: Record<string, { label: string; icon: React.ElementType; color: string; bg: string; border: string }> = {
  PENDING: { label: "Pending", icon: Clock, color: "#2563EB", bg: "bg-[#EFF6FF]", border: "border-[#BFDBFE]" },
  PROCESSING: { label: "Processing", icon: Clock, color: "#2563EB", bg: "bg-[#EFF6FF]", border: "border-[#BFDBFE]" },
  SUCCESSFUL: { label: "Successful", icon: CheckCircle2, color: "#059669", bg: "bg-[#ECFDF5]", border: "border-[#D1FAE5]" },
  FAILED: { label: "Failed", icon: XCircle, color: "#EF4444", bg: "bg-[#FEF2F2]", border: "border-[#FEE2E2]" },
  PARTIALLY_PAID: { label: "Partially Paid", icon: Clock, color: "#F59E0B", bg: "bg-[#FFFBEB]", border: "border-[#FEF3C7]" },
  FULLY_PAID: { label: "Fully Paid", icon: CheckCircle2, color: "#059669", bg: "bg-[#ECFDF5]", border: "border-[#D1FAE5]" },
  REFUNDED: { label: "Refunded", icon: CheckCircle2, color: "#94A3B8", bg: "bg-[#F1F5F9]", border: "border-[#E2E8F0]" },
  CANCELLED: { label: "Cancelled", icon: XCircle, color: "#EF4444", bg: "bg-[#FEF2F2]", border: "border-[#FEE2E2]" },
};

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  DEPOSIT: "Deposit Payment",
  BALANCE: "Balance Payment",
  FULL: "Full Payment",
  ADDITIONAL: "Additional Payment",
};

export default async function PaymentsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const role = session?.user?.role;

  if (!userId || !role) return <div>Unauthorized</div>;

  const isCustomer = role === "CUSTOMER";

  let payments: {
    id: string;
    amount: number;
    currency: string;
    type: string;
    status: string;
    gateway: string | null;
    createdAt: Date;
    quoteId: string;
    requestTitle: string;
  }[] = [];

  if (isCustomer) {
    const orderPayments = await prisma.orderPayment.findMany({
      where: { customerId: userId },
      select: {
        id: true,
        amount: true,
        currency: true,
        type: true,
        status: true,
        gateway: true,
        createdAt: true,
        quoteId: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const quoteIds = orderPayments.map((p: any) => p.quoteId);
    const quotes = await prisma.quote.findMany({
      where: { id: { in: quoteIds } },
      select: { id: true, requestId: true },
    });

    const requestIds = quotes.map((q: any) => q.requestId);
    const requests = await prisma.procurementRequest.findMany({
      where: { id: { in: requestIds } },
      select: { id: true, title: true },
    });

    const quoteToRequest = new Map(quotes.map((q: any) => [q.id, q.requestId]));
    const requestMap = new Map(requests.map((r: any) => [r.id, r.title]));

    payments = orderPayments.map((p: any) => ({
      id: p.id as string,
      amount: Number(p.amount),
      currency: p.currency as string,
      type: p.type as string,
      status: p.status as string,
      gateway: p.gateway as string | null,
      createdAt: p.createdAt as Date,
      quoteId: p.quoteId as string,
      requestTitle: requestMap.get(quoteToRequest.get(p.id)) || "Untitled Order",
    }));
  }

  if (payments.length === 0) {
    return (
      <EmptyState
        icon={CreditCard}
        title="No payments yet"
        description="Payments will appear here once you make a deposit or balance payment."
      />
    );
  }

  return (
    <div className="max-w-6xl">
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">Payment History</h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
          Track all payments made against your orders.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {payments.map((p) => {
          const cfg = PAYMENT_STATUS_STYLES[p.status] || PAYMENT_STATUS_STYLES.PENDING;
          const TypeIcon = cfg.icon;
          return (
            <div
              key={p.id}
              className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[#0A1A2F] truncate">{p.requestTitle}</p>
                  <p className="text-[13px] text-[#475569] mt-0.5">
                    {PAYMENT_TYPE_LABELS[p.type] || p.type} · {formatDate(p.createdAt)}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shrink-0 self-start",
                    cfg.bg,
                    cfg.border
                  )}
                  style={{ color: cfg.color }}
                >
                  <TypeIcon className="h-3 w-3" />
                  {cfg.label}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-[24px] font-bold text-[#0A1A2F] tracking-tight">
                  {formatCurrency(p.amount)} {p.currency}
                </p>
                <span className="text-[13px] text-[#94A3B8]">
                  {p.gateway ? `via ${p.gateway.charAt(0).toUpperCase() + p.gateway.slice(1)}` : ""}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
