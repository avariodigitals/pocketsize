import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { Package, ArrowRight, CreditCard } from "lucide-react";
import Link from "next/link";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  getJourneyStage,
  JOURNEY_STAGES,
  type JourneyStage,
} from "@/lib/client-journey";

const PAYMENT_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  FULLY_PAID: { label: "Fully Paid", color: "#059669", bg: "bg-[#ECFDF5]", border: "border-[#D1FAE5]" },
  PARTIALLY_PAID: { label: "Deposit Paid", color: "#F59E0B", bg: "bg-[#FFFBEB]", border: "border-[#FEF3C7]" },
  PENDING: { label: "Awaiting Deposit", color: "#2563EB", bg: "bg-[#EFF6FF]", border: "border-[#BFDBFE]" },
  PENDING_DEPOSIT: { label: "Awaiting Deposit", color: "#2563EB", bg: "bg-[#EFF6FF]", border: "border-[#BFDBFE]" },
  BALANCE_PENDING: { label: "Balance Due", color: "#2563EB", bg: "bg-[#EFF6FF]", border: "border-[#BFDBFE]" },
  BALANCE_PAID: { label: "Balance Paid", color: "#059669", bg: "bg-[#ECFDF5]", border: "border-[#D1FAE5]" },
};

export default async function OrdersPage() {
  const session = await auth();
  const role = session?.user?.role;
  const userId = session?.user?.id;

  if (!role || !userId) return <div>Unauthorized</div>;

  const isCustomer = role === "CUSTOMER";
  const isSupplier = role === "SUPPLIER";
  const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";

  // Orders are approved quotes
  let orders: {
    id: string;
    requestId: string;
    requestTitle: string;
    totalPrice: number;
    currency: string;
    status: string;
    approvedAt: Date | null;
    paidAmount: number;
    stage: JourneyStage;
  }[] = [];

  if (isCustomer) {
    // Fetch customer's approved quotes with payment info
    const requests = await prisma.procurementRequest.findMany({
      where: { customerId: userId },
      select: { id: true, title: true, status: true },
    });

    const approvedQuotes = await prisma.quote.findMany({
      where: {
        requestId: { in: requests.map((r: { id: string }) => r.id) },
        status: "APPROVED",
      },
      select: {
        id: true,
        requestId: true,
        totalPrice: true,
        currency: true,
        status: true,
        approvedAt: true,
      },
      orderBy: { approvedAt: "desc" },
    });

    // Fetch payments for these quotes
    const quoteIds = approvedQuotes.map((q: { id: string }) => q.id);
    const payments = await prisma.orderPayment.findMany({
      where: { quoteId: { in: quoteIds }, status: { in: ["SUCCESSFUL", "PARTIALLY_PAID", "FULLY_PAID"] } },
      select: { quoteId: true, amount: true, status: true },
    });

    const paymentMap = new Map<string, number>();
    for (const p of payments) {
      paymentMap.set(p.quoteId, (paymentMap.get(p.quoteId) || 0) + Number(p.amount));
    }

    const requestMap = new Map(requests.map((r: { id: string; title: string; status: string }) => [r.id, r]));

    orders = approvedQuotes.map((q: any) => {
      const req = requestMap.get(q.requestId) as { title: string; status: string } | undefined;
      const paid = paymentMap.get(q.id) || 0;
      const stage = getJourneyStage(req?.status || "QUOTE_APPROVED", { hasApprovedQuote: true });
      return {
        id: q.id as string,
        requestId: q.requestId as string,
        requestTitle: req?.title || "Untitled",
        totalPrice: Number(q.totalPrice),
        currency: q.currency as string,
        status: q.status as string,
        approvedAt: q.approvedAt as Date | null,
        paidAmount: paid,
        stage,
      };
    });
  } else if (isSupplier) {
    // Supplier view: their approved quotes
    const approvedQuotes = await prisma.quote.findMany({
      where: { supplierId: userId, status: "APPROVED" },
      include: { request: { select: { title: true, status: true } } },
      orderBy: { approvedAt: "desc" },
    });

    orders = (approvedQuotes as any[]).map((q: any) => ({
      id: q.id as string,
      requestId: q.requestId as string,
      requestTitle: q.request?.title as string || "Untitled",
      totalPrice: Number(q.totalPrice),
      currency: q.currency as string,
      status: q.status as string,
      approvedAt: q.approvedAt as Date | null,
      paidAmount: 0,
      stage: getJourneyStage(q.request?.status as string || "QUOTE_APPROVED", { hasApprovedQuote: true }),
    }));
  } else if (isOps) {
    const approvedQuotes = await prisma.quote.findMany({
      where: { status: "APPROVED" },
      include: { request: { select: { title: true, status: true, customerId: true } }, supplierOrg: { select: { name: true } } },
      orderBy: { approvedAt: "desc" },
      take: 50,
    });

    orders = (approvedQuotes as any[]).map((q: any) => ({
      id: q.id as string,
      requestId: q.requestId as string,
      requestTitle: q.request?.title as string || "Untitled",
      totalPrice: Number(q.totalPrice),
      currency: q.currency as string,
      status: q.status as string,
      approvedAt: q.approvedAt as Date | null,
      paidAmount: 0,
      stage: getJourneyStage(q.request?.status as string || "QUOTE_APPROVED", { hasApprovedQuote: true }),
    }));
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No orders yet"
        description={
          isCustomer
            ? "Once a quote is approved, it becomes an order and appears here."
            : isSupplier
            ? "Your approved quotes that have become orders will appear here."
            : "No approved orders yet."
        }
      />
    );
  }

  const pageTitle = isCustomer ? "My Orders" : isSupplier ? "My Orders" : "All Orders";
  const pageSubtitle = isCustomer
    ? "Track your orders and payment status."
    : "Approved orders awaiting fulfillment.";

  return (
    <div className="max-w-6xl">
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">{pageTitle}</h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">{pageSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {orders.map((order) => {
          const stageCfg = JOURNEY_STAGES[order.stage];
          const outstanding = order.totalPrice - order.paidAmount;
          const isFullyPaid = outstanding <= 0;
          const isPartiallyPaid = order.paidAmount > 0 && outstanding > 0;
          const paymentStatus = isFullyPaid
            ? "FULLY_PAID"
            : isPartiallyPaid
            ? "PARTIALLY_PAID"
            : "PENDING";
          const payCfg = PAYMENT_STATUS_CONFIG[paymentStatus];

          return (
            <div
              key={order.id}
              className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[#0A1A2F] truncate">{order.requestTitle}</p>
                  <p className="text-[13px] text-[#475569] mt-0.5">
                    Order {order.id.slice(0, 8)} · Approved {order.approvedAt ? formatDate(order.approvedAt) : "—"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                      stageCfg.bg,
                      stageCfg.border
                    )}
                    style={{ color: stageCfg.color }}
                  >
                    {stageCfg.label}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                      payCfg.bg,
                      payCfg.border
                    )}
                    style={{ color: payCfg.color }}
                  >
                    {payCfg.label}
                  </span>
                </div>
              </div>

              {/* Payment Breakdown */}
              {isCustomer && (
                <div className="grid grid-cols-3 gap-4 mb-4 rounded-[10px] bg-[#F8FAFC] p-4">
                  <div>
                    <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-1">Quote Total</p>
                    <p className="text-[15px] font-bold text-[#0A1A2F]">{formatCurrency(order.totalPrice)} {order.currency}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-1">Paid</p>
                    <p className="text-[15px] font-bold text-[#059669]">{formatCurrency(order.paidAmount)} {order.currency}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-1">Outstanding</p>
                    <p className="text-[15px] font-bold text-[#F59E0B]">{formatCurrency(outstanding)} {order.currency}</p>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2">
                {isCustomer && outstanding > 0 && (
                  <Link
                    href="/payments"
                    className="inline-flex items-center gap-2 h-[40px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold px-4 hover:bg-[#00A599] transition-colors"
                  >
                    <CreditCard className="h-4 w-4" />
                    Pay Balance
                  </Link>
                )}
                <Link
                  href={`/requests/${order.requestId}`}
                  className="inline-flex items-center gap-1.5 h-[40px] rounded-xl border border-[#E2E8F0] text-[#475569] text-sm font-medium px-4 hover:bg-[#F8FAFC] transition-colors"
                >
                  View Order <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
