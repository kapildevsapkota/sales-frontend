"use client";

import { useQuery } from "@tanstack/react-query";
import { Droplets, Loader2, RefreshCw } from "lucide-react";
import { getTreatmentOilInventory } from "@/api/treatment";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

export default function TreatmentAdminOilInventoryPage() {
  const {
    data: inventory = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["treatment-admin-oil-inventory"],
    queryFn: () => getTreatmentOilInventory(),
  });

  return (
    <Card className="border-gray-200 shadow-sm">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-teal-600" />
            Oil Inventory
          </CardTitle>
          <CardDescription>Oil inventory balances for all franchises.</CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading oil inventory...
          </div>
        ) : error ? (
          <p className="py-6 text-sm text-rose-600">
            Could not load oil inventory. Please try refreshing.
          </p>
        ) : inventory.length > 0 ? (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Franchise</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Last updated</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {inventory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {item.franchise_details?.name || `Franchise #${item.franchise}`}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-teal-700">
                      {Number(item.quantity_ml).toLocaleString()} ml
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {formatDate(item.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-gray-500">
            No oil inventory records found.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
