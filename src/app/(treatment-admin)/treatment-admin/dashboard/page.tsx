import TreatmentStaffManager from "@/components/treatment/TreatmentStaffManager";

export default function TreatmentAdminDashboardPage() {
  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <TreatmentStaffManager title="Treatment Customers" showFranchiseColumn />
    </div>
  );
}
