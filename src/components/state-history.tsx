"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";

interface StateTransition {
  id: string;
  fromState: string;
  toState: string;
  trigger: string;
  actorType: string;
  actorRole: string | null;
  createdAt: string;
}

export function StateHistory({ entityType, entityId }: { entityType: string; entityId: string }) {
  const [transitions, setTransitions] = useState<StateTransition[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      try {
        const res = await fetch(`/api/v1/state-history?entityType=${entityType}&entityId=${entityId}`);
        if (res.ok) {
          const data = await res.json();
          setTransitions(data.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch state history:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchHistory();
  }, [entityType, entityId]);

  if (loading) return <div className="text-sm text-muted-foreground">Loading history...</div>;
  if (transitions.length === 0) return <div className="text-sm text-muted-foreground">No state transitions yet.</div>;

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">State History</h3>
      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="px-3 py-2 text-left">From</th>
              <th className="px-3 py-2 text-left">To</th>
              <th className="px-3 py-2 text-left">Trigger</th>
              <th className="px-3 py-2 text-left">Actor</th>
              <th className="px-3 py-2 text-left">Time</th>
            </tr>
          </thead>
          <tbody>
            {transitions.map((t: StateTransition) => (
              <tr key={t.id} className="border-t">
                <td className="px-3 py-2">{t.fromState.replace("_", " ")}</td>
                <td className="px-3 py-2 font-medium">{t.toState.replace("_", " ")}</td>
                <td className="px-3 py-2 text-muted-foreground">{t.trigger}</td>
                <td className="px-3 py-2 text-muted-foreground">{t.actorType}{t.actorRole ? ` (${t.actorRole})` : ""}</td>
                <td className="px-3 py-2 text-muted-foreground">{formatDate(new Date(t.createdAt))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
