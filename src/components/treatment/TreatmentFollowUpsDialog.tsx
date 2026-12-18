"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { getTreatmentFollowUps } from "@/api/treatment";
import type { FollowUpStatus } from "@/types/followUp";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CalendarClock, Loader2, Phone, Search } from "lucide-react";

interface TreatmentFollowUpsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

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

export default function TreatmentFollowUpsDialog({
  open,
  onOpenChange,
}: TreatmentFollowUpsDialogProps) {
  const router = useRouter();
  const pathname = usePathname();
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
    enabled: open,
  });

  const followUps = data?.results ?? [];

  const handleOpenCustomer = (customerId: number) => {
    onOpenChange(false);
    router.push(
      pathname.startsWith("/admin/treatments")
        ? `/admin/treatments/${customerId}`
        : `/treatment-staff/customers/${customerId}`,
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-teal-600" />
            Treatment Follow-Ups
          </DialogTitle>
          <DialogDescription>
            Customers whose next scheduled image/treatment day is tomorrow, today, or overdue.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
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

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
              Loading follow-ups...
            </div>
          ) : followUps.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">
              No follow-ups due.
            </p>
          ) : (
            <div className="space-y-3">
              {followUps.map((item) => (
                <div
                  key={`${item.customer_id}-${item.package_id}`}
                  onClick={() => handleOpenCustomer(item.customer_id)}
                  className="cursor-pointer rounded-lg border border-gray-200 bg-white p-3.5 text-sm shadow-sm transition-colors hover:bg-slate-50"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span className="font-semibold text-gray-900">
                        {item.customer?.name || `Customer #${item.customer_id}`}
                      </span>
                      {item.customer?.phone_number && (
                        <span className="ml-2 inline-flex items-center gap-1 text-xs text-gray-500">
                          <Phone className="h-3 w-3" />
                          {item.customer.phone_number}
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex w-fit rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[item.followup_status]}`}
                    >
                      {STATUS_LABEL[item.followup_status]} · Day {item.next_day}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                    <span>
                      {item.treatment_type_display}
                      {item.package_display ? ` (${item.package_display})` : ""}
                      {" · "}Current Day {item.current_day} · Last Uploaded: Day{" "}
                      {item.last_uploaded_day}
                    </span>
                    <span>By: {item.service_by_name || "—"}</span>
                  </div>
                </div>
              ))}

              {(data?.previous || data?.next) && (
                <div className="flex items-center justify-between pt-2">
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
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
