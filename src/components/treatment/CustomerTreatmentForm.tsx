"use client";

import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { CreateCustomerPayload, CreatePackagePayload, PackageChoice, PaymentMethod, TreatmentType } from "@/types/treatment";
import { createCustomerTreatment, recordPayment, updateCustomerTreatment } from "@/api/treatment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Camera, ImagePlus, Loader2, X } from "lucide-react";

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

const hairConditionOptions = ["Dandruff", "Hair Fall / Hair Thinning", "Itchy Scalp", "Dry Scalp", "Oily Scalp", "Others"];
const medicalConditionOptions = ["High Blood Pressure", "Diabetes", "Migraines", "Epilepsy", "Recent Surgery", "Heart-related Conditions", "Pregnant / Breastfeeding", "Other"];
const alopeciaCaseOptions = ["Alopecia Areata", "Alopecia Totalis", "Alopecia Universalis"];
const parseSelectedOptions = (value?: string | null) => value ? value.split(",").map((item) => item.trim()).filter(Boolean) : [];
const parseConditionSelections = (value: string | null | undefined, options: string[], otherOption: string) => {
  const entries = parseSelectedOptions(value);
  return entries.filter((item) => options.includes(item) && item !== otherOption)
    .concat(entries.some((item) => item === otherOption || item.startsWith(`${otherOption}:`)) ? [otherOption] : []);
};
const parseOtherText = (value: string | null | undefined, options: string[], otherOption: string) => {
  const entries = parseSelectedOptions(value);
  const markerIndex = entries.findIndex((item) => item === otherOption || item.startsWith(`${otherOption}:`));
  if (markerIndex < 0) return "";
  const firstValue = entries[markerIndex].slice(otherOption.length).replace(/^:\s*/, "").trim();
  const additionalValues: string[] = [];
  for (const item of entries.slice(markerIndex + 1)) {
    if (options.includes(item)) break;
    additionalValues.push(item);
  }
  return [firstValue, ...additionalValues].filter(Boolean).join(", ");
};
const serializeOptions = (selected: string[], otherOption: string, otherText: string) => {
  const values = selected.filter((item) => item !== otherOption);
  if (selected.includes(otherOption)) {
    const customValues = otherText.split(",").map((item) => item.trim()).filter(Boolean);
    values.push(customValues.length ? `${otherOption}: ${customValues.join(", ")}` : otherOption);
  }
  return values.join(", ") || undefined;
};

