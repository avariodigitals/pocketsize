"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function OverrideButton({ quoteId }: { quoteId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState("");
  const [showForm, setShowForm] = useState(false);

  async function handleOverride() {
    if (reason.trim().length < 10) {
      alert("Reason must be at least 10 characters");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/quotes/${quoteId}/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      if (!res.ok) throw new Error("Failed to approve override");
      router.refresh();
      setShowForm(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  if (!showForm) {
    return (
      <Button variant="destructive" onClick={() => setShowForm(true)}>
        Approve Override
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      <textarea
        className="w-full rounded-md border px-3 py-2 text-sm"
        rows={3}
        placeholder="Enter override rationale (min 10 chars)..."
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="flex gap-2">
        <Button variant="default" onClick={handleOverride} disabled={loading}>
          {loading ? "Submitting..." : "Submit Override"}
        </Button>
        <Button variant="outline" onClick={() => setShowForm(false)} disabled={loading}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
