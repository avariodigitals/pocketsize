"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { SettingDisplayConfig } from "@/lib/settings-display-config";
import { SettingCard } from "./setting-card";
import { EditSettingModal } from "./edit-setting-modal";
import { AlertTriangle, ChevronDown } from "lucide-react";

interface CategorySettingsClientProps {
  groupedSettings: Record<string, SettingDisplayConfig[]>;
  initialValues: Record<string, string | number | boolean>;
  userRole: string;
}

export function CategorySettingsClient({ groupedSettings, initialValues, userRole }: CategorySettingsClientProps) {
  const [values, setValues] = useState(initialValues);
  const [editingConfig, setEditingConfig] = useState<SettingDisplayConfig | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    Object.keys(groupedSettings).forEach((g) => { initial[g] = true; });
    return initial;
  });

  async function handleSave(key: string, value: unknown, reason: string) {
    const res = await fetch(`/api/v1/settings/${encodeURIComponent(key)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value, reason }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || "Failed to save");
    }

    setValues((prev) => ({
      ...prev,
      [key]: value as string | number | boolean,
    }));
  }

  const hasWarnings = Object.values(groupedSettings).flat().some((s) => s.impactWarnings.length > 0);

  function toggleGroup(name: string) {
    setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  }

  return (
    <>
      {hasWarnings && (
        <div className="mb-8 rounded-[14px] bg-[#FFFBEB] border border-[#FEF3C7] border-l-4 border-l-[#F59E0B] px-5 py-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-[#F59E0B] mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[#92400E]">These settings affect future quotes</p>
            <p className="text-sm text-[#B45309] leading-relaxed mt-0.5">
              Existing quotes and orders stay as they are.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {Object.entries(groupedSettings).map(([groupName, items]) => {
          const isOpen = openGroups[groupName] ?? true;
          return (
            <div key={groupName} className="rounded-[14px] border border-[#E2E8F0] bg-white overflow-hidden shadow-sm">
              <button
                onClick={() => toggleGroup(groupName)}
                className="flex items-center justify-between w-full text-left px-6 py-4 hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-[#0A1A2F]">{groupName}</span>
                </div>
                <ChevronDown className={cn("h-4 w-4 text-[#94A3B8] transition-transform duration-200", isOpen ? "rotate-180" : "")} />
              </button>

              {isOpen && (
                <div className="px-6 pb-6">
                  <div className="border-t border-[#F1F5F9] pt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {items.map((itemConfig) => (
                      <SettingCard
                        key={itemConfig.key}
                        config={itemConfig}
                        value={values[itemConfig.key] ?? ""}
                        userRole={userRole}
                        onEdit={() => {
                          setEditingConfig(itemConfig);
                          setIsModalOpen(true);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editingConfig && (
        <EditSettingModal
          config={editingConfig}
          currentValue={values[editingConfig.key] ?? ""}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingConfig(null);
          }}
          onSave={async (value, reason) => {
            await handleSave(editingConfig.key, value, reason);
          }}
        />
      )}
    </>
  );
}
