import Link from "next/link";
import TreatmentFollowUpsPage from "@/components/treatment/TreatmentFollowUpsPage";

export default function AdminTreatmentFollowUpsPage() {
  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <Link
        href="/admin/treatments"
        className="mb-4 inline-flex h-10 items-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
      >
        <span aria-hidden="true">←</span> Back to Treatments
      </Link>
      <TreatmentFollowUpsPage />
    </div>
  );
}
