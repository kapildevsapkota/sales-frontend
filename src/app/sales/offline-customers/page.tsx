"use client";

import Link from "next/link";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserProfileDropdown } from "@/components/ui/user-profile-dropdown";
import { OfflineCustomersView } from "@/components/offline-sales/customers/offline-customers-view";

export default function SalesOfflineCustomersPage() {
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
          <h1 className="text-2xl font-bold tracking-tight">
            Offline Customers
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/sales/offline-orders">
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl">
              <ClipboardList className="h-4 w-4" />
              Offline Orders
            </Button>
          </Link>
          <UserProfileDropdown />
        </div>
      </div>

      <OfflineCustomersView />
    </div>
  );
}
