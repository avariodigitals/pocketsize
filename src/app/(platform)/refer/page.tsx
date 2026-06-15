"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { EmptyState } from "@/components/layouts/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  UserPlus,
  Copy,
  CheckCircle2,
  Users,
  ShoppingBag,
  DollarSign,
  Clock,
  Filter,
  ChevronDown,
  Gift,
  TrendingUp,
  Link as LinkIcon,
} from "lucide-react";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

type ReferralStatus = "PENDING" | "SIGNED_UP" | "QUALIFIED" | "REWARDED" | "EXPIRED";

interface ReferredUser {
  id: string;
  name: string | null;
  email: string;
  joinedAt: string;
}

interface ReferralItem {
  id: string;
  code: string;
  status: ReferralStatus;
  rewardType: string | null;
  rewardAmount: number | null;
  qualifiedAt: string | null;
  createdAt: string;
  referred: ReferredUser | null;
}

interface ReferralStats {
  totalReferrals: number;
  totalSignups: number;
  qualifiedPurchases: number;
  rewardedCount: number;
  totalCommission: number;
  pendingRewards: number;
}

interface ReferralData {
  code: string;
  link: string;
  stats: ReferralStats;
  referrals: ReferralItem[];
}

const STATUS_CONFIG: Record<ReferralStatus, { label: string; color: string; bg: string }> = {
  PENDING: { label: "Link Shared", color: "#94A3B8", bg: "bg-[#F1F5F9]" },
  SIGNED_UP: { label: "Signed Up", color: "#2563EB", bg: "bg-[#EFF6FF]" },
  QUALIFIED: { label: "Purchase Made", color: "#F59E0B", bg: "bg-[#FFFBEB]" },
  REWARDED: { label: "Rewarded", color: "#059669", bg: "bg-[#ECFDF5]" },
  EXPIRED: { label: "Expired", color: "#EF4444", bg: "bg-[#FEF2F2]" },
};

