export type ComplaintStatus = "pending" | "in_progress" | "resolved" | "closed";

export interface Complaint {
  id: number;
  franchise: number | null;
  franchise_details: {
    id: number;
    name: string;
    short_form: string | null;
  } | null;
  customer_treatment: number;
  customer_name: string;
  customer_phone: string;
  treatment_package: number | null;
  comment: string;
  status: ComplaintStatus;
  status_display: string;
  created_by: number | null;
  created_by_details: {
    id: number;
    username: string;
    full_name: string;
  } | null;
  resolved_by: number | null;
  resolved_by_details: {
    id: number;
    username: string;
    full_name: string;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface CreateComplaintPayload {
  customer_treatment?: number;
  treatment_package?: number | null;
  franchise?: number | null;
  comment: string;
  status?: ComplaintStatus;
}

export interface UpdateComplaintPayload {
  comment?: string;
  status?: ComplaintStatus;
  treatment_package?: number | null;
}

export interface ComplaintFilters {
  search?: string;
  franchise?: number | string;
  customer_treatment?: number | string;
  treatment_package?: number | string;
  status?: ComplaintStatus | "";
  created_by?: number | string;
  start_date?: string;
  end_date?: string;
  ordering?: string;
  page?: number;
}
