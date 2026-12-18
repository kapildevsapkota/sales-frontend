import type { CustomerTreatmentListItem } from "./treatment";

export type FollowUpStatus = "tomorrow" | "today" | "overdue" | "upcoming";

export interface TreatmentFollowUp {
  customer: CustomerTreatmentListItem;
  customer_id: number;
  package_id: number;
  treatment_type: "package_member" | "bottle_member";
  treatment_type_display: string;
  package: string | null;
  package_display: string | null;
  total_months: number;
  start_date: string;
  current_day: number;
  last_uploaded_day: number;
  next_day: number;
  days_until_next: number;
  followup_status: FollowUpStatus;
  service_by: number | null;
  service_by_name: string | null;
}

export interface TreatmentFollowUpFilters {
  days_ahead?: number;
  include_overdue?: boolean;
  treatment_type?: "package_member" | "bottle_member" | "";
  franchise?: number | string;
  search?: string;
  page?: number;
}

export interface PaginatedFollowUpsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: TreatmentFollowUp[];
}
