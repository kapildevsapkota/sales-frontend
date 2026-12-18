"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { deleteCustomerReview, getCustomerReviews } from "@/api/treatment";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, Search, Trash2 } from "lucide-react";

export default function AdminReviewsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["customer-reviews", { search, page }],
    queryFn: () =>
      getCustomerReviews({
        search: search.trim() || undefined,
        ordering: "-date,-created_at",
        page,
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Customer Reviews
        </h1>
        <p className="text-xs text-gray-500 sm:text-sm">
          View and manage customer treatment reviews across franchises.
        </p>
      </div>

      <Card className="border-gray-200 shadow-sm">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search customer, phone, or review..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          Loading reviews...
        </div>
      ) : reviews.length === 0 ? (
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="py-12 text-center text-sm text-gray-500">
            No reviews found.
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
                  <th className="px-6 py-3.5">Review</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {reviews.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() =>
                      router.push(`/treatment-admin/customers/${item.customer_treatment}`)
                    }
                    className="cursor-pointer transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                      {item.date}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">
                        {item.customer_name || `Customer #${item.customer_treatment}`}
                      </div>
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
                      <p className="line-clamp-2">{item.review}</p>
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
                        title="Delete review"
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
    </div>
  );
}
