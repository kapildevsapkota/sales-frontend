import { notFound } from "next/navigation";
import TreatmentCustomerDetailsPage from "@/components/treatment/TreatmentCustomerDetailsPage";

export default async function TreatmentAdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customerId = Number(id);
  if (!Number.isInteger(customerId) || customerId < 1) notFound();

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <TreatmentCustomerDetailsPage customerId={customerId} />
    </div>
  );
}