export const CustomerTreatmentForm: React.FC<Props> = ({ initialData, onSuccess, onCancel }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileImage, setProfileImage] = useState<File | undefined>();
  const [initialPaymentScreenshot, setInitialPaymentScreenshot] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(initialData?.image || null);
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const [selectedHairConditions, setSelectedHairConditions] = useState<string[]>(() => parseConditionSelections(initialData?.hair_condition, hairConditionOptions, "Others"));
  const [selectedMedicalConditions, setSelectedMedicalConditions] = useState<string[]>(() => parseConditionSelections(initialData?.medical_condition, medicalConditionOptions, "Other"));
  const [selectedAlopeciaCases, setSelectedAlopeciaCases] = useState<string[]>(() => parseSelectedOptions(initialData?.alopecia_case));
  const [otherHairCondition, setOtherHairCondition] = useState(() => parseOtherText(initialData?.hair_condition, hairConditionOptions, "Others"));
  const [otherMedicalCondition, setOtherMedicalCondition] = useState(() => parseOtherText(initialData?.medical_condition, medicalConditionOptions, "Other"));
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

  useEffect(() => {
    return () => {
      if (profilePreview?.startsWith("blob:")) URL.revokeObjectURL(profilePreview);
    };
  }, [profilePreview]);

  useEffect(() => {
    if (!isCameraOpen) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    const startCamera = async () => {
      setIsCameraStarting(true);
      setCameraError(null);
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is unavailable in this browser.");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
          await cameraVideoRef.current.play();
        }
      } catch (error) {
        if (!cancelled) setCameraError(error instanceof Error ? error.message : "Could not access the camera. Check browser permissions.");
      } finally {
        if (!cancelled) setIsCameraStarting(false);
      }
    };
    void startCamera();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
      if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null;
    };
  }, [isCameraOpen]);

  const handleProfileImage = (file?: File) => {
    if (!file) return;
    setProfileImage(file);
    setProfilePreview(URL.createObjectURL(file));
  };

  const captureCameraPhoto = () => {
    const video = cameraVideoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      toast.error("The camera is not ready yet.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      toast.error("Could not prepare the photo capture. Please try again.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error("Could not capture the photo. Please try again.");
        return;
      }
      handleProfileImage(new File([blob], `customer-photo-${Date.now()}.jpg`, { type: blob.type || "image/jpeg" }));
      setIsCameraOpen(false);
    }, "image/jpeg", 0.92);
  };

  const toggleOption = (selected: string[], option: string, setSelected: React.Dispatch<React.SetStateAction<string[]>>) => {
    setSelected(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);
  };

  const onSubmit = async (values: FormValues) => {
    if (values.treatment_type === "free_service" && !values.reason.trim()) {
      toast.error("Reason is required for a free service.");
      return;
    }
    const initialPaidAmount = Number(values.paid_amount || 0);
    if (
      !initialData &&
      values.treatment_type !== "free_service" &&
      values.payment_method === "online" &&
      initialPaidAmount > 0 &&
      !initialPaymentScreenshot
    ) {
      toast.error("Upload the online payment receipt before creating the customer.");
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
        alopecia_case: selectedAlopeciaCases.join(", ") || undefined,
        hair_condition: serializeOptions(selectedHairConditions, "Others", otherHairCondition),
        medical_condition: serializeOptions(selectedMedicalConditions, "Other", otherMedicalCondition),
      };
      const initialPackage: CreatePackagePayload = {
        treatment_type,
        date: values.date,
        ...(treatment_type === "package_member" ? { package: packageChoice } : {}),
        ...(treatment_type === "free_service"
          ? { reason }
          : {
              total_amount: total_amount || "0",
              // Online payments are recorded through the payment endpoint so
              // the receipt is attached to the payment record.
              paid_amount: payment_method === "online" ? "0" : paid_amount || "0",
              payment_method,
            }),
      };
      if (initialData?.id) {
        await updateCustomerTreatment(initialData.id, { ...cleanCustomer, image: profileImage });
        toast.success("Customer details updated.");
      } else {
        const createdCustomer = await createCustomerTreatment({
          ...cleanCustomer,
          image: profileImage,
          packages: [initialPackage],
        });
        if (
          treatment_type !== "free_service" &&
          payment_method === "online" &&
          initialPaidAmount > 0
        ) {
          const initialPackageId =
            createdCustomer.active_package?.id ?? createdCustomer.packages?.[0]?.id;
          if (!initialPackageId || !initialPaymentScreenshot) {
            toast.error(
              "Customer created, but the initial online payment could not be recorded. Record it from the customer details page."
            );
            onSuccess();
            return;
          }
          try {
            await recordPayment({
              customer_treatment: createdCustomer.id,
              treatment_package: initialPackageId,
              amount: initialPaidAmount,
              payment_method: "online",
              payment_screenshot: initialPaymentScreenshot,
            });
          } catch (paymentError) {
            console.error("Failed to record initial online payment:", paymentError);
            toast.error(
              "Customer created, but the initial online payment could not be recorded. Record it from the customer details page."
            );
            onSuccess();
            return;
          }
        }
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
    <>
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
          <div className="space-y-2">
            <Label>Customer photo</Label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50">
                <ImagePlus className="h-4 w-4 text-teal-600" /> Upload photo
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { handleProfileImage(e.target.files?.[0]); e.currentTarget.value = ""; }} />
              </label>
              <Button type="button" variant="outline" className="h-9 gap-2 bg-white" onClick={() => setIsCameraOpen(true)}>
                <Camera className="h-4 w-4 text-teal-600" /> Take photo
              </Button>
            </div>
            {profilePreview ? <div className="flex items-center gap-3">
              <button type="button" onClick={() => setIsPhotoOpen(true)} className="overflow-hidden rounded-lg border bg-gray-50 transition hover:ring-2 hover:ring-teal-500" aria-label="View customer photo">
                <img src={profilePreview} alt="Customer photo preview" className="h-16 w-16 object-cover" />
              </button>
              <div className="min-w-0 flex-1"><p className="truncate text-xs text-gray-600">{profileImage?.name || "Current customer photo"}</p><p className="text-xs text-gray-400">Click the photo to view it larger.</p></div>
              {profileImage && <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-gray-500" onClick={() => { setProfileImage(undefined); setProfilePreview(initialData?.image || null); }} aria-label="Remove selected photo"><X className="h-4 w-4" /></Button>}
            </div> : <p className="text-xs text-gray-400">Upload an existing photo or take one with your device camera.</p>}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[
            { title: "Hair conditions", options: hairConditionOptions, selected: selectedHairConditions, setSelected: setSelectedHairConditions, id: "hair-condition", otherOption: "Others", otherText: otherHairCondition, setOtherText: setOtherHairCondition },
            { title: "Medical conditions", options: medicalConditionOptions, selected: selectedMedicalConditions, setSelected: setSelectedMedicalConditions, id: "medical-condition", otherOption: "Other", otherText: otherMedicalCondition, setOtherText: setOtherMedicalCondition },
            { title: "Alopecia cases", options: alopeciaCaseOptions, selected: selectedAlopeciaCases, setSelected: setSelectedAlopeciaCases, id: "alopecia-case" },
          ].map((group) => (
            <fieldset key={group.id} className="space-y-2 rounded-lg border bg-white p-3">
              <legend className="px-1 text-sm font-semibold text-gray-800">{group.title}</legend>
              <div className="space-y-2">
                {group.options.map((option, index) => {
                  const id = `${group.id}-${index}`;
                  return <label key={option} htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                    <Checkbox id={id} checked={group.selected.includes(option)} onCheckedChange={() => toggleOption(group.selected, option, group.setSelected)} />
                    <span>{option}</span>
                  </label>;
                })}
                {group.otherOption && group.selected.includes(group.otherOption) && <div className="pt-1">
                  <Label htmlFor={`${group.id}-other-text`} className="mb-1 block text-xs text-gray-500">Add details</Label>
                  <Input id={`${group.id}-other-text`} value={group.otherText || ""} onChange={(event) => group.setOtherText?.(event.target.value)} placeholder="Enter conditions separated by commas" />
                </div>}
              </div>
            </fieldset>
          ))}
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
            {paymentMethod === "online" && <div className="space-y-1.5">
              <Label htmlFor="initial-payment-screenshot">Online payment receipt{Number(watch("paid_amount") || 0) > 0 ? " *" : ""}</Label>
              <Input
                id="initial-payment-screenshot"
                type="file"
                accept="image/*"
                onChange={(event) => setInitialPaymentScreenshot(event.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-gray-500">
                Required when entering an amount in Paid now.
              </p>
              {initialPaymentScreenshot && <p className="text-xs text-emerald-700">Selected: {initialPaymentScreenshot.name}</p>}
            </div>}
          </>}
        </section>}
      </div>
      <div className="flex shrink-0 justify-end gap-3 border-t bg-gray-50/70 px-6 py-4"><Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>Cancel</Button><Button type="submit" disabled={isSubmitting} className="bg-teal-600 text-white hover:bg-teal-700">{isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : initialData ? "Update Customer" : "Create Customer"}</Button></div>
    </form>
    <Dialog open={isPhotoOpen} onOpenChange={setIsPhotoOpen}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle>Customer photo</DialogTitle></DialogHeader>
        {profilePreview && <img src={profilePreview} alt="Customer photo" className="max-h-[70vh] w-full rounded-lg object-contain" />}
      </DialogContent>
    </Dialog>
    <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>Take customer photo</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {cameraError ? <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{cameraError} Allow camera access in your browser settings, then try again.</div> : <video ref={cameraVideoRef} autoPlay playsInline muted className="max-h-[65vh] w-full rounded-lg bg-black object-contain" />}
          {isCameraStarting && <p className="text-center text-sm text-gray-500">Starting camera…</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsCameraOpen(false)}>Cancel</Button>
            <Button type="button" onClick={captureCameraPhoto} disabled={isCameraStarting || Boolean(cameraError)} className="gap-2 bg-teal-600 text-white hover:bg-teal-700"><Camera className="h-4 w-4" /> Capture photo</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
};