export default function ReferPage() {
  const { user, role } = useAuth();
  const isAdmin = role === "OPS_MANAGER" || role === "OPS_ADMIN" || role === "SUPER_ADMIN";
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<"ALL" | ReferralStatus>("ALL");
  const [showFilter, setShowFilter] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const endpoint = isAdmin ? "/api/v1/referrals/all" : "/api/v1/referrals/me";
    fetch(endpoint)
      .then((r) => r.json())
      .then((res) => {
        if (res.data) setData(res.data);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [user?.id, isAdmin]);

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-6xl space-y-8">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-[14px]" />
          ))}
        </div>
        <Skeleton className="h-[200px] rounded-[14px]" />
      </div>
    );
  }

  if (!user?.id) {
    return (
      <EmptyState
        icon={UserPlus}
        title="Please sign in"
        description="Sign in to view your referral dashboard and share your link."
      />
    );
  }

  if (!data) {
    return (
      <EmptyState
        icon={UserPlus}
        title="Unable to load referrals"
        description="Something went wrong. Please try again later."
      />
    );
  }

  const filteredReferrals =
    filter === "ALL"
      ? data.referrals
      : data.referrals.filter((r) => r.status === filter);

  const hasSignups = data.stats.totalSignups > 0;

  return (
    <div className="max-w-6xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-[28px] font-bold text-[#0A1A2F] tracking-[-0.02em] leading-[1.15]">
          {isAdmin ? "Referrals" : "Refer & Earn"}
        </h1>
        <p className="mt-1.5 text-[15px] text-[#475569] leading-relaxed">
          {isAdmin ? "Platform-wide referral activity, signups, and commissions." : "Share your link. Earn rewards when friends sign up and complete their first order."}
        </p>
      </div>

      {/* Referral Link Card (customer only) */}
      {!isAdmin && (
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0A1A2F] mb-1">Your Referral Link</h2>
              <p className="text-[13px] text-[#475569]">
                Share this link with friends. You will earn a reward when they complete their first purchase.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-2 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                <LinkIcon className="h-4 w-4 text-[#94A3B8]" />
                <span className="text-[13px] font-mono text-[#0A1A2F]">{data.code}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 flex items-center gap-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 min-w-0">
              <LinkIcon className="h-4 w-4 text-[#94A3B8] shrink-0" />
              <span className="text-[13px] text-[#475569] truncate">{data.link}</span>
            </div>
            <button
              onClick={() => handleCopy(data.link)}
              className={cn(
                "inline-flex items-center justify-center gap-2 h-[44px] rounded-xl text-sm font-semibold px-5 transition-colors shrink-0",
                copied
                  ? "bg-[#ECFDF5] text-[#059669]"
                  : "bg-[#00B8A9] text-white hover:bg-[#00A599]"
              )}
            >
              {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied!" : "Copy Link"}
            </button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Referrals"
          value={String(data.stats.totalReferrals)}
          icon={Users}
          color="#00B8A9"
          subValue="Links shared"
        />
        <StatCard
          label="Successful Signups"
          value={String(data.stats.totalSignups)}
          icon={UserPlus}
          color="#0A1A2F"
          subValue="People who joined"
        />
        <StatCard
          label="Qualified Purchases"
          value={String(data.stats.qualifiedPurchases)}
          icon={ShoppingBag}
          color="#00B8A9"
          subValue="Completed orders"
        />
        <StatCard
          label="Total Commission"
          value={`$${data.stats.totalCommission.toLocaleString()}`}
          icon={DollarSign}
          color="#0A1A2F"
          subValue={`${data.stats.pendingRewards} pending`}
        />
      </div>

      {/* Signups Table */}
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0A1A2F] mb-1">{isAdmin ? "All Signups" : "Your Signups"}</h2>
            <p className="text-[13px] text-[#475569]">
              {isAdmin ? "Track all referral signups across the platform." : "Track everyone who signed up using your link."}
            </p>
          </div>

          {/* Filter */}
          <div className="relative">
            <button
              onClick={() => setShowFilter(!showFilter)}
              className="inline-flex items-center gap-2 h-[40px] rounded-xl border border-[#E2E8F0] text-[13px] font-medium px-3 hover:bg-[#F8FAFC] transition-colors"
            >
              <Filter className="h-4 w-4 text-[#94A3B8]" />
              {filter === "ALL" ? "All Signups" : STATUS_CONFIG[filter].label}
              <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
            </button>
            {showFilter && (
              <div className="absolute right-0 top-full mt-2 z-10 rounded-xl bg-white border border-[#E2E8F0] shadow-lg py-1 min-w-[180px]">
                {(["ALL", "PENDING", "SIGNED_UP", "QUALIFIED", "REWARDED", "EXPIRED"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setFilter(f);
                      setShowFilter(false);
                    }}
                    className={cn(
                      "w-full text-left px-4 py-2 text-[13px] hover:bg-[#F8FAFC] transition-colors",
                      filter === f ? "font-semibold text-[#0A1A2F]" : "text-[#475569]"
                    )}
                  >
                    {f === "ALL" ? "All Signups" : STATUS_CONFIG[f as ReferralStatus].label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {!hasSignups ? (
          <div className="text-center py-10">
            <div className="h-12 w-12 rounded-full bg-[#F1F5F9] flex items-center justify-center mx-auto mb-3">
              <Users className="h-5 w-5 text-[#94A3B8]" />
            </div>
            <p className="text-sm font-medium text-[#0A1A2F] mb-1">No signups yet</p>
            <p className="text-[13px] text-[#475569]">
              {isAdmin ? "No referral signups have been recorded yet." : "Share your link to start earning rewards."}
            </p>
          </div>
        ) : filteredReferrals.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-[13px] text-[#475569]">No signups match this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E2E8F0]">
                  {isAdmin && (
                    <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">
                      Referrer
                    </th>
                  )}
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">
                    Name
                  </th>
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">
                    Status
                  </th>
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">
                    Joined
                  </th>
                  <th className="text-left text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3 pr-4">
                    Qualified
                  </th>
                  <th className="text-right text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] py-3">
                    Commission
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredReferrals
                  .filter((r) => r.referred !== null)
                  .map((r) => {
                    const cfg = STATUS_CONFIG[r.status];
                    return (
                      <tr key={r.id} className="border-b border-[#F1F5F9] last:border-0">
                        {isAdmin && (
                          <td className="py-3 pr-4">
                            <p className="text-[13px] font-semibold text-[#0A1A2F]">
                              {(r as any).referrer?.name || "Unknown"}
                            </p>
                            <p className="text-[12px] text-[#94A3B8]">{(r as any).referrer?.email}</p>
                          </td>
                        )}
                        <td className="py-3 pr-4">
                          <p className="text-[13px] font-semibold text-[#0A1A2F]">
                            {r.referred?.name || "Anonymous"}
                          </p>
                          <p className="text-[12px] text-[#94A3B8]">{r.referred?.email}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
                              cfg.bg
                            )}
                            style={{ color: cfg.color }}
                          >
                            {cfg.label}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-[13px] text-[#475569]">
                          {r.referred?.joinedAt ? formatDate(new Date(r.referred.joinedAt)) : "—"}
                        </td>
                        <td className="py-3 pr-4 text-[13px] text-[#475569]">
                          {r.qualifiedAt ? formatDate(new Date(r.qualifiedAt)) : "—"}
                        </td>
                        <td className="py-3 text-right">
                          {r.rewardAmount ? (
                            <span className="text-[13px] font-semibold text-[#059669]">
                              +${r.rewardAmount.toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-[13px] text-[#94A3B8]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* How It Works (customer only) */}
      {!isAdmin && (
        <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-6 shadow-sm">
          <h2 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em] mb-5">
            How It Works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <StepCard
              step={1}
              title="Share Your Link"
              description="Copy your unique referral link and share it with friends and colleagues."
              icon={LinkIcon}
            />
            <StepCard
              step={2}
              title="They Sign Up"
              description="When someone registers using your link, they appear in your signups list."
              icon={UserPlus}
            />
            <StepCard
              step={3}
              title="Earn Rewards"
              description="You earn a commission when they complete their first paid order."
              icon={Gift}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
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
  subValue: string;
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
      <p className="text-[12px] text-[#94A3B8] mt-1.5">{subValue}</p>
    </div>
  );
}

function StepCard({
  step,
  title,
  description,
  icon: Icon,
}: {
  step: number;
  title: string;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="h-10 w-10 rounded-full bg-[#00B8A9] text-white flex items-center justify-center text-[14px] font-bold shrink-0">
        {step}
      </div>
      <div>
        <p className="text-[15px] font-semibold text-[#0A1A2F] mb-1">{title}</p>
        <p className="text-[13px] text-[#475569] leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
