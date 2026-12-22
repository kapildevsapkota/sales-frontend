"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardList, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserProfileDropdown } from "@/components/ui/user-profile-dropdown";
import { OfflineOrdersTable } from "@/components/offline-sales/orders/offline-orders-table";
import { OfflineCustomersView } from "@/components/offline-sales/customers/offline-customers-view";

type ActiveTab = "orders" | "customers";

export default function SalesOfflineSalesPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("orders");

  return (
    <div className="container mx-auto px-2 sm:px-4 md:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/sales/dashboard">
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl">
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Button>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Offline Sales</h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-neutral-800 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                activeTab === "orders"
                  ? "bg-white dark:bg-neutral-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              Orders
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("customers")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                activeTab === "customers"
                  ? "bg-white dark:bg-neutral-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Users className="h-4 w-4" />
              Customers
            </button>
          </div>
          <UserProfileDropdown />
        </div>
      </div>

      {activeTab === "orders" ? <OfflineOrdersTable /> : <OfflineCustomersView />}
    </div>
  );
}
