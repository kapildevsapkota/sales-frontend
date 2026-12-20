"use client";

import CreateAccountForm from "@/components/createUser/page";
import { Role } from "@/contexts/AuthContext";

export default function CreateTreatmentStaffPage() {
  return (
    <CreateAccountForm
      allowedRoles={[Role.TreatmentStaff]}
      defaultRole={Role.TreatmentStaff}
      successRedirect="/treatment-admin/dashboard"
    />
  );
}
