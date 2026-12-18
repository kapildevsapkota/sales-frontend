"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createComplaint,
  deleteComplaint,
  getComplaints,
  updateComplaint,
} from "@/api/treatment";
import type { ComplaintStatus } from "@/types/complaint";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, MessageSquareWarning, Plus, Search, Trash2 } from "lucide-react";

interface ComplaintsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerTreatmentId?: number;
  franchiseId?: number | null;
  customerName?: string;
}

const STATUS_BADGES: Record<ComplaintStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  in_progress: "bg-blue-50 text-blue-700 border-blue-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-gray-100 text-gray-700 border-gray-200",
};

export default function ComplaintsDialog({
  open,
  onOpenChange,
  customerTreatmentId,
  franchiseId,
  customerName,
}: ComplaintsDialogProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | "">("");
  const [page, setPage] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);
  const [comment, setComment] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: [
      "complaints",
      { search, status: statusFilter, page, customerTreatmentId },
    ],
    queryFn: () =>
      getComplaints({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        customer_treatment: customerTreatmentId,
        ordering: "-created_at",
        page,
      }),
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createComplaint({
        customer_treatment: customerTreatmentId,
        franchise: franchiseId ?? undefined,
        comment: comment.trim(),
      }),
    onSuccess: () => {
      toast.success("Complaint recorded.");
      setComment("");
      setShowAddForm(false);
      void queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to create complaint.");
    },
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

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error("Please enter a complaint description.");
      return;
    }
    createMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquareWarning className="h-5 w-5 text-amber-600" />
            Treatment Complaints
          </DialogTitle>
          <DialogDescription>
            {customerName
              ? `Complaints for ${customerName}`
              : "View and manage customer treatment complaints."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Controls */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {!customerTreatmentId && (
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
            )}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ComplaintStatus | "");
                setPage(1);
              }}
              className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            {customerTreatmentId && (
              <Button
                type="button"
                size="sm"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="gap-1.5 bg-teal-600 text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />
                {showAddForm ? "Cancel" : "Add Complaint"}
              </Button>
            )}
          </div>

          {/* Add Complaint Form (when opened from customer detail) */}
          {showAddForm && customerTreatmentId && (
            <form
              onSubmit={handleCreate}
              className="space-y-3 rounded-lg border border-gray-200 bg-slate-50 p-3"
            >
              <Textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe the customer's complaint..."
                required
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={createMutation.isPending}
                  className="bg-teal-600 text-white hover:bg-teal-700"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Submit Complaint"
                  )}
                </Button>
              </div>
            </form>
          )}

          {/* Complaints List */}
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
              Loading complaints...
            </div>
          ) : complaints.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">
              No complaints found.
            </p>
          ) : (
            <div className="space-y-3">
              {complaints.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-gray-200 bg-white p-3.5 text-sm shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-semibold text-gray-900">
                        {item.customer_name || `Customer #${item.customer_treatment}`}
                      </span>
                      {item.customer_phone && (
                        <span className="ml-2 text-xs text-gray-500">
                          {item.customer_phone}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={item.status}
                        disabled={updateStatusMutation.isPending}
                        onChange={(e) =>
                          updateStatusMutation.mutate({
                            id: item.id,
                            status: e.target.value as ComplaintStatus,
                          })
                        }
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGES[item.status]}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(item.id)}
                        disabled={deleteMutation.isPending}
                        className="rounded p-1 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete complaint"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-gray-700">{item.comment}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                    <span>
                      By:{" "}
                      {item.created_by_details?.full_name ||
                        item.created_by_details?.username ||
                        "—"}
                      {item.resolved_by_details && (
                        <>
                          {" "}
                          · Resolved by:{" "}
                          {item.resolved_by_details.full_name ||
                            item.resolved_by_details.username}
                        </>
                      )}
                    </span>
                    <span>{new Date(item.created_at).toLocaleString()}</span>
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
      </DialogContent>
    </Dialog>
  );
}
