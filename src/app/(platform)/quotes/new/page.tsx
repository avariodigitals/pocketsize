"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";

interface LineItem { name: string; quantity: number; unitPrice: string }

export default function NewQuotePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = searchParams.get("requestId") ?? "";

  const [items, setItems] = useState<LineItem[]>([{ name: "", quantity: 1, unitPrice: "" }]);
  const [deliveryDays, setDeliveryDays] = useState("7");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const addItem = () => setItems([...items, { name: "", quantity: 1, unitPrice: "" }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, f: keyof LineItem, v: string | number) => {
    const u = [...items]; u[i] = { ...u[i], [f]: v }; setItems(u);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const res = await fetch("/api/v1/quotes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          items: items.filter(it => it.name.trim() && Number(it.unitPrice) > 0).map(it => ({
            name: it.name, quantity: Number(it.quantity), unitPrice: Number(it.unitPrice),
          })),
          deliveryDays: Number(deliveryDays),
          notes: notes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed");
      router.push("/quotes");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally { setLoading(false); }
  }

  if (!requestId) return <div className="p-8 text-center">Select a request to quote on.</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Submit Quote</h1>
      <Card>
        <CardHeader><CardTitle>Quote Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Line Items</Label>
              {items.map((it, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input placeholder="Item name" value={it.name} onChange={e => updateItem(i, "name", e.target.value)} className="flex-1" />
                  <Input type="number" min={1} value={it.quantity} onChange={e => updateItem(i, "quantity", Number(e.target.value))} className="w-20" />
                  <Input type="number" min={0.01} step={0.01} placeholder="Unit price" value={it.unitPrice} onChange={e => updateItem(i, "unitPrice", e.target.value)} className="w-28" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeItem(i)} disabled={items.length === 1}><Trash2 className="h-4 w-4"/></Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="h-4 w-4 mr-1"/>Add Item</Button>
            </div>
            <div className="space-y-2"><Label>Delivery Days</Label><Input type="number" min={1} value={deliveryDays} onChange={e => setDeliveryDays(e.target.value)} required /></div>
            <div className="space-y-2"><Label>Notes</Label><textarea className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50" rows={3} value={notes} onChange={e => setNotes(e.target.value)} /></div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Submitting..." : "Submit Quote"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
