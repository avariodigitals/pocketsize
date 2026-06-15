import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { FileText, ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const QUOTE_STATUS_CONFIG: Record<string, { label: string; bg: string; border: string; color: string }> = {
  SUBMITTED: { label: "Under Review", bg: "bg-[#EFF6FF]", border: "border-[#BFDBFE]", color: "#2563EB" },
  UNDER_REVIEW: { label: "Under Review", bg: "bg-[#EFF6FF]", border: "border-[#BFDBFE]", color: "#2563EB" },
  APPROVED: { label: "Approved", bg: "bg-[#ECFDF5]", border: "border-[#D1FAE5]", color: "#059669" },
  REJECTED: { label: "Declined", bg: "bg-[#FEF2F2]", border: "border-[#FEE2E2]", color: "#EF4444" },
  EXPIRED: { label: "Expired", bg: "bg-[#F1F5F9]", border: "border-[#E2E8F0]", color: "#94A3B8" },
  WITHDRAWN: { label: "Withdrawn", bg: "bg-[#F1F5F9]", border: "border-[#E2E8F0]", color: "#94A3B8" },
};

export default async function QuotesPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const role = session?.user?.role;

  if (!userId || !role) return <div>Unauthorized</div>;

  const isCustomer = role === "CUSTOMER";
  const isSupplier = role === "SUPPLIER";

  let quotes: { id: string; status: string; totalPrice: unknown; createdAt: Date; request: { title: string } | null; supplierOrg: { name: string } | null }[] = [];

  if (isCustomer) {
    const requests = await prisma.procurementRequest.findMany({
      where: { customerId: userId },
      select: { id: true },
    });
    quotes = await prisma.quote.findMany({
      where: { requestId: { in: requests.map((r: { id: string }) => r.id) } },
      include: { request: { select: { title: true } }, supplierOrg: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  } else if (isSupplier) {
    quotes = await prisma.quote.findMany({
      where: { supplierId: userId },
      include: { request: { select: { title: true } }, supplierOrg: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  } else if (role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN") {
    quotes = await prisma.quote.findMany({
      include: { request: { select: { title: true } }, supplierOrg: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  if (quotes.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No quotes yet"
        description="Quotes will appear here once suppliers submit their offers."
      />
    );
  }

  const pageTitle = isCustomer ? "Your Quotes" : "Quotes";
  const pageSubtitle = isCustomer
    ? "Review and manage quotes for your requests."
    : "Track all submitted quotes.";

  return (
    <div className="max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">{pageTitle}</h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">{pageSubtitle}</p>
      </div>

      {/* Quotes Grid */}
      <div className="grid grid-cols-1 gap-3">
        {quotes.map((q: any) => {
          const cfg = QUOTE_STATUS_CONFIG[q.status as string] || QUOTE_STATUS_CONFIG.SUBMITTED;
          return (
            <Link
              key={q.id}
              href={`/quotes/${q.id}` as "/dashboard"}
              className="block rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[#0A1A2F] truncate">
                    {q.request?.title ?? "Untitled Request"}
                  </p>
                  <p className="text-[13px] text-[#475569] mt-0.5">
                    {formatCurrency(Number(q.totalPrice))}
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
                  {q.status === "APPROVED" && <CheckCircle2 className="h-3 w-3" />}
                  {cfg.label}
                </span>
              </div>

              <div className="flex items-center justify-between text-[13px] text-[#94A3B8]">
                <span>Received {formatDate(q.createdAt)}</span>
                {!isCustomer && (
                  <span>{q.supplierOrg?.name ?? "—"}</span>
                )}
                <span className="inline-flex items-center gap-1 text-[#00B8A9] font-medium">
                  View details <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
