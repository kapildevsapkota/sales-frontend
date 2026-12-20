"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CustomerTreatment, TreatmentPackage, TreatmentType, PackageChoice, PaymentMethod, CreatePackagePayload, UpdateTreatmentPackagePayload } from "@/types/treatment";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { createComplaint, createCustomerReview, createTreatmentPackage, getTreatmentImages, getTreatmentPayments, toggleCustomerUseReview, transferCustomer, updateTreatmentPackage } from "@/api/treatment";
import { PeriodicImageUploader } from "./PeriodicImageUploader";
import CustomerComplaintsSection from "./CustomerComplaintsSection";
import CustomerReviewsSection from "./CustomerReviewsSection";
import { PaymentRecordForm } from "./PaymentRecordForm";
import { CustomerTreatmentForm } from "./CustomerTreatmentForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, PlusCircle, User, Phone, MapPin, CreditCard, Loader2, Pencil, MessageSquareWarning } from "lucide-react";
import { toast } from "sonner";

interface Props { customer: CustomerTreatment; onBack: () => void; onRefresh: () => void; }

const typeNames: Record<TreatmentType, string> = {
  package_member: "Package Member", bottle_member: "Bottle Member", home_oil: "Home Oil",
  one_time_service: "One Time Service", free_service: "Free Service", bottle_by_service: "Bottle By Service",
};
const prices: Record<PackageChoice, string> = { one_month: "5000", two_month: "8000", three_month: "12000" };
const getPackageTitle = (pkg: TreatmentPackage) => {
  if (pkg.treatment_type === "package_member" && pkg.total_months != null) {
    const monthsLabel = pkg.total_months === 1 ? "Month" : "Months";
    const total = Number(pkg.calculated_total_amount ?? pkg.total_amount ?? pkg.package_price ?? 0).toLocaleString();
    return `${pkg.total_months} ${monthsLabel} - Rs. ${total}`;
  }
  return pkg.package_display || pkg.treatment_type_display || typeNames[pkg.treatment_type];
};

