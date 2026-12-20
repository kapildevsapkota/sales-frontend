"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getCustomerTransferLogs } from "@/api/treatment";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateRangePicker from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { ArrowLeft, Loader2, Search } from "lucide-react";

const toIsoStart = (d?: Date) =>
  d ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0).toISOString() : undefined;

const toIsoEnd = (d?: Date) =>
  d ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).toISOString() : undefined;

export default function CustomerTransferLogsPage() {
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: [
      "customer-transfers",
      {
        search,
        start_date: toIsoStart(dateRange?.from),
        end_date: toIsoEnd(dateRange?.to),
        page,
      },
    ],
    queryFn: () =>
      getCustomerTransferLogs({
        search: search.trim() || undefined,
        start_date: toIsoStart(dateRange?.from),
        end_date: toIsoEnd(dateRange?.to),
        ordering: "-created_at",
        page,
      }),
  });

  const logs = data?.results ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        {pathname.startsWith("/admin/treatments") && (
          <Link
            href="/admin/treatments"
            aria-label="Back to treatments"
            title="Back to treatments"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        )}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Customer Transfer Logs
          </h1>
          <p className="text-xs text-gray-500 sm:text-sm">
            History of customer transfers between franchises.
          </p>
        </div>
      </div>

      <Card className="border-gray-200 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search customer, phone, franchise, or remarks..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <DateRangePicker
                value={dateRange}
                onChange={(range) => {
                  setDateRange(range);
                  setPage(1);
                }}
              />
              {dateRange && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDateRange(undefined);
                    setPage(1);
                  }}
                  className="cursor-pointer"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          Loading transfer logs...
        </div>
      ) : logs.length === 0 ? (
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="py-12 text-center text-sm text-gray-500">
            No transfer logs found.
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
                  <th className="px-6 py-3.5">From Franchise</th>
                  <th className="px-6 py-3.5">To Franchise</th>
                  <th className="px-6 py-3.5">Transferred By</th>
                  <th className="px-6 py-3.5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-gray-900">
                      <div className="font-medium">
                        {new Date(log.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-gray-500">
                        {new Date(log.created_at).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">
                        {log.customer_name || `Customer #${log.customer_treatment}`}
                      </div>
                      <div className="text-xs text-gray-500">{log.customer_phone}</div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-700">
                      {log.from_franchise_details?.name || "—"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-teal-700">
                      {log.to_franchise_details?.name || "—"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-700">
                      {log.transferred_by_details?.full_name ||
                        log.transferred_by_details?.username ||
                        "—"}
                    </td>
                    <td className="max-w-xs px-6 py-4 text-sm text-gray-600">
                      {log.remarks || "—"}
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
