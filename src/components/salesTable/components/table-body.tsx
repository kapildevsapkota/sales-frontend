"use client";
import { Eye } from "lucide-react";
import type React from "react";
import { JSX, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { Column, SaleItem } from "@/types/sale";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { DashLocationCell } from "./DashLocationCell";

interface TableBodyProps {
  tableRef: React.RefObject<HTMLTableElement>;
  columns: Column[];
  isLoading: boolean;
  displayData: SaleItem[];
  currentPage: number;
  pageSize: number;
  getValueByColumnId: (
    sale: SaleItem,
    columnId: string,
  ) => string | number | JSX.Element;
  handleStatusChange: (saleId: string, newStatus: string) => void;
  handleLogisticsChange: (saleId: string, logisticsId: string) => void;
  handleEdit: (sale: SaleItem) => void;
  setSelectedPaymentImage: (url: string) => void;
  setShowPaymentImageModal: (show: boolean) => void;
  onLocationUpdate?: (
    saleId: number,
    location: { id: number; name: string },
  ) => void;
  selectedLogisticFilter?: string;
}

const isDarazLogistics = (sale: SaleItem) => {
  const logistics = sale.logistics || sale.logistics_name || "";
  return logistics.toLowerCase().includes("daraz");
};

const normalizeLogisticsForSelect = (logistics?: string | null): string => {
  if (!logistics) return "";

  const normalized = logistics
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, "");

  switch (normalized) {
    case "ydm":
      return "YDM";
    case "dash":
      return "DASH";
    case "ncm":
      return "NCM";
    case "pickndrop":
      return "PicknDrop";
    case "pathao":
      return "Pathao";
    case "daraz":
      return "Daraz";
    case "none":
      return "none";
    default:
      return logistics;
  }
};

