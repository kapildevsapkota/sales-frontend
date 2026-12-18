"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getTreatmentOilUsageLogs } from "@/api/treatment";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Droplets, Loader2, RefreshCw, X } from "lucide-react";

interface OilActivityLogProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function OilActivityLog({ isOpen, onClose }: OilActivityLogProps) {
  const [selectedDate, setSelectedDate] = useState("");
  const [page, setPage] = useState(1);

  const startDate = selectedDate ? new Date(`${selectedDate}T00:00:00`).toISOString() : undefined;
  const endDate = selectedDate ? new Date(`${selectedDate}T23:59:59.999`).toISOString() : undefined;

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["oil-usage-logs", { selectedDate, page }],
    queryFn: () =>
      getTreatmentOilUsageLogs({
        start_date: startDate,
        end_date: endDate,
        ordering: "-created_at",
        page,
      }),
    enabled: isOpen,
  });

  const logs = data?.results ?? [];

  const handleDateChange = (value: string) => {
    setSelectedDate(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSelectedDate("");
    setPage(1);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 !mt-0 bg-black/30 transition-opacity"
          onClick={onClose}
        />
      )}
      <div
        className={cn(
          "fixed inset-y-0 right-0 z-50 !mt-0 w-96 max-w-full overflow-y-auto bg-white shadow-lg transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-gray-900">
              <Droplets className="h-5 w-5 text-teal-600" />
              Oil Activity Log
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
              aria-label="Close oil activity log"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mb-4 space-y-3">
            <div>
              <label
                htmlFor="oilDateFilter"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Filter by Date
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  id="oilDateFilter"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  disabled={!selectedDate}
                >
                  Clear
                </Button>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="gap-1.5"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
              Refresh
            </Button>
          </div>

          {isLoading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-sm text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
              Loading oil activity...
            </div>
          ) : error ? (
            <div className="rounded-md bg-rose-50 p-4 text-sm text-rose-600">
              <p>Failed to load oil activity logs.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-2 font-medium underline"
              >
                Try again
              </button>
            </div>
          ) : logs.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">
              No oil activity logs found{selectedDate ? ` for ${selectedDate}` : ""}.
            </p>
          ) : (
            <div className="space-y-5">
              {logs.map((log) => {
                const qty = Number(log.quantity_ml);
                const isDirectEdit = log.remarks?.startsWith("Inventory edited directly");
                const isAdded = isDirectEdit ? qty > 0 : qty < 0;
                const actionLabel = log.action_display || log.action || "Used";
                const isUpdated = log.action === "updated";
                return (
                  <div key={log.id} className="border-b border-gray-200 pb-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-gray-900">
                        {log.customer_name || "Treatment Oil"}
                      </span>
                      <span className="whitespace-nowrap text-xs text-gray-500">
                        {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed">
                      <span
                        className={cn(
                          "font-medium",
                          isUpdated ? "text-amber-600" : "text-indigo-600",
                        )}
                      >
                        {actionLabel}
                      </span>{" "}
                      <span
                        className={cn(
                          "font-semibold",
                          isAdded ? "text-emerald-600" : "text-rose-600",
                        )}
                      >
                        {isAdded
                          ? `+${Math.abs(qty).toLocaleString()} ml`
                          : `-${Math.abs(qty).toLocaleString()} ml`}
                      </span>
                      {log.remarks && (
                        <span className="text-gray-600"> — {log.remarks}</span>
                      )}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      By:{" "}
                      {log.used_by_details?.full_name ||
                        log.used_by_details?.username ||
                        "—"}
                    </p>
                  </div>
                );
              })}

              {(data?.previous || data?.next) && (
                <div className="flex items-center justify-between pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!data?.previous}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
