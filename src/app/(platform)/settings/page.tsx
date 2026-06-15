import { auth } from "@/lib/auth";
import { EmptyState } from "@/components/layouts/empty-state";
import { Settings as SettingsIcon } from "lucide-react";
import { CategoryCard } from "@/components/settings/category-card";
import {
  CATEGORY_CONFIG,
  getCategoryCount,
} from "@/lib/settings-display-config";

export default async function SettingsPage() {
  const session = await auth();
  const role = session?.user?.role;

  if (!role) return <div>Unauthorized</div>;

  const isOps = role === "OPS_ADMIN" || role === "OPS_MANAGER" || role === "SUPER_ADMIN";
  if (!isOps) return <div>Unauthorized</div>;

  const categories = Object.values(CATEGORY_CONFIG).filter((cat) => {
    const count = getCategoryCount(cat.id);
    return count > 0;
  });

  return (
    <div className="max-w-6xl">
      {/* Branded Hero */}
      <div className="mb-8 rounded-[14px] border border-[#E2E8F0] bg-white p-6 sm:p-8 flex items-center gap-5 shadow-sm">
        <div className="h-14 w-14 rounded-2xl bg-[#0A1A2F] flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-xl tracking-tight">PS</span>
        </div>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0A1A2F]">Control Center</h1>
          <p className="mt-0.5 text-[#475569] text-sm sm:text-base leading-relaxed">
            Configure how Pocket Size works for your team.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-8">
        <div className="relative">
          <SettingsIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#94A3B8]" />
          <input
            type="text"
            placeholder="Search settings..."
            className="w-full h-[48px] pl-12 pr-4 rounded-xl border border-[#E2E8F0] bg-white text-[15px] text-[#0A1A2F] placeholder:text-[#94A3B8] outline-none focus:border-[#00B8A9] focus:ring-1 focus:ring-[#00B8A9] transition-all"
          />
        </div>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={SettingsIcon}
          title="No settings configured"
          description="System settings will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <CategoryCard
              key={cat.id}
              iconName={cat.iconName}
              title={cat.title}
              description={cat.description}
              href={`/settings/${cat.id}`}
              color={cat.color}
            />
          ))}
        </div>
      )}
    </div>
  );
}
