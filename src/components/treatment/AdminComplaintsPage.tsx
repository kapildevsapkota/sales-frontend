"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { deleteComplaint, getComplaints, updateComplaint } from "@/api/treatment";
import type { Complaint, ComplaintStatus } from "@/types/complaint";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Search, Trash2 } from "lucide-react";

const STATUS_BADGES: Record<ComplaintStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  in_progress: "bg-blue-50 text-blue-700 border-blue-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-gray-100 text-gray-700 border-gray-200",
};

export default function AdminComplaintsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | "">("");
  const [page, setPage] = useState(1);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["complaints", { search, status: statusFilter, page }],
    queryFn: () =>
      getComplaints({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        ordering: "-created_at",
        page,
      }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ComplaintStatus }) =>
      updateComplaint(id, { status }),
    onSuccess: () => {
      toast.success("Complaint status updated.");
      void queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to update status.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteComplaint(id),
    onSuccess: () => {
      toast.success("Complaint deleted.");
      void queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to delete complaint.");
    },
  });

  const complaints = data?.results ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Treatment Complaints
        </h1>
        <p className="text-xs text-gray-500 sm:text-sm">
          View, update status, and manage complaints across franchises.
        </p>
      </div>

      <Card className="border-gray-200 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search customer, phone, or comment..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ComplaintStatus | "");
                setPage(1);
              }}
              className="h-10 cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          Loading complaints...
        </div>
      ) : complaints.length === 0 ? (
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="py-12 text-center text-sm text-gray-500">
            No complaints found.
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
                  <th className="px-6 py-3.5">Franchise</th>
                  <th className="px-6 py-3.5">Complaint</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {complaints.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedComplaint(item)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-gray-900">
                      <div className="font-medium">
                        {new Date(item.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-gray-500">
                        {new Date(item.created_at).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/treatment-admin/customers/${item.customer_treatment}`);
                        }}
                        className="cursor-pointer text-left font-semibold text-teal-700 hover:underline"
                      >
                        {item.customer_name || `Customer #${item.customer_treatment}`}
                      </button>
                      <div className="text-xs text-gray-500">{item.customer_phone}</div>
                      <div className="text-xs text-gray-500">
                        By:{" "}
                        {item.created_by_details?.full_name ||
                          item.created_by_details?.username ||
                          "—"}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-700">
                      {item.franchise_details?.name || "—"}
                    </td>
                    <td className="max-w-md px-6 py-4 text-sm text-gray-700">
                      <p className="line-clamp-2">{item.comment}</p>
                    </td>
                    <td
                      className="px-6 py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={item.status}
                        disabled={updateStatusMutation.isPending}
                        onChange={(e) =>
                          updateStatusMutation.mutate({
                            id: item.id,
                            status: e.target.value as ComplaintStatus,
                          })
                        }
                        className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_BADGES[item.status]}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    <td
                      className="px-6 py-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(item.id)}
                        disabled={deleteMutation.isPending}
                        className="cursor-pointer rounded p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete complaint"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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

      <Dialog
        open={!!selectedComplaint}
        onOpenChange={(open) => !open && setSelectedComplaint(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Complaint Details</DialogTitle>
            <DialogDescription>
              {selectedComplaint?.customer_name ||
                `Customer #${selectedComplaint?.customer_treatment}`}
              {selectedComplaint?.franchise_details?.name
                ? ` · ${selectedComplaint.franchise_details.name}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {selectedComplaint && (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg border border-gray-200 bg-slate-50 p-3.5 leading-relaxed text-gray-800 whitespace-pre-wrap break-words">
                {selectedComplaint.comment}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                <span>
                  By:{" "}
                  {selectedComplaint.created_by_details?.full_name ||
                    selectedComplaint.created_by_details?.username ||
                    "—"}
                </span>
                <span>{new Date(selectedComplaint.created_at).toLocaleString()}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
