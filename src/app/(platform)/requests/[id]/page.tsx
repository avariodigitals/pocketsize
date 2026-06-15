import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { PublishButton } from "./publish-button";
import { CancelButton } from "./cancel-button";
import { getCustomerRequestLabel, getOpsRequestLabel } from "@/lib/status-labels";
import {
  getJourneyStage,
  JOURNEY_STAGES,
  PRIMARY_STAGES,
  needsAttention,
  getNextStepDescription,
  type JourneyStage,
} from "@/lib/client-journey";
import {
  ArrowLeft,
  ClipboardList,
  Package,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Star,
  Inbox,
  Search,
  Loader2,
  FileCheck,
  CreditCard,
  MessageSquareWarning,
  ChevronRight,
  Eye,
} from "lucide-react";

interface Props { params: { id: string } }

const STATUS_STYLES: Record<string, { bg: string; text: string; border: string; icon: React.ElementType }> = {
  UNDER_REVIEW: { bg: "bg-[#F1F5F9]", text: "text-[#475569]", border: "border-[#E2E8F0]", icon: Clock },
  PUBLISHED: { bg: "bg-[#ECFDF5]", text: "text-[#059669]", border: "border-[#D1FAE5]", icon: Megaphone },
  PAYMENT_HELD: { bg: "bg-[#ECFDF5]", text: "text-[#059669]", border: "border-[#D1FAE5]", icon: CheckCircle2 },
  IN_FULFILLMENT: { bg: "bg-[#EFF6FF]", text: "text-[#2563EB]", border: "border-[#BFDBFE]", icon: Package },
  ORDER_CONFIRMED: { bg: "bg-[#F5F3FF]", text: "text-[#7C3AED]", border: "border-[#DDD6FE]", icon: Eye },
  PENDING_BALANCE: { bg: "bg-[#FFFBEB]", text: "text-[#F59E0B]", border: "border-[#FEF3C7]", icon: CreditCard },
  BALANCE_PAID: { bg: "bg-[#ECFDF5]", text: "text-[#059669]", border: "border-[#D1FAE5]", icon: Truck },
  CLOSED: { bg: "bg-[#F1F5F9]", text: "text-[#94A3B8]", border: "border-[#E2E8F0]", icon: CheckCircle2 },
  CANCELLED: { bg: "bg-[#FEF2F2]", text: "text-[#EF4444]", border: "border-[#FEE2E2]", icon: XCircle },
  REJECTED: { bg: "bg-[#FEF2F2]", text: "text-[#EF4444]", border: "border-[#FEE2E2]", icon: XCircle },
};

// Import dynamically since lucide-react doesn't export Megaphone at top level in some versions
// Fallback to ClipboardList
function Megaphone(props: any) { return <ClipboardList {...props} />; }

function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.UNDER_REVIEW;
  const Icon = style.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-semibold", style.bg, style.text, style.border)}>
      <Icon className="h-3.5 w-3.5" />
      {status.replace("_", " ")}
    </span>
  );
}

