"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ClipboardList,
  Users,
  UserPlus,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserProfileDropdown } from "@/components/ui/user-profile-dropdown";
import { OfflineOrdersTable } from "@/components/offline-sales/orders/offline-orders-table";
import { OfflineCustomersView } from "@/components/offline-sales/customers/offline-customers-view";
import { CreateOfflineCustomerDialog } from "@/components/offline-sales/CreateOfflineCustomerDialog";
import { CreateOfflineOrderDialog } from "@/components/offline-sales/CreateOfflineOrderDialog";

type ActiveTab = "orders" | "customers";

export default function SalesOfflineSalesPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("orders");
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);
  const [customersRefreshKey, setCustomersRefreshKey] = useState(0);

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link href="/sales/dashboard">
              <Button variant="outline" size="sm" className="gap-1.5 rounded-xl">
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden xs:inline">Dashboard</span>
              </Button>
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Offline Sales
            </h1>
          </div>
          <div className="lg:hidden">
            <UserProfileDropdown />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
          <div className="grid grid-cols-2 sm:inline-flex rounded-xl bg-slate-100 dark:bg-neutral-800 p-1 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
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
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                activeTab === "customers"
                  ? "bg-white dark:bg-neutral-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Users className="h-4 w-4" />
              Customers
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsAddCustomerOpen(true)}
              className="gap-1.5 rounded-xl w-full sm:w-auto"
            >
              <UserPlus className="h-4 w-4" />
              Add Customer
            </Button>

            <Button
              size="sm"
              onClick={() => setIsCreateOrderOpen(true)}
              className="gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto"
            >
              <ShoppingBag className="h-4 w-4" />
              Create Order
            </Button>
          </div>

          <div className="hidden lg:block">
            <UserProfileDropdown />
          </div>
        </div>
      </div>

      {activeTab === "orders" ? (
        <OfflineOrdersTable
          key={ordersRefreshKey}
          orderDetailBasePath="/sales/offline-sales/orders"
        />
      ) : (
        <OfflineCustomersView
          key={customersRefreshKey}
          customerDetailBasePath="/sales/offline-sales/customers"
        />
      )}

      <CreateOfflineCustomerDialog
        open={isAddCustomerOpen}
        onOpenChange={setIsAddCustomerOpen}
        onSuccess={() => setCustomersRefreshKey((k) => k + 1)}
      />

      <CreateOfflineOrderDialog
        open={isCreateOrderOpen}
        onOpenChange={setIsCreateOrderOpen}
        onSuccess={() => {
          setOrdersRefreshKey((k) => k + 1);
          setCustomersRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
}
