export type TreatmentType =
  | 'package_member'
  | 'bottle_member'
  | 'home_oil'
  | 'one_time_service'
  | 'bottle_by_service'
  | 'free_service';

export type PackageChoice = 'one_month' | 'two_month' | 'three_month';
export type PaymentMethod = 'cash' | 'online';

export interface ServiceByUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  full_name: string;
}

export interface FranchiseDetails {
  id: number;
  name: string;
  short_form: string;
}

export interface TreatmentImage {
  id: number;
  customer_treatment: number;
  treatment_package: number;
  session_number: number | null;
  date?: string | null;
  files: TreatmentImageFile[];
  oil_quantity_used: string;
  service_by?: number | null;
  service_by_name?: string | null;
  service_by_details?: ServiceByUser | null;
  created_at: string;
  updated_at: string;
}

export interface TreatmentImageFile {
  id: number;
  treatment_image: number;
  image: string;
  created_at: string;
}

export interface UpdateTreatmentImagePayload {
  oil_quantity_used?: number | string;
  uploaded_images?: File[];
  delete_files?: number[];
}

export interface TreatmentOilInventory {
  id: number;
  franchise: number;
  franchise_details?: FranchiseDetails | null;
  quantity_ml: string;
  created_at: string;
  updated_at: string;
}

export interface TreatmentOilStock {
  id: number;
  franchise: number;
  franchise_details?: FranchiseDetails | null;
  quantity_ml: string;
  remarks?: string | null;
  added_by?: number | null;
  added_by_details?: ServiceByUser | null;
  created_at: string;
  updated_at: string;
}

export interface TreatmentOilStockPayload {
  quantity_ml: number | string;
  remarks?: string;
  franchise?: number;
}

export interface TreatmentOilStockFilters {
  franchise?: number | string;
  added_by?: number | string;
  start_date?: string;
  end_date?: string;
  ordering?: "created_at" | "-created_at" | "quantity_ml" | "-quantity_ml";
}

export interface TreatmentOilUsageLog {
  id: number;
  franchise: number;
  franchise_details?: FranchiseDetails | null;
  action?: string;
  action_display?: string;
  customer_treatment?: number | null;
  customer_name?: string | null;
  treatment_package?: number | null;
  treatment_image?: number | null;
  quantity_ml: string;
  used_by?: number | null;
  used_by_details?: ServiceByUser | null;
  remarks?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TreatmentOilUsageLogFilters {
  franchise?: number | string;
  used_by?: number | string;
  customer_treatment?: number | string;
  treatment_package?: number | string;
  start_date?: string;
  end_date?: string;
  ordering?: "created_at" | "-created_at" | "quantity_ml" | "-quantity_ml";
  page?: number;
}

export interface PaymentRecord {
  id: number;
  customer_treatment: number;
  treatment_package: number;
  amount: string;
  payment_method: PaymentMethod;
  payment_method_display: string;
  payment_screenshot?: string | null;
  remarks?: string | null;
  created_by?: number | null;
  created_by_details?: ServiceByUser | null;
  payment_date: string;
  updated_at: string;
}

export interface TreatmentPackage {
  id: number;
  customer_treatment: number;
  treatment_type: TreatmentType;
  treatment_type_display: string;
  package?: PackageChoice | null;
  package_display?: string | null;
  package_price?: number | null;
  extended_months?: number;
  total_months?: number;
  date: string;
  total_amount?: string | null;
  paid_amount?: string | null;
  calculated_total_amount: number;
  total_paid: number;
  due_amount: number;
  payment_status: 'Paid' | 'Partial' | 'Pending' | 'Free';
  payment_method?: PaymentMethod | null;
  payment_method_display?: string | null;
  reason?: string | null;
  payment_screenshot?: string | null;
  is_active: boolean;
  service_by?: number | null;
  service_by_name?: string | null;
  service_by_details?: ServiceByUser | null;
  created_at: string;
  updated_at: string;
}

export type ActiveTreatmentPackage = Omit<TreatmentPackage, "service_by_details">;

export interface CustomerTreatment {
  id: number;
  name: string;
  phone_number: string;
  address?: string | null;
  image?: string | null;
  date: string;
  age?: number | null;
  gender?: string | null;
  hair_condition?: string | null;
  medical_condition?: string | null;
  alopecia_case?: string | null;
  use_review?: boolean;
  calculated_total_amount: number;
  total_paid: number;
  due_amount: number;
  payment_status: 'Paid' | 'Partial' | 'Pending' | 'Free';
  franchise?: number | null;
  franchise_details?: FranchiseDetails | null;
  service_by?: number | null;
  service_by_name?: string | null;
  service_by_details?: ServiceByUser | null;
  active_package?: ActiveTreatmentPackage | null;
  packages: TreatmentPackage[];
  created_at: string;
  updated_at: string;
}

export interface CustomerPackageSummary {
  id: number;
  treatment_type: TreatmentType;
  treatment_type_display: string;
  package?: PackageChoice | null;
  package_display?: string | null;
  total_months?: number;
  is_active?: boolean;
}

export interface CustomerTreatmentListItem {
  id: number;
  name: string;
  phone_number: string;
  date: string;
  age?: number | null;
  franchise?: number | null;
  franchise_details?: FranchiseDetails | null;
  service_by_name?: string | null;
  service_by_details?: ServiceByUser | null;
  packages_count: number;
  packages: CustomerPackageSummary[];
  calculated_total_amount: number;
  total_paid: number;
  due_amount: number;
  payment_status: 'Paid' | 'Partial' | 'Pending' | 'Free';
  created_at: string;
}

export interface CreatePackagePayload {
  treatment_type: TreatmentType;
  package?: PackageChoice;
  date: string;
  total_amount?: number | string;
  paid_amount?: number | string;
  payment_method?: PaymentMethod;
  reason?: string;
}

export interface UpdateTreatmentPackagePayload {
  extend_package?: PackageChoice;
  package?: PackageChoice;
  total_amount?: number | string;
  extended_months?: number;
  is_active?: boolean;
}

export interface CreateCustomerPayload {
  name: string;
  phone_number: string;
  address?: string;
  image?: File;
  date: string;
  age?: number | string;
  gender?: string;
  hair_condition?: string;
  medical_condition?: string;
  alopecia_case?: string;
  packages: CreatePackagePayload[];
}

export interface RecordPaymentPayload {
  customer_treatment: number;
  treatment_package: number;
  amount: number | string;
  payment_method: PaymentMethod;
  remarks?: string;
  payment_screenshot?: File;
}
