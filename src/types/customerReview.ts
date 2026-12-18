export interface CustomerReview {
  id: number;
  customer_treatment: number;
  customer_name: string;
  customer_phone: string;
  treatment_package: number | null;
  franchise: number | null;
  franchise_details: {
    id: number;
    name: string;
    short_form: string | null;
  } | null;
  date: string;
  review: string;
  created_by: number | null;
  created_by_details: {
    id: number;
    username: string;
    full_name: string;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCustomerReviewPayload {
  customer_treatment?: number;
  treatment_package?: number | null;
  franchise?: number | null;
  date: string;
  review: string;
}

export interface UpdateCustomerReviewPayload {
  date?: string;
  review?: string;
  treatment_package?: number | null;
}

export interface CustomerReviewFilters {
  search?: string;
  franchise?: number | string;
  customer_treatment?: number | string;
  treatment_package?: number | string;
  created_by?: number | string;
  date?: string;
  date_gte?: string;
  date_lte?: string;
  ordering?: string;
  page?: number;
}
