"use client";

import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";

interface QuoteComparison {
  id: string;
  supplier: string;
  status: string;
  itemCount: number;
  supplierSubtotal: number;
  deliveryAllocation: number;
  riskBuffer: number;
  platformMargin: number;
  marginPercent: number;
  categoryMultiplier: number;
  customerTotal: number;
  netProfit: number | null;
  netMarginPercent: number | null;
  budgetVariancePercent: number | null;
  riskScore: number | null;
  approvalRequired: string | null;
  overrideReason: string | null;
  overriddenBy: string | null;
  validUntil: Date | string;
  createdAt: Date | string;
}

export function QuoteComparison({ requestId }: { requestId: string }) {
  const [data, setData] = useState<{ requestTitle: string; budgetTotal: number; currency: string; quotes: QuoteComparison[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchComparison() {
      try {
        const res = await fetch(`/api/v1/quotes/${requestId}/compare`);
        if (res.ok) {
          const json = await res.json();
          setData(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch comparison:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchComparison();
  }, [requestId]);

  if (loading) return <div className="text-sm text-muted-foreground">Loading comparison...</div>;
  if (!data || data.quotes.length === 0) return <div className="text-sm text-muted-foreground">No quotes yet.</div>;

  const lowestTotal = Math.min(...data.quotes.map((q) => q.customerTotal));

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium">Quote Comparison — {data.requestTitle}</h3>
      <div className="text-xs text-muted-foreground mb-2">Budget: {formatCurrency(data.budgetTotal)} {data.currency}</div>
      <div className="rounded-md border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="px-3 py-2 text-left">Supplier</th>
              <th className="px-3 py-2 text-right">Subtotal</th>
              <th className="px-3 py-2 text-right">Delivery</th>
              <th className="px-3 py-2 text-right">Risk</th>
              <th className="px-3 py-2 text-right">Margin</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-right">Net Profit</th>
              <th className="px-3 py-2 text-right">Net Margin</th>
              <th className="px-3 py-2 text-center">Risk</th>
              <th className="px-3 py-2 text-left">Approval</th>
            </tr>
          </thead>
          <tbody>
            {data.quotes.map((q) => {
              const isLowest = q.customerTotal === lowestTotal;
              const riskClass = q.riskScore && q.riskScore >= 6 ? "text-red-600 font-medium" : q.riskScore && q.riskScore >= 4 ? "text-amber-600" : "text-green-600";
              return (
                <tr key={q.id} className={`border-t ${isLowest ? "bg-green-50" : ""}`}>
                  <td className="px-3 py-2">
                    <div className="font-medium">{q.supplier}</div>
                    <div className="text-xs text-muted-foreground">{q.status}</div>
                  </td>
                  <td className="px-3 py-2 text-right">{formatCurrency(q.supplierSubtotal)}</td>
                  <td className="px-3 py-2 text-right">{formatCurrency(q.deliveryAllocation)}</td>
                  <td className="px-3 py-2 text-right">{formatCurrency(q.riskBuffer)}</td>
                  <td className="px-3 py-2 text-right">{formatCurrency(q.platformMargin)}</td>
                  <td className="px-3 py-2 text-right font-medium">{formatCurrency(q.customerTotal)}</td>
                  <td className="px-3 py-2 text-right">{q.netProfit !== null ? formatCurrency(q.netProfit) : "—"}</td>
                  <td className="px-3 py-2 text-right">{q.netMarginPercent !== null ? `${q.netMarginPercent.toFixed(1)}%` : "—"}</td>
                  <td className={`px-3 py-2 text-center ${riskClass}`}>{q.riskScore ?? "—"}</td>
                  <td className="px-3 py-2 text-xs">
                    {q.approvalRequired ?? "single"}
                    {q.overrideReason && <div className="text-red-600 mt-1">Override: {q.overrideReason}</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {data.quotes.some((q) => q.budgetVariancePercent && q.budgetVariancePercent > 10) && (
        <div className="text-xs text-amber-600">
          Warning: Some quotes exceed the customer budget by more than 10%.
        </div>
      )}
    </div>
  );
}
