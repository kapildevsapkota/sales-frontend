export interface TreatmentReport {
  id: number;
  franchise: number | null;
  franchise_details: {
    id: number;
    name: string;
    short_form: string | null;
  } | null;
  date: string;
  pm: number;
  bm: number;
  bbs: number;
  oh: number;
  fs: number;
  ots: number;
  regular_customer: number;
  new_customer: number;
  total_customer: number;
  today_amount: string;
  total_amount: string;
  created_by: number | null;
  created_by_details: {
    id: number;
    username: string;
    full_name: string;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface TreatmentReportPayload {
  franchise?: number | null;
  date: string;
  pm?: number;
  bm?: number;
  bbs?: number;
  oh?: number;
  fs?: number;
  ots?: number;
  regular_customer?: number;
  new_customer?: number;
  today_amount?: number | string;
  total_amount?: number | string;
}

export interface TreatmentReportFilters {
  search?: string;
  franchise?: number | string;
  created_by?: number | string;
  date?: string;
  date_gte?: string;
  date_lte?: string;
  ordering?: string;
  page?: number;
}
