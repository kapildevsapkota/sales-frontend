import TreatmentStaffManager from "@/components/treatment/TreatmentStaffManager";

export default function TreatmentAdminPackageMemberPage() {
  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <TreatmentStaffManager
        title="Package Member Treatments"
        treatmentType="package_member"
        showFranchiseColumn
      />
    </div>
  );
}
