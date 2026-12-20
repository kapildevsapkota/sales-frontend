"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { getTreatmentFollowUps } from "@/api/treatment";
import type { FollowUpStatus } from "@/types/followUp";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Loader2, Phone, Search } from "lucide-react";

const STATUS_BADGE: Record<FollowUpStatus, string> = {
  overdue: "bg-rose-50 text-rose-700 border-rose-200",
  today: "bg-amber-50 text-amber-700 border-amber-200",
  tomorrow: "bg-teal-50 text-teal-700 border-teal-200",
  upcoming: "bg-slate-100 text-slate-700 border-slate-200",
};

const STATUS_LABEL: Record<FollowUpStatus, string> = {
  overdue: "Overdue",
  today: "Due Today",
  tomorrow: "Tomorrow",
  upcoming: "Upcoming",
};

export default function TreatmentFollowUpsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const showFranchiseColumn = pathname.startsWith("/treatment-admin");
  const [search, setSearch] = useState("");
  const [treatmentType, setTreatmentType] = useState<
    "" | "package_member" | "bottle_member"
  >("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["treatment-follow-ups", { search, treatmentType, page }],
    queryFn: () =>
      getTreatmentFollowUps({
        search: search.trim() || undefined,
        treatment_type: treatmentType || undefined,
        page,
      }),
  });

  const followUps = data?.results ?? [];

  const handleOpenCustomer = (customerId: number) => {
    router.push(
      pathname.startsWith("/admin/treatments")
        ? `/admin/treatments/${customerId}`
        : `/treatment-staff/customers/${customerId}`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Treatment Follow-Ups
          </h1>
          <p className="text-xs text-gray-500 sm:text-sm">
            Customers whose next scheduled image/treatment day is tomorrow, today, or overdue.
          </p>
        </div>
        {!pathname.startsWith("/admin/treatments") && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              router.push(
                pathname.startsWith("/treatment-admin")
                  ? "/treatment-admin/dashboard"
                  : "/treatment-staff/dashboard",
              )
            }
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        )}
      </div>

      <Card className="border-gray-200 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search customer name or phone..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
            <select
              value={treatmentType}
              onChange={(e) => {
                setTreatmentType(
                  e.target.value as "" | "package_member" | "bottle_member",
                );
                setPage(1);
              }}
              className="h-10 cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">All Types</option>
              <option value="package_member">Package Member</option>
              <option value="bottle_member">Bottle Member</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          Loading follow-ups...
        </div>
      ) : followUps.length === 0 ? (
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="py-12 text-center text-sm text-gray-500">
            No follow-ups due.
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-gray-200 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Customer</th>
                  {showFranchiseColumn && (
                    <th className="px-6 py-3.5">Franchise</th>
                  )}
                  <th className="px-6 py-3.5">Treatment Type</th>
                  <th className="px-6 py-3.5">Total / Paid</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Progress</th>
                  <th className="px-6 py-3.5">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {followUps.map((item) => (
                  <tr
                    key={`${item.customer_id}-${item.package_id}`}
                    onClick={() => handleOpenCustomer(item.customer_id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-gray-900">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-900">
                          {item.customer?.created_at
                            ? new Date(item.customer.created_at).toLocaleDateString()
                            : item.start_date}
                        </span>
                        {item.customer?.created_at && (
                          <span className="text-sm text-gray-900">
                            {new Date(item.customer.created_at).toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-900">
                          {item.customer?.name || `Customer #${item.customer_id}`}
                        </span>
                        {item.customer?.phone_number && (
                          <span className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                            <Phone className="h-3 w-3 text-gray-400" />
                            {item.customer.phone_number}
                          </span>
                        )}
                        <span className="mt-0.5 text-xs text-gray-500">
                          By: {item.service_by_name || "—"}
                        </span>
                      </div>
                    </td>
                    {showFranchiseColumn && (
                      <td className="whitespace-nowrap px-6 py-4 text-gray-700">
                        {item.customer?.franchise_details?.name || "—"}
                      </td>
                    )}
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-800">
                          {item.treatment_type_display}
                        </span>
                        {item.package_display && (
                          <span className="text-xs text-teal-600">
                            {item.package_display}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-900">
                          Rs. {(item.customer?.calculated_total_amount || 0).toLocaleString()}
                        </span>
                        <span className="text-xs text-emerald-600">
                          Paid: Rs. {(item.customer?.total_paid || 0).toLocaleString()}
                        </span>
                        <span className="text-xs text-rose-600">
                          Due: Rs. {(item.customer?.due_amount || 0).toLocaleString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          item.customer?.payment_status === "Paid"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : item.customer?.payment_status === "Partial"
                              ? "border-amber-200 bg-amber-50 text-amber-700"
                              : "border-rose-200 bg-rose-50 text-rose-700"
                        }`}
                      >
                        {item.customer?.payment_status || "Pending"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-600">
                      <div>Current Day {item.current_day}</div>
                      <div className="text-gray-500">
                        Last Uploaded: Day {item.last_uploaded_day}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[item.followup_status]}`}
                      >
                        {STATUS_LABEL[item.followup_status]} · Day {item.next_day}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(data?.previous || data?.next) && (
            <div className="flex items-center justify-between border-t bg-slate-50/60 px-4 py-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!data?.previous}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer"
              >
                Previous
              </Button>
              <span className="text-xs text-gray-500">Page {page}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!data?.next}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer"
              >
                Next
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
