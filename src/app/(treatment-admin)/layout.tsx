import TreatmentAdminLayout from "@/components/layout/dashboard/TreatmentAdminLayout";

export default function TreatmentAdminGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TreatmentAdminLayout>{children}</TreatmentAdminLayout>;
}
