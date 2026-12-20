"use client";

import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteCustomerReview, getCustomerReviews } from "@/api/treatment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Star, Trash2 } from "lucide-react";

interface CustomerReviewsSectionProps {
  customerTreatmentId: number;
  onAddReview?: () => void;
}

export default function CustomerReviewsSection({
  customerTreatmentId,
  onAddReview,
}: CustomerReviewsSectionProps) {
  const queryClient = useQueryClient();

  const { data, isLoading, isSuccess } = useQuery({
    queryKey: ["customer-reviews", { customerTreatmentId }],
    queryFn: () =>
      getCustomerReviews({
        customer_treatment: customerTreatmentId,
        ordering: "-date,-created_at",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCustomerReview(id),
    onSuccess: () => {
      toast.success("Review deleted.");
      void queryClient.invalidateQueries({ queryKey: ["customer-reviews"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to delete review.");
    },
  });

  const reviews = data?.results ?? [];

  if (isSuccess && reviews.length === 0) return null;

  return (
    <Card className="border-gray-200 shadow-sm">
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-semibold">
          Customer Reviews
        </CardTitle>
        {onAddReview && (
          <Button
            type="button"
            size="sm"
            onClick={onAddReview}
            className="w-full cursor-pointer bg-teal-600 text-white hover:bg-teal-700 sm:w-auto"
          >
            Add Review
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">
            No reviews recorded for this customer.
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-gray-200 bg-slate-50/40 p-4 text-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs text-gray-500">
                    Date: <span className="font-medium text-gray-700">{item.date}</span>
                    {" · "}By:{" "}
                    <span className="font-medium text-gray-700">
                      {item.created_by_details?.full_name ||
                        item.created_by_details?.username ||
                        "—"}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(item.id)}
                    disabled={deleteMutation.isPending}
                    className="cursor-pointer rounded p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete review"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2.5 break-words leading-relaxed text-gray-800">{item.review}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
