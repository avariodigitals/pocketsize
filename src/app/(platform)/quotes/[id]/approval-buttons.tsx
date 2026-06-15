"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function ApprovalButtons({ quoteId }: { quoteId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function handleDecision(decision: "APPROVED" | "REJECTED") {
    setLoading(decision);
    try {
      const res = await fetch("/api/v1/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quoteId, decision }),
      });
      if (!res.ok) throw new Error("Failed");
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex gap-4">
      <Button onClick={() => handleDecision("APPROVED")} disabled={loading !== null}>
        {loading === "APPROVED" ? "Approving..." : "Approve"}
      </Button>
      <Button variant="destructive" onClick={() => handleDecision("REJECTED")} disabled={loading !== null}>
        {loading === "REJECTED" ? "Rejecting..." : "Reject"}
      </Button>
    </div>
  );
}
