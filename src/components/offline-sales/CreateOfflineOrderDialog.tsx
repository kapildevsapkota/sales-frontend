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
import { Loader2, ShoppingBag, Plus, Trash2, UserPlus, Check } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import {
  CreateOfflineCustomerDialog,
  type CreatedOfflineCustomer,
} from "./CreateOfflineCustomerDialog";
import type { OfflinePaymentMethod } from "./RecordPaymentDialog";

interface CustomerOption {
  id: number;
  store_name: string;
  phone_number: string;
}

interface InventoryOption {
  inventory_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
}

interface OrderItemRow {
  inventory_id: string;
  quantity: string;
}

interface CreateOfflineOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CreateOfflineOrderDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateOfflineOrderDialogProps) {
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [inventoryList, setInventoryList] = useState<InventoryOption[]>([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);
  const [isLoadingInventory, setIsLoadingInventory] = useState(false);

  const [customerId, setCustomerId] = useState<string>("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerOption | null>(null);
  const [customerSearch, setCustomerSearch] = useState<string>("");
  const debouncedCustomerSearch = useDebounce(customerSearch, 300);
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [isCreateCustomerOpen, setIsCreateCustomerOpen] = useState(false);
  const [orderDate, setOrderDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [items, setItems] = useState<OrderItemRow[]>([
    { inventory_id: "", quantity: "1" },
  ]);
  const [totalAmount, setTotalAmount] = useState<string>("");
  const [paidAmount, setPaidAmount] = useState<string>("0");
  const [paymentMethod, setPaymentMethod] =
    useState<OfflinePaymentMethod>("cash");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [remarks, setRemarks] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    const loadInventory = async () => {
      try {
        setIsLoadingInventory(true);
        const invRes = await api.get("/api/sales/products/");
        const invData = Array.isArray(invRes.data)
          ? invRes.data
          : invRes.data?.results || [];
        setInventoryList(invData);
      } catch {
        toast.error("Failed to load products.");
      } finally {
        setIsLoadingInventory(false);
      }
    };

    loadInventory();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const searchCustomers = async () => {
      try {
        setIsLoadingCustomers(true);
        const custRes = await api.get("/api/offline-sales/customers/", {
          params: {
            is_active: true,
            search: debouncedCustomerSearch.trim() || undefined,
            page_size: 20,
          },
        });
        const custData = Array.isArray(custRes.data)
          ? custRes.data
          : custRes.data?.results || [];
        setCustomers(custData);
      } catch {
        toast.error("Failed to search customers.");
      } finally {
        setIsLoadingCustomers(false);
      }
    };

    searchCustomers();
  }, [open, debouncedCustomerSearch]);

  const resetForm = () => {
    setCustomerId("");
    setSelectedCustomer(null);
    setCustomerSearch("");
    setIsCustomerDropdownOpen(false);
    setOrderDate(new Date().toISOString().split("T")[0]);
    setItems([{ inventory_id: "", quantity: "1" }]);
    setTotalAmount("");
    setPaidAmount("0");
    setPaymentMethod("cash");
    setScreenshot(null);
    setRemarks("");
  };

  const addItemRow = () => {
    setItems((prev) => [...prev, { inventory_id: "", quantity: "1" }]);
  };

  const removeItemRow = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItemRow = (
    index: number,
    field: keyof OrderItemRow,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const getInventoryLabel = (inv: InventoryOption) => {
    return `${inv.product_name} (Stock: ${inv.quantity})`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerId) {
      toast.error("Please select a customer.");
      return;
    }

    const parsedItems = items
      .filter((it) => it.inventory_id && parseInt(it.quantity, 10) >= 1)
      .map((it) => ({
        inventory_id: parseInt(it.inventory_id, 10),
        quantity: parseInt(it.quantity, 10),
      }));

    if (parsedItems.length === 0) {
      toast.error("Please add at least one valid inventory item.");
      return;
    }

    const total = parseFloat(totalAmount);
    const paid = parseFloat(paidAmount || "0");
    if (isNaN(total) || total < 0) {
      toast.error("Please enter a valid total amount.");
      return;
    }
    if (isNaN(paid) || paid < 0 || paid > total) {
      toast.error("Paid amount must be between 0 and total amount.");
      return;
    }

    try {
      setIsSubmitting(true);

      if (screenshot) {
        const formData = new FormData();
        formData.append("customer", customerId);
        if (orderDate) formData.append("order_date", orderDate);
        formData.append("total_amount", String(total));
        formData.append("paid_amount", String(paid));
        formData.append("payment_method", paymentMethod);
        if (remarks.trim()) formData.append("remarks", remarks.trim());
        parsedItems.forEach((item, index) => {
          formData.append(
            `items[${index}]inventory_id`,
            String(item.inventory_id)
          );
          formData.append(`items[${index}]quantity`, String(item.quantity));
        });
        formData.append("payment_screenshot", screenshot);

        await api.post("/api/offline-sales/orders/", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        await api.post("/api/offline-sales/orders/", {
          customer: parseInt(customerId, 10),
          order_date: orderDate || undefined,
          total_amount: total,
          paid_amount: paid,
          payment_method: paymentMethod,
          remarks: remarks.trim(),
          items: parsedItems,
        });
      }

      toast.success("Offline order created successfully.");
      resetForm();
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
        "Failed to create offline order.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-[540px] max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-emerald-600" />
            Create Offline Order
          </DialogTitle>
          <DialogDescription>
            Place a new offline sales order and optionally record an initial
            payment.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5 relative">
              <div className="flex items-center justify-between">
                <Label>Customer *</Label>
                <button
                  type="button"
                  onClick={() => setIsCreateCustomerOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  New Customer
                </button>
              </div>
              <Input
                value={
                  selectedCustomer && !isCustomerDropdownOpen
                    ? `${selectedCustomer.store_name} (${selectedCustomer.phone_number})`
                    : customerSearch
                }
                onFocus={() => {
                  setIsCustomerDropdownOpen(true);
                  if (selectedCustomer) {
                    setCustomerSearch("");
                  }
                }}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  setIsCustomerDropdownOpen(true);
                }}
                placeholder="Search customer by name or phone..."
              />
              {isCustomerDropdownOpen && (
                <div className="absolute z-50 w-full mt-1 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-lg max-h-48 overflow-y-auto">
                  {isLoadingCustomers ? (
                    <div className="px-3 py-2.5 text-xs text-slate-500 flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Searching...
                    </div>
                  ) : customers.length === 0 ? (
                    <div className="p-3 text-center space-y-2">
                      <p className="text-xs text-slate-500">
                        No customer found.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setIsCustomerDropdownOpen(false);
                          setIsCreateCustomerOpen(true);
                        }}
                        className="h-7 text-xs gap-1"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Create Customer
                      </Button>
                    </div>
                  ) : (
                    customers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCustomerId(String(c.id));
                          setSelectedCustomer(c);
                          setIsCustomerDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-neutral-800 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          {c.store_name}{" "}
                          <span className="text-xs text-slate-500">
                            ({c.phone_number})
                          </span>
                        </span>
                        {customerId === String(c.id) && (
                          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="order-date">Order Date</Label>
              <Input
                id="order-date"
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Items *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addItemRow}
                className="h-7 text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </Button>
            </div>

            <div className="space-y-2">
              {items.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Select
                    value={row.inventory_id}
                    onValueChange={(v) =>
                      updateItemRow(idx, "inventory_id", v)
                    }
                    disabled={isLoadingInventory}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select inventory item" />
                    </SelectTrigger>
                    <SelectContent>
                      {inventoryList.map((inv) => (
                        <SelectItem
                          key={inv.inventory_id}
                          value={String(inv.inventory_id)}
                        >
                          {getInventoryLabel(inv)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Input
                    type="number"
                    min="1"
                    value={row.quantity}
                    onChange={(e) =>
                      updateItemRow(idx, "quantity", e.target.value)
                    }
                    className="w-20"
                    placeholder="Qty"
                    required
                  />

                  {items.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeItemRow(idx)}
                      className="h-9 w-9 text-rose-500 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="order-total">Total Amount *</Label>
              <Input
                id="order-total"
                type="number"
                step="0.01"
                min="0"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="order-paid">Initial Paid</Label>
              <Input
                id="order-paid"
                type="number"
                step="0.01"
                min="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <Select
                value={paymentMethod}
                onValueChange={(v) =>
                  setPaymentMethod(v as OfflinePaymentMethod)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="online">Online / QR</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="order-screenshot">
              Payment Screenshot (Optional)
            </Label>
            <Input
              id="order-screenshot"
              type="file"
              accept="image/*"
              onChange={(e) => setScreenshot(e.target.files?.[0] || null)}
              className="cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="order-remarks">Remarks (Optional)</Label>
            <Textarea
              id="order-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Credit for 30 days"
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
              Create Order
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      <CreateOfflineCustomerDialog
        open={isCreateCustomerOpen}
        onOpenChange={setIsCreateCustomerOpen}
        onSuccess={(created?: CreatedOfflineCustomer) => {
          if (created) {
            setCustomers((prev) => [created, ...prev]);
            setCustomerId(String(created.id));
            setSelectedCustomer(created);
            setIsCustomerDropdownOpen(false);
          }
        }}
      />
    </Dialog>
  );
}
