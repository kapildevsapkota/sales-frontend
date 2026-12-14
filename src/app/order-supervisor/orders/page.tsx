"use client";

import { useSearchParams } from "next/navigation";
import FranchiseOrdersTable from "@/components/franchiseOrdersTable/franchise-orders-table";

export default function OrdersSearchPage() {
  const params = useSearchParams();
  const initialSearch = params.get("search") || "";

  return (
    <div className="w-full space-y-5 py-2">
      <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        Orders
      </h1>
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
        <FranchiseOrdersTable
          endpoint="/api/sales/orders/search/"
          initialSearch={initialSearch}
          searchOnly
          canChangeStatus={false}
        />
      </div>
    </div>
  );
}
