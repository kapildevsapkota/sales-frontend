"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createTreatmentOilStock, getTreatmentOilInventory, getTreatmentOilStocks } from "@/api/treatment";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Droplets, Loader2, PackagePlus, RefreshCw } from "lucide-react";

const getErrorMessage = (error: any) => {
  const data = error?.response?.data;
  const detail = data?.detail || data?.message || data?.quantity_ml;
  return typeof detail === "string" ? detail : error?.message || "Could not complete the oil inventory request.";
};

export default function TreatmentOilInventoryPage() {
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data: inventory = [], isLoading: inventoryLoading, error: inventoryError, refetch: refreshInventory } = useQuery({
    queryKey: ["treatment_oil_inventory"],
    queryFn: () => getTreatmentOilInventory(),
  });
  const { data: stockHistory = [], isLoading: historyLoading, error: historyError, refetch: refreshHistory } = useQuery({
    queryKey: ["treatment_oil_stocks"],
    queryFn: () => getTreatmentOilStocks(),
  });

  const addOilStock = async (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(quantity);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a quantity greater than 0 ml.");
      return;
    }
    setIsSubmitting(true);
    try {
      await createTreatmentOilStock({ quantity_ml: amount, remarks: remarks.trim() || undefined });
      toast.success(`${amount.toLocaleString()} ml added to oil inventory.`);
      setQuantity("");
      setRemarks("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["treatment_oil_inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["treatment_oil_stocks"] }),
      ]);
    } catch (error: any) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const refresh = () => {
    void refreshInventory();
    void refreshHistory();
  };
  const sortedHistory = [...stockHistory].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><h1 className="text-2xl font-bold tracking-tight text-gray-900">Oil Inventory</h1><p className="text-sm text-gray-500">View your franchise oil balance and record restocks in milliliters.</p></div><Button type="button" variant="outline" onClick={refresh} className="gap-2"><RefreshCw className="h-4 w-4" /> Refresh</Button></div>

    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
      <Card className="border-gray-200 shadow-sm"><CardHeader><CardTitle className="flex items-center gap-2"><Droplets className="h-5 w-5 text-teal-600" /> Current stock</CardTitle><CardDescription>Available oil in your franchise inventory.</CardDescription></CardHeader><CardContent>
        {inventoryLoading ? <div className="flex items-center gap-2 py-6 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Loading inventory...</div> : inventoryError ? <p className="py-4 text-sm text-rose-600">{getErrorMessage(inventoryError)}</p> : inventory.length ? <div className="grid gap-3 sm:grid-cols-2">{inventory.map((item) => <div key={item.id} className="rounded-xl border bg-teal-50/60 p-4"><p className="text-sm font-medium text-gray-700">{item.franchise_details?.name || `Franchise #${item.franchise}`}</p><p className="mt-2 text-3xl font-bold text-teal-800">{Number(item.quantity_ml).toLocaleString()} <span className="text-base font-medium">ml</span></p><p className="mt-1 text-xs text-gray-500">Updated {new Date(item.updated_at).toLocaleString()}</p></div>)}</div> : <p className="py-6 text-sm text-gray-500">No oil inventory record was found for this franchise.</p>}
      </CardContent></Card>

      <Card className="border-gray-200 shadow-sm"><CardHeader><CardTitle className="flex items-center gap-2"><PackagePlus className="h-5 w-5 text-teal-600" /> Add oil stock</CardTitle><CardDescription>New stock is assigned to your logged-in franchise.</CardDescription></CardHeader><CardContent><form onSubmit={addOilStock} className="space-y-4">
        <div className="space-y-1.5"><Label htmlFor="oil-stock-quantity">Quantity (ml) *</Label><Input id="oil-stock-quantity" type="number" min="0.01" step="0.01" required value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="e.g. 1000" /></div>
        <div className="space-y-1.5"><Label htmlFor="oil-stock-remarks">Remarks</Label><Textarea id="oil-stock-remarks" rows={3} value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="e.g. Monthly oil restock" /></div>
        <Button type="submit" disabled={isSubmitting} className="w-full gap-2 bg-teal-600 text-white hover:bg-teal-700">{isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" />Adding stock...</> : <><PackagePlus className="h-4 w-4" />Add stock</>}</Button>
      </form></CardContent></Card>
    </div>

    <Card className="border-gray-200 shadow-sm"><CardHeader><CardTitle>Restock history</CardTitle><CardDescription>Oil additions recorded for your franchise.</CardDescription></CardHeader><CardContent>
      {historyLoading ? <div className="flex items-center gap-2 py-6 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Loading restock history...</div> : historyError ? <p className="py-4 text-sm text-rose-600">{getErrorMessage(historyError)}</p> : sortedHistory.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-gray-500"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Franchise</th><th className="px-4 py-3">Quantity added</th><th className="px-4 py-3">Added by</th><th className="px-4 py-3">Remarks</th></tr></thead><tbody className="divide-y">{sortedHistory.map((stock) => <tr key={stock.id}><td className="whitespace-nowrap px-4 py-3">{new Date(stock.created_at).toLocaleString()}</td><td className="px-4 py-3">{stock.franchise_details?.name || `#${stock.franchise}`}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-teal-700">+{Number(stock.quantity_ml).toLocaleString()} ml</td><td className="px-4 py-3">{stock.added_by_details?.full_name || stock.added_by_details?.username || "—"}</td><td className="px-4 py-3 text-gray-500">{stock.remarks || "—"}</td></tr>)}</tbody></table></div> : <p className="py-6 text-center text-sm text-gray-500">No oil restocks recorded yet.</p>}
    </CardContent></Card>
  </div>;
}
