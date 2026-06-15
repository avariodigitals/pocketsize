"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

interface Item { name: string; quantity: number; unit: string }

export default function NewRequestPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budgetTotal, setBudgetTotal] = useState("");
  const [budgetCurrency] = useState("USD");
  const [priority, setPriority] = useState("MEDIUM");
  const [deadline, setDeadline] = useState("");
  const [items, setItems] = useState<Item[]>([{ name: "", quantity: 1, unit: "piece" }]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const addItem = () => setItems([...items, { name: "", quantity: 1, unit: "piece" }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, f: keyof Item, v: string | number) => {
    const u = [...items]; u[i] = { ...u[i], [f]: v }; setItems(u);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const res = await fetch("/api/v1/requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title, description,
          budgetTotal: Number(budgetTotal),
          budgetCurrency,
          priority,
          items: items.filter(it => it.name.trim()),
          ...(deadline ? { deadline: new Date(deadline).toISOString() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed");
      router.push("/requests");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">New Procurement Request</h1>
      <Card>
        <CardHeader><CardTitle>Request Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2"><Label>Title</Label><Input value={title} onChange={e => setTitle(e.target.value)} required /></div>
            <div className="space-y-2"><Label>Description</Label><textarea className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50" rows={4} value={description} onChange={e => setDescription(e.target.value)} required /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Budget</Label><Input type="number" min={0.01} step={0.01} value={budgetTotal} onChange={e => setBudgetTotal(e.target.value)} required /></div>
              <div className="space-y-2"><Label>Currency</Label><Input value={budgetCurrency} disabled /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Priority</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="LOW">Low</SelectItem><SelectItem value="MEDIUM">Medium</SelectItem><SelectItem value="HIGH">High</SelectItem><SelectItem value="URGENT">Urgent</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Deadline</Label><Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} /></div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between"><Label>Items</Label><Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="h-4 w-4 mr-1"/>Add</Button></div>
              {items.map((it, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input placeholder="Name" value={it.name} onChange={e => updateItem(i, "name", e.target.value)} className="flex-1" />
                  <Input type="number" min={1} value={it.quantity} onChange={e => updateItem(i, "quantity", Number(e.target.value))} className="w-24" />
                  <Input placeholder="Unit" value={it.unit} onChange={e => updateItem(i, "unit", e.target.value)} className="w-24" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeItem(i)} disabled={items.length === 1}><Trash2 className="h-4 w-4"/></Button>
                </div>
              ))}
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Submitting..." : "Submit Request"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
