"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Clock, User } from "lucide-react";

interface AuditEntry {
  id: string;
  createdAt: string;
  updatedBy: string;
  key: string;
  displayName: string;
  oldValue: string;
  newValue: string;
  reason: string;
}

interface AuditHistoryProps {
  entries: AuditEntry[];
}

export function AuditHistory({ entries }: AuditHistoryProps) {
  const [open, setOpen] = useState(false);

  if (entries.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white px-6 py-8 text-center">
        <Clock className="mx-auto h-5 w-5 text-[#94A3B8] mb-2" />
        <p className="text-sm text-[#475569]">No changes recorded yet</p>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center text-sm font-medium text-[#475569] hover:text-[#0A1A2F] transition-colors"
      >
        {open ? <ChevronUp className="mr-1.5 h-4 w-4" /> : <ChevronDown className="mr-1.5 h-4 w-4" />}
        Change History
        <span className="ml-2 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
          {entries.length}
        </span>
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          {entries.map((entry) => (
            <div key={entry.id} className="pb-4 border-b border-[#E2E8F0] last:border-0 last:pb-0">
              <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5">
                <div className="flex items-center gap-2 text-xs text-[#94A3B8] shrink-0 sm:w-28">
                  <Clock className="h-3 w-3" />
                  {new Date(entry.createdAt).toLocaleDateString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                  })}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span className="font-medium text-[#475569]">{entry.updatedBy}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#475569]">{entry.displayName}</p>
                  <div className="mt-2 flex items-center gap-2 text-sm">
                    <span className="text-[#94A3B8] line-through">{entry.oldValue}</span>
                    <span className="text-[#94A3B8]">→</span>
                    <span className="font-semibold text-[#0A1A2F]">{entry.newValue}</span>
                  </div>
                  {entry.reason && (
                    <p className="mt-1.5 text-xs text-[#94A3B8] italic">{entry.reason}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
