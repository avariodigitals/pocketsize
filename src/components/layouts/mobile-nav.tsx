"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { signOut } from "next-auth/react";
import {
  Home,
  ClipboardList,
  FileText,
  CreditCard,
  Truck,
  History,
  Package,
  CheckCircle,
  BarChart3,
  LayoutDashboard,
  Megaphone,
  MoreHorizontal,
  ShoppingBag,
  Gift,
  UserPlus,
  LogOut,
  Settings,
  Users,
  Shield,
  AlertCircle,
  DollarSign,
  BookOpen,
  X,
} from "lucide-react";
import type { UserRole } from "@/config/roles";

interface MobileNavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

// Primary items shown on the bottom bar (max 4 + More)
const MOBILE_PRIMARY: Record<UserRole, MobileNavItem[]> = {
  CUSTOMER: [
    { label: "Home", href: "/dashboard", icon: LayoutDashboard },
    { label: "Requests", href: "/requests", icon: ClipboardList },
    { label: "Orders", href: "/orders", icon: ShoppingBag },
    { label: "Account", href: "/profile", icon: Home },
  ],
  SUPPLIER: [
    { label: "Home", href: "/dashboard", icon: LayoutDashboard },
    { label: "Requests", href: "/requests", icon: Megaphone },
    { label: "Quotes", href: "/quotes", icon: FileText },
    { label: "Account", href: "/dashboard", icon: Home },
  ],
  DISPATCH: [
    { label: "Home", href: "/dashboard", icon: LayoutDashboard },
    { label: "Active", href: "/dispatch", icon: Truck },
    { label: "History", href: "/history", icon: History },
    { label: "Account", href: "/dashboard", icon: Home },
  ],
  OPS_MANAGER: [
    { label: "Hub", href: "/dashboard", icon: LayoutDashboard },
    { label: "Requests", href: "/requests", icon: ClipboardList },
    { label: "Quotes", href: "/quotes", icon: FileText },
    { label: "Account", href: "/profile", icon: Home },
  ],
  OPS_ADMIN: [
    { label: "Hub", href: "/dashboard", icon: LayoutDashboard },
    { label: "Requests", href: "/requests", icon: ClipboardList },
    { label: "Quotes", href: "/quotes", icon: FileText },
    { label: "Account", href: "/profile", icon: Home },
  ],
  SUPER_ADMIN: [
    { label: "Hub", href: "/dashboard", icon: LayoutDashboard },
    { label: "Requests", href: "/requests", icon: ClipboardList },
    { label: "Quotes", href: "/quotes", icon: FileText },
    { label: "Account", href: "/profile", icon: Home },
  ],
};