export default async function RequestDetailPage({ params }: Props) {
  const session = await auth();
  const role = session?.user?.role;
  const userId = session?.user?.id;

  const request = await prisma.procurementRequest.findUnique({
    where: { id: params.id },
    include: { customer: true, organization: true, budgetAnalysis: true, quotes: { include: { supplierOrg: true } } },
  });

  const orderConfirmation = await prisma.orderConfirmation.findFirst({
    where: { requestId: params.id },
    orderBy: { createdAt: "desc" },
  });

  if (!request) return <div className="p-8 text-center text-[#475569]">Request not found</div>;

  const isCustomer = request.customerId === userId;
  const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  const isSupplier = role === "SUPPLIER";
  const canPublish = isOps && (request.status === "UNDER_REVIEW" || request.status === "REJECTED" || request.status === "CANCELLED");
  const canCancel = (isCustomer || isOps) && (request.status === "UNDER_REVIEW" || request.status === "PUBLISHED");

  const statusLabel = isCustomer
    ? getCustomerRequestLabel(request.status)
    : getOpsRequestLabel(request.status);

  const items = request.items as unknown as Array<{ name: string; quantity: number; unit: string }>;

  // Determine customer journey stage
  const approvedQuote = (request.quotes as any[]).find((q: any) => q.status === "APPROVED");
  const paymentStatus = approvedQuote?.payments?.[0]?.status as string | undefined;
  const customerStage = getJourneyStage(request.status, {
    hasApprovedQuote: !!approvedQuote,
    paymentStatus,
  });
  const stageConfig = JOURNEY_STAGES[customerStage];

  // ── CUSTOMER VIEW ──
  if (isCustomer) {
    return (
      <div className="max-w-3xl">
        {/* Back Link */}
        <Link
          href="/requests"
          className="inline-flex items-center text-sm text-[#475569] hover:text-[#0A1A2F] transition-colors mb-4"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Requests
        </Link>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">{request.title}</h1>
          <p className="mt-1 text-[15px] text-[#475569]">
            Created {formatDate(request.createdAt)} · Budget {Number(request.budgetTotal).toLocaleString()} {request.budgetCurrency}
          </p>
          <div className="mt-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold",
                stageConfig.bg,
                stageConfig.border
              )}
              style={{ color: stageConfig.color }}
            >
              {stageConfig.label}
            </span>
          </div>
        </div>

        {/* Progress Timeline */}
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm mb-6">
          <h2 className="text-sm font-semibold text-[#0A1A2F] mb-5">Progress</h2>
          <div className="relative">
            {/* Progress bar */}
            <div className="absolute top-4 left-0 right-0 h-0.5 bg-[#E2E8F0] hidden sm:block" />
            <div className="grid grid-cols-1 sm:grid-cols-8 gap-4">
              {PRIMARY_STAGES.map((stageKey, idx) => {
                const stageCfg = JOURNEY_STAGES[stageKey];
                const currentIdx = PRIMARY_STAGES.indexOf(customerStage);
                const isCompleted = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                return (
                  <div key={stageKey} className="flex sm:flex-col items-center sm:items-center gap-3 sm:gap-2">
                    <div
                      className={cn(
                        "h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 z-10",
                        isCompleted ? "bg-[#00B8A9]" : "bg-[#E2E8F0] text-[#94A3B8]"
                      )}
                    >
                      {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                    </div>
                    <div className="sm:text-center">
                      <p className={cn(
                        "text-[11px] font-semibold leading-tight",
                        isCurrent ? "text-[#0A1A2F]" : isCompleted ? "text-[#475569]" : "text-[#94A3B8]"
                      )}>
                        {stageCfg.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Status Card: What is happening now? */}
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm mb-6">
          <h2 className="text-sm font-semibold text-[#0A1A2F] mb-3">What is happening now?</h2>
          <p className="text-[15px] text-[#475569] leading-relaxed">
            {stageConfig.description}
          </p>
          {request.deadline && customerStage !== "DELIVERED" && (
            <div className="mt-4 flex items-center gap-2 text-[13px] text-[#475569]">
              <Clock className="h-4 w-4 text-[#94A3B8]" />
              Expected by {formatDate(request.deadline)}
            </div>
          )}
        </div>

        {/* What happens next */}
        {customerStage !== "DELIVERED" && customerStage !== "REQUEST_CANCELLED" && (
          <div className="rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0] p-6 mb-6">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-3">What happens next?</h2>
            <p className="text-[15px] text-[#475569] leading-relaxed">
              {getNextStepDescription(customerStage)}
            </p>
          </div>
        )}

        {/* Items */}
        <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm mb-6">
          <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4 flex items-center gap-2">
            <Package className="h-4 w-4 text-[#94A3B8]" />
            Your Items ({items.length})
          </h2>
          <div className="space-y-0">
            {items.map((it, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-3 border-b border-[#F1F5F9] last:border-0"
              >
                <span className="text-sm text-[#0A1A2F] font-medium">{it.name}</span>
                <span className="text-sm text-[#475569]">{it.quantity} {it.unit}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3 mb-8">
          {customerStage === "QUOTE_READY" && (
            <Link
              href="/quotes"
              className="flex items-center justify-center w-full h-[48px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold hover:bg-[#00A599] transition-colors"
            >
              <FileCheck className="h-4 w-4 mr-2" />
              Review Your Quote
            </Link>
          )}
          {customerStage === "DEPOSIT_REQUIRED" && (
            <Link
              href="/payments"
              className="flex items-center justify-center w-full h-[48px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold hover:bg-[#00A599] transition-colors"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Pay Deposit
            </Link>
          )}
          {customerStage === "ORDER_READY_FOR_REVIEW" && (
            <button className="flex items-center justify-center w-full h-[48px] rounded-xl bg-[#7C3AED] text-white text-sm font-semibold hover:bg-[#6D28D9] transition-colors">
              <Eye className="h-4 w-4 mr-2" />
              Review Order Details
            </button>
          )}
          {customerStage === "BALANCE_PAYMENT_REQUIRED" && (
            <Link
              href="/payments"
              className="flex items-center justify-center w-full h-[48px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold hover:bg-[#00A599] transition-colors"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Pay Balance
            </Link>
          )}
          {customerStage === "DELIVERED" && (
            <>
              <a
                href={process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL || "https://search.google.com/local/writereview?placeid=PLACE_ID"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full h-[48px] rounded-xl bg-[#FFFBEB] border border-[#FEF3C7] text-[#92400E] text-sm font-semibold hover:bg-[#FEF3C7] transition-colors"
              >
                <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                Leave a Review
              </a>
              <Link
                href="/requests"
                className="flex items-center justify-center w-full h-[48px] rounded-xl border border-[#E2E8F0] text-[#475569] text-sm font-medium hover:bg-[#F8FAFC] transition-colors"
              >
                Back to Requests
              </Link>
            </>
          )}
          {canCancel && (
            <CancelButton requestId={request.id} />
          )}
        </div>
      </div>
    );
  }

  // ── OPS / SUPPLIER VIEW ──
  return (
    <div className="max-w-6xl">
      {/* Back Link */}
      <Link
        href="/requests"
        className="inline-flex items-center text-sm text-[#475569] hover:text-[#0A1A2F] transition-colors mb-4"
      >
        <ArrowLeft className="mr-1.5 h-4 w-4" />
        Back to Requests
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
        <div>
          <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">{request.title}</h1>
          <p className="mt-1 text-[15px] text-[#475569]">
            Request {request.id.slice(0, 8)} · Created {formatDate(request.createdAt)}
          </p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      {/* Two Column Layout */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left Column: 65% */}
        <div className="flex-1 lg:w-[65%] space-y-6">
          {/* Info Card */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4 flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#94A3B8]" />
              Request Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[13px] text-[#94A3B8] mb-1">Description</p>
                <p className="text-[#0A1A2F] font-medium">{request.description || "No description"}</p>
              </div>
              <div>
                <p className="text-[13px] text-[#94A3B8] mb-1">Priority</p>
                <p className="text-[#0A1A2F] font-medium capitalize">{request.priority.toLowerCase()}</p>
              </div>
              <div>
                <p className="text-[13px] text-[#94A3B8] mb-1">Deadline</p>
                <p className="text-[#0A1A2F] font-medium">{request.deadline ? formatDate(request.deadline) : "No deadline"}</p>
              </div>
              <div>
                <p className="text-[13px] text-[#94A3B8] mb-1">Organization</p>
                <p className="text-[#0A1A2F] font-medium">{request.organization?.name || "—"}</p>
              </div>
            </div>
          </div>

          {/* Items Card */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4 flex items-center gap-2">
              <Package className="h-4 w-4 text-[#94A3B8]" />
              Items ({items.length})
            </h2>
            <div className="space-y-0">
              {items.map((it, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-3 border-b border-[#F1F5F9] last:border-0"
                >
                  <span className="text-sm text-[#0A1A2F] font-medium">{it.name}</span>
                  <span className="text-sm text-[#475569]">{it.quantity} {it.unit}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quotes Card */}
          {request.quotes.length > 0 && (
            <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4 flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#94A3B8]" />
                Quotes ({request.quotes.length})
              </h2>
              <div className="space-y-0">
                {request.quotes.map((q: { id: string; status: string; supplierOrg?: { name?: string | null } | null; totalAmount?: number | null }) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between py-3 border-b border-[#F1F5F9] last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0A1A2F]">{q.supplierOrg?.name ?? "Unknown supplier"}</p>
                      {q.totalAmount && (
                        <p className="text-[13px] text-[#475569]">{Number(q.totalAmount).toLocaleString()} {request.budgetCurrency}</p>
                      )}
                    </div>
                    <span className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
                      q.status === "APPROVED"
                        ? "bg-[#ECFDF5] text-[#059669] border border-[#D1FAE5]"
                        : q.status === "REJECTED"
                        ? "bg-[#FEF2F2] text-[#EF4444] border border-[#FEE2E2]"
                        : "bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]"
                    )}>
                      {q.status.replace("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Budget Assessment */}
          {request.budgetAnalysis && (
            <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-[#94A3B8]" />
                Budget Assessment
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-[13px] text-[#94A3B8] mb-1">Feasibility</p>
                  <p className={cn(
                    "text-lg font-bold",
                    request.budgetAnalysis.feasibility === "FEASIBLE" ? "text-[#059669]" : "text-[#F59E0B]"
                  )}>
                    {request.budgetAnalysis.feasibility === "FEASIBLE" ? "Within Budget" : "Needs Review"}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] text-[#94A3B8] mb-1">Confidence</p>
                  <p className="text-lg font-bold text-[#0A1A2F]">{(request.budgetAnalysis.confidence * 100).toFixed(0)}%</p>
                </div>
                {request.budgetAnalysis.recommendedBudget && (
                  <div>
                    <p className="text-[13px] text-[#94A3B8] mb-1">Recommended</p>
                    <p className="text-lg font-bold text-[#00B8A9]">{Number(request.budgetAnalysis.recommendedBudget).toLocaleString()} {request.budgetCurrency}</p>
                  </div>
                )}
              </div>
              {Array.isArray(request.budgetAnalysis.riskFlags) && (request.budgetAnalysis.riskFlags as string[]).length > 0 && (
                <div className="mt-4 rounded-[10px] bg-[#FFFBEB] border border-[#FEF3C7] px-4 py-3">
                  <p className="text-[13px] font-medium text-[#92400E] mb-1">Considerations</p>
                  <ul className="space-y-1">
                    {(request.budgetAnalysis.riskFlags as string[]).map((flag, i) => (
                      <li key={i} className="text-[13px] text-[#B45309] leading-snug">{flag}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: 35% */}
        <div className="lg:w-[35%] space-y-6">
          {/* Status Card */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4">Status</h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-[#00B8A9]" />
                <span className="text-sm text-[#0A1A2F] font-medium">{statusLabel}</span>
              </div>
              <div className="border-l-2 border-[#E2E8F0] ml-1.25 pl-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-2.5 w-2.5 rounded-full bg-[#94A3B8] -ml-[1.375rem]" />
                  <span className="text-[13px] text-[#94A3B8]">Created · {formatDate(request.createdAt)}</span>
                </div>
                {request.publishedAt && (
                  <div className="flex items-center gap-3">
                    <div className="h-2.5 w-2.5 rounded-full bg-[#00B8A9] -ml-[1.375rem]" />
                    <span className="text-[13px] text-[#475569]">Published · {formatDate(request.publishedAt)}</span>
                  </div>
                )}
                {request.deadline && (
                  <div className="flex items-center gap-3">
                    <div className="h-2.5 w-2.5 rounded-full bg-[#F59E0B] -ml-[1.375rem]" />
                    <span className="text-[13px] text-[#475569]">Deadline · {formatDate(request.deadline)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Budget Card */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-4">Budget</h2>
            <p className="text-[32px] font-bold text-[#0A1A2F] tracking-tight leading-none">
              {Number(request.budgetTotal).toLocaleString()} {request.budgetCurrency}
            </p>
            {request.budgetAnalysis?.recommendedBudget && (
              <div className="mt-3 pt-3 border-t border-[#F1F5F9]">
                <p className="text-[13px] text-[#94A3B8] mb-1">Recommended</p>
                <p className="text-[20px] font-bold text-[#00B8A9]">
                  {Number(request.budgetAnalysis.recommendedBudget).toLocaleString()} {request.budgetCurrency}
                </p>
              </div>
            )}
          </div>

          {/* Order Confirmation Card */}
          {(isOps || isSupplier) && ["PAYMENT_HELD", "IN_FULFILLMENT", "ORDER_CONFIRMED", "PENDING_BALANCE"].includes(request.status) && (
            <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-sm font-semibold text-[#0A1A2F] mb-2 flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-[#94A3B8]" />
                Order Confirmation
              </h2>
              {orderConfirmation ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold border",
                      orderConfirmation.status === "CUSTOMER_APPROVED"
                        ? "bg-[#ECFDF5] text-[#059669] border-[#D1FAE5]"
                        : orderConfirmation.status === "CUSTOMER_REJECTED"
                        ? "bg-[#FEF2F2] text-[#EF4444] border-[#FEE2E2]"
                        : orderConfirmation.status === "CLARIFICATION_REQUESTED"
                        ? "bg-[#FFFBEB] text-[#F59E0B] border-[#FEF3C7]"
                        : "bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]"
                    )}>
                      {orderConfirmation.status.replace("_", " ")}
                    </span>
                    <span className="text-[13px] text-[#94A3B8]">
                      Uploaded {formatDate(orderConfirmation.uploadedAt)}
                    </span>
                  </div>
                  {orderConfirmation.quantityVerified && (
                    <p className="text-[13px] text-[#475569]">Quantity verified</p>
                  )}
                  {orderConfirmation.supplierConfirmed && (
                    <p className="text-[13px] text-[#475569]">Supplier confirmed</p>
                  )}
                  {(orderConfirmation.photos as any[])?.length > 0 && (
                    <p className="text-[13px] text-[#475569]">{(orderConfirmation.photos as any[]).length} photo(s) uploaded</p>
                  )}
                </div>
              ) : (
                <p className="text-[13px] text-[#94A3B8]">No confirmation uploaded yet.</p>
              )}
              {isOps && request.status === "IN_FULFILLMENT" && (
                <Link
                  href={`/confirmations/upload?requestId=${request.id}` as any}
                  className="flex items-center justify-center w-full h-[44px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold hover:bg-[#00A599] transition-colors"
                >
                  Upload Confirmation
                </Link>
              )}
              {isOps && orderConfirmation && ["PENDING_REVIEW", "CLARIFICATION_REQUESTED"].includes(orderConfirmation.status) && request.status === "IN_FULFILLMENT" && (
                <Link
                  href={`/confirmations/upload?requestId=${request.id}` as any}
                  className="flex items-center justify-center w-full h-[44px] rounded-xl border border-[#E2E8F0] text-[#475569] text-sm font-medium hover:bg-[#F8FAFC] transition-colors"
                >
                  Update Confirmation
                </Link>
              )}
            </div>
          )}

          {/* Actions Card */}
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-[#0A1A2F] mb-2">Actions</h2>
            {canPublish && (
              <PublishButton requestId={request.id} />
            )}
            {canCancel && (
              <CancelButton requestId={request.id} />
            )}
            {isSupplier && request.status === "PUBLISHED" && (
              <Link
                href={`/quotes/new?requestId=${request.id}` as "/dashboard"}
                className="flex items-center justify-center w-full h-[44px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold hover:bg-[#00A599] transition-colors"
              >
                Submit Quote
              </Link>
            )}
            {isCustomer && request.status === "CLOSED" && (
              <a
                href={process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL || "https://search.google.com/local/writereview?placeid=PLACE_ID"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full h-[44px] rounded-xl bg-[#FFFBEB] border border-[#FEF3C7] text-[#92400E] text-sm font-semibold hover:bg-[#FEF3C7] transition-colors"
              >
                <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                Leave a Review
              </a>
            )}
            {isCustomer && (
              <Link
                href="/requests"
                className="flex items-center justify-center w-full h-[44px] rounded-xl border border-[#E2E8F0] text-[#475569] text-sm font-medium hover:bg-[#F8FAFC] transition-colors"
              >
                Back to Requests
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
