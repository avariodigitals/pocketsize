"use client";

import { useAuth } from "@/hooks/use-auth";
import { Bell, Search } from "lucide-react";

export function TopBar() {
  const { user } = useAuth();

  return (
    <header className="h-16 flex items-center justify-between px-8 border-b border-[#E2E8F0] bg-white sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <Search className="h-4 w-4 text-[#94A3B8]" />
        <span className="text-sm text-[#94A3B8]">
          Search...
        </span>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative p-2 rounded-xl hover:bg-[#F8FAFC] transition-colors">
          <Bell className="h-5 w-5 text-[#94A3B8]" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#EF4444]" />
        </button>
        <div className="flex items-center gap-3 pl-4 border-l border-[#E2E8F0]">
          <div className="h-9 w-9 rounded-full bg-[#0A1A2F] flex items-center justify-center text-white text-sm font-semibold">
            {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-[#0A1A2F]">{user?.name || user?.email || "User"}</p>
            <p className="text-xs text-[#94A3B8] capitalize">
              {user?.role?.replace("_", " ").toLowerCase()}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
