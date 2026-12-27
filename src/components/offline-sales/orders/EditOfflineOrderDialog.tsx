"use client";

import { useState, useEffect } from "react";
import { isAxiosError } from "axios";
import { api } from "@/lib/api";
import { OfflineOrder } from "@/types/offline-sales";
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
import { Loader2, Pencil, Plus, Trash2, Check } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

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
  product_name?: string;
  quantity: string;
}

interface EditOfflineOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: OfflineOrder | null;
  onSuccess?: () => void;
}

const ORDER_STATUS_OPTIONS = [
  "Pending",
  "Processing",
  "Delivered",
  "Cancelled",
];

function extractErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError<Record<string, unknown>>(err)) {
    const data = err.response?.data;
    if (data) {
      if (typeof data.detail === "string") return data.detail;
      if (typeof data.error === "string") return data.error;
      if (typeof data.message === "string") return data.message;
      const firstKey = Object.keys(data)[0];
      if (firstKey) {
        const val = data[firstKey];
        if (Array.isArray(val) && typeof val[0] === "string") {
          return `${firstKey}: ${val[0]}`;
        }
        if (typeof val === "string") {
          return `${firstKey}: ${val}`;
        }
      }
    }
    if (err.message) return err.message;
  } else if (err instanceof Error) {
    return err.message;
  }
  return fallback;
}

export function EditOfflineOrderDialog({
  open,
  onOpenChange,
  order,
  onSuccess,
}: EditOfflineOrderDialogProps) {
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

  const [orderDate, setOrderDate] = useState<string>("");
  const [orderStatus, setOrderStatus] = useState<string>("Pending");
  const [items, setItems] = useState<OrderItemRow[]>([
    { inventory_id: "", quantity: "1" },
  ]);
  const [totalAmount, setTotalAmount] = useState<string>("");
  const [remarks, setRemarks] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync form state when dialog opens with an order
  useEffect(() => {
    if (!open || !order) return;

    setCustomerId(String(order.customer));
    setSelectedCustomer({
      id: order.customer,
      store_name: order.customer_name,
      phone_number: order.customer_phone,
    });
    setCustomerSearch("");
    setIsCustomerDropdownOpen(false);
    setOrderDate(order.order_date || "");
    setOrderStatus(order.order_status || "Pending");
    setTotalAmount(order.total_amount || "0");
    setRemarks(order.remarks || "");

    if (order.items && order.items.length > 0) {
      setItems(
        order.items.map((item) => ({
          inventory_id: String(item.inventory ?? item.product_id ?? ""),
          product_name: item.product_name,
          quantity: String(item.quantity),
        }))
      );
    } else {
      setItems([{ inventory_id: "", quantity: "1" }]);
    }
  }, [open, order]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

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
    if (isNaN(total) || total < 0) {
      toast.error("Please enter a valid total amount.");
      return;
    }

    const identifier = encodeURIComponent(order.order_code || String(order.id));
    const payload = {
      customer: parseInt(customerId, 10),
      order_date: orderDate || undefined,
      order_status: orderStatus,
      total_amount: total,
      remarks: remarks.trim(),
      items: parsedItems,
    };

    try {
      setIsSubmitting(true);

      try {
        await api.patch(`/api/offline-sales/orders/${identifier}/`, payload);
      } catch (err: unknown) {
        if (
          isAxiosError(err) &&
          (err.response?.status === 404 || err.response?.status === 301)
        ) {
          await api.patch(`/api/offline-sales/orders/${identifier}`, payload);
        } else {
          throw err;
        }
      }

      toast.success(`Order ${order.order_code} updated successfully.`);
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      toast.error(extractErrorMessage(err, "Failed to update offline order."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusOptions = ORDER_STATUS_OPTIONS.includes(orderStatus)
    ? ORDER_STATUS_OPTIONS
    : [orderStatus, ...ORDER_STATUS_OPTIONS];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-[540px] max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-purple-600" />
            Edit Order {order?.order_code}
          </DialogTitle>
          <DialogDescription>
            Update customer, order date, status, items, or total amount.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5 relative">
              <Label>Customer *</Label>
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
                    <p className="p-3 text-xs text-center text-slate-500">
                      No customer found.
                    </p>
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
              <Label htmlFor="edit-order-date">Order Date</Label>
              <Input
                id="edit-order-date"
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-order-total">Total Amount *</Label>
              <Input
                id="edit-order-total"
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
              <Label htmlFor="edit-order-status">Order Status</Label>
              <Select value={orderStatus} onValueChange={setOrderStatus}>
                <SelectTrigger id="edit-order-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              {items.map((row, idx) => {
                const hasInList = inventoryList.some(
                  (inv) => String(inv.inventory_id) === row.inventory_id
                );
                return (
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
                        {!hasInList && row.inventory_id && (
                          <SelectItem value={row.inventory_id}>
                            {row.product_name || `Item #${row.inventory_id}`}
                          </SelectItem>
                        )}
                        {inventoryList.map((inv) => (
                          <SelectItem
                            key={inv.inventory_id}
                            value={String(inv.inventory_id)}
                          >
                            {inv.product_name} (Stock: {inv.quantity})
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
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-order-remarks">Remarks (Optional)</Label>
            <Textarea
              id="edit-order-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Order remarks..."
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
              className="bg-purple-600 hover:bg-purple-700 text-white"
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

