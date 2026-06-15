import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { SettingsShell } from "@/components/settings/settings-shell";
import { SettingsSidebar } from "@/components/settings/settings-sidebar";
import { CategorySettingsClient } from "@/components/settings/category-settings-client";
import { AuditHistory } from "@/components/settings/audit-history";
import {
  CATEGORY_CONFIG,
  getCategorySettings,
  getSettingDisplayConfig,
  formatSettingValue,
  canViewSetting,
} from "@/lib/settings-display-config";
import type { SettingCategory } from "@/lib/settings-display-config";
import { notFound } from "next/navigation";

interface CategoryPageProps {
  params: { category: string };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const session = await auth();
  const role = session?.user?.role;

  if (!role) return <div>Unauthorized</div>;

  const isOps = role === "OPS_ADMIN" || role === "OPS_MANAGER" || role === "SUPER_ADMIN";
  if (!isOps) return <div>Unauthorized</div>;

  const category = params.category as SettingCategory;
  const config = CATEGORY_CONFIG[category];

  if (!config) {
    notFound();
  }

  const settingConfigs = getCategorySettings(category);

  // Fetch actual values from DB + defaults
  const dbSettings = await prisma.setting.findMany({
    where: { scope: "GLOBAL" },
    orderBy: { key: "asc" },
  });

  const settingsMap = new Map<string, string>(dbSettings.map((s: { key: string; value: string }) => [s.key, s.value]));

  // Group settings by their group
  const grouped: Record<string, typeof settingConfigs> = {};
  for (const sc of settingConfigs) {
    if (!canViewSetting(sc.key, role)) continue;
    if (!grouped[sc.group]) grouped[sc.group] = [];
    grouped[sc.group].push(sc);
  }

  // Fetch audit entries for settings in this category
  const auditEntries = await prisma.setting.findMany({
    where: {
      scope: "GLOBAL",
      key: { in: settingConfigs.map((s) => s.key) },
      updatedBy: { not: "SYSTEM" },
    },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  const auditHistory = auditEntries.map((entry: { id: string; key: string; value: string; updatedAt: Date; updatedBy: string | null }) => {
    const displayConfig = getSettingDisplayConfig(entry.key);
    return {
      id: entry.id,
      createdAt: entry.updatedAt.toISOString(),
      updatedBy: entry.updatedBy || "Unknown",
      key: entry.key,
      displayName: displayConfig?.displayName || entry.key,
      oldValue: "Previous",
      newValue: formatSettingValue(entry.value, displayConfig?.format || "string"),
      reason: "",
    };
  });

  // Build initial values map
  const initialValues: Record<string, string | number | boolean> = {};
  for (const sc of settingConfigs) {
    if (!canViewSetting(sc.key, role)) continue;
    const rawValue = settingsMap.get(sc.key) ?? "";
    initialValues[sc.key] =
      sc.format === "boolean"
        ? rawValue === "true"
        : sc.format === "number" || sc.format === "percent" || sc.format === "currency" || sc.format === "multiplier" || sc.format === "hours" || sc.format === "days"
        ? parseFloat(rawValue) || 0
        : rawValue;
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">
      <SettingsSidebar />

      <div className="flex-1 min-w-0">
        <SettingsShell
          title={config.title}
          description={config.description}
          backHref="/settings"
          iconName={config.iconName}
          color={config.color}
        >
          {category === "system" && (
            <div className="mb-8 rounded-[14px] border border-[#E2E8F0] bg-white p-6 flex items-center gap-5 shadow-sm">
              <div className="h-14 w-14 rounded-2xl bg-[#0A1A2F] flex items-center justify-center shrink-0">
                <span className="text-white font-bold text-xl tracking-tight">PS</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#0A1A2F]">Platform Identity</p>
                <p className="text-sm text-[#475569] mt-0.5">
                  {(settingsMap.get("platform.name") as string) || "Pocket Size"} — {(settingsMap.get("platform.support_email") as string) || "support@pocketsize.app"}
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <span className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
                  (settingsMap.get("platform.maintenance_mode") as string) === "true"
                    ? "bg-[#FFFBEB] text-[#B45309] border border-[#FEF3C7]"
                    : "bg-[#ECFDF5] text-[#059669] border border-[#D1FAE5]"
                )}>
                  {(settingsMap.get("platform.maintenance_mode") as string) === "true" ? "Maintenance" : "Live"}
                </span>
              </div>
            </div>
          )}

          <CategorySettingsClient
            groupedSettings={grouped}
            initialValues={initialValues}
            userRole={role}
          />

          <AuditHistory entries={auditHistory} />
        </SettingsShell>
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return Object.keys(CATEGORY_CONFIG).map((category) => ({
    category,
  }));
}
