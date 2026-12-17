"use client";

import React, { useState } from "react";
import { CustomerTreatment, TreatmentPackage, TreatmentType, PackageChoice, PaymentMethod, CreatePackagePayload, UpdateTreatmentPackagePayload } from "@/types/treatment";
import { createTreatmentPackage, updateTreatmentPackage } from "@/api/treatment";
import { PeriodicImageUploader } from "./PeriodicImageUploader";
import { PaymentRecordForm } from "./PaymentRecordForm";
import { CustomerTreatmentForm } from "./CustomerTreatmentForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, PlusCircle, User, Phone, MapPin, CreditCard, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";

interface Props { customer: CustomerTreatment; onBack: () => void; onRefresh: () => void; }

const typeNames: Record<TreatmentType, string> = {
  package_member: "Package Member", bottle_member: "Bottle Member", home_oil: "Home Oil",
  one_time_service: "One Time Service", free_service: "Free Service", bottle_by_service: "Bottle By Service",
};
const prices: Record<PackageChoice, string> = { one_month: "5000", two_month: "8000", three_month: "12000" };

export const TreatmentDetailView: React.FC<Props> = ({ customer, onBack, onRefresh }) => {
  const packages = customer.packages || [];
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(packages[0]?.id ?? null);
  const activePackage = packages.find((pkg) => pkg.id === selectedPackageId) || packages[0];
  const [isCustomerEditOpen, setIsCustomerEditOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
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

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 border-b pb-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3"><Button variant="ghost" size="icon" onClick={onBack} className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button><div><h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">{customer.name} {statusBadge(customer.payment_status)}</h1><p className="text-xs text-gray-500">Customer #{customer.id} · Registered {customer.date || new Date(customer.created_at).toLocaleDateString()}</p></div></div>
      <Button onClick={() => setIsPackageModalOpen(true)} className="gap-2 bg-teal-600 text-white hover:bg-teal-700"><PlusCircle className="h-4 w-4" /> Add Package</Button>
    </div>

    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-1"><CardHeader className="flex flex-row items-center justify-between gap-2 pb-3"><CardTitle className="flex items-center gap-2 text-sm uppercase tracking-wide text-gray-500"><User className="h-4 w-4 text-teal-600" /> Customer details</CardTitle><Button type="button" variant="outline" size="sm" onClick={() => setIsCustomerEditOpen(true)} className="h-8 gap-1.5"><Pencil className="h-3.5 w-3.5" /> Edit</Button></CardHeader><CardContent className="space-y-3 text-sm">
        {customer.image && <a href={customer.image} target="_blank" rel="noopener noreferrer" aria-label={`Open ${customer.name}'s photo in a new tab`} className="inline-flex overflow-hidden rounded-lg border transition hover:ring-2 hover:ring-teal-500"><img src={customer.image} alt={`${customer.name} profile — open full image in new tab`} className="h-20 w-20 object-cover" /></a>}
        <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-gray-400" />{customer.phone_number}</div>{customer.address && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gray-400" />{customer.address}</div>}
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-xs"><span className="text-gray-500">Age / gender</span><span>{customer.age || "—"} / {customer.gender || "—"}</span><span className="text-gray-500">Hair condition</span><span>{customer.hair_condition || "—"}</span><span className="text-gray-500">Medical condition</span><span>{customer.medical_condition || "—"}</span><span className="text-gray-500">Alopecia case</span><span>{customer.alopecia_case || "—"}</span><span className="text-gray-500">Franchise</span><span>{customer.franchise_details?.name || "—"}</span><span className="text-gray-500">Serviced by</span><span>{customer.service_by_details?.full_name || "—"}</span></div>
      </CardContent></Card>
      <Card className="lg:col-span-2"><CardHeader className="pb-3"><CardTitle className="text-sm uppercase tracking-wide text-gray-500">Customer totals across packages</CardTitle></CardHeader><CardContent className="grid grid-cols-3 gap-3 text-sm"><div><p className="text-xs text-gray-500">Total</p><p className="text-lg font-bold">Rs. {(customer.calculated_total_amount || 0).toLocaleString()}</p></div><div><p className="text-xs text-gray-500">Paid</p><p className="text-lg font-bold text-emerald-700">Rs. {(customer.total_paid || 0).toLocaleString()}</p></div><div><p className="text-xs text-gray-500">Due</p><p className="text-lg font-bold text-rose-600">Rs. {(customer.due_amount || 0).toLocaleString()}</p></div></CardContent></Card>
    </div>

    <section className="space-y-3"><div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold text-gray-900">Treatment packages</h2><p className="text-sm text-gray-500">Payments and progress photos are recorded against a package.</p></div><span className="text-sm text-gray-500">{packages.length} package{packages.length === 1 ? "" : "s"}</span></div>
      {!packages.length ? <Card><CardContent className="py-10 text-center text-sm text-gray-500">No treatment packages found.</CardContent></Card> : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{packages.map((pkg) => <button key={pkg.id} type="button" onClick={() => setSelectedPackageId(pkg.id)} className={`rounded-xl border p-4 text-left transition ${activePackage?.id === pkg.id ? "border-teal-500 bg-teal-50 ring-2 ring-teal-100" : "bg-white hover:border-gray-300"}`}><div className="flex items-start justify-between gap-2"><div><p className="font-semibold text-gray-900">{pkg.package_display || pkg.treatment_type_display || typeNames[pkg.treatment_type]}</p><p className="mt-1 text-xs text-gray-500">{pkg.date}</p></div>{statusBadge(pkg.payment_status)}</div><div className="mt-4 grid grid-cols-3 gap-2 text-xs"><div><p className="text-gray-500">Total</p><p className="mt-1 font-semibold">Rs. {(pkg.calculated_total_amount || 0).toLocaleString()}</p></div><div><p className="text-gray-500">Paid</p><p className="mt-1 font-semibold text-emerald-700">Rs. {(pkg.total_paid || 0).toLocaleString()}</p></div><div><p className="text-gray-500">Due</p><p className="mt-1 font-semibold text-rose-600">Rs. {(pkg.due_amount || 0).toLocaleString()}</p></div></div></button>)}</div>}
    </section>

    {activePackage && <>
      <Card><CardHeader className="flex flex-row items-center justify-between gap-3"><div><CardTitle className="text-base">{activePackage.package_display || activePackage.treatment_type_display}</CardTitle><p className="mt-1 text-xs text-gray-500">Package #{activePackage.id} · {activePackage.date} · {activePackage.service_by_details?.full_name || "Staff not listed"}{activePackage.total_months ? ` · ${activePackage.total_months} months` : ""}</p></div><div className="flex flex-wrap justify-end gap-2"><Button size="sm" variant="outline" onClick={() => openPackageEditor(activePackage)} className="gap-2"><Pencil className="h-4 w-4" /> Edit / Extend</Button>{activePackage.due_amount > 0 && <Button size="sm" onClick={() => setIsPaymentModalOpen(true)} className="gap-2 bg-teal-600 text-white"><CreditCard className="h-4 w-4" /> Record payment</Button>}</div></CardHeader><CardContent>{activePackage.reason && <p className="rounded-md bg-purple-50 p-3 text-sm text-purple-900">Reason: {activePackage.reason}</p>}
        <div className="grid gap-6 md:grid-cols-2"><div><h3 className="mb-2 font-semibold">Package payment history</h3>{activePackage.payment_screenshot && <a href={activePackage.payment_screenshot} target="_blank" rel="noreferrer" className="mb-2 inline-block text-xs font-medium text-teal-700 underline">View initial payment receipt</a>}{activePackage.payment_history?.length ? <div className="space-y-2">{activePackage.payment_history.map((payment) => <div key={payment.id} className="rounded-lg border bg-slate-50 p-3 text-sm"><div className="flex justify-between font-medium"><span>Rs. {Number(payment.amount).toLocaleString()}</span><span>{payment.payment_method_display || payment.payment_method}</span></div>{payment.remarks && <p className="mt-1 text-xs text-gray-500">{payment.remarks}</p>}<div className="mt-1 flex items-center justify-between text-xs text-gray-400"><span>{new Date(payment.payment_date).toLocaleString()} · {payment.created_by_details?.full_name || "Staff"}</span>{payment.payment_screenshot && <a href={payment.payment_screenshot} target="_blank" rel="noreferrer" className="font-medium text-teal-700 underline">Receipt</a>}</div></div>)}</div> : <p className="text-sm text-gray-500">No payments recorded.</p>}</div><div><h3 className="mb-2 font-semibold">Package totals</h3><div className="space-y-2 text-sm"><div className="flex justify-between"><span className="text-gray-500">Total amount</span><span>Rs. {(activePackage.calculated_total_amount || 0).toLocaleString()}</span></div><div className="flex justify-between"><span className="text-gray-500">Paid</span><span>Rs. {(activePackage.total_paid || 0).toLocaleString()}</span></div><div className="flex justify-between border-t pt-2 font-semibold"><span>Due</span><span className="text-rose-600">Rs. {(activePackage.due_amount || 0).toLocaleString()}</span></div></div></div></div>
      </CardContent></Card>
      <PeriodicImageUploader key={activePackage.id} customer={customer} treatmentPackage={activePackage} onUpdate={onRefresh} />
    </>}

    <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Record payment · {activePackage?.package_display || "Package"}</DialogTitle></DialogHeader>{activePackage && <PaymentRecordForm customer={customer} treatmentPackage={activePackage} onSuccess={() => { setIsPaymentModalOpen(false); onRefresh(); }} onCancel={() => setIsPaymentModalOpen(false)} />}</DialogContent></Dialog>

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
      <div className="space-y-1.5"><Label>Treatment type</Label><Select value={newType} onValueChange={(v: TreatmentType) => setNewType(v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="package_member">Package Member</SelectItem><SelectItem value="bottle_member">Bottle Member</SelectItem><SelectItem value="home_oil">Home Oil</SelectItem><SelectItem value="one_time_service">One Time Service</SelectItem><SelectItem value="free_service">Free Service</SelectItem><SelectItem value="bottle_by_service">Bottle By Service</SelectItem></SelectContent></Select></div>
      {newType === "package_member" && <div className="space-y-1.5"><Label>Package duration</Label><Select value={newChoice} onValueChange={(v: PackageChoice) => { setNewChoice(v); setNewTotal(prices[v]); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="one_month">1 Month · Rs. 5,000</SelectItem><SelectItem value="two_month">2 Months · Rs. 8,000</SelectItem><SelectItem value="three_month">3 Months · Rs. 12,000</SelectItem></SelectContent></Select></div>}
      <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} /></div>
      {newType === "free_service" ? <div className="space-y-1.5"><Label>Reason *</Label><Textarea value={newReason} onChange={(e) => setNewReason(e.target.value)} /></div> : <><div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label>Total amount (Rs.)</Label><Input type="number" min="0" step="0.01" value={newTotal} onChange={(e) => setNewTotal(e.target.value)} /></div><div className="space-y-1.5"><Label>Paid amount (Rs.)</Label><Input type="number" min="0" step="0.01" value={newPaid} onChange={(e) => setNewPaid(e.target.value)} /></div></div><div className="space-y-1.5"><Label>Payment method</Label><Select value={newMethod} onValueChange={(v: PaymentMethod) => setNewMethod(v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cash">Cash</SelectItem><SelectItem value="online">Online</SelectItem></SelectContent></Select></div></>}
      <div className="flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={() => setIsPackageModalOpen(false)} disabled={isSavingPackage}>Cancel</Button><Button onClick={addPackage} disabled={isSavingPackage} className="bg-teal-600 text-white">{isSavingPackage ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Adding...</> : "Add package"}</Button></div>
    </div></DialogContent></Dialog>
  </div>;
};