export function TableBody({
  tableRef,
  columns,
  isLoading,
  displayData,
  currentPage,
  pageSize,
  getValueByColumnId,
  handleStatusChange,
  handleLogisticsChange,
  handleEdit,
  setSelectedPaymentImage,
  setShowPaymentImageModal,
  onLocationUpdate,
  selectedLogisticFilter,
}: TableBodyProps) {
  const [darazCancelDialog, setDarazCancelDialog] = useState<{
    open: boolean;
    saleId: string | null;
    reason: string;
    isSubmitting: boolean;
  }>({
    open: false,
    saleId: null,
    reason: "",
    isSubmitting: false,
  });

  const handleOrderStatusChange = (sale: SaleItem, newStatus: string) => {
    if (newStatus === "Cancelled" && isDarazLogistics(sale)) {
      setDarazCancelDialog({
        open: true,
        saleId: String(sale.id),
        reason: "",
        isSubmitting: false,
      });
      return;
    }

    handleStatusChange(String(sale.id), newStatus);
  };

  const handleDarazCancelSubmit = async () => {
    if (!darazCancelDialog.saleId) return;

    const reason = darazCancelDialog.reason.trim();
    if (!reason) {
      toast.error("Please provide a cancellation reason.");
      return;
    }

    setDarazCancelDialog((prev) => ({ ...prev, isSubmitting: true }));

    try {
      await api.post(`/api/daraz/orders/${darazCancelDialog.saleId}/cancel/`, {
        reason,
      });
      await handleStatusChange(darazCancelDialog.saleId, "Cancelled");
      toast.success("Daraz order cancelled successfully.");
      setDarazCancelDialog({
        open: false,
        saleId: null,
        reason: "",
        isSubmitting: false,
      });
    } catch (error) {
      console.error("Error cancelling Daraz order:", error);
      toast.error("Failed to cancel Daraz order.");
      setDarazCancelDialog((prev) => ({ ...prev, isSubmitting: false }));
    }
  };

  const closeDarazCancelDialog = () => {
    if (darazCancelDialog.isSubmitting) return;
    setDarazCancelDialog({
      open: false,
      saleId: null,
      reason: "",
      isSubmitting: false,
    });
  };

  // Function to get color based on order status
  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case "Returned By PicknDrop":
        return "bg-red-500"; // Red for returned by customer
      case "Sent to PicknDrop":
        return "bg-blue-500"; // Pink for sent to PicknDrop
      case "Sent to Pathao":
        return "bg-blue-500"; // Blue for sent to Pathao
      case "Sent to Daraz":
        return "bg-amber-500"; // Amber for sent to Daraz
      case "Delivered":
        return "bg-green-500"; // Green for delivered
      case "Sent to Dash":
        return "bg-yellow-500"; // Yellow for sent to YDM
      case "Verified":
        return "bg-purple-500"; // Purple for verified
      case "Rescheduled":
        return "bg-orange-500"; // Orange for rescheduled
      case "Processing":
        return "bg-blue-500"; // Blue for processing
      case "Out For Delivery":
        return "bg-indigo-500"; // Indigo for out for delivery
      case "Returned By YDM":
        return "bg-rose-500"; // Rose for returned by YDM
      case "Rescheduled":
        return "bg-orange-500"; // Orange for rescheduled
      case "Sent to YDM":
        return "bg-yellow-800"; // Blue for sent to YDM
      case "Delivered":
        return "bg-green-500"; // Green for delivered
      case "Confirmed":
        return "bg-emerald-500";
      case "Pending":
        return "bg-yellow-500"; // Yellow for pending
      case "Cancelled":
        return "bg-red-500"; // Red for cancelled
      case "Returned By Customer":
        return "bg-blue-500"; // Blue for returned by customer
      case "Returned By Dash":
        return "bg-purple-500"; // Purple for returned by dash
      case "Returned By Daraz":
        return "bg-fuchsia-500"; // Fuchsia for returned by daraz
      case "Return Pending":
        return "bg-orange-500"; // Orange for return pending
      case "Returned By Pathao":
        return "bg-pink-500"; // Pink for returned by pathao
      default:
        return "bg-gray-500"; // Default color
    }
  };

  return (
    <>
      <table
        ref={tableRef}
        className="w-full border-collapse whitespace-nowrap text-sm"
        style={{ minWidth: "100%" }}
      >
        <thead>
          <tr className="bg-gray-50">
            {columns
              .filter((col) => col.visible)
              .map((column) => (
                <th
                  key={column.id}
                  className="border p-2 text-left relative"
                  style={{
                    width: `${column.width}px`,
                    minWidth: `${column.width}px`,
                  }}
                >
                  <span>{column.label}</span>
                </th>
              ))}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            Array.from({ length: 10 }).map((_, index) => (
              <tr key={`skeleton-${index}`}>
                {columns
                  .filter((col) => col.visible)
                  .map((column) => (
                    <td
                      key={`skeleton-cell-${index}-${column.id}`}
                      className="border p-2"
                      style={{
                        width: `${column.width}px`,
                        minWidth: `${column.width}px`,
                      }}
                    >
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
              </tr>
            ))
          ) : displayData.length > 0 ? (
            displayData.map((sale, index) => (
              <tr key={sale.id} className={index % 2 === 0 ? "" : "bg-gray-50"}>
                {columns
                  .filter((col) => col.visible)
                  .map((column) => (
                    <td
                      key={`${sale.id}-${column.id}`}
                      className="border p-2"
                      style={{
                        width: `${column.width}px`,
                        minWidth: `${column.width}px`,
                      }}
                    >
                      {column.id === "index" ? (
                        (currentPage - 1) * pageSize + index + 1
                      ) : column.id === "order_status" ? (
                        <div className="flex items-center">
                          <Select
                            value={sale.order_status}
                            onValueChange={(value) =>
                              handleOrderStatusChange(sale, value)
                            }
                          >
                            <SelectTrigger className="w-full bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring focus:ring-blue-300">
                              <SelectValue placeholder="Change Status" />
                            </SelectTrigger>
                            <SelectContent className="bg-white border border-gray-300 rounded-md shadow-lg">
                              <SelectItem value="Pending">
                                <span
                                  className={
                                    getOrderStatusColor("Pending") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Pending
                              </SelectItem>
                              <SelectItem value="Confirmed">
                                <span
                                  className={
                                    getOrderStatusColor("Confirmed") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Confirmed
                              </SelectItem>
                              <SelectItem value="Processing">
                                <span
                                  className={
                                    getOrderStatusColor("Processing") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Processing
                              </SelectItem>
                              <SelectItem value="Sent to YDM">
                                <span
                                  className={
                                    getOrderStatusColor("Sent to YDM") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Sent to YDM
                              </SelectItem>
                              <SelectItem value="Sent to Dash">
                                <span
                                  className={
                                    getOrderStatusColor("Sent to Dash") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Sent to Dash
                              </SelectItem>
                              <SelectItem value="Sent to PicknDrop">
                                <span
                                  className={
                                    getOrderStatusColor("Sent to PicknDrop") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Sent to PicknDrop
                              </SelectItem>
                              <SelectItem value="Sent to Pathao">
                                <span
                                  className={
                                    getOrderStatusColor("Sent to Pathao") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Sent to Pathao
                              </SelectItem>
                              <SelectItem value="Sent to Daraz">
                                <span
                                  className={
                                    getOrderStatusColor("Sent to Daraz") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Sent to Daraz
                              </SelectItem>
                              <SelectItem value="Out For Delivery">
                                <span
                                  className={
                                    getOrderStatusColor("Out For Delivery") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Out For Delivery
                              </SelectItem>

                              <SelectItem value="Returned By YDM">
                                <span
                                  className={
                                    getOrderStatusColor("Returned By YDM") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Returned By YDM
                              </SelectItem>
                              <SelectItem value="Returned By PicknDrop">
                                <span
                                  className={
                                    getOrderStatusColor(
                                      "Returned By PicknDrop",
                                    ) +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Returned By PicknDrop
                              </SelectItem>
                              <SelectItem value="Verified">
                                <span
                                  className={
                                    getOrderStatusColor("Verified") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Verified
                              </SelectItem>
                              <SelectItem value="Indrive">
                                <span
                                  className={
                                    getOrderStatusColor("Indrive") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Indrive
                              </SelectItem>
                              <SelectItem value="Delivered">
                                <span
                                  className={
                                    getOrderStatusColor("Delivered") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Delivered
                              </SelectItem>
                              <SelectItem value="Rescheduled">
                                <span
                                  className={
                                    getOrderStatusColor("Rescheduled") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Rescheduled
                              </SelectItem>
                              <SelectItem value="Cancelled">
                                <span
                                  className={
                                    getOrderStatusColor("Cancelled") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Cancelled
                              </SelectItem>
                              <SelectItem value="Returned By Customer">
                                <span
                                  className={
                                    getOrderStatusColor(
                                      "Returned By Customer",
                                    ) +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Returned By Customer
                              </SelectItem>
                              <SelectItem value="Returned By Dash">
                                <span
                                  className={
                                    getOrderStatusColor("Returned By Dash") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Returned By Dash
                              </SelectItem>
                              <SelectItem value="Returned By Daraz">
                                <span
                                  className={
                                    getOrderStatusColor("Returned By Daraz") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Returned By Daraz
                              </SelectItem>
                              <SelectItem value="Return Pending">
                                <span
                                  className={
                                    getOrderStatusColor("Return Pending") +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Return Pending
                              </SelectItem>
                              <SelectItem value="Returned By Pathao">
                                <span
                                  className={
                                    getOrderStatusColor(
                                      "Returned By Pathao",
                                    ) +
                                    " rounded-full w-4 h-4 inline-block mr-2"
                                  }
                                ></span>
                                Returned By Pathao
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      ) : column.id === "logistics_name" ? (
                        <div className="flex items-center">
                          <Select
                            value={normalizeLogisticsForSelect(sale.logistics)}
                            onValueChange={(value) =>
                              handleLogisticsChange(String(sale.id), value)
                            }
                          >
                            <SelectTrigger className="w-full bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring focus:ring-blue-300">
                              <SelectValue placeholder="Change Logistics" />
                            </SelectTrigger>
                            <SelectContent className="bg-white border border-gray-300 rounded-md shadow-lg">
                              <SelectItem value="YDM">YDM</SelectItem>
                              <SelectItem value="DASH">DASH</SelectItem>
                              <SelectItem value="NCM">NCM</SelectItem>
                              <SelectItem value="PicknDrop">
                                PicknDrop
                              </SelectItem>
                              <SelectItem value="Pathao">Pathao</SelectItem>
                              <SelectItem value="Daraz">Daraz</SelectItem>
                              <SelectItem value="none">None</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      ) : column.id === "payment_method" ? (
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col">
                            {sale.payment_method === "Cash on Delivery"
                              ? "COD"
                              : sale.payment_method === "Prepaid"
                                ? "PP"
                                : sale.payment_method === "Office Visit"
                                  ? "OV"
                                  : sale.payment_method}
                            {sale.payment_method === "Prepaid" &&
                              sale.prepaid_amount && (
                                <span className="text-xs text-gray-500">
                                  Rs. {sale.prepaid_amount.toLocaleString()}
                                </span>
                              )}
                          </div>
                          {(sale.payment_method === "Prepaid" ||
                            sale.payment_method === "Office Visit" ||
                            sale.payment_method === "Indrive") &&
                            sale.payment_screenshot && (
                              <Eye
                                className="h-4 w-4 cursor-pointer text-gray-500 hover:text-gray-700"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedPaymentImage(
                                    sale.payment_screenshot,
                                  );
                                  setShowPaymentImageModal(true);
                                }}
                              />
                            )}
                        </div>
                      ) : column.id === "delivery_location" ? (
                        <div className="whitespace-normal break-words">
                          {getValueByColumnId(sale, column.id)}
                        </div>
                      ) : column.id === "edit" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(sale)}
                          className="flex items-center gap-1"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="mr-1"
                          >
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                          Edit
                        </Button>
                      ) : column.id === "product_sold" ? (
                        <div className="whitespace-normal break-words">
                          {sale.order_products.map((item, idx) => (
                            <div key={item.id || idx}>
                              {item.product.name} - {item.quantity}
                            </div>
                          ))}
                        </div>
                      ) : column.id === "location_name" ? (
                        <DashLocationCell
                          key={`${sale.id}-${sale.location_name || ""}`}
                          sale={sale}
                          onLocationUpdate={onLocationUpdate}
                          fallbackLogistics={selectedLogisticFilter}
                        />
                      ) : (
                        getValueByColumnId(sale, column.id)
                      )}
                    </td>
                  ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={columns.filter((col) => col.visible).length}
                className="border p-2 text-center"
              >
                No sales data found
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <Dialog
        open={darazCancelDialog.open}
        onOpenChange={(open) => {
          if (!open) closeDarazCancelDialog();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Daraz Order</DialogTitle>
            <DialogDescription>
              Please provide a reason for cancelling this Daraz order.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="daraz-cancel-reason">Cancellation reason</Label>
            <Textarea
              id="daraz-cancel-reason"
              placeholder="Enter cancellation reason..."
              value={darazCancelDialog.reason}
              onChange={(e) =>
                setDarazCancelDialog((prev) => ({
                  ...prev,
                  reason: e.target.value,
                }))
              }
              disabled={darazCancelDialog.isSubmitting}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={closeDarazCancelDialog}
              disabled={darazCancelDialog.isSubmitting}
            >
              Close
            </Button>
            <Button
              variant="destructive"
              onClick={handleDarazCancelSubmit}
              disabled={darazCancelDialog.isSubmitting}
            >
              {darazCancelDialog.isSubmitting
                ? "Cancelling..."
                : "Cancel Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
