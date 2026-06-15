"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function WithdrawButton({ quoteId }: { quoteId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleWithdraw() {
    if (!confirm("Withdraw this quote? It will no longer be considered.")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/quotes/${quoteId}/withdraw`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to withdraw");
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="secondary" onClick={handleWithdraw} disabled={loading}>
      {loading ? "Withdrawing..." : "Withdraw Quote"}
    </Button>
  );
}
