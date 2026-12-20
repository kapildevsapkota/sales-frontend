export interface CustomerTransferLog {
  id: number;
  customer_treatment: number;
  customer_name: string;
  customer_phone: string;
  from_franchise: number | null;
  from_franchise_details: {
    id: number;
    name: string;
    short_form: string | null;
  } | null;
  to_franchise: number | null;
  to_franchise_details: {
    id: number;
    name: string;
    short_form: string | null;
  } | null;
  transferred_by: number | null;
  transferred_by_details: {
    id: number;
    username: string;
    full_name: string;
  } | null;
  remarks: string | null;
  created_at: string;
}

export interface TransferCustomerPayload {
  to_franchise: number;
  remarks?: string | null;
}

export interface TransferCustomerResponse {
  detail: string;
  transfer: CustomerTransferLog;
  customer: Record<string, unknown>;
}

export interface CustomerTransferFilters {
  search?: string;
  customer_treatment?: number;
  from_franchise?: number;
  to_franchise?: number;
  transferred_by?: number;
  start_date?: string;
  end_date?: string;
  ordering?: string;
  page?: number;
}
