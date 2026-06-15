"use client";

import { cn } from "@/lib/utils";
import type { SettingDisplayConfig } from "@/lib/settings-display-config";
import { formatSettingValue } from "@/lib/settings-display-config";
import { resolveIcon } from "./icon-resolver";

interface SettingCardProps {
  config: SettingDisplayConfig;
  value: string | number | boolean;
  userRole: string;
  onEdit?: () => void;
}

export function SettingCard({ config, value, userRole, onEdit }: SettingCardProps) {
  const canEdit = config.editableBy.includes(userRole as any);
  const hasWarnings = config.impactWarnings.length > 0;
  const formattedValue = formatSettingValue(value, config.format);
  const Icon = config.iconName ? resolveIcon(config.iconName) : null;

  const valueColor =
    config.format === "boolean"
      ? value === true ? "#059669" : "#dc2626"
      : config.format === "currency"
      ? "#0d9488"
      : config.format === "percent"
      ? "#2563eb"
      : "#1c1917";

  return (
    <div className={cn(
      "rounded-[14px] border bg-white p-5 shadow-sm hover:shadow-md transition-shadow duration-200",
      hasWarnings ? "border-l-4 border-l-[#F59E0B] border-[#E2E8F0]" : "border-[#E2E8F0]"
    )}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            {Icon && <Icon className="h-4 w-4 text-[#94A3B8]" />}
            <h4 className="text-sm font-semibold text-[#0A1A2F]">{config.displayName}</h4>
            {!canEdit && (
              <span className="inline-flex items-center rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                View only
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
            {config.description}
          </p>
          <div className="mt-3">
            <span className="text-[20px] font-bold tracking-tight" style={{ color: valueColor }}>
              {formattedValue}
            </span>
          </div>
        </div>
        {canEdit && onEdit ? (
          <button
            onClick={onEdit}
            className="shrink-0 text-[13px] font-medium text-[#00B8A9] hover:text-[#0A1A2F] transition-colors py-1"
          >
            Edit
          </button>
        ) : (
          <span className="shrink-0 text-[13px] text-[#94A3B8] font-medium py-1">Locked</span>
        )}
      </div>
      {hasWarnings && (
        <div className="mt-4 rounded-[10px] bg-[#FFFBEB] border border-[#FEF3C7] px-4 py-3">
          <div className="space-y-1">
            {config.impactWarnings.map((w, i) => (
              <p key={i} className="text-[13px] text-[#B45309] leading-snug">
                {w}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