// Items shown inside the More drawer
const MOBILE_MORE: Record<UserRole, MobileNavItem[]> = {
  CUSTOMER: [
    { label: "Payments", href: "/payments", icon: CreditCard },
    { label: "Credits", href: "/credits", icon: Gift },
    { label: "Refer & Earn", href: "/refer", icon: UserPlus },
    { label: "Complaints", href: "/complaints", icon: AlertCircle },
  ],
  SUPPLIER: [
    { label: "Orders", href: "/orders", icon: Package },
    { label: "Complaints", href: "/complaints", icon: AlertCircle },
  ],
  DISPATCH: [
    { label: "Complaints", href: "/complaints", icon: AlertCircle },
  ],
  OPS_MANAGER: [
    { label: "Approvals", href: "/approvals", icon: CheckCircle },
    { label: "Deliveries", href: "/dispatch", icon: Truck },
    { label: "Orders", href: "/orders", icon: ShoppingBag },
    { label: "Payments", href: "/payments", icon: CreditCard },
    { label: "Credits", href: "/credits", icon: Gift },
    { label: "Ledger", href: "/ledger", icon: BookOpen },
    { label: "Referrals", href: "/refer", icon: UserPlus },
    { label: "Complaints", href: "/complaints", icon: AlertCircle },
    { label: "Reports", href: "/reports", icon: BarChart3 },
    { label: "Users", href: "/users", icon: Users },
    { label: "Audit", href: "/audit", icon: Shield },
    { label: "Settings", href: "/settings", icon: Settings },
  ],
  OPS_ADMIN: [
    { label: "Approvals", href: "/approvals", icon: CheckCircle },
    { label: "Deliveries", href: "/dispatch", icon: Truck },
    { label: "Orders", href: "/orders", icon: ShoppingBag },
    { label: "Payments", href: "/payments", icon: CreditCard },
    { label: "Credits", href: "/credits", icon: Gift },
    { label: "Ledger", href: "/ledger", icon: BookOpen },
    { label: "Referrals", href: "/refer", icon: UserPlus },
    { label: "Complaints", href: "/complaints", icon: AlertCircle },
    { label: "Reports", href: "/reports", icon: BarChart3 },
    { label: "Users", href: "/users", icon: Users },
    { label: "Audit", href: "/audit", icon: Shield },
    { label: "Settings", href: "/settings", icon: Settings },
  ],
  SUPER_ADMIN: [
    { label: "Approvals", href: "/approvals", icon: CheckCircle },
    { label: "Deliveries", href: "/dispatch", icon: Truck },
    { label: "Orders", href: "/orders", icon: ShoppingBag },
    { label: "Payments", href: "/payments", icon: CreditCard },
    { label: "Credits", href: "/credits", icon: Gift },
    { label: "Ledger", href: "/ledger", icon: BookOpen },
    { label: "Referrals", href: "/refer", icon: UserPlus },
    { label: "Complaints", href: "/complaints", icon: AlertCircle },
    { label: "Reports", href: "/reports", icon: BarChart3 },
    { label: "Users", href: "/users", icon: Users },
    { label: "Audit", href: "/audit", icon: Shield },
    { label: "Settings", href: "/settings", icon: Settings },
  ],
};

export function MobileNav() {
  const { role } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (!role) return null;

  const primary = MOBILE_PRIMARY[role] ?? [];
  const more = MOBILE_MORE[role] ?? [];

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E2E8F0] z-50 safe-area-pb">
        <div className="flex justify-around items-center h-16">
          {primary.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.label}
                href={item.href as "/dashboard"}
                className={cn(
                  "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                  isActive ? "text-[#00B8A9]" : "text-[#94A3B8]"
                )}
              >
                <item.icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 1.5} />
                <span className="text-[11px] font-medium">{item.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
              open ? "text-[#00B8A9]" : "text-[#94A3B8]"
            )}
          >
            <MoreHorizontal className="h-5 w-5" strokeWidth={1.5} />
            <span className="text-[11px] font-medium">More</span>
          </button>
        </div>
      </nav>

      {/* More Drawer */}
      {open && (
        <>
          <div
            className="fixed inset-0 bg-black/40 z-[60]"
            onClick={() => setOpen(false)}
          />
          <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-[20px] z-[70] max-h-[75vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-5 pt-5 pb-3 border-b border-[#F1F5F9] flex items-center justify-between">
              <p className="text-[15px] font-semibold text-[#0A1A2F]">Menu</p>
              <button
                onClick={() => setOpen(false)}
                className="h-8 w-8 rounded-full bg-[#F1F5F9] flex items-center justify-center"
              >
                <X className="h-4 w-4 text-[#475569]" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-3 gap-2">
              {more.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.label}
                    href={item.href as "/dashboard"}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-xl p-3 transition-colors",
                      isActive ? "bg-[#0A1A2F] text-white" : "bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]"
                    )}
                  >
                    <item.icon className="h-5 w-5" strokeWidth={1.5} />
                    <span className="text-[11px] font-medium text-center leading-tight">{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="p-4 border-t border-[#F1F5F9]">
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex items-center gap-3 w-full rounded-xl px-4 py-3 text-sm font-medium text-[#EF4444] bg-[#FEF2F2] hover:bg-[#FEE2E2] transition-colors"
              >
                <LogOut className="h-[18px] w-[18px]" />
                Sign out
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
