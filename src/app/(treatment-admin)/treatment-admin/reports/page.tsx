import TreatmentReportsPage from "@/components/treatment/TreatmentReportsPage";

export default function TreatmentAdminReportsRoute() {
  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <TreatmentReportsPage showFranchiseColumn />
    </div>
  );
}
