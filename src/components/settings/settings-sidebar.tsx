"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { CATEGORY_CONFIG } from "@/lib/settings-display-config";
import { resolveIcon } from "./icon-resolver";

export function SettingsSidebar() {
  const pathname = usePathname();
  const categories = Object.values(CATEGORY_CONFIG);

  return (
    <aside className="hidden lg:flex w-[260px] flex-col shrink-0">
      <div className="sticky top-6">
        <h2 className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-widest mb-4 px-1">
          Categories
        </h2>
        <nav className="space-y-0.5">
          {categories.map((cat) => {
            const isActive = pathname === `/settings/${cat.id}`;
            const Icon = resolveIcon(cat.iconName);

            return (
              <Link
                key={cat.id}
                href={`/settings/${cat.id}`}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-all duration-150",
                  isActive
                    ? "bg-white shadow-sm border border-[#E2E8F0] text-[#0A1A2F] font-semibold"
                    : "text-[#64748B] hover:text-[#0A1A2F] hover:bg-white/60"
                )}
              >
                <div
                  className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${cat.color}14` }}
                >
                  <Icon className="h-4 w-4" style={{ color: cat.color }} />
                </div>
                <span className="flex-1 truncate">{cat.title}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
