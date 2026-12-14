"use client";

import { useEffect, useMemo, useState } from "react";
import { Package, Search } from "lucide-react";
import { api } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type InventoryItem = {
  id: number;
  product_id: number;
  product: string;
  quantity: number;
};

type FranchiseInventory = {
  distributor_name: string;
  inventory: InventoryItem[];
};

type InventoryData = Record<string, FranchiseInventory>;

function stockStatus(quantity: number) {
  if (quantity > 50) return { label: "Optimal", style: "bg-green-100 text-green-800" };
  if (quantity > 20) return { label: "Low Stock", style: "bg-yellow-100 text-yellow-800" };
  return { label: "Critical", style: "bg-red-100 text-red-800" };
}

export default function InventorySupervisorPage() {
  const [data, setData] = useState<InventoryData>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get<InventoryData>("/api/sales/franchise-inventory/")
      .then((response) => {
        if (active) setData(response.data);
      })
      .catch(() => {
        if (active) setError("Could not load franchise inventory.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const franchises = useMemo(() => {
    const term = search.trim().toLowerCase();
    return Object.entries(data).flatMap(([name, entry]) => {
      const franchiseMatches = `${name} ${entry.distributor_name}`
        .toLowerCase()
        .includes(term);
      const inventory = !term || franchiseMatches
        ? entry.inventory
        : entry.inventory.filter((item) => item.product.toLowerCase().includes(term));

      if (term && !franchiseMatches && inventory.length === 0) return [];
      return [{ name, ...entry, inventory }];
    });
  }, [data, search]);

  return (
    <div className="mt-2 space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="text-xl">Franchise Inventory</CardTitle>
            <CardDescription>
              View product stock across franchises. Inventory is read-only.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              aria-label="Search franchise inventory"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product or franchise..."
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {error && <p role="alert" className="py-8 text-center text-sm text-red-700">{error}</p>}

          {loading ? (
            <div className="space-y-4">
              {[0, 1, 2].map((group) => (
                <div key={group} className="space-y-3">
                  <Skeleton className="h-6 w-64" />
                  {[0, 1, 2].map((row) => <Skeleton key={row} className="h-14 w-full" />)}
                </div>
              ))}
            </div>
          ) : !error && franchises.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {search ? "No matching inventory found." : "No franchise inventory available."}
            </p>
          ) : (
            franchises.map(({ name, distributor_name, inventory }) => (
              <section key={name} className="mb-8 last:mb-0">
                <h2 className="mb-3 text-lg font-semibold text-foreground">
                  {distributor_name} <span className="font-normal text-muted-foreground">({name})</span>
                </h2>
                <div className="overflow-hidden rounded-md border">
                  <div className="hidden grid-cols-12 bg-muted px-4 py-3 text-sm font-medium sm:grid">
                    <div className="col-span-6">Product Name</div>
                    <div className="col-span-3 text-center">Quantity</div>
                    <div className="col-span-3 text-center">Status</div>
                  </div>
                  <div className="divide-y">
                    {inventory.length === 0 ? (
                      <p className="px-4 py-5 text-sm text-muted-foreground">
                        No inventory items available.
                      </p>
                    ) : inventory.map((item) => {
                      const status = stockStatus(item.quantity);
                      return (
                        <div key={item.id} className="grid gap-3 px-4 py-4 text-sm sm:grid-cols-12 sm:items-center">
                          <div className="flex items-center font-medium sm:col-span-6">
                            <Package className="mr-2 h-4 w-4 shrink-0 text-purple-600" />
                            {item.product}
                          </div>
                          <div className="sm:col-span-3 sm:text-center">
                            <span className="mr-2 text-muted-foreground sm:hidden">Quantity:</span>{item.quantity}
                          </div>
                          <div className="sm:col-span-3 sm:text-center">
                            <span className="mr-2 text-muted-foreground sm:hidden">Status:</span>
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.style}`}>
                              {status.label}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
