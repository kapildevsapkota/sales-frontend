"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { CustomerTreatment, CustomerTreatmentListItem } from "@/types/treatment";
import {
  getCustomerTreatments,
  getCustomerTreatmentById,
  deleteCustomerTreatment,
} from "@/api/treatment";
import { CustomerTreatmentForm } from "./CustomerTreatmentForm";
import { TreatmentDetailView } from "./TreatmentDetailView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Plus,
  Loader2,
  Eye,
  Trash2,
  Phone,
  Activity,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import DateRangePicker from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { toast } from "sonner";

import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";

interface Props {
  treatmentType?: string;
  title?: string;
  readOnly?: boolean;
  openCustomerDetailsInPage?: boolean;
  showFranchiseColumn?: boolean;
}

export default function TreatmentStaffManager({
  treatmentType,
  title = "Customer Treatments",
  readOnly = false,
  openCustomerDetailsInPage = true,
  showFranchiseColumn = false,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerTreatmentListItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] =
    useState<CustomerTreatmentListItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);

  // Filters state based on django CustomerTreatmentFilter
  const [page, setPage] = useState<number>(1);
  const [selectedTreatmentType, setSelectedTreatmentType] = useState<string>(
    treatmentType || "all",
  );
  const [selectedPackage, setSelectedPackage] = useState<string>("all");
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<string>("all");
  const [useReviewFilter, setUseReviewFilter] = useState<string>("all");
  const [franchise, setFranchise] = useState("");
  const [serviceBy, setServiceBy] = useState("");
  const [ordering, setOrdering] = useState<"created_at" | "-created_at" | "name" | "-name">("-created_at");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [franchiseOptions, setFranchiseOptions] = useState<{ id: number; name: string; short_form?: string | null }[]>([]);

  useEffect(() => {
    if (!showFranchiseColumn) return;
    api
      .get<{ id: number; name: string; short_form?: string | null }[] | { results?: { id: number; name: string; short_form?: string | null }[] }>("/api/account/franchises/")
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data.results || [];
        setFranchiseOptions(list);
      })
      .catch(() => {});
  }, [showFranchiseColumn]);

  const activeType =
    treatmentType ||
    (selectedTreatmentType !== "all" ? selectedTreatmentType : undefined);
  const filterParams = {
    search: search || undefined,
    treatment_type: activeType,
    package: selectedPackage !== "all" ? selectedPackage : undefined,
    payment_method:
      selectedPaymentMethod !== "all" ? selectedPaymentMethod : undefined,
    use_review:
      useReviewFilter === "true"
        ? true
        : useReviewFilter === "false"
          ? false
          : undefined,
    start_date: dateRange?.from ? dateRange.from.toISOString() : undefined,
    end_date: dateRange?.to ? dateRange.to.toISOString() : undefined,
    franchise: franchise || undefined,
    service_by: serviceBy || undefined,
    ordering,
    page: page,
  };

  const {
    data: treatmentData,
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: ["customer_treatments", filterParams],
    queryFn: () => getCustomerTreatments(filterParams),
  });

  const {
    data: selectedCustomerDetails,
    isLoading: loadingCustomerDetails,
    error: customerDetailsError,
    refetch: refetchCustomerDetails,
  } = useQuery({
    queryKey: ["customer_treatment_detail", selectedCustomer?.id],
    queryFn: () => getCustomerTreatmentById(selectedCustomer!.id),
    enabled: Boolean(selectedCustomer && !openCustomerDetailsInPage),
  });

  const customers = treatmentData?.results || [];
  const totalCount = treatmentData?.count || 0;
  const hasNext = Boolean(treatmentData?.next);
  const hasPrevious = Boolean(treatmentData?.previous);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedTreatmentType(treatmentType || "all");
    setSelectedPackage("all");
    setSelectedPaymentMethod("all");
    setFranchise("");
    setServiceBy("");
    setOrdering("-created_at");
    setDateRange(undefined);
    setPage(1);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    refetch();
  };

  const handleDelete = async (id: number, name: string) => {
    setDeleteTarget({ id, name });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { id, name } = deleteTarget;
    setDeletingId(id);
    setDeleteTarget(null);
    try {
      await deleteCustomerTreatment(id);
      toast.success(`Treatment record for ${name} deleted successfully.`);
      if (selectedCustomer?.id === id) {
        setSelectedCustomer(null);
      }
      refetch();
    } catch (err: any) {
      toast.error("Failed to delete record.");
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusBadge = (status: CustomerTreatment["payment_status"]) => {
    switch (status) {
      case "Paid":
        return <Badge className="bg-emerald-500 text-white">Paid</Badge>;
      case "Partial":
        return <Badge className="bg-amber-500 text-white">Partial</Badge>;
      case "Pending":
        return <Badge className="bg-rose-500 text-white">Pending</Badge>;
      case "Free":
        return <Badge className="bg-purple-500 text-white">Free</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Render detail view if a customer is selected
  if (selectedCustomer) {
    if (loadingCustomerDetails) {
      return <div className="flex min-h-64 items-center justify-center gap-2 text-gray-500"><Loader2 className="h-5 w-5 animate-spin text-teal-600" />Loading customer details...</div>;
    }
    if (customerDetailsError || !selectedCustomerDetails) {
      return <div className="space-y-4"><Button variant="outline" onClick={() => setSelectedCustomer(null)}>Back to customers</Button><p className="text-sm text-rose-600">Could not load full customer details.</p></div>;
    }
    return (
      <TreatmentDetailView
        customer={selectedCustomerDetails}
        onBack={() => setSelectedCustomer(null)}
        onRefresh={() => { void refetchCustomerDetails(); void refetch(); }}
      />
    );
  }

  const openCustomerDetails = (customer: CustomerTreatmentListItem) => {
    if (openCustomerDetailsInPage) router.push(`/treatment-staff/customers/${customer.id}`);
    else setSelectedCustomer(customer);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Register patients, track periodic 4-day progress photos, and manage
            billing.
          </p>
        </div>
        {!pathname.startsWith("/treatment-admin") && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() =>
                router.push(
                  pathname.startsWith("/admin/treatments")
                    ? "/admin/treatments/transfers"
                    : "/treatment-staff/transfers",
                )
              }
              className="cursor-pointer gap-2"
            >
              Transfer Logs
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                router.push(
                  pathname.startsWith("/admin/treatments")
                    ? "/admin/treatments/reports"
                    : "/admin/treatments/reports",
                )
              }
              className="cursor-pointer gap-2"
            >
              Reports
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                router.push(
                  pathname.startsWith("/admin/treatments")
                    ? "/admin/treatments/follow-ups"
                    : "/treatment-staff/follow-ups",
                )
              }
              className="cursor-pointer gap-2"
            >
              Follow-Ups
            </Button>
            {!readOnly && (
              <Button
                onClick={() => {
                  setEditingCustomer(null);
                  setIsFormOpen(true);
                }}
                className="cursor-pointer bg-teal-600 hover:bg-teal-700 text-white gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" /> New Customer Treatment
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Filter and Search Controls */}
      <Card className="shadow-sm border-gray-200">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3">
            {/* Top row: Search, Treatment Type, Package */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name or phone..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="pl-9 bg-white"
                />
              </div>

              {/* Treatment Type Filter (Hidden if page forces specific treatmentType) */}
              {!treatmentType && (
                <Select
                  value={selectedTreatmentType}
                  onValueChange={(val) => {
                    setSelectedTreatmentType(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="All Treatment Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Treatment Types</SelectItem>
                    <SelectItem value="package_member">Package Member</SelectItem>
                    <SelectItem value="bottle_member">Bottle Member</SelectItem>
                    <SelectItem value="home_oil">Home Oil</SelectItem>
                    <SelectItem value="one_time_service">
                      One Time Service
                    </SelectItem>
                    <SelectItem value="bottle_by_service">
                      Bottle By Service
                    </SelectItem>
                    <SelectItem value="free_service">Free Service</SelectItem>
                  </SelectContent>
                </Select>
              )}

              {/* Package Filter */}
              <Select
                value={selectedPackage}
                onValueChange={(val) => {
                  setSelectedPackage(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="All Packages" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Packages</SelectItem>
                  <SelectItem value="one_month">1 Month</SelectItem>
                  <SelectItem value="two_month">2 Month</SelectItem>
                  <SelectItem value="three_month">3 Month</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Payment, date, ownership, and ordering filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Payment Method Filter */}
              <Select
                value={useReviewFilter}
                onValueChange={(val) => {
                  setUseReviewFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Use Review" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Use Review</SelectItem>
                  <SelectItem value="true">Use Review: Yes</SelectItem>
                  <SelectItem value="false">Use Review: No</SelectItem>
                </SelectContent>
              </Select>
              {/* Date Range Picker */}
              <DateRangePicker
                value={dateRange}
                onChange={(range) => {
                  setDateRange(range);
                  setPage(1);
                }}
                clearable
                emptyLabel="Filter by date range"
                className="w-full"
              />

              {showFranchiseColumn && (
                <Select
                  value={franchise || "all"}
                  onValueChange={(val) => {
                    setFranchise(val === "all" ? "" : val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="All Franchises" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Franchises</SelectItem>
                    {franchiseOptions.map((f) => (
                      <SelectItem key={f.id} value={String(f.id)}>
                        {f.name}
                        {f.short_form ? ` (${f.short_form})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Reset Button */}
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
                className="w-full gap-1.5 text-xs text-gray-600 h-10"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Customer Treatments Table */}
      <Card className="shadow-sm border-gray-200 overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
              <span>Loading treatment records...</span>
            </div>
          ) : customers.length === 0 ? (
            <div className="text-center py-16 text-gray-500 space-y-2">
              <Activity className="w-10 h-10 mx-auto text-gray-300 stroke-1" />
              <p className="font-medium text-gray-700">
                No customer treatment records found
              </p>
              <p className="text-xs text-gray-400">
                Click "New Customer Treatment" above to register a patient.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-slate-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b">
                  <tr>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-6 py-3.5">Customer</th>
                    {showFranchiseColumn && (
                      <th className="px-6 py-3.5">Franchise</th>
                    )}
                    <th className="px-6 py-3.5">Treatment Type</th>
                    <th className="px-6 py-3.5">Total / Paid</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {customers.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() =>
                        router.push(
                          pathname.startsWith("/admin/treatments")
                            ? `/admin/treatments/${c.id}`
                            : pathname.startsWith("/treatment-admin")
                              ? `/treatment-admin/customers/${c.id}`
                              : `/treatment-staff/customers/${c.id}`,
                        )
                      }
                      className="cursor-pointer hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="whitespace-nowrap px-6 py-4 text-gray-900">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-gray-900">
                            {new Date(c.created_at).toLocaleDateString()}
                          </span>
                          <span className="text-sm text-gray-900">
                            {new Date(c.created_at).toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-900">
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900">
                            {c.name}
                          </span>
                          <span className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-gray-400" />
                            {c.phone_number}
                          </span>
                          <span className="mt-0.5 text-xs text-gray-500">
                            By: {c.service_by_name || "—"}
                          </span>
                        </div>
                      </td>
                      {showFranchiseColumn && (
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-700">
                          {c.franchise_details?.name || "—"}
                        </td>
                      )}
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-800">
                            {c.packages_count} treatment {c.packages_count === 1 ? "package" : "packages"}
                          </span>
                          <span className="text-xs text-teal-600">
                            {(c.packages || []).map((pkg) => `${pkg.package_display || pkg.treatment_type_display || pkg.treatment_type}${pkg.total_months ? ` (${pkg.total_months} mo)` : ""}`).join(" · ") || "No packages"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900">Rs. {(c.calculated_total_amount || 0).toLocaleString()}</span>
                          <span className="text-xs text-emerald-600">Paid: Rs. {(c.total_paid || 0).toLocaleString()}</span>
                          <span className="text-xs text-rose-600">Due: Rs. {(c.due_amount || 0).toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(c.payment_status)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(
                                pathname.startsWith("/admin/treatments")
                                  ? `/admin/treatments/${c.id}`
                                  : pathname.startsWith("/treatment-admin")
                                    ? `/treatment-admin/customers/${c.id}`
                                    : `/treatment-staff/customers/${c.id}`,
                              );
                            }}
                            className="h-8 cursor-pointer gap-1.5 text-xs text-teal-700 hover:text-teal-800 border-teal-200 bg-teal-50/50 hover:bg-teal-100"
                          >
                            <Eye className="w-3.5 h-3.5" /> View{" "}
                            {readOnly ? "Details" : "& Upload"}
                          </Button>
                          {!readOnly && (
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={deletingId === c.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(c.id, c.name);
                              }}
                              className="h-8 w-8 cursor-pointer text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                            >
                              {deletingId === c.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {totalCount > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t bg-slate-50/60">
              <p className="text-sm text-gray-500">
                Showing{" "}
                <span className="font-semibold text-gray-800">{customers.length}</span>{" "}
                of{" "}
                <span className="font-semibold text-gray-800">{totalCount}</span>{" "}
                results
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!hasPrevious || page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 gap-1 text-xs font-medium border-gray-200 hover:bg-gray-100 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </Button>
                <div className="flex items-center justify-center min-w-[72px] h-8 px-3 rounded-md border border-gray-200 bg-white text-xs font-semibold text-gray-700 select-none">
                  Page {page}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!hasNext || loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 px-3 gap-1 text-xs font-medium border-gray-200 hover:bg-gray-100 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Form Modal */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-4 border-b shrink-0">
            <DialogTitle>
              {editingCustomer
                ? "Edit Customer Treatment"
                : "New Customer Treatment Record"}
            </DialogTitle>
          </DialogHeader>
          <CustomerTreatmentForm
            initialData={editingCustomer}
            onSuccess={() => {
              setIsFormOpen(false);
              refetch();
            }}
            onCancel={() => setIsFormOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600">
              <Trash2 className="w-5 h-5" />
              Delete Treatment Record
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600 text-sm leading-relaxed">
              Are you sure you want to permanently delete the treatment record for{" "}
              <span className="font-semibold text-gray-900">
                {deleteTarget?.name}
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setDeleteTarget(null)}
              className="border-gray-200"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-rose-600 hover:bg-rose-700 text-white gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Delete Record
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
