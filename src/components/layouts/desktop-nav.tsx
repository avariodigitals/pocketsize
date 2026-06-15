"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  Home,
  ClipboardList,
  FileText,
  CreditCard,
  AlertCircle,
  Truck,
  History,
  Package,
  CheckCircle,
  BarChart3,
  Settings,
  Shield,
  Users,
  LogOut,
  LayoutDashboard,
  Megaphone,
  ShoppingBag,
  Gift,
  HeadphonesIcon,
  UserPlus,
  BookOpen,
} from "lucide-react";
import { signOut } from "next-auth/react";
import type { UserRole } from "@/config/roles";
import { LogoMark, Wordmark } from "@/components/branding/logo";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: number;
}

interface NavGroup {
  title?: string;
  items: NavItem[];
}

const NAV_GROUPS: Record<UserRole, NavGroup[]> = {
  CUSTOMER: [
    {
      items: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "My Requests", href: "/requests", icon: ClipboardList },
        { label: "My Quotes", href: "/quotes", icon: FileText },
        { label: "Orders", href: "/orders", icon: ShoppingBag },
        { label: "Payments", href: "/payments", icon: CreditCard },
        { label: "Credits & Rewards", href: "/credits", icon: Gift },
        { label: "Refer & Earn", href: "/refer", icon: UserPlus },
        { label: "Complaints", href: "/complaints", icon: AlertCircle },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Profile", href: "/profile", icon: Users },
      ],
    },
  ],
  SUPPLIER: [
    {
      items: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Open Requests", href: "/requests", icon: Megaphone },
        { label: "My Quotes", href: "/quotes", icon: FileText },
        { label: "My Orders", href: "/orders", icon: Package },
        { label: "Complaints", href: "/complaints", icon: AlertCircle },
      ],
    },
  ],
  DISPATCH: [
    {
      items: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Active Deliveries", href: "/dispatch", icon: Truck },
        { label: "Delivery History", href: "/history", icon: History },
        { label: "Complaints", href: "/complaints", icon: AlertCircle },
      ],
    },
  ],
  OPS_MANAGER: [
    {
      title: "Operations Hub",
      items: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Review Requests", href: "/requests", icon: ClipboardList },
        { label: "Pending Approvals", href: "/approvals", icon: CheckCircle },
        { label: "All Quotes", href: "/quotes", icon: FileText },
        { label: "All Orders", href: "/orders", icon: ShoppingBag },
        { label: "All Deliveries", href: "/dispatch", icon: Truck },
        { label: "Open Complaints", href: "/complaints", icon: AlertCircle },
        { label: "Reports", href: "/reports", icon: BarChart3 },
      ],
    },
    {
      title: "Financial",
      items: [
        { label: "Payments", href: "/payments", icon: CreditCard },
        { label: "Credits & Rewards", href: "/credits", icon: Gift },
        { label: "Internal Ledger", href: "/ledger", icon: BookOpen },
        { label: "Referrals", href: "/refer", icon: UserPlus },
      ],
    },
    {
      title: "Team",
      items: [
        { label: "Users", href: "/users", icon: Users },
        { label: "Audit Logs", href: "/audit", icon: Shield },
      ],
    },
    {
      title: "Control Center",
      items: [
        { label: "Settings", href: "/settings", icon: Settings },
      ],
    },
  ],
  OPS_ADMIN: [
    {
      title: "Admin Hub",
      items: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Review Requests", href: "/requests", icon: ClipboardList },
        { label: "Pending Approvals", href: "/approvals", icon: CheckCircle },
        { label: "All Quotes", href: "/quotes", icon: FileText },
        { label: "All Orders", href: "/orders", icon: ShoppingBag },
        { label: "All Deliveries", href: "/dispatch", icon: Truck },
        { label: "Open Complaints", href: "/complaints", icon: AlertCircle },
        { label: "Reports", href: "/reports", icon: BarChart3 },
      ],
    },
    {
      title: "Financial",
      items: [
        { label: "Payments", href: "/payments", icon: CreditCard },
        { label: "Credits & Rewards", href: "/credits", icon: Gift },
        { label: "Internal Ledger", href: "/ledger", icon: BookOpen },
        { label: "Referrals", href: "/refer", icon: UserPlus },
      ],
    },
    {
      title: "Control Center",
      items: [
        { label: "Settings", href: "/settings", icon: Settings },
        { label: "Users", href: "/users", icon: Users },
        { label: "Audit Logs", href: "/audit", icon: Shield },
      ],
    },
  ],
  SUPER_ADMIN: [
    {
      title: "Admin Hub",
      items: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Review Requests", href: "/requests", icon: ClipboardList },
        { label: "Pending Approvals", href: "/approvals", icon: CheckCircle },
        { label: "All Quotes", href: "/quotes", icon: FileText },
        { label: "All Orders", href: "/orders", icon: ShoppingBag },
        { label: "All Deliveries", href: "/dispatch", icon: Truck },
        { label: "Open Complaints", href: "/complaints", icon: AlertCircle },
        { label: "Reports", href: "/reports", icon: BarChart3 },
      ],
    },
    {
      title: "Financial",
      items: [
        { label: "Payments", href: "/payments", icon: CreditCard },
        { label: "Credits & Rewards", href: "/credits", icon: Gift },
        { label: "Internal Ledger", href: "/ledger", icon: BookOpen },
        { label: "Referrals", href: "/refer", icon: UserPlus },
      ],
    },
    {
      title: "Control Center",
      items: [
        { label: "Settings", href: "/settings", icon: Settings },
        { label: "Users", href: "/users", icon: Users },
        { label: "Audit Logs", href: "/audit", icon: Shield },
      ],
    },
  ],
};

function NavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  return (
    <Link
      href={item.href as "/dashboard"}
      className={cn(
        "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200",
        isActive
          ? "bg-[#0A1A2F] text-white shadow-sm"
          : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0A1A2F]"
      )}
    >
      <item.icon className={cn("h-[18px] w-[18px] shrink-0", isActive ? "text-white" : "text-[#94A3B8]")} />
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge && item.badge > 0 ? (
        <span className="inline-flex items-center rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-semibold text-[#475569]">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

export function DesktopNav() {
  const { role, user } = useAuth();
  const pathname = usePathname();

  if (!role) return null;

  const groups = NAV_GROUPS[role] ?? [];

  return (
    <aside className="w-[260px] bg-white min-h-screen flex flex-col border-r border-[#E2E8F0]">
      {/* Brand */}
      <div className="px-6 pt-8 pb-6">
        <Wordmark logoSize={36} />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 overflow-y-auto">
        {groups.map((group, gi) => (
          <div key={group.title || `group-${gi}`} className={cn(gi > 0 && "mt-6")}>
            {group.title && (
              <h2 className="px-4 pb-2 text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.04em]">
                {group.title}
              </h2>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return <NavLink key={item.href} item={item} isActive={isActive} />;
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile */}
      <div className="p-4 border-t border-[#E2E8F0]">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="h-10 w-10 rounded-full bg-[#0A1A2F] flex items-center justify-center text-white text-sm font-semibold shrink-0">
            {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0A1A2F] truncate">{user?.name || user?.email || "User"}</p>
            <p className="text-xs text-[#94A3B8] capitalize truncate">{role.replace("_", " ").toLowerCase()}</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0A1A2F] w-full transition-colors"
        >
          <LogOut className="h-[18px] w-[18px] text-[#94A3B8]" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
