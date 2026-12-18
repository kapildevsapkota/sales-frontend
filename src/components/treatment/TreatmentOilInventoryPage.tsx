"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createTreatmentOilStock, getTreatmentOilInventory, getTreatmentOilStocks, updateTreatmentOilInventory } from "@/api/treatment";
import type { TreatmentOilInventory } from "@/types/treatment";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Droplets, History, Loader2, PackagePlus, Pencil, RefreshCw } from "lucide-react";
import OilActivityLog from "./OilActivityLog";

interface FranchiseOption {
  id: number;
  name: string;
  short_form?: string | null;
}

interface FranchiseListResponse {
  results?: FranchiseOption[];
}

const getErrorMessage = (error: any) => {
  const data = error?.response?.data;
  const detail = data?.detail || data?.message || data?.quantity_ml;
  return typeof detail === "string" ? detail : error?.message || "Could not complete the oil inventory request.";
};

export default function TreatmentOilInventoryPage({ allowFranchiseSelection = false }: { allowFranchiseSelection?: boolean }) {
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState("");
  const [remarks, setRemarks] = useState("");
  const [selectedFranchise, setSelectedFranchise] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAddStockOpen, setIsAddStockOpen] = useState(false);
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
  const [editingInventory, setEditingInventory] = useState<TreatmentOilInventory | null>(null);
  const [editQuantityMl, setEditQuantityMl] = useState("");
  const [isUpdatingInventory, setIsUpdatingInventory] = useState(false);
  const { data: franchises = [], isLoading: franchisesLoading, error: franchisesError } = useQuery({
    queryKey: ["treatment_oil_franchises"],
    queryFn: async () => {
      const { data } = await api.get<FranchiseOption[] | FranchiseListResponse>("/api/account/my-franchises/");
      return Array.isArray(data) ? data : data.results || [];
    },
    enabled: allowFranchiseSelection,
  });
  const { data: inventory = [], isLoading: inventoryLoading, error: inventoryError, refetch: refreshInventory } = useQuery({
    queryKey: ["oil-inventory"],
    queryFn: () => getTreatmentOilInventory(),
  });
  const { data: stockHistory = [], isLoading: historyLoading, error: historyError, refetch: refreshHistory } = useQuery({
    queryKey: ["oil-stocks"],
    queryFn: () => getTreatmentOilStocks(),
  });

  const addOilStock = async (event: React.FormEvent) => {
    event.preventDefault();
    const liters = Number(quantity);
    if (!Number.isFinite(liters) || liters <= 0) {
      toast.error("Enter a quantity greater than 0 L.");
      return;
    }
    const amountMl = Math.round(liters * 1000 * 100) / 100;
    if (allowFranchiseSelection && !selectedFranchise) {
      toast.error("Select a franchise for this restock.");
      return;
    }
    setIsSubmitting(true);
    try {
      await createTreatmentOilStock({
        quantity_ml: amountMl,
        remarks: remarks.trim() || undefined,
        ...(allowFranchiseSelection ? { franchise: Number(selectedFranchise) } : {}),
      });
      toast.success(`${liters.toLocaleString()} L (${amountMl.toLocaleString()} ml) added to oil inventory.`);
      setQuantity("");
      setRemarks("");
      setIsAddStockOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["oil-inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["oil-stocks"] }),
      ]);
    } catch (error: any) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditInventory = (item: TreatmentOilInventory) => {
    setEditingInventory(item);
    setEditQuantityMl(String(Number(item.quantity_ml)));
  };

  const saveEditInventory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingInventory) return;
    const amount = Number(editQuantityMl);
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error("Enter a valid quantity (0 ml or greater).");
      return;
    }
    setIsUpdatingInventory(true);
    try {
      await updateTreatmentOilInventory(editingInventory.id, { quantity_ml: amount });
      toast.success("Oil inventory updated.");
      setEditingInventory(null);
      await queryClient.invalidateQueries({ queryKey: ["oil-inventory"] });
    } catch (error: any) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsUpdatingInventory(false);
    }
  };

  const refresh = () => {
    void refreshInventory();
    void refreshHistory();
  };
  const sortedHistory = [...stockHistory].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  useEffect(() => {
    if (!allowFranchiseSelection || !selectedFranchise || !franchises.length) return;
    if (!franchises.some((franchise) => franchise.id === Number(selectedFranchise))) {
      setSelectedFranchise("");
    }
  }, [allowFranchiseSelection, franchises, selectedFranchise]);

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div><h1 className="text-2xl font-bold tracking-tight text-gray-900">Oil Inventory</h1><p className="text-sm text-gray-500">View franchise oil balances and record restocks in milliliters.</p></div>
      <div className="flex gap-2"><Button type="button" variant="outline" onClick={refresh} className="gap-2"><RefreshCw className="h-4 w-4" />Refresh</Button><Button type="button" variant="outline" onClick={() => setIsActivityLogOpen(true)} className="gap-2"><History className="h-4 w-4" />Oil Activity Log</Button><Button type="button" onClick={() => setIsAddStockOpen(true)} className="gap-2 bg-teal-600 text-white hover:bg-teal-700"><PackagePlus className="h-4 w-4" />Add oil stock</Button></div>
    </div>

    <Dialog open={isAddStockOpen} onOpenChange={setIsAddStockOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>Add oil stock</DialogTitle></DialogHeader>
        <form onSubmit={addOilStock} className="space-y-4">
          {allowFranchiseSelection && <div className="space-y-1.5"><Label htmlFor="oil-stock-franchise">Franchise *</Label><select id="oil-stock-franchise" required value={selectedFranchise} onChange={(event) => setSelectedFranchise(event.target.value)} disabled={franchisesLoading || franchises.length === 0} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"><option value="">{franchisesLoading ? "Loading franchises..." : "Select a franchise"}</option>{franchises.map((franchise) => <option key={franchise.id} value={franchise.id}>{franchise.name}{franchise.short_form ? ` (${franchise.short_form})` : ""}</option>)}</select>{franchisesError && <p className="text-xs text-rose-600">{getErrorMessage(franchisesError)}</p>}</div>}
          <div className="space-y-1.5"><Label htmlFor="oil-stock-quantity">Quantity (L) *</Label><Input id="oil-stock-quantity" type="number" min="0.001" step="0.001" required value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="e.g. 1" />{Number(quantity) > 0 && <p className="text-xs font-medium text-teal-700">= {(Math.round(Number(quantity) * 1000 * 100) / 100).toLocaleString()} ml</p>}</div>
          <div className="space-y-1.5"><Label htmlFor="oil-stock-remarks">Remarks</Label><Textarea id="oil-stock-remarks" rows={3} value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="e.g. Monthly oil restock" /></div>
          <Button type="submit" disabled={isSubmitting || (allowFranchiseSelection && (!selectedFranchise || franchisesLoading || franchises.length === 0))} className="w-full gap-2 bg-teal-600 text-white hover:bg-teal-700">{isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" />Adding stock...</> : <><PackagePlus className="h-4 w-4" />Add stock</>}</Button>
        </form>
      </DialogContent>
    </Dialog>

    <Card className="border-gray-200 shadow-sm"><CardHeader><CardTitle className="flex items-center gap-2"><Droplets className="h-5 w-5 text-teal-600" />Current oil stock</CardTitle><CardDescription>Available treatment oil by franchise.</CardDescription></CardHeader><CardContent>
      {inventoryLoading ? <div className="flex items-center gap-2 py-6 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Loading inventory...</div> : inventoryError ? <p className="py-4 text-sm text-rose-600">{getErrorMessage(inventoryError)}</p> : inventory.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-gray-500"><tr><th className="px-4 py-3">Franchise</th><th className="px-4 py-3">Available oil</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Last updated</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y">{inventory.map((item) => {
        const amount = Number(item.quantity_ml);
        const isCritical = amount < 1000;
        return <tr key={item.id} className="transition-colors hover:bg-slate-50"><td className="px-4 py-3 font-medium text-gray-900">{item.franchise_details?.name || `Franchise #${item.franchise}`}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-teal-700">{amount.toLocaleString()} ml</td><td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${isCritical ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{isCritical ? "Critical" : "Optimal"}</span></td><td className="whitespace-nowrap px-4 py-3 text-gray-500">{new Date(item.updated_at).toLocaleString()}</td><td className="whitespace-nowrap px-4 py-3 text-right"><Button type="button" variant="outline" size="sm" onClick={() => openEditInventory(item)} className="gap-1.5"><Pencil className="h-3.5 w-3.5" />Edit</Button></td></tr>;
      })}</tbody></table></div> : <p className="py-6 text-sm text-gray-500">No oil inventory record was found for this franchise.</p>}
    </CardContent></Card>

    <Dialog open={!!editingInventory} onOpenChange={(open) => !open && setEditingInventory(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit oil stock</DialogTitle>
          <DialogDescription>{editingInventory?.franchise_details?.name || `Franchise #${editingInventory?.franchise}`}</DialogDescription>
        </DialogHeader>
        <form onSubmit={saveEditInventory} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-oil-quantity">Available oil (ml) *</Label>
            <Input id="edit-oil-quantity" type="number" min="0" step="0.01" required value={editQuantityMl} onChange={(e) => setEditQuantityMl(e.target.value)} />
          </div>
          <Button type="submit" disabled={isUpdatingInventory} className="w-full gap-2 bg-teal-600 text-white hover:bg-teal-700">
            {isUpdatingInventory ? <><Loader2 className="h-4 w-4 animate-spin" />Saving...</> : "Save changes"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>

    <Card className="border-gray-200 shadow-sm"><CardHeader><CardTitle>Restock history</CardTitle><CardDescription>Oil additions recorded for your franchise.</CardDescription></CardHeader><CardContent>
      {historyLoading ? <div className="flex items-center gap-2 py-6 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Loading restock history...</div> : historyError ? <p className="py-4 text-sm text-rose-600">{getErrorMessage(historyError)}</p> : sortedHistory.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-gray-500"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Franchise</th><th className="px-4 py-3">Quantity added</th><th className="px-4 py-3">Added by</th><th className="px-4 py-3">Remarks</th></tr></thead><tbody className="divide-y">{sortedHistory.map((stock) => <tr key={stock.id}><td className="whitespace-nowrap px-4 py-3">{new Date(stock.created_at).toLocaleString()}</td><td className="px-4 py-3">{stock.franchise_details?.name || `#${stock.franchise}`}</td><td className="whitespace-nowrap px-4 py-3 font-semibold text-teal-700">+{Number(stock.quantity_ml).toLocaleString()} ml</td><td className="px-4 py-3">{stock.added_by_details?.full_name || stock.added_by_details?.username || "—"}</td><td className="px-4 py-3 text-gray-500">{stock.remarks || "—"}</td></tr>)}</tbody></table></div> : <p className="py-6 text-center text-sm text-gray-500">No oil restocks recorded yet.</p>}
    </CardContent></Card>

    <OilActivityLog isOpen={isActivityLogOpen} onClose={() => setIsActivityLogOpen(false)} />
  </div>;
}
