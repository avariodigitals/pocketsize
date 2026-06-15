import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Megaphone,
  AlertTriangle,
  ArrowRight,
  Star,
  Inbox,
  Search,
  Loader2,
  FileCheck,
  CreditCard,
  Package,
  Truck,
  HelpCircle,
  MessageSquareWarning,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { formatDate, cn } from "@/lib/utils";
import {
  getJourneyStage,
  JOURNEY_STAGES,
  needsAttention,
  type JourneyStage,
} from "@/lib/client-journey";

export default async function RequestsPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const role = session?.user?.role;

  if (!userId || !role) return <div>Unauthorized</div>;

  const isCustomer = role === "CUSTOMER";
  const isSupplier = role === "SUPPLIER";
  const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";

  let requests: { id: string; title: string; status: string; createdAt: Date; budgetTotal?: number | null; budgetCurrency?: string | null; deadline?: Date | null; description?: string | null }[] = [];
  let customerRequestsWithStage: {
    id: string;
    title: string;
    budgetTotal?: number | null;
    budgetCurrency?: string | null;
    deadline?: Date | null;
    createdAt: Date;
    stage: JourneyStage;
    action?: string;
    actionHref?: string;
  }[] = [];

  if (isCustomer) {
    const myRequests = await prisma.procurementRequest.findMany({
      where: { customerId: userId },
      include: {
        quotes: {
          select: { id: true, status: true, payments: { select: { status: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    customerRequestsWithStage = myRequests.map((r: any) => {
      const approvedQuote = (r.quotes as any[]).find((q: any) => q.status === "APPROVED");
      const paymentStatus = approvedQuote?.payments?.[0]?.status as string | undefined;
      const stage = getJourneyStage(r.status as string, {
        hasApprovedQuote: !!approvedQuote,
        paymentStatus,
      });
      const config = JOURNEY_STAGES[stage];
      return {
        id: r.id as string,
        title: r.title as string,
        budgetTotal: r.budgetTotal as number | null,
        budgetCurrency: r.budgetCurrency as string | null,
        deadline: r.deadline as Date | null,
        createdAt: r.createdAt as Date,
        stage,
        action: config.action?.label,
        actionHref: config.action?.href,
      };
    });
  } else if (isOps) {
    requests = await prisma.procurementRequest.findMany({
      select: { id: true, title: true, status: true, createdAt: true, budgetTotal: true, budgetCurrency: true, deadline: true, description: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  } else if (isSupplier) {
    requests = await prisma.procurementRequest.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, title: true, status: true, createdAt: true, budgetTotal: true, budgetCurrency: true, deadline: true, description: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  if (isCustomer && customerRequestsWithStage.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No requests yet"
        description="Create your first procurement request to get started."
        action={{ label: "Create Request", href: "/requests/new" }}
      />
    );
  }

  if (!isCustomer && requests.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title={isSupplier ? "No open requests right now" : "No requests yet"}
        description={isSupplier ? "Check back later for new procurement opportunities." : "No requests available in your scope."}
      />
    );
  }

  const pageTitle = isSupplier ? "Opportunities" : "Requests";
  const pageSubtitle = isSupplier
    ? "Find procurement requests you can fulfill."
    : isCustomer
    ? "Track your procurement requests."
    : "Review and manage all procurement requests.";

  return (
    <div className="max-w-6xl">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">{pageTitle}</h1>
          <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">{pageSubtitle}</p>
        </div>
        {isCustomer && (
          <Link
            href="/requests/new"
            className="inline-flex items-center gap-2 h-[44px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold px-5 hover:bg-[#00A599] transition-colors shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Request
          </Link>
        )}
      </div>

      {/* Requests Grid */}
      {isCustomer ? (
        <div className="grid grid-cols-1 gap-3">
          {customerRequestsWithStage.map((r) => (
            <CustomerRequestCard key={r.id} request={r} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} isSupplier={isSupplier} />
          ))}
        </div>
      )}
    </div>
  );
}

const STATUS_CONFIG: Record<string, { icon: React.ElementType; bg: string; text: string; border: string; label: string }> = {
  UNDER_REVIEW: { icon: Clock, bg: "bg-[#F1F5F9]", text: "text-[#475569]", border: "border-[#E2E8F0]", label: "Under Review" },
  PUBLISHED: { icon: Megaphone, bg: "bg-[#ECFDF5]", text: "text-[#059669]", border: "border-[#D1FAE5]", label: "Open" },
  CLOSED: { icon: CheckCircle2, bg: "bg-[#F1F5F9]", text: "text-[#94A3B8]", border: "border-[#E2E8F0]", label: "Closed" },
  CANCELLED: { icon: XCircle, bg: "bg-[#FEF2F2]", text: "text-[#EF4444]", border: "border-[#FEE2E2]", label: "Cancelled" },
  REJECTED: { icon: XCircle, bg: "bg-[#FEF2F2]", text: "text-[#EF4444]", border: "border-[#FEE2E2]", label: "Rejected" },
};

function MegaphoneIcon(props: any) { return <ClipboardList {...props} />; }

function RequestCard({ request, isSupplier }: { request: { id: string; title: string; status: string; createdAt: Date; budgetTotal?: number | null; budgetCurrency?: string | null; deadline?: Date | null; description?: string | null }; isSupplier: boolean }) {
  const config = STATUS_CONFIG[request.status] || STATUS_CONFIG.UNDER_REVIEW;
  const Icon = request.status === "PUBLISHED" ? MegaphoneIcon : config.icon;
  const isUrgent = request.deadline && new Date(request.deadline) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

  return (
    <Link
      href={`/requests/${request.id}` as "/dashboard"}
      className="block rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm hover:shadow-md transition-all duration-200"
    >
      <div className="flex items-center justify-between mb-3">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold", config.bg, config.text, config.border)}>
          <Icon className="h-3 w-3" />
          {config.label}
        </span>
        {isUrgent && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B45309]">
            <AlertTriangle className="h-3 w-3" />
            Closing soon
          </span>
        )}
      </div>

      <h3 className="text-[15px] font-semibold text-[#0A1A2F] mb-2 line-clamp-1">{request.title}</h3>
      <p className="text-sm text-[#475569] mb-4 line-clamp-2">{request.description || "No description"}</p>

      <div className="border-t border-[#F1F5F9] pt-4 space-y-2">
        {request.budgetTotal && (
          <div className="flex justify-between text-sm">
            <span className="text-[#94A3B8]">Budget</span>
            <span className="font-semibold text-[#0A1A2F]">{Number(request.budgetTotal).toLocaleString()} {request.budgetCurrency}</span>
          </div>
        )}
        {request.deadline && (
          <div className="flex justify-between text-sm">
            <span className="text-[#94A3B8]">Deadline</span>
            <span className={cn("font-medium", isUrgent ? "text-[#B45309]" : "text-[#475569]")}>
              {formatDate(request.deadline)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-[#94A3B8]">Published</span>
          <span className="text-[#475569]">{formatDate(request.createdAt)}</span>
        </div>
      </div>

      {request.status === "CLOSED" && !isSupplier && (
        <div className="mt-4 pt-4 border-t border-[#F1F5F9]">
          <a
            href={process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL || "https://search.google.com/local/writereview?placeid=PLACE_ID"}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#F59E0B] hover:text-[#D97706]"
          >
            <Star className="h-3.5 w-3.5 fill-[#F59E0B]" />
            Leave a Review
          </a>
        </div>
      )}
      {isSupplier && request.status === "PUBLISHED" && (
        <div className="mt-4 pt-4 border-t border-[#F1F5F9]">
          <span className="text-[13px] font-medium text-[#00B8A9]">Submit Quote →</span>
        </div>
      )}
    </Link>
  );
}

function CustomerRequestCard({
  request,
}: {
  request: {
    id: string;
    title: string;
    budgetTotal?: number | null;
    budgetCurrency?: string | null;
    deadline?: Date | null;
    createdAt: Date;
    stage: JourneyStage;
    action?: string;
    actionHref?: string;
  };
}) {
  const config = JOURNEY_STAGES[request.stage];
  const showAction = needsAttention(request.stage) && request.action;

  return (
    <Link
      href={`/requests/${request.id}` as "/dashboard"}
      className="block rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-[#0A1A2F] truncate">{request.title}</p>
          {request.budgetTotal && (
            <p className="text-[13px] text-[#475569] mt-0.5">
              {Number(request.budgetTotal).toLocaleString()} {request.budgetCurrency}
            </p>
          )}
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shrink-0",
            config.bg,
            config.border
          )}
          style={{ color: config.color }}
        >
          {config.label}
        </span>
      </div>

      <p className="text-sm text-[#475569]">{config.description}</p>

      {showAction && (
        <div className="mt-3 flex items-center gap-1.5">
          <span className="text-[13px] font-semibold" style={{ color: config.color }}>
            {request.action}
          </span>
          <ArrowRight className="h-3.5 w-3.5" style={{ color: config.color }} />
        </div>
      )}

      {request.stage === "DELIVERED" && (
        <div className="mt-3 pt-3 border-t border-[#F1F5F9]">
          <a
            href={process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL || "https://search.google.com/local/writereview?placeid=PLACE_ID"}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#F59E0B] hover:text-[#D97706]"
          >
            <Star className="h-3.5 w-3.5 fill-[#F59E0B]" />
            Leave a Review
          </a>
        </div>
      )}
    </Link>
  );
}
