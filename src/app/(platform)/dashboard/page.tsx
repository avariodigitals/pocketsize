import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/layouts/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  ClipboardList,
  FileText,
  Truck,
  CreditCard,
  AlertCircle,
  CheckCircle,
  Package,
  Clock,
  Megaphone,
  Inbox,
  Search,
  Loader2,
  FileCheck,
  CheckCircle2,
  HelpCircle,
  MessageSquareWarning,
  XCircle,
  ChevronRight,
  ArrowRight,
  Plus,
  Star,
} from "lucide-react";
import { Suspense } from "react";
import {
  getJourneyStage,
  JOURNEY_STAGES,
  PRIMARY_STAGES,
  needsAttention,
  type JourneyStage,
} from "@/lib/client-journey";

async function DashboardContent() {
  const session = await auth();
  const role = session?.user?.role;
  const userId = session?.user?.id;

  if (!role || !userId) {
    return <div>Unauthorized</div>;
  }

  // ── Common helpers ──
  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };
  const firstName = session?.user?.name?.split(" ")[0] || "there";

  // ── Data Fetching ──
  let pendingReviews = 0;
  let pendingApprovals = 0;
  let openComplaints = 0;
  let activeQuotes = 0;
  let activeDeliveries = 0;
  let supplierQuotes = 0;
  let supplierOrders = 0;
  let deliveryCount = 0;

  const isOps = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";

  if (isOps) {
    [pendingReviews, pendingApprovals, openComplaints, activeQuotes, activeDeliveries] = await Promise.all([
      prisma.procurementRequest.count({ where: { status: "UNDER_REVIEW" } }),
      prisma.approval.count({ where: { decision: "PENDING" } }),
      prisma.complaint.count({ where: { status: "OPEN" } }),
      prisma.quote.count({ where: { status: "UNDER_REVIEW" } }),
      prisma.dispatch.count({ where: { status: { not: "DELIVERED" } } }),
    ]);
  } else if (role === "CUSTOMER") {
    const [
      myRequests,
      totalRequestsCount,
      totalQuotesReceived,
      totalOrdersCount,
      totalPayments,
    ] = await Promise.all([
      prisma.procurementRequest.findMany({
        where: { customerId: userId },
        include: {
          quotes: {
            select: { id: true, status: true, payments: { select: { status: true } } },
          },
          budgetAnalysis: { select: { recommendedBudget: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.procurementRequest.count({ where: { customerId: userId } }),
      prisma.quote.count({
        where: { request: { customerId: userId }, status: { not: "WITHDRAWN" } },
      }),
      prisma.quote.count({ where: { request: { customerId: userId }, status: "APPROVED" } }),
      prisma.orderPayment.aggregate({
        where: { customerId: userId, status: "SUCCESSFUL" },
        _sum: { amount: true },
      }),
    ]);

    // Build attention items and current request cards
    type RequestWithStage = {
      id: string;
      title: string;
      budgetTotal: number;
      budgetCurrency: string;
      createdAt: Date;
      deadline: Date | null;
      status: string;
      stage: JourneyStage;
      action?: string;
      actionHref?: string;
    };

    const requestsWithStage: RequestWithStage[] = myRequests.map((r: any) => {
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
        budgetTotal: Number(r.budgetTotal),
        budgetCurrency: r.budgetCurrency as string,
        createdAt: r.createdAt as Date,
        deadline: r.deadline as Date | null,
        status: r.status as string,
        stage,
        action: config.action?.label,
        actionHref: config.action?.href,
      };
    });

    const attentionItems = requestsWithStage.filter((r) => needsAttention(r.stage));
    const currentRequests = requestsWithStage.filter(
      (r) => r.stage !== "DELIVERED" && r.stage !== "COMPLETED" && r.stage !== "REQUEST_CANCELLED"
    );

    // Recent orders for tracking board
    const recentOrders = await prisma.quote.findMany({
      where: { request: { customerId: userId }, status: "APPROVED" },
      include: { request: { select: { title: true, status: true } }, orderPayments: { select: { amount: true, status: true } } },
      orderBy: { approvedAt: "desc" },
      take: 3,
    });

    const analytics = {
      totalRequests: totalRequestsCount,
      responseRate: totalRequestsCount > 0 ? Math.round((totalQuotesReceived / totalRequestsCount) * 100) : 0,
      totalOrders: totalOrdersCount,
      totalSpent: Number(totalPayments._sum.amount || 0),
    };

    return (
      <CustomerDashboard
        firstName={firstName}
        greeting={greeting()}
        currentRequests={currentRequests}
        attentionItems={attentionItems}
        analytics={analytics}
        recentOrders={recentOrders as any[]}
      />
    );
  } else if (role === "SUPPLIER") {
    [supplierQuotes, supplierOrders] = await Promise.all([
      prisma.quote.count({ where: { supplierId: userId } }),
      prisma.quote.count({ where: { supplierId: userId, status: "APPROVED" } }),
    ]);
  } else if (role === "DISPATCH") {
    deliveryCount = await prisma.dispatch.count({ where: { partnerId: userId } });
  }

  // ── OPERATIONS DASHBOARD ──
  if (isOps) {
    const hasAttention = pendingReviews > 0 || pendingApprovals > 0 || openComplaints > 0;

    return (
      <div className="max-w-6xl space-y-8">
        {/* Page Header */}
        <div>
          <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
            {hasAttention
              ? "Here is what needs your attention right now."
              : "All caught up! Nothing needs your attention right now."}
          </p>
        </div>

        {/* Attention Banner */}
        {pendingApprovals > 3 && (
          <div className="rounded-[14px] bg-[#FFFBEB] border border-[#FEF3C7] border-l-4 border-l-[#F59E0B] px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-[#F59E0B] shrink-0" />
              <p className="text-sm font-medium text-[#92400E]">
                {pendingApprovals} approvals have been pending for more than 4 hours
              </p>
            </div>
            <Link href="/approvals" className="text-sm font-medium text-[#00B8A9] hover:underline">
              Review now →
            </Link>
          </div>
        )}

        {/* Queue Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <QueueCard
            title="Review Requests"
            count={pendingReviews}
            subtitle={pendingReviews > 0 ? `${pendingReviews} need review` : "All reviewed"}
            cta="Review All →"
            href="/requests"
            icon={ClipboardList}
            color="#00B8A9"
            urgent={false}
          />
          <QueueCard
            title="Pending Approvals"
            count={pendingApprovals}
            subtitle={pendingApprovals > 0 ? "Awaiting decision" : "All approved"}
            cta="Approve All →"
            href="/approvals"
            icon={CheckCircle}
            color="#0A1A2F"
            urgent={pendingApprovals > 3}
          />
          <QueueCard
            title="Open Complaints"
            count={openComplaints}
            subtitle={openComplaints > 0 ? `${openComplaints} need resolution` : "All resolved"}
            cta="Resolve All →"
            href="/complaints"
            icon={AlertCircle}
            color="#EF4444"
            urgent={openComplaints > 0}
          />
        </div>

        {/* Two Column: Activity + Stats */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Activity Feed */}
          <div className="flex-1 lg:w-[60%]">
            <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-4">
              Recent Activity
            </h2>
            <div className="space-y-0">
              <ActivityItem
                actor="Sarah Chen"
                action="approved Quote"
                target="#4821"
                time="5 min ago"
                color="teal"
              />
              <ActivityItem
                actor="System"
                action="New request"
                target="Office Chairs"
                time="12 min ago"
                color="navy"
              />
              <ActivityItem
                actor="SLA Alert"
                action="Delivery"
                target="#3921 approaching deadline"
                time="1 hour ago"
                color="amber"
              />
              <ActivityItem
                actor="Acme Supplies"
                action="submitted quote for"
                target="Server Racks"
                time="2 hours ago"
                color="slate"
              />
            </div>
            <Link href="/audit" className="inline-block mt-3 text-[13px] font-medium text-[#00B8A9] hover:underline">
              View all activity →
            </Link>
          </div>

          {/* Quick Stats */}
          <div className="lg:w-[35%]">
            <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-4">
              Quick Stats
            </h2>
            <div className="space-y-5">
              <StatBlock label="Active Quotes" value={String(activeQuotes)} />
              <StatBlock label="Active Deliveries" value={String(activeDeliveries)} />
              <StatBlock label="Approval Queue Depth" value={`${pendingApprovals} pending`} />
              <StatBlock label="Open Complaints" value={`${openComplaints} open`} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── SUPPLIER DASHBOARD ──
  if (role === "SUPPLIER") {
    return (
      <div className="max-w-6xl space-y-8">
        <div>
          <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
            Find opportunities and track your quotes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <QueueCard
            title="Open Opportunities"
            count={0}
            subtitle="Requests awaiting quotes"
            cta="Browse →"
            href="/requests"
            icon={Megaphone}
            color="#00B8A9"
          />
          <QueueCard
            title="My Quotes"
            count={supplierQuotes}
            subtitle={supplierQuotes > 0 ? "Quotes submitted" : "No quotes yet"}
            cta="View →"
            href="/quotes"
            icon={FileText}
            color="#0A1A2F"
          />
          <QueueCard
            title="Won Orders"
            count={supplierOrders}
            subtitle={supplierOrders > 0 ? "Active orders" : "No orders yet"}
            cta="Manage →"
            href="/orders"
            icon={Package}
            color="#00B8A9"
          />
        </div>

        {/* Performance Strip */}
        <div className="rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0] p-5">
          <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-4">
            My Performance
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            <StatBlock label="Quotes Submitted" value={String(supplierQuotes)} />
            <StatBlock label="Win Rate" value="—" />
            <StatBlock label="Revenue" value="—" />
            <StatBlock label="Rating" value="—" />
          </div>
        </div>
      </div>
    );
  }

  // ── DISPATCH DASHBOARD ──
  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">
          {greeting()}, {firstName}
        </h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
          Manage your deliveries and routes.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <QueueCard
          title="Active Deliveries"
          count={deliveryCount}
          subtitle={deliveryCount > 0 ? "In progress" : "No active deliveries"}
          cta="View →"
          href="/dispatch"
          icon={Truck}
          color="#00B8A9"
        />
        <QueueCard
          title="Delivery History"
          count={0}
          subtitle="Past deliveries"
          cta="View →"
          href="/history"
          icon={Clock}
          color="#0A1A2F"
        />
      </div>
    </div>
  );
}

// ── Customer Dashboard Component ──

function CustomerDashboard({
  firstName,
  greeting,
  currentRequests,
  attentionItems,
  analytics,
  recentOrders,
}: {
  firstName: string;
  greeting: string;
  currentRequests: {
    id: string;
    title: string;
    budgetTotal: number;
    budgetCurrency: string;
    createdAt: Date;
    deadline: Date | null;
    stage: JourneyStage;
    action?: string;
    actionHref?: string;
  }[];
  attentionItems: {
    id: string;
    title: string;
    budgetTotal: number;
    budgetCurrency: string;
    createdAt: Date;
    deadline: Date | null;
    stage: JourneyStage;
    action?: string;
    actionHref?: string;
  }[];
  analytics: {
    totalRequests: number;
    responseRate: number;
    totalOrders: number;
    totalSpent: number;
  };
  recentOrders: any[];
}) {
  return (
    <div className="max-w-6xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">
          {greeting}, {firstName}
        </h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
          Here is everything happening with your procurement.
        </p>
      </div>

      {/* Quick Action */}
      <Link
        href="/requests/new"
        className="inline-flex items-center gap-2 h-[44px] rounded-xl bg-[#00B8A9] text-white text-sm font-semibold px-5 hover:bg-[#00A599] transition-colors"
      >
        <Plus className="h-4 w-4" />
        New Request
      </Link>

      {/* ── Analytics Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AnalyticsCard
          label="Total Requests"
          value={String(analytics.totalRequests)}
          icon={ClipboardList}
          color="#00B8A9"
        />
        <AnalyticsCard
          label="Response Rate"
          value={`${analytics.responseRate}%`}
          icon={CheckCircle2}
          color="#0A1A2F"
          subValue={analytics.totalRequests > 0 ? `${Math.round(analytics.responseRate / 10)}/10 suppliers responded` : "No requests yet"}
        />
        <AnalyticsCard
          label="Orders Placed"
          value={String(analytics.totalOrders)}
          icon={Package}
          color="#00B8A9"
        />
        <AnalyticsCard
          label="Total Spent"
          value={`$${analytics.totalSpent.toLocaleString()}`}
          icon={CreditCard}
          color="#0A1A2F"
        />
      </div>

      {/* ── System Flow Illustration ── */}
      <SystemFlowDiagram />

      {/* Needs Your Attention */}
      {attentionItems.length > 0 && (
        <div>
          <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-4">
            Needs Your Attention
          </h2>
          <div className="grid grid-cols-1 gap-3">
            {attentionItems.map((r) => {
              const config = JOURNEY_STAGES[r.stage];
              return (
                <Link
                  key={r.id}
                  href={(r.actionHref || `/requests/${r.id}`) as "/dashboard"}
                  className="flex items-center gap-4 rounded-[14px] bg-white border border-[#E2E8F0] p-4 shadow-sm hover:shadow-md transition-all"
                >
                  <div
                    className="h-10 w-10 rounded-[10px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${config.color}14` }}
                  >
                    <AlertCircle className="h-5 w-5" style={{ color: config.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#0A1A2F] truncate">{r.title}</p>
                    <p className="text-[13px] text-[#475569]">
                      {config.label} — {config.description}
                    </p>
                  </div>
                  {r.action && (
                    <span
                      className="inline-flex items-center gap-1 text-[13px] font-semibold shrink-0"
                      style={{ color: config.color }}
                    >
                      {r.action}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Order Tracking Board ── */}
      {recentOrders.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em]">
              Order Tracking
            </h2>
            <Link href="/orders" className="text-[13px] font-medium text-[#00B8A9] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {recentOrders.map((order: any) => {
              const orderTitle = order.request?.title || "Untitled";
              const totalPaid = (order.orderPayments || []).reduce((sum: number, p: any) => sum + Number(p.amount), 0);
              const isFullyPaid = totalPaid >= Number(order.totalPrice);
              const isPartiallyPaid = totalPaid > 0 && totalPaid < Number(order.totalPrice);
              const paymentStatus = isFullyPaid ? "Fully Paid" : isPartiallyPaid ? "Partially Paid" : "Awaiting Payment";
              const payColor = isFullyPaid ? "#059669" : isPartiallyPaid ? "#F59E0B" : "#2563EB";
              const progress = Number(order.totalPrice) > 0 ? Math.min(100, Math.round((totalPaid / Number(order.totalPrice)) * 100)) : 0;

              return (
                <div
                  key={order.id}
                  className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div>
                      <p className="text-[15px] font-semibold text-[#0A1A2F]">{orderTitle}</p>
                      <p className="text-[13px] text-[#475569]">Order {order.id.slice(0, 8)}</p>
                    </div>
                    <span
                      className="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold shrink-0 self-start"
                      style={{ color: payColor, borderColor: `${payColor}33`, backgroundColor: `${payColor}0D` }}
                    >
                      {paymentStatus}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-[11px] text-[#94A3B8] mb-1">
                      <span>Paid</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${progress}%`, backgroundColor: payColor }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-[13px] text-[#475569]">
                      <span className="font-semibold text-[#0A1A2F]">${totalPaid.toLocaleString()}</span> of ${Number(order.totalPrice).toLocaleString()} {order.currency}
                    </p>
                    <Link
                      href={`/requests/${order.requestId}`}
                      className="text-[13px] font-medium text-[#00B8A9] hover:underline"
                    >
                      View →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Current Requests */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em]">
            Current Requests
          </h2>
          <Link href="/requests" className="text-[13px] font-medium text-[#00B8A9] hover:underline">
            View all →
          </Link>
        </div>

        {currentRequests.length === 0 ? (
          <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-8 text-center shadow-sm">
            <div className="h-12 w-12 rounded-full bg-[#F1F5F9] flex items-center justify-center mx-auto mb-3">
              <ClipboardList className="h-5 w-5 text-[#94A3B8]" />
            </div>
            <p className="text-sm font-medium text-[#0A1A2F] mb-1">No active requests</p>
            <p className="text-[13px] text-[#475569] mb-4">
              Create your first request and our team will handle everything.
            </p>
            <Link
              href="/requests/new"
              className="inline-flex items-center gap-2 h-[40px] rounded-lg bg-[#00B8A9] text-white text-sm font-semibold px-4 hover:bg-[#00A599] transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create Request
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {currentRequests.map((r) => {
              const config = JOURNEY_STAGES[r.stage];
              return (
                <Link
                  key={r.id}
                  href={`/requests/${r.id}`}
                  className="block rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#0A1A2F] truncate">{r.title}</p>
                      <p className="text-[13px] text-[#475569] mt-0.5">
                        {Number(r.budgetTotal).toLocaleString()} {r.budgetCurrency}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shrink-0",
                        config.bg,
                        config.textColor || "text-[#0A1A2F]",
                        config.border
                      )}
                    >
                      {config.label}
                    </span>
                  </div>
                  <p className="text-sm text-[#475569]">{config.description}</p>
                  {r.action && (
                    <div className="mt-3 flex items-center gap-1.5">
                      <span className="text-[13px] font-semibold" style={{ color: config.color }}>
                        {r.action}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" style={{ color: config.color }} />
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
        <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-4">
          Recent Activity
        </h2>
        <div className="space-y-0">
          {currentRequests.slice(0, 3).map((r, i) => {
            const config = JOURNEY_STAGES[r.stage];
            return (
              <div key={`${r.id}-${i}`} className="flex items-start gap-3 py-3 border-b border-[#F1F5F9] last:border-0">
                <div
                  className="h-8 w-8 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0"
                  style={{ backgroundColor: i === 0 ? "#00B8A9" : config.color }}
                >
                  {i === 0 ? <ClipboardList className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#0A1A2F]">
                    <span className="font-semibold">{r.title}</span>
                    <span className="text-[#475569]"> — {i === 0 ? "Request submitted" : config.label}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Components ──

function QueueCard({
  title,
  count,
  subtitle,
  cta,
  href,
  icon: Icon,
  color,
  urgent = false,
}: {
  title: string;
  count: number;
  subtitle: string;
  cta: string;
  href: string;
  icon: React.ElementType;
  color: string;
  urgent?: boolean;
}) {
  return (
    <Link
      href={href as "/dashboard"}
      className={cn(
        "block rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm hover:shadow-md transition-all duration-200",
        urgent && "border-t-4 border-t-[#F59E0B]"
      )}
    >
      <div
        className="h-11 w-11 rounded-[10px] flex items-center justify-center shrink-0 mb-4"
        style={{ backgroundColor: `${color}14` }}
      >
        <Icon className="h-5 w-5" style={{ color }} />
      </div>
      <p className="text-sm font-semibold text-[#0A1A2F] mb-1">{title}</p>
      <p className="text-[32px] font-bold text-[#0A1A2F] tracking-tight leading-none mb-1">{count}</p>
      <p className={cn("text-[13px] mb-4", urgent ? "text-[#B45309]" : "text-[#475569]")}>{subtitle}</p>
      <span className="text-[13px] font-medium text-[#00B8A9] hover:underline">{cta}</span>
    </Link>
  );
}

function ActivityItem({
  actor,
  action,
  target,
  time,
  color,
}: {
  actor: string;
  action: string;
  target: string;
  time: string;
  color: "teal" | "navy" | "amber" | "slate";
}) {
  const bgColors = {
    teal: "bg-[#00B8A9]",
    navy: "bg-[#0A1A2F]",
    amber: "bg-[#F59E0B]",
    slate: "bg-[#94A3B8]",
  };

  return (
    <div className="flex items-start gap-3 py-3 border-b border-[#F1F5F9] last:border-0">
      <div className={cn("h-8 w-8 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0", bgColors[color])}>
        {actor.split(" ").map((n) => n[0]).join("").slice(0, 2)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-[#0A1A2F]">
          <span className="font-semibold">{actor}</span>{" "}
          <span className="text-[#475569]">{action}</span>{" "}
          <span className="font-medium text-[#00B8A9]">{target}</span>
        </p>
      </div>
      <span className="text-[13px] text-[#94A3B8] shrink-0">{time}</span>
    </div>
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[13px] font-medium text-[#94A3B8] mb-1">{label}</p>
      <p className="text-[20px] font-bold text-[#0A1A2F]">{value}</p>
    </div>
  );
}

function AnalyticsCard({
  label,
  value,
  icon: Icon,
  color,
  subValue,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  color: string;
  subValue?: string;
}) {
  return (
    <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-5 shadow-sm">
      <div
        className="h-10 w-10 rounded-[10px] flex items-center justify-center shrink-0 mb-3"
        style={{ backgroundColor: `${color}14` }}
      >
        <Icon className="h-5 w-5" style={{ color }} />
      </div>
      <p className="text-[13px] font-medium text-[#94A3B8] mb-1">{label}</p>
      <p className="text-[24px] font-bold text-[#0A1A2F] tracking-tight leading-none">{value}</p>
      {subValue && <p className="text-[12px] text-[#94A3B8] mt-1.5">{subValue}</p>}
    </div>
  );
}

function SystemFlowDiagram() {
  const steps = [
    { label: "Request", desc: "You submit a procurement request", icon: ClipboardList, color: "#00B8A9" },
    { label: "Quotes", desc: "Suppliers respond with prices", icon: FileText, color: "#0A1A2F" },
    { label: "Approve", desc: "You pick the best quote", icon: CheckCircle2, color: "#00B8A9" },
    { label: "Pay", desc: "Deposit then balance payment", icon: CreditCard, color: "#0A1A2F" },
    { label: "Deliver", desc: "We handle sourcing & delivery", icon: Truck, color: "#00B8A9" },
  ];

  return (
    <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
      <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-5">
        How It Works
      </h2>
      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3">
        {steps.map((step, i) => (
          <div key={step.label} className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex flex-col items-center gap-2 flex-1 min-w-0">
              <div
                className="h-12 w-12 rounded-[12px] flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${step.color}14` }}
              >
                <step.icon className="h-5 w-5" style={{ color: step.color }} />
              </div>
              <p className="text-[13px] font-semibold text-[#0A1A2F] text-center">{step.label}</p>
              <p className="text-[11px] text-[#94A3B8] text-center leading-tight">{step.desc}</p>
            </div>
            {i < steps.length - 1 && (
              <div className="hidden lg:block w-6 h-px bg-[#E2E8F0] shrink-0" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

function DashboardSkeleton() {
  return (
    <div className="max-w-6xl space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <Skeleton className="h-5 w-80 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-[180px] rounded-[14px]" />
        ))}
      </div>
    </div>
  );
}
