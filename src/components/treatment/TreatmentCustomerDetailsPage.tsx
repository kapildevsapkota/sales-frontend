"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getCustomerTreatmentById } from "@/api/treatment";
import { TreatmentDetailView } from "./TreatmentDetailView";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface Props {
  customerId: number;
}

export default function TreatmentCustomerDetailsPage({ customerId }: Props) {
  const router = useRouter();
  const { data: customer, isLoading, error, refetch } = useQuery({
    queryKey: ["customer_treatment_detail", customerId],
    queryFn: () => getCustomerTreatmentById(customerId),
  });

  if (isLoading) {
    return <div className="flex min-h-64 items-center justify-center gap-2 text-gray-500"><Loader2 className="h-5 w-5 animate-spin text-teal-600" />Loading customer details...</div>;
  }

  if (error || !customer) {
    return <div className="space-y-4 rounded-xl border bg-white p-6"><h1 className="text-lg font-semibold text-gray-900">Customer details unavailable</h1><p className="text-sm text-gray-500">This customer could not be loaded. They may have been deleted, or your session may have expired.</p><Button variant="outline" onClick={() => router.back()}>Back</Button></div>;
  }

  return <TreatmentDetailView customer={customer} onBack={() => router.back()} onRefresh={() => { void refetch(); }} />;
}
