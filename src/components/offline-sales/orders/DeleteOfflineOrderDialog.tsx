"use client";

import { useState } from "react";
import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import { OfflineOrder } from "@/types/offline-sales";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface DeleteOfflineOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfflineOrder | null;
  onSuccess?: () => void;
}

export function DeleteOfflineOrderDialog({
  open,
  onOpenChange,
  order,
  onSuccess,
}: DeleteOfflineOrderDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!order) return;

    const identifier = encodeURIComponent(order.order_code || String(order.id));

    try {
      setIsDeleting(true);
      try {
        await api.delete(`/api/offline-sales/orders/${identifier}/`);
      } catch (err: unknown) {
        if (
          isAxiosError(err) &&
          (err.response?.status === 404 || err.response?.status === 301)
        ) {
          await api.delete(`/api/offline-sales/orders/${identifier}`);
        } else {
          throw err;
        }
      }

      toast.success(`Order ${order.order_code} deleted successfully.`);
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      let msg = "Failed to delete offline order.";
      if (isAxiosError<{ detail?: string; error?: string; message?: string }>(err)) {
        msg =
          err.response?.data?.detail ||
          err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          msg;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-rose-600">
            <Trash2 className="h-5 w-5" />
            Delete Order {order?.order_code}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete offline
            order{" "}
            <span className="font-semibold text-slate-900 dark:text-white">
              {order?.order_code}
            </span>
            {order?.customer_name ? ` for ${order.customer_name}` : ""}
            {order?.total_amount
              ? ` (Rs. ${parseFloat(order.total_amount).toLocaleString()})`
              : ""}
            .
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-600"
          >
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete Order
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

