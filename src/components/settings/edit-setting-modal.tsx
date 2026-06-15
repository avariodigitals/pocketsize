"use client";

import { useState } from "react";
import type { SettingDisplayConfig } from "@/lib/settings-display-config";
import { formatSettingValue } from "@/lib/settings-display-config";
import { resolveIcon } from "./icon-resolver";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertTriangle, Loader2 } from "lucide-react";

interface EditSettingModalProps {
  config: SettingDisplayConfig;
  currentValue: string | number | boolean;
  isOpen: boolean;
  onClose: () => void;
  onSave: (value: unknown, reason: string) => Promise<void>;
}

export function EditSettingModal({ config, currentValue, isOpen, onClose, onSave }: EditSettingModalProps) {
  const [value, setValue] = useState<string>(String(currentValue));
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const formattedCurrent = formatSettingValue(currentValue, config.format);
  const Icon = config.iconName ? resolveIcon(config.iconName) : null;

  const isBoolean = config.format === "boolean";
  const isNumber = config.format === "number" || config.format === "percent" || config.format === "currency" || config.format === "multiplier" || config.format === "hours" || config.format === "days";

  const isValid = !isBoolean && isNumber ? !isNaN(Number(value)) && value.trim() !== "" : value.trim() !== "";
  const reasonValid = reason.length >= 10;
  const parsedValue = isBoolean ? value === "true" : isNumber ? Number(value) : value;

  async function handleSave() {
    if (!isValid || !reasonValid) return;
    setLoading(true);
    setError("");
    try {
      await onSave(parsedValue, reason);
      setReason("");
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to save");
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    if (!loading) { setError(""); onClose(); }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border-[#E2E8F0] p-0">
        <div className="p-6 pb-0">
          <DialogHeader className="text-left gap-3">
            <div className="flex items-center gap-3">
              {Icon && (
                <div className="rounded-xl p-2.5 bg-[#F1F5F9]">
                  <Icon className="h-5 w-5 text-[#475569]" />
                </div>
              )}
              <div>
                <DialogTitle className="text-lg font-semibold text-[#0A1A2F]">{config.displayName}</DialogTitle>
                <DialogDescription className="text-sm text-[#475569] mt-0.5">{config.description}</DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <Label className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider">Current Value</Label>
            <p className="mt-1.5 text-xl font-bold text-[#0A1A2F]">{formattedCurrent}</p>
          </div>

          <div>
            <Label htmlFor="new-value" className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider">
              New Value
            </Label>
            <div className="mt-2 flex items-center gap-2">
              {isBoolean ? (
                <select
                  id="new-value"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm text-[#0A1A2F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8A9]"
                >
                  <option value="true">Enabled</option>
                  <option value="false">Disabled</option>
                </select>
              ) : (
                <Input
                  id="new-value"
                  type={isNumber ? "number" : "text"}
                  step={config.format === "percent" || config.format === "currency" ? "0.01" : "1"}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="Enter new value"
                  className="flex-1 h-11 rounded-xl border-[#E2E8F0] text-[#0A1A2F] focus-visible:ring-[#00B8A9]"
                />
              )}
              {config.format === "percent" && <span className="text-sm text-[#475569] shrink-0">%</span>}
              {config.format === "currency" && <span className="text-sm text-[#475569] shrink-0">$</span>}
              {config.format === "hours" && <span className="text-sm text-[#475569] shrink-0">hours</span>}
              {config.format === "days" && <span className="text-sm text-[#475569] shrink-0">days</span>}
              {config.format === "multiplier" && <span className="text-sm text-[#475569] shrink-0">x</span>}
            </div>
          </div>

          {config.impactWarnings.length > 0 && (
            <div className="rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] p-4">
              <p className="text-xs font-semibold text-[#475569] mb-2">Impact</p>
              <ul className="space-y-1.5">
                {config.impactWarnings.map((w, i) => (
                  <li key={i} className="text-xs text-[#475569] leading-relaxed flex items-start gap-2">
                    <span className="mt-1 h-1 w-1 rounded-full bg-[#00B8A9] shrink-0" />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <Label htmlFor="reason" className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider">
              Why are you changing this? <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Help your team understand this change..."
              className="mt-2 min-h-[80px] rounded-xl border-[#E2E8F0] text-[#0A1A2F] focus-visible:ring-[#00B8A9] resize-none"
            />
            <p className="mt-1.5 text-xs text-[#94A3B8]">
              {reason.length} / 10 characters minimum
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 p-6 pt-0 sm:gap-3">
          <Button variant="outline" onClick={handleClose} disabled={loading} className="rounded-xl border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]">
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!isValid || !reasonValid || loading} className="rounded-xl bg-[#0A1A2F] text-white hover:bg-[#0A1A2F]/90">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
