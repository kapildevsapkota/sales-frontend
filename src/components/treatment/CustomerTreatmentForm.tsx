"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { CreateCustomerPayload, CreatePackagePayload, PackageChoice, PaymentMethod, TreatmentType } from "@/types/treatment";
import { createCustomerTreatment, updateCustomerTreatment } from "@/api/treatment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface FormValues extends Omit<CreateCustomerPayload, "image" | "packages"> {
  treatment_type: TreatmentType;
  package: PackageChoice;
  total_amount: string;
  paid_amount: string;
  payment_method: PaymentMethod;
  reason: string;
}

interface Props {
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

const packagePrices: Record<PackageChoice, string> = {
  one_month: "5000",
  two_month: "8000",
  three_month: "12000",
};

export const CustomerTreatmentForm: React.FC<Props> = ({ initialData, onSuccess, onCancel }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileImage, setProfileImage] = useState<File | undefined>();
  const packageData = initialData?.packages?.[0];
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      name: initialData?.name || "",
      phone_number: initialData?.phone_number || "",
      address: initialData?.address || "",
      date: initialData?.date || new Date().toISOString().slice(0, 10),
      age: initialData?.age ?? "",
      gender: initialData?.gender || "",
      hair_condition: initialData?.hair_condition || "",
      medical_condition: initialData?.medical_condition || "",
      alopecia_case: initialData?.alopecia_case || "",
      treatment_type: packageData?.treatment_type || "package_member",
      package: packageData?.package || "one_month",
      total_amount: packageData?.total_amount || packageData?.package_price?.toString() || "5000",
      paid_amount: "",
      payment_method: packageData?.payment_method || "cash",
      reason: packageData?.reason || "",
    },
  });

  const treatmentType = watch("treatment_type");
  const selectedPackage = watch("package");
  const paymentMethod = watch("payment_method");

  const onSubmit = async (values: FormValues) => {
    if (values.treatment_type === "free_service" && !values.reason.trim()) {
      toast.error("Reason is required for a free service.");
      return;
    }
    setIsSubmitting(true);
    try {
      const { treatment_type, package: packageChoice, total_amount, paid_amount, payment_method, reason, ...customer } = values;
      const cleanCustomer = {
        ...customer,
        address: customer.address || undefined,
        age: customer.age === "" ? undefined : customer.age,
        gender: customer.gender || undefined,
        hair_condition: customer.hair_condition || undefined,
        medical_condition: customer.medical_condition || undefined,
        alopecia_case: customer.alopecia_case || undefined,
      };
      const initialPackage: CreatePackagePayload = {
        treatment_type,
        date: values.date,
        ...(treatment_type === "package_member" ? { package: packageChoice } : {}),
        ...(treatment_type === "free_service" ? { reason } : { total_amount: total_amount || "0", paid_amount: paid_amount || "0", payment_method }),
      };
      if (initialData?.id) {
        await updateCustomerTreatment(initialData.id, { ...cleanCustomer, image: profileImage });
        toast.success("Customer details updated.");
      } else {
        await createCustomerTreatment({ ...cleanCustomer, image: profileImage, packages: [initialPackage] });
        toast.success("Customer and initial package created.");
      }
      onSuccess();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.detail || err.response?.data?.message || err.message || "Failed to save customer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="name">Customer name *</Label><Input id="name" {...register("name", { required: "Name is required" })} />{errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}</div>
          <div className="space-y-1.5"><Label htmlFor="phone_number">Phone number *</Label><Input id="phone_number" {...register("phone_number", { required: "Phone number is required" })} />{errors.phone_number && <p className="text-xs text-red-500">{errors.phone_number.message}</p>}</div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="address">Address</Label><Input id="address" {...register("address")} /></div>
          <div className="space-y-1.5"><Label htmlFor="date">Registration date *</Label><Input id="date" type="date" {...register("date", { required: "Date is required" })} /></div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5"><Label htmlFor="age">Age</Label><Input id="age" type="number" min="0" {...register("age")} /></div>
          <div className="space-y-1.5"><Label>Gender</Label><Select value={watch("gender") || "unspecified"} onValueChange={(v) => setValue("gender", v === "unspecified" ? "" : v)}><SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger><SelectContent><SelectItem value="unspecified">Not specified</SelectItem><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label htmlFor="profile_image">Customer image</Label><Input id="profile_image" type="file" accept="image/*" onChange={(e) => setProfileImage(e.target.files?.[0])} /></div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5"><Label htmlFor="hair_condition">Hair condition</Label><Input id="hair_condition" {...register("hair_condition")} /></div>
          <div className="space-y-1.5"><Label htmlFor="alopecia_case">Alopecia case</Label><Input id="alopecia_case" {...register("alopecia_case")} /></div>
          <div className="space-y-1.5"><Label htmlFor="medical_condition">Medical condition</Label><Input id="medical_condition" {...register("medical_condition")} /></div>
        </div>

        {!initialData && <section className="space-y-4 rounded-xl border border-teal-100 bg-teal-50/40 p-4">
          <div><h3 className="font-semibold text-gray-900">Initial package</h3><p className="text-xs text-gray-500">The customer can have multiple packages. This creates their first package.</p></div>
          <div className="space-y-1.5"><Label>Treatment type *</Label><Select value={treatmentType} onValueChange={(value: TreatmentType) => { setValue("treatment_type", value); if (value === "package_member") setValue("total_amount", packagePrices[selectedPackage] || "5000"); else setValue("total_amount", ""); }}><SelectTrigger className="bg-white"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="package_member">Package Member</SelectItem><SelectItem value="bottle_member">Bottle Member</SelectItem><SelectItem value="home_oil">Home Oil</SelectItem><SelectItem value="one_time_service">One Time Service</SelectItem><SelectItem value="free_service">Free Service</SelectItem><SelectItem value="bottle_by_service">Bottle By Service</SelectItem></SelectContent></Select></div>
          {treatmentType === "package_member" && <div className="space-y-1.5"><Label>Package duration *</Label><Select value={selectedPackage} onValueChange={(value: PackageChoice) => { setValue("package", value); setValue("total_amount", packagePrices[value]); }}><SelectTrigger className="bg-white"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="one_month">1 Month · Rs. 5,000</SelectItem><SelectItem value="two_month">2 Months · Rs. 8,000</SelectItem><SelectItem value="three_month">3 Months · Rs. 12,000</SelectItem></SelectContent></Select></div>}
          {treatmentType === "free_service" ? <div className="space-y-1.5"><Label htmlFor="reason">Reason for free service *</Label><Textarea id="reason" rows={2} {...register("reason")} /></div> : <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5"><Label htmlFor="total_amount">Total amount (Rs.)</Label><Input id="total_amount" type="number" min="0" step="0.01" {...register("total_amount")} /></div>
              <div className="space-y-1.5"><Label htmlFor="paid_amount">Paid now (Rs.)</Label><Input id="paid_amount" type="number" min="0" step="0.01" {...register("paid_amount")} /></div>
              <div className="space-y-1.5"><Label>Payment method</Label><Select value={paymentMethod} onValueChange={(v: PaymentMethod) => setValue("payment_method", v)}><SelectTrigger className="bg-white"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cash">Cash</SelectItem><SelectItem value="online">Online</SelectItem></SelectContent></Select></div>
            </div>
            <p className="text-xs text-gray-500">Online installments can be recorded with a receipt after the customer is created.</p>
          </>}
        </section>}
      </div>
      <div className="flex shrink-0 justify-end gap-3 border-t bg-gray-50/70 px-6 py-4"><Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>Cancel</Button><Button type="submit" disabled={isSubmitting} className="bg-teal-600 text-white hover:bg-teal-700">{isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : initialData ? "Update Customer" : "Create Customer"}</Button></div>
    </form>
  );
};
