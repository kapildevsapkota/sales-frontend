"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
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
import { Loader2, CreditCard, Upload } from "lucide-react";

export type OfflinePaymentMethod = "cash" | "online" | "cheque" | "bank_transfer";

export interface RecordPaymentOrderTarget {
  id: number;
  order_code: string;
  customer_name?: string;
  remaining_amount: string | number;
  order_status?: string;
}

export interface RecordPaymentCustomerTarget {
  id: number;
  store_name: string;
}

interface RecordPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order?: RecordPaymentOrderTarget | null;
  customer?: RecordPaymentCustomerTarget | null;
  onSuccess?: () => void;
}

export function RecordPaymentDialog({
  open,
  onOpenChange,
  order,
  customer,
  onSuccess,
}: RecordPaymentDialogProps) {
  const remaining = order
    ? parseFloat(String(order.remaining_amount || "0")) || 0
    : null;

  const [amount, setAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] =
    useState<OfflinePaymentMethod>("cash");
  const [remarks, setRemarks] = useState<string>("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setAmount(remaining !== null && remaining > 0 ? String(remaining) : "");
      setPaymentMethod("cash");
      setRemarks("");
      setScreenshot(null);
    }
  }, [open, remaining]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount < 0.01) {
      toast.error("Please enter a valid payment amount (at least 0.01).");
      return;
    }

    if (order) {
      if (order.order_status === "Cancelled") {
        toast.error("Cannot record payment for a cancelled order.");
        return;
      }
      if (remaining !== null && remaining <= 0) {
        toast.error("This order is already fully paid.");
        return;
      }
      if (remaining !== null && parsedAmount > remaining) {
        toast.error(
          `Amount cannot exceed remaining balance (Rs. ${remaining.toLocaleString()}).`
        );
        return;
      }
    } else if (!customer) {
      toast.error("No order or customer selected for payment.");
      return;
    }

    try {
      setIsSubmitting(true);

      if (screenshot) {
        const formData = new FormData();
        if (order) {
          formData.append("order", String(order.id));
        } else if (customer) {
          formData.append("customer", String(customer.id));
        }
        formData.append("amount", String(parsedAmount));
        formData.append("payment_method", paymentMethod);
        if (remarks.trim()) {
          formData.append("remarks", remarks.trim());
        }
        formData.append("payment_screenshot", screenshot);

        await api.post("/api/offline-sales/payments/", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        const payload: Record<string, unknown> = {
          amount: parsedAmount,
          payment_method: paymentMethod,
          remarks: remarks.trim(),
        };
        if (order) {
          payload.order = order.id;
        } else if (customer) {
          payload.customer = customer.id;
        }

        await api.post("/api/offline-sales/payments/", payload);
      }

      toast.success("Payment recorded successfully.");
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      const errorObj = err as {
        response?: { data?: { detail?: string; error?: string; message?: string } };
      };
      const msg =
        errorObj?.response?.data?.detail ||
        errorObj?.response?.data?.error ||
        errorObj?.response?.data?.message ||
        "Failed to record payment. Please check the details and try again.";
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
            <CreditCard className="h-5 w-5 text-emerald-600" />
            Record Payment
          </DialogTitle>
          <DialogDescription>
            {order ? (
              <>
                Order <span className="font-semibold">{order.order_code}</span>
                {order.customer_name ? ` — ${order.customer_name}` : ""}.
                Remaining:{" "}
                <span className="font-semibold text-amber-600">
                  Rs. {(remaining ?? 0).toLocaleString()}
                </span>
              </>
            ) : customer ? (
              <>
                Customer-level payment for{" "}
                <span className="font-semibold">{customer.store_name}</span>.
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="payment-amount">Amount (Rs.)</Label>
            <Input
              id="payment-amount"
              type="number"
              step="0.01"
              min="0.01"
              max={remaining !== null ? remaining : undefined}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="payment-method">Payment Method</Label>
            <Select
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as OfflinePaymentMethod)}
            >
              <SelectTrigger id="payment-method">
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
            <Label htmlFor="payment-screenshot">
              Payment Screenshot (Optional)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="payment-screenshot"
                type="file"
                accept="image/*"
                onChange={(e) => setScreenshot(e.target.files?.[0] || null)}
                className="cursor-pointer"
              />
              {screenshot && <Upload className="h-4 w-4 text-emerald-600 shrink-0" />}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="payment-remarks">Remarks (Optional)</Label>
            <Textarea
              id="payment-remarks"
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
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
