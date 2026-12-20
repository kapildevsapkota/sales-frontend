"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import CreateAccountForm, {
  CreateUserFormData,
} from "@/components/createUser/page";
import { Role } from "@/contexts/AuthContext";
import { api } from "@/lib/api";

interface ApiUser {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone_number?: string;
  address?: string;
  role?: string;
  franchise_id?: string | number | null;
  franchise?: string | number | null;
}

export default function EditTreatmentStaffPage() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const [user, setUser] = useState<CreateUserFormData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const fetchUser = async () => {
      try {
        const response = await api.get(
          `/api/account/users/${encodeURIComponent(userId)}/`
        );
        const data = response.data as ApiUser;

        if (data.role !== Role.TreatmentStaff) {
          throw new Error("This account is not a Treatment Staff user.");
        }

        const franchiseValue = data.franchise_id ?? data.franchise ?? null;
        const parsedFranchise = franchiseValue === "" ? null : franchiseValue;

        if (active) {
          setUser({
            first_name: data.first_name ?? "",
            last_name: data.last_name ?? "",
            email: data.email ?? "",
            phone_number: data.phone_number ?? "",
            address: data.address ?? "",
            role: Role.TreatmentStaff,
            distributor: null,
            // The detail endpoint may return the franchise name rather than
            // its ID. CreateAccountForm resolves names once its options load.
            franchise: parsedFranchise as number | null,
            factory: null,
          });
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Failed to load treatment staff account"
          );
        }
      }
    };

    void fetchUser();
    return () => {
      active = false;
    };
  }, [userId]);

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8 text-red-600">{error}</div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">Loading treatment staff...</div>
    );
  }

  return (
    <CreateAccountForm
      initialValues={user}
      isEditMode
      userId={userId}
      allowedRoles={[Role.TreatmentStaff]}
      defaultRole={Role.TreatmentStaff}
      successRedirect="/treatment-admin/users"
    />
  );
}
