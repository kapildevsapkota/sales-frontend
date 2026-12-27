"use client";

import { useState, useEffect } from "react";
import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import { OfflinePaymentHistoryItem } from "@/types/offline-sales";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Pencil, Upload } from "lucide-react";
import type { OfflinePaymentMethod } from "./RecordPaymentDialog";

interface EditPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payment: OfflinePaymentHistoryItem | null;
  orderRemainingAmount?: string | number;
  onSuccess?: () => void;
}

export function EditPaymentDialog({
  open,
  onOpenChange,
  payment,
  orderRemainingAmount,
  onSuccess,
}: EditPaymentDialogProps) {
  const [amount, setAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] =
    useState<OfflinePaymentMethod>("cash");
  const [remarks, setRemarks] = useState<string>("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentPaymentAmount = payment
    ? parseFloat(String(payment.amount || "0")) || 0
    : 0;
  const remainingAmount =
    orderRemainingAmount !== undefined && orderRemainingAmount !== null
      ? parseFloat(String(orderRemainingAmount)) || 0
      : null;
  const maxAllowed =
    remainingAmount !== null ? remainingAmount + currentPaymentAmount : null;

  useEffect(() => {
    if (open && payment) {
      setAmount(String(payment.amount || ""));
      setPaymentMethod(
        (payment.payment_method as OfflinePaymentMethod) || "cash"
      );
      setRemarks(payment.remarks || "");
      setScreenshot(null);
    }
  }, [open, payment]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount < 0.01) {
      toast.error("Please enter a valid payment amount (at least 0.01).");
      return;
    }

    if (maxAllowed !== null && parsedAmount > maxAllowed) {
      toast.error(
        `Amount cannot exceed Rs. ${maxAllowed.toLocaleString()} (remaining + current payment).`
      );
      return;
    }

    try {
      setIsSubmitting(true);

      const patchPayment = async (url: string) => {
        if (screenshot) {
          const formData = new FormData();
          formData.append("amount", String(parsedAmount));
          formData.append("payment_method", paymentMethod);
          formData.append("remarks", remarks.trim());
          formData.append("payment_screenshot", screenshot);

          return api.patch(url, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        }

        return api.patch(url, {
          amount: parsedAmount,
          payment_method: paymentMethod,
          remarks: remarks.trim(),
        });
      };

      try {
        await patchPayment(`/api/offline-sales/payments/${payment.id}/`);
      } catch (err: unknown) {
        if (
          isAxiosError(err) &&
          (err.response?.status === 404 || err.response?.status === 301)
        ) {
          await patchPayment(`/api/offline-sales/payments/${payment.id}`);
        } else {
          throw err;
        }
      }

      toast.success("Payment updated successfully.");
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      let msg = "Failed to update payment.";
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
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-blue-600" />
            Edit Payment
          </DialogTitle>
          <DialogDescription>
            {payment?.order_code ? (
              <>
                Update payment for order{" "}
                <span className="font-semibold">{payment.order_code}</span>.
                {maxAllowed !== null && (
                  <>
                    {" "}
                    Max allowed:{" "}
                    <span className="font-semibold text-amber-600">
                      Rs. {maxAllowed.toLocaleString()}
                    </span>
                  </>
                )}
              </>
            ) : (
              "Update payment details."
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="edit-payment-amount">Amount (Rs.)</Label>
            <Input
              id="edit-payment-amount"
              type="number"
              step="0.01"
              min="0.01"
              max={maxAllowed !== null ? maxAllowed : undefined}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-payment-method">Payment Method</Label>
            <Select
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as OfflinePaymentMethod)}
            >
              <SelectTrigger id="edit-payment-method">
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="online">Online / QR</SelectItem>
                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                <SelectItem value="cheque">Cheque</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-payment-screenshot">
              Replace Payment Screenshot (Optional)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="edit-payment-screenshot"
                type="file"
                accept="image/*"
                onChange={(e) => setScreenshot(e.target.files?.[0] || null)}
                className="cursor-pointer"
              />
              {screenshot && (
                <Upload className="h-4 w-4 text-emerald-600 shrink-0" />
              )}
            </div>
            {payment?.payment_screenshot && !screenshot && (
              <p className="text-[11px] text-slate-500">
                Existing receipt will be kept unless you choose a new file.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-payment-remarks">Remarks (Optional)</Label>
            <Textarea
              id="edit-payment-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Received via eSewa, Ref #1234"
              rows={2}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