export const TreatmentDetailView: React.FC<Props> = ({ customer, onBack, onRefresh }) => {
  const packages = customer.packages || [];
  const [selectedPkgId, setSelectedPkgId] = useState<number | null>(null);
  const selectedPackageId = selectedPkgId ?? customer.active_package?.id ?? packages[0]?.id ?? null;
  const activePackage = packages.find((pkg) => pkg.id === selectedPackageId) || customer.active_package || packages[0];

  const { data: packageImages = [] } = useQuery({
    queryKey: ["treatment-images", selectedPackageId],
    queryFn: () => getTreatmentImages(selectedPackageId!),
    enabled: !!selectedPackageId,
  });

  const { data: paymentHistory = [], isLoading: isLoadingPayments } = useQuery({
    queryKey: ["treatment-payments", selectedPackageId],
    queryFn: () => getTreatmentPayments(selectedPackageId!),
    enabled: !!selectedPackageId,
  });
  const [isCustomerEditOpen, setIsCustomerEditOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [isComplaintModalOpen, setIsComplaintModalOpen] = useState(false);
  const [complaintComment, setComplaintComment] = useState("");
  const [isSavingComplaint, setIsSavingComplaint] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewDate, setReviewDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [reviewText, setReviewText] = useState("");
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [isTogglingReview, setIsTogglingReview] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferFranchiseId, setTransferFranchiseId] = useState("");
  const [transferRemarks, setTransferRemarks] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);

  const { data: transferFranchises = [] } = useQuery({
    queryKey: ["transfer_franchises"],
    queryFn: async () => {
      const { data } = await api.get<{ id: number; name: string; short_form?: string | null }[] | { results?: { id: number; name: string; short_form?: string | null }[] }>("/api/account/franchises/");
      return Array.isArray(data) ? data : data.results || [];
    },
    enabled: isTransferModalOpen,
  });
  const [isPackageEditOpen, setIsPackageEditOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<TreatmentPackage | null>(null);
  const [packageEditMode, setPackageEditMode] = useState<"extend" | "update">("extend");
  const [extendDuration, setExtendDuration] = useState<PackageChoice>("one_month");
  const [editPackageChoice, setEditPackageChoice] = useState<PackageChoice>("one_month");
  const [editExtendedMonths, setEditExtendedMonths] = useState("0");
  const [editTotalAmount, setEditTotalAmount] = useState("");
  const [isUpdatingPackage, setIsUpdatingPackage] = useState(false);
  const [isSavingPackage, setIsSavingPackage] = useState(false);
  const [newType, setNewType] = useState<TreatmentType>("package_member");
  const [newChoice, setNewChoice] = useState<PackageChoice>("one_month");
  const [newTotal, setNewTotal] = useState("5000");
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [isTogglingPackageStatus, setIsTogglingPackageStatus] = useState(false);
  const [newPaid, setNewPaid] = useState("0");
  const [newMethod, setNewMethod] = useState<PaymentMethod>("cash");
  const [newReason, setNewReason] = useState("");
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));

  const statusBadge = (status: CustomerTreatment["payment_status"]) => {
    const variant = status === "Paid" ? "bg-emerald-500" : status === "Partial" ? "bg-amber-500" : status === "Free" ? "bg-purple-500" : "bg-rose-500";
    return <Badge className={`${variant} text-white hover:opacity-90`}>{status}</Badge>;
  };

  const openPackageEditor = (pkg: TreatmentPackage) => {
    setEditingPackage(pkg);
    setPackageEditMode(pkg.treatment_type === "package_member" ? "extend" : "update");
    setExtendDuration("one_month");
    setEditPackageChoice(pkg.package || "one_month");
    setEditExtendedMonths(String(pkg.extended_months || 0));
    setEditTotalAmount("");
    setIsPackageEditOpen(true);
  };

  const handleTogglePackageActive = async (pkg: TreatmentPackage) => {
    setIsTogglingPackageStatus(true);
    try {
      await updateTreatmentPackage(pkg.id, { is_active: !pkg.is_active });
      toast.success(!pkg.is_active ? "Package marked as active." : "Package marked as completed.");
      if (!pkg.is_active) setSelectedPkgId(null);
      onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || err.response?.data?.message || err.message || "Could not update package status.");
    } finally {
      setIsTogglingPackageStatus(false);
    }
  };

  const savePackageChanges = async () => {
    if (!editingPackage) return;
    const extendedMonthsValue = Number(editExtendedMonths);
    if (packageEditMode === "update" && editingPackage.treatment_type === "package_member" && (!Number.isInteger(extendedMonthsValue) || extendedMonthsValue < 0)) {
      toast.error("Enter a valid non-negative number of extended months.");
      return;
    }
    const payload: UpdateTreatmentPackagePayload = packageEditMode === "extend"
      ? { extend_package: extendDuration }
      : {
          ...(editingPackage.treatment_type === "package_member" ? { package: editPackageChoice, extended_months: extendedMonthsValue } : {}),
          ...(editTotalAmount.trim() ? { total_amount: editTotalAmount.trim() } : {}),
        };
    setIsUpdatingPackage(true);
    try {
      await updateTreatmentPackage(editingPackage.id, payload);
      toast.success(packageEditMode === "extend" ? "Package extended." : "Package updated.");
      setIsPackageEditOpen(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || err.response?.data?.message || err.message || "Could not update package.");
    } finally {
      setIsUpdatingPackage(false);
    }
  };

  const addPackage = async () => {
    if (newType === "free_service" && !newReason.trim()) { toast.error("Reason is required for a free service."); return; }
    setIsSavingPackage(true);
    try {
      const payload: CreatePackagePayload = {
        treatment_type: newType,
        date: newDate,
        ...(newType === "package_member" ? { package: newChoice } : {}),
        ...(newType === "free_service" ? { reason: newReason } : { total_amount: newTotal, paid_amount: newPaid, payment_method: newMethod }),
      };
      await createTreatmentPackage(customer.id, payload);
      toast.success("Package added to customer.");
      setIsPackageModalOpen(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || err.response?.data?.message || err.message || "Could not add package.");
    } finally { setIsSavingPackage(false); }
  };

  const submitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintComment.trim()) {
      toast.error("Please enter a complaint description.");
      return;
    }
    setIsSavingComplaint(true);
    try {
      await createComplaint({
        customer_treatment: customer.id,
        franchise: customer.franchise ?? undefined,
        comment: complaintComment.trim(),
      });
      toast.success("Complaint recorded.");
      setComplaintComment("");
      setIsComplaintModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["complaints"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Could not record complaint.");
    } finally {
      setIsSavingComplaint(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim() || !reviewDate) {
      toast.error("Please enter a review date and text.");
      return;
    }
    setIsSavingReview(true);
    try {
      await createCustomerReview({
        customer_treatment: customer.id,
        franchise: customer.franchise ?? undefined,
        date: reviewDate,
        review: reviewText.trim(),
      });
      toast.success("Review recorded.");
      setReviewText("");
      setIsReviewModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["customer-reviews"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Could not record review.");
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleToggleUseReview = async () => {
    setIsTogglingReview(true);
    try {
      await toggleCustomerUseReview(customer.id, !customer.use_review);
      toast.success(`Use Review ${!customer.use_review ? "enabled" : "disabled"}.`);
      onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Could not update Use Review.");
    } finally {
      setIsTogglingReview(false);
    }
  };

  const handleTransferCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferFranchiseId) {
      toast.error("Select a target franchise.");
      return;
    }
    setIsTransferring(true);
    try {
      await transferCustomer(customer.id, {
        to_franchise: Number(transferFranchiseId),
        remarks: transferRemarks.trim() || undefined,
      });
      toast.success("Customer transferred successfully.");
      setIsTransferModalOpen(false);
      setTransferFranchiseId("");
      setTransferRemarks("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customer-transfers"] }),
        queryClient.invalidateQueries({ queryKey: ["complaints"] }),
        queryClient.invalidateQueries({ queryKey: ["customer-reviews"] }),
        queryClient.invalidateQueries({ queryKey: ["customer_treatments"] }),
      ]);
      if (pathname.startsWith("/admin/treatments")) {
        router.push("/admin/treatments");
      } else if (pathname.startsWith("/treatment-admin")) {
        router.push("/treatment-admin/dashboard");
      } else {
        router.push("/treatment-staff/dashboard");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Could not transfer customer.");
    } finally {
      setIsTransferring(false);
    }
  };

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 border-b pb-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3"><Button variant="ghost" size="icon" onClick={onBack} className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button><div><h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">{customer.name} {statusBadge(customer.payment_status)}</h1><p className="text-xs text-gray-500">Customer #{customer.id} · Registered {customer.date || new Date(customer.created_at).toLocaleDateString()}</p></div></div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => setIsTransferModalOpen(true)} className="flex-1 cursor-pointer sm:flex-none">Transfer</Button>
        <Button variant="outline" onClick={() => setIsComplaintModalOpen(true)} className="flex-1 cursor-pointer sm:flex-none">Add Complaint</Button>
        <Button variant="outline" onClick={() => setIsReviewModalOpen(true)} className="flex-1 cursor-pointer sm:flex-none">Add Review</Button>
        <Button onClick={() => setIsPackageModalOpen(true)} className="flex-1 cursor-pointer gap-2 bg-teal-600 text-white hover:bg-teal-700 sm:flex-none"><PlusCircle className="h-4 w-4" /> Add Package</Button>
      </div>
    </div>

    <div className="space-y-4">
      <Card><CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2 pb-3"><CardTitle className="flex items-center gap-2 text-sm uppercase tracking-wide text-gray-500"><User className="h-4 w-4 text-teal-600" /> Customer details</CardTitle><div className="flex items-center gap-3"><div className="flex items-center gap-2"><span className="text-xs font-medium text-gray-600">Use Review</span><button type="button" role="switch" aria-checked={Boolean(customer.use_review)} onClick={handleToggleUseReview} disabled={isTogglingReview} className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50 ${customer.use_review ? "bg-emerald-600" : "bg-gray-300"}`}><span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${customer.use_review ? "translate-x-4" : "translate-x-1"}`} /></button></div><Button type="button" variant="outline" size="sm" onClick={() => setIsCustomerEditOpen(true)} className="h-8 cursor-pointer gap-1.5"><Pencil className="h-3.5 w-3.5" /> Edit</Button></div></CardHeader><CardContent className="grid grid-cols-1 gap-4 text-sm md:grid-cols-[220px_minmax(0,1fr)]">
        <div className="space-y-3">
        {customer.image && <a href={customer.image} target="_blank" rel="noopener noreferrer" aria-label={`Open ${customer.name}'s photo in a new tab`} className="inline-flex overflow-hidden rounded-lg border transition hover:ring-2 hover:ring-teal-500"><img src={customer.image} alt={`${customer.name} profile — open full image in new tab`} className="h-20 w-20 object-cover" /></a>}
        <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-gray-400" />{customer.phone_number}</div>{customer.address && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gray-400" />{customer.address}</div>}
        </div>
        <div className="grid grid-cols-1 gap-3 border-t pt-3 text-xs sm:grid-cols-2 lg:grid-cols-3 md:border-t-0 md:pt-0">{[
          ["Age / gender", `${customer.age || "—"} / ${customer.gender || "—"}`],
          ["Hair condition", customer.hair_condition || "—"],
          ["Medical condition", customer.medical_condition || "—"],
          ["Alopecia case", customer.alopecia_case || "—"],
          ["Franchise", customer.franchise_details?.name || "—"],
          ["Serviced by", customer.service_by_name || customer.service_by_details?.full_name || "—"],
        ].map(([label, value]) => <div key={label}><p className="text-gray-500">{label}</p><p className="mt-1 text-gray-900">{value}</p></div>)}</div>
      </CardContent></Card>
      <Card><CardHeader className="flex flex-row items-start justify-between gap-3 pb-3"><div className="min-w-0 flex-1">{activePackage && packages.length > 1 ? <Select value={String(activePackage.id)} onValueChange={(value) => setSelectedPkgId(Number(value))}><SelectTrigger aria-label="Select treatment package" className="max-w-sm border-0 px-0 text-base font-semibold shadow-none focus:ring-0"><SelectValue /></SelectTrigger><SelectContent>{packages.map((pkg) => <SelectItem key={pkg.id} value={String(pkg.id)}>{getPackageTitle(pkg)} · {pkg.date}</SelectItem>)}</SelectContent></Select> : <CardTitle className="text-base">{activePackage ? getPackageTitle(activePackage) : "No treatment package"}</CardTitle>}{activePackage && <p className="mt-1 text-xs text-gray-500">{activePackage.treatment_type_display} · {activePackage.date}{(activePackage as TreatmentPackage).service_by_details?.full_name ? ` · ${(activePackage as TreatmentPackage).service_by_details?.full_name}` : ""}{packages.length > 1 ? ` · ${packages.length} packages` : ""}</p>}</div><div className="flex items-center gap-2">{activePackage && statusBadge(activePackage.payment_status)}{activePackage && <div className="flex items-center gap-2 rounded-md border px-2.5 py-1"><Switch id={`package-active-${activePackage.id}`} checked={!activePackage.is_active} disabled={isTogglingPackageStatus} onCheckedChange={() => handleTogglePackageActive(activePackage)} className="data-[state=checked]:bg-emerald-600" /><Label htmlFor={`package-active-${activePackage.id}`} className="cursor-pointer text-xs font-medium">{isTogglingPackageStatus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Completed"}</Label></div>}{activePackage && <Button size="sm" variant="outline" onClick={() => openPackageEditor(activePackage)} className="gap-2"><Pencil className="h-4 w-4" /> Edit / Extend</Button>}</div></CardHeader><CardContent className="grid grid-cols-3 gap-3 text-sm">{activePackage ? <><div><p className="text-xs text-gray-500">Total</p><p className="text-lg font-bold">Rs. {(activePackage.calculated_total_amount || 0).toLocaleString()}</p></div><div><p className="text-xs text-gray-500">Paid</p><p className="text-lg font-bold text-emerald-700">Rs. {(activePackage.total_paid || 0).toLocaleString()}</p></div><div><p className="text-xs text-gray-500">Due</p><p className="text-lg font-bold text-rose-600">Rs. {(activePackage.due_amount || 0).toLocaleString()}</p></div></> : <p className="col-span-3 py-4 text-sm text-gray-500">Add a package to view its totals.</p>}</CardContent></Card>
    </div>

    {activePackage && <>
      <Card><CardHeader className="flex flex-row items-center justify-between gap-3"><CardTitle className="text-base">Payment history</CardTitle>{(activePackage.due_amount > 0 || activePackage.treatment_type !== "package_member") && <Button size="sm" onClick={() => setIsPaymentModalOpen(true)} className="gap-2 bg-teal-600 text-white"><CreditCard className="h-4 w-4" /> Record payment</Button>}</CardHeader><CardContent>{activePackage.reason && <p className="mb-4 rounded-md bg-purple-50 p-3 text-sm text-purple-900">Reason: {activePackage.reason}</p>}
        <div>{activePackage.payment_screenshot && <button type="button" onClick={() => setReceiptUrl(activePackage.payment_screenshot!)} className="mb-2 inline-block text-xs font-medium text-teal-700 underline">View initial payment receipt</button>}{isLoadingPayments ? <p className="text-sm text-gray-500">Loading payments...</p> : paymentHistory.length ? <div className="space-y-2">{paymentHistory.map((payment) => <div key={payment.id} className="rounded-lg border bg-slate-50 p-3 text-sm"><div className="flex justify-between font-medium"><span>Rs. {Number(payment.amount).toLocaleString()}</span><span>{payment.payment_method_display || payment.payment_method}</span></div>{payment.remarks && <p className="mt-1 text-xs text-gray-500">{payment.remarks}</p>}<div className="mt-1 flex items-center justify-between text-xs text-gray-400"><span>{new Date(payment.payment_date).toLocaleString()} · {payment.created_by_details?.full_name || "Staff"}</span>{payment.payment_screenshot && <button type="button" onClick={() => setReceiptUrl(payment.payment_screenshot!)} className="font-medium text-teal-700 underline">Receipt</button>}</div></div>)}</div> : <p className="text-sm text-gray-500">No payments recorded.</p>}</div>
      </CardContent></Card>
      <PeriodicImageUploader key={activePackage.id} customer={customer} treatmentPackage={activePackage} images={packageImages} onUpdate={() => { queryClient.invalidateQueries({ queryKey: ["treatment-images", selectedPackageId] }); onRefresh(); }} />
    </>}

    <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Record payment · {activePackage ? getPackageTitle(activePackage) : "Package"}</DialogTitle></DialogHeader>{activePackage && <PaymentRecordForm customer={customer} treatmentPackage={activePackage} onSuccess={() => { setIsPaymentModalOpen(false); queryClient.invalidateQueries({ queryKey: ["treatment-payments", selectedPackageId] }); onRefresh(); }} onCancel={() => setIsPaymentModalOpen(false)} />}</DialogContent></Dialog>

    <Dialog open={isCustomerEditOpen} onOpenChange={setIsCustomerEditOpen}><DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"><DialogHeader className="shrink-0 border-b px-6 py-4"><DialogTitle>Edit customer details</DialogTitle></DialogHeader><CustomerTreatmentForm initialData={customer} onSuccess={() => { setIsCustomerEditOpen(false); onRefresh(); }} onCancel={() => setIsCustomerEditOpen(false)} /></DialogContent></Dialog>

    <Dialog open={isPackageEditOpen} onOpenChange={setIsPackageEditOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{packageEditMode === "extend" ? "Extend package" : "Edit package"}</DialogTitle></DialogHeader><div className="space-y-4">
      {editingPackage?.treatment_type === "package_member" && <div className="space-y-1.5"><Label>Action</Label><Select value={packageEditMode} onValueChange={(value: "extend" | "update") => setPackageEditMode(value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="extend">Extend package duration</SelectItem><SelectItem value="update">Edit package details</SelectItem></SelectContent></Select></div>}
      {packageEditMode === "extend" && editingPackage?.treatment_type === "package_member" ? <><div className="space-y-1.5"><Label>Add duration</Label><Select value={extendDuration} onValueChange={(value: PackageChoice) => setExtendDuration(value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="one_month">Add 1 month · Rs. 5,000</SelectItem><SelectItem value="two_month">Add 2 months · Rs. 8,000</SelectItem><SelectItem value="three_month">Add 3 months · Rs. 12,000</SelectItem></SelectContent></Select><p className="text-xs text-gray-500">The selected duration and price will be added to this package. Existing payments and photos stay linked.</p></div></> : <>
        {editingPackage?.treatment_type === "package_member" && <div className="space-y-1.5"><Label>Base package</Label><Select value={editPackageChoice} onValueChange={(value: PackageChoice) => setEditPackageChoice(value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="one_month">1 Month · Rs. 5,000</SelectItem><SelectItem value="two_month">2 Months · Rs. 8,000</SelectItem><SelectItem value="three_month">3 Months · Rs. 12,000</SelectItem></SelectContent></Select></div>}
        {editingPackage?.treatment_type === "package_member" && <div className="space-y-1.5"><Label>Extended months</Label><Input type="number" min="0" step="1" value={editExtendedMonths} onChange={(event) => setEditExtendedMonths(event.target.value)} /><p className="text-xs text-gray-500">Set the total number of months added to the base package.</p></div>}
        <div className="space-y-1.5"><Label>Custom total amount (optional)</Label><Input type="number" min="0" step="0.01" value={editTotalAmount} onChange={(event) => setEditTotalAmount(event.target.value)} placeholder={`Current total: Rs. ${Number(editingPackage?.calculated_total_amount || 0).toLocaleString()}`} /><p className="text-xs text-gray-500">Leave blank to use the selected package price and existing extension rules.</p></div>
      </>}
      <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setIsPackageEditOpen(false)} disabled={isUpdatingPackage}>Cancel</Button><Button type="button" onClick={savePackageChanges} disabled={isUpdatingPackage} className="bg-teal-600 text-white">{isUpdatingPackage ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : packageEditMode === "extend" ? "Extend package" : "Save changes"}</Button></div>
    </div></DialogContent></Dialog>

    <Dialog open={isPackageModalOpen} onOpenChange={setIsPackageModalOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>Add package for {customer.name}</DialogTitle></DialogHeader><div className="space-y-4">
      <div className="space-y-1.5"><Label>Treatment type</Label><Select value={newType} onValueChange={(v: TreatmentType) => { setNewType(v); setNewTotal(v === "package_member" ? prices[newChoice] : "0"); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="package_member">Package Member</SelectItem><SelectItem value="bottle_member">Bottle Member</SelectItem><SelectItem value="home_oil">Home Oil</SelectItem><SelectItem value="one_time_service">One Time Service</SelectItem><SelectItem value="free_service">Free Service</SelectItem><SelectItem value="bottle_by_service">Bottle By Service</SelectItem></SelectContent></Select></div>
      {newType === "package_member" && <div className="space-y-1.5"><Label>Package duration</Label><Select value={newChoice} onValueChange={(v: PackageChoice) => { setNewChoice(v); setNewTotal(prices[v]); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="one_month">1 Month · Rs. 5,000</SelectItem><SelectItem value="two_month">2 Months · Rs. 8,000</SelectItem><SelectItem value="three_month">3 Months · Rs. 12,000</SelectItem></SelectContent></Select></div>}
      <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} /></div>
      {newType === "free_service" ? <div className="space-y-1.5"><Label>Reason *</Label><Textarea value={newReason} onChange={(e) => setNewReason(e.target.value)} /></div> : <><div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label>Total amount (Rs.)</Label><Input type="number" min="0" step="0.01" value={newTotal} onChange={(e) => setNewTotal(e.target.value)} /></div><div className="space-y-1.5"><Label>Paid amount (Rs.)</Label><Input type="number" min="0" step="0.01" value={newPaid} onChange={(e) => setNewPaid(e.target.value)} /></div></div><div className="space-y-1.5"><Label>Payment method</Label><Select value={newMethod} onValueChange={(v: PaymentMethod) => setNewMethod(v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cash">Cash</SelectItem><SelectItem value="online">Online</SelectItem></SelectContent></Select></div></>}
      <div className="flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={() => setIsPackageModalOpen(false)} disabled={isSavingPackage}>Cancel</Button><Button onClick={addPackage} disabled={isSavingPackage} className="bg-teal-600 text-white">{isSavingPackage ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Adding...</> : "Add package"}</Button></div>
    </div></DialogContent></Dialog>

    <Dialog open={Boolean(receiptUrl)} onOpenChange={(open) => { if (!open) setReceiptUrl(null); }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Payment receipt</DialogTitle>
        </DialogHeader>
        {receiptUrl && (
          <div className="flex justify-center">
            <img src={receiptUrl} alt="Payment receipt" className="max-h-[75vh] w-full rounded-md object-contain" />
          </div>
        )}
      </DialogContent>
    </Dialog>

    <Dialog open={isComplaintModalOpen} onOpenChange={setIsComplaintModalOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add complaint for {customer.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submitComplaint} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="complaint-comment">Complaint *</Label>
            <Textarea
              id="complaint-comment"
              rows={4}
              required
              value={complaintComment}
              onChange={(e) => setComplaintComment(e.target.value)}
              placeholder="Describe the customer's complaint..."
            />
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setIsComplaintModalOpen(false)} disabled={isSavingComplaint} className="cursor-pointer">Cancel</Button>
            <Button type="submit" disabled={isSavingComplaint} className="cursor-pointer bg-teal-600 text-white hover:bg-teal-700">
              {isSavingComplaint ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : "Submit Complaint"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog open={isReviewModalOpen} onOpenChange={setIsReviewModalOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add review for {customer.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submitReview} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="review-date">Date *</Label>
            <Input
              id="review-date"
              type="date"
              required
              value={reviewDate}
              onChange={(e) => setReviewDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="review-text">Review *</Label>
            <Textarea
              id="review-text"
              rows={4}
              required
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Write the customer's review..."
            />
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setIsReviewModalOpen(false)} disabled={isSavingReview} className="cursor-pointer">Cancel</Button>
            <Button type="submit" disabled={isSavingReview} className="cursor-pointer bg-teal-600 text-white hover:bg-teal-700">
              {isSavingReview ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : "Submit Review"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog open={isTransferModalOpen} onOpenChange={setIsTransferModalOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Transfer {customer.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleTransferCustomer} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="transfer-franchise">Target Franchise *</Label>
            <select
              id="transfer-franchise"
              required
              value={transferFranchiseId}
              onChange={(e) => setTransferFranchiseId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select target franchise</option>
              {transferFranchises
                .filter((f) => f.id !== customer.franchise)
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}{f.short_form ? ` (${f.short_form})` : ""}
                  </option>
                ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="transfer-remarks">Remarks</Label>
            <Textarea
              id="transfer-remarks"
              rows={3}
              value={transferRemarks}
              onChange={(e) => setTransferRemarks(e.target.value)}
              placeholder="Reason for transfer..."
            />
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setIsTransferModalOpen(false)} disabled={isTransferring} className="cursor-pointer">Cancel</Button>
            <Button type="submit" disabled={isTransferring} className="cursor-pointer bg-teal-600 text-white hover:bg-teal-700">
              {isTransferring ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Transferring...</> : "Confirm Transfer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    <CustomerComplaintsSection
      customerTreatmentId={customer.id}
      onAddComplaint={() => setIsComplaintModalOpen(true)}
    />

    <CustomerReviewsSection
      customerTreatmentId={customer.id}
      onAddReview={() => setIsReviewModalOpen(true)}
    />
  </div>;
};
