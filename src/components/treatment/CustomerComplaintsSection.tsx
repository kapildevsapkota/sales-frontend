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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, MessageSquareWarning, Plus, Trash2 } from "lucide-react";

const STATUS_BADGES: Record<ComplaintStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  in_progress: "bg-blue-50 text-blue-700 border-blue-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-gray-100 text-gray-700 border-gray-200",
};

interface CustomerComplaintsSectionProps {
  customerTreatmentId: number;
  franchiseId?: number | null;
}

export default function CustomerComplaintsSection({
  customerTreatmentId,
  franchiseId,
}: CustomerComplaintsSectionProps) {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [comment, setComment] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["complaints", { customerTreatmentId }],
    queryFn: () =>
      getComplaints({
        customer_treatment: customerTreatmentId,
        ordering: "-created_at",
      }),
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
    <Card className="border-gray-200 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <MessageSquareWarning className="h-5 w-5 text-amber-600" />
          Complaints
        </CardTitle>
        <Button
          type="button"
          size="sm"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="gap-1.5 bg-teal-600 text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          {showAddForm ? "Cancel" : "Add Complaint"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {showAddForm && (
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

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
            Loading complaints...
          </div>
        ) : complaints.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">
            No complaints recorded for this customer.
          </p>
        ) : (
          <div className="space-y-3">
            {complaints.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-gray-200 bg-white p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-gray-500">
                    By:{" "}
                    {item.created_by_details?.full_name ||
                      item.created_by_details?.username ||
                      "—"}
                    {" · "}
                    {new Date(item.created_at).toLocaleString()}
                    {item.resolved_by_details && (
                      <>
                        {" · Resolved by: "}
                        {item.resolved_by_details.full_name ||
                          item.resolved_by_details.username}
                      </>
                    )}
                  </span>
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
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
