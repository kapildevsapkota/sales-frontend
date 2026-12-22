"use client";

import { useState } from "react";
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
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";

export interface CreatedOfflineCustomer {
  id: number;
  store_name: string;
  phone_number: string;
}

interface CreateOfflineCustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (customer?: CreatedOfflineCustomer) => void;
}

export function CreateOfflineCustomerDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateOfflineCustomerDialogProps) {
  const [storeName, setStoreName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setStoreName("");
    setContactPerson("");
    setPhoneNumber("");
    setAddress("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !storeName.trim() ||
      !contactPerson.trim() ||
      !phoneNumber.trim() ||
      !address.trim()
    ) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await api.post<CreatedOfflineCustomer>(
        "/api/offline-sales/customers/",
        {
          store_name: storeName.trim(),
          contact_person: contactPerson.trim(),
          phone_number: phoneNumber.trim(),
          address: address.trim(),
        }
      );

      toast.success("Offline customer created successfully.");
      resetForm();
      onOpenChange(false);
      onSuccess?.(res.data);
    } catch (err: unknown) {
      const errorObj = err as {
        response?: { data?: { detail?: string; error?: string; message?: string } };
      };
      const msg =
        errorObj?.response?.data?.detail ||
        errorObj?.response?.data?.error ||
        errorObj?.response?.data?.message ||
        "Failed to create customer. Please check the details.";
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
            <UserPlus className="h-5 w-5 text-blue-600" />
            Add Offline Customer
          </DialogTitle>
          <DialogDescription>
            Create a new retail store / offline customer account.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="customer-store-name">Store Name *</Label>
            <Input
              id="customer-store-name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="e.g. Himalayan Mart"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="customer-contact-person">Contact Person *</Label>
            <Input
              id="customer-contact-person"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="e.g. Ramesh Thapa"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="customer-phone">Phone Number *</Label>
            <Input
              id="customer-phone"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="e.g. 9800000000"
              maxLength={20}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="customer-address">Address *</Label>
            <Input
              id="customer-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. New Baneshwor, Kathmandu"
              required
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
              Create Customer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
