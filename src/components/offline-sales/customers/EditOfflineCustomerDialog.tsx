"use client";

import { useState, useEffect } from "react";
import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import { OfflineCustomer } from "@/types/offline-sales";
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
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Pencil } from "lucide-react";

interface EditOfflineCustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: OfflineCustomer | null;
  onSuccess?: () => void;
}

export function EditOfflineCustomerDialog({
  open,
  onOpenChange,
  customer,
  onSuccess,
}: EditOfflineCustomerDialogProps) {
  const [storeName, setStoreName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open && customer) {
      setStoreName(customer.store_name || "");
      setContactPerson(customer.contact_person || "");
      setPhoneNumber(customer.phone_number || "");
      setAddress(customer.address || "");
      setIsActive(Boolean(customer.is_active));
    }
  }, [open, customer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;

    if (
      !storeName.trim() ||
      !contactPerson.trim() ||
      !phoneNumber.trim() ||
      !address.trim()
    ) {
      toast.error("Please fill in all required fields.");
      return;
    }

    const payload = {
      store_name: storeName.trim(),
      contact_person: contactPerson.trim(),
      phone_number: phoneNumber.trim(),
      address: address.trim(),
      is_active: isActive,
    };

    try {
      setIsSubmitting(true);
      try {
        await api.patch(`/api/offline-sales/customers/${customer.id}/`, payload);
      } catch (err: unknown) {
        if (
          isAxiosError(err) &&
          (err.response?.status === 404 || err.response?.status === 301)
        ) {
          await api.patch(
            `/api/offline-sales/customers/${customer.id}`,
            payload
          );
        } else {
          throw err;
        }
      }

      toast.success("Customer updated successfully.");
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      let msg = "Failed to update customer.";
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
            Edit Offline Customer
          </DialogTitle>
          <DialogDescription>
            Update store details, contact info, or active status.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="edit-customer-store-name">Store Name *</Label>
            <Input
              id="edit-customer-store-name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="e.g. Himalayan Mart"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-customer-contact-person">Contact Person *</Label>
            <Input
              id="edit-customer-contact-person"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="e.g. Ramesh Thapa"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-customer-phone">Phone Number *</Label>
            <Input
              id="edit-customer-phone"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="e.g. 9800000000"
              maxLength={20}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-customer-address">Address *</Label>
            <Input
              id="edit-customer-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. New Baneshwor, Kathmandu"
              required
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-neutral-800 p-3">
            <div className="space-y-0.5">
              <Label htmlFor="edit-customer-active" className="text-sm font-medium">
                Active Status
              </Label>
              <p className="text-xs text-slate-500">
                Inactive customers cannot place new orders.
              </p>
            </div>
            <Switch
              id="edit-customer-active"
              checked={isActive}
              onCheckedChange={setIsActive}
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

