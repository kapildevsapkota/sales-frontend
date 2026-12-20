import { api } from "@/lib/api";
import {
  CustomerTreatment,
  CustomerTreatmentListItem,
  TreatmentPackage,
  TreatmentImage,
  UpdateTreatmentImagePayload,
  TreatmentOilInventory,
  TreatmentOilStock,
  TreatmentOilStockFilters,
  TreatmentOilStockPayload,
  TreatmentOilUsageLog,
  TreatmentOilUsageLogFilters,
  PaymentRecord,
  CreateCustomerPayload,
  CreatePackagePayload,
  UpdateTreatmentPackagePayload,
  RecordPaymentPayload,
} from "@/types/treatment";
import type {
  Complaint,
  ComplaintFilters,
  CreateComplaintPayload,
  UpdateComplaintPayload,
} from "@/types/complaint";
import type {
  TreatmentFollowUp,
  TreatmentFollowUpFilters,
  PaginatedFollowUpsResponse,
} from "@/types/followUp";
import type {
  CustomerReview,
  CustomerReviewFilters,
  CreateCustomerReviewPayload,
  UpdateCustomerReviewPayload,
} from "@/types/customerReview";
import type {
  TreatmentReport,
  TreatmentReportFilters,
  TreatmentReportPayload,
} from "@/types/treatmentReport";
import type {
  CustomerTransferFilters,
  CustomerTransferLog,
  TransferCustomerPayload,
  TransferCustomerResponse,
} from "@/types/customerTransfer";

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface TreatmentFilterParams {
  search?: string;
  treatment_type?: string;
  package?: string;
  payment_method?: string;
  franchise?: string | number;
  service_by?: string | number;
  start_date?: string;
  end_date?: string;
  ordering?: "created_at" | "-created_at" | "name" | "-name";
  page?: number;
  page_size?: number;
}

const isFileUpload = (value: unknown): value is File =>
  typeof File !== "undefined" && value instanceof File;

const asList = <T,>(data: T[] | PaginatedResponse<T>): T[] =>
  Array.isArray(data) ? data : data.results;

export const getCustomerTreatments = async (
  filters?: TreatmentFilterParams,
): Promise<PaginatedResponse<CustomerTreatmentListItem>> => {
  const params = Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const { data } = await api.get<PaginatedResponse<CustomerTreatmentListItem> | CustomerTreatmentListItem[]>(
    "/api/treatment/customers/",
    { params },
  );
  return Array.isArray(data)
    ? { count: data.length, next: null, previous: null, results: data }
    : data;
};

export const getCustomerTreatmentById = async (id: number): Promise<CustomerTreatment> => {
  const { data } = await api.get<CustomerTreatment>(`/api/treatment/customers/${id}/`);
  return data;
};

export const toggleCustomerUseReview = async (
  id: number,
  use_review: boolean,
): Promise<CustomerTreatment> => {
  const { data } = await api.patch<CustomerTreatment>(`/api/treatment/customers/${id}/`, {
    use_review,
  });
  return data;
};

export const createCustomerTreatment = async (
  payload: CreateCustomerPayload,
): Promise<CustomerTreatment> => {
  const formData = new FormData();
  const { packages, image, ...customerFields } = payload;
  Object.entries(customerFields).forEach(([key, value]) => {
    if (value !== undefined && value !== "") formData.append(key, String(value));
  });
  formData.append("packages_data", JSON.stringify(packages));
  if (isFileUpload(image)) formData.append("image", image);
  const { data } = await api.post<CustomerTreatment>("/api/treatment/customers/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const updateCustomerTreatment = async (
  id: number,
  payload: Partial<CreateCustomerPayload>,
): Promise<CustomerTreatment> => {
  const { image, packages, ...fields } = payload;
  const formData = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== "") formData.append(key, String(value));
  });
  if (packages) formData.append("packages_data", JSON.stringify(packages));
  if (isFileUpload(image)) formData.append("image", image);
  const { data } = await api.patch<CustomerTreatment>(`/api/treatment/customers/${id}/`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const deleteCustomerTreatment = async (id: number): Promise<void> => {
  await api.delete(`/api/treatment/customers/${id}/`);
};

export const createTreatmentPackage = async (
  customerId: number,
  payload: CreatePackagePayload,
): Promise<TreatmentPackage> => {
  const { data } = await api.post<TreatmentPackage>("/api/treatment/packages/", {
    customer_treatment: customerId,
    ...payload,
  });
  return data;
};

export const updateTreatmentPackage = async (
  packageId: number,
  payload: UpdateTreatmentPackagePayload,
): Promise<TreatmentPackage> => {
  const { data } = await api.patch<TreatmentPackage>(`/api/treatment/packages/${packageId}/`, payload);
  return data;
};

export const uploadDayProgressImage = async (
  packageId: number,
  sessionNumber: number | null | undefined,
  imageFiles: File[],
  oilQuantityUsed: number | string = 0,
  date?: string | null,
): Promise<TreatmentImage> => {
  const formData = new FormData();
  formData.append("treatment_package", packageId.toString());
  if (sessionNumber !== undefined && sessionNumber !== null) {
    formData.append("session_number", sessionNumber.toString());
  }
  if (date) {
    formData.append("date", date);
  }
  formData.append("oil_quantity_used", oilQuantityUsed.toString());
  imageFiles.forEach((file) => formData.append("uploaded_images", file));
  const { data } = await api.post<TreatmentImage>("/api/treatment/images/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const updateTreatmentImage = async (
  imageSessionId: number,
  payload: UpdateTreatmentImagePayload,
): Promise<TreatmentImage> => {
  const formData = new FormData();
  if (payload.oil_quantity_used !== undefined) formData.append("oil_quantity_used", String(payload.oil_quantity_used));
  payload.uploaded_images?.forEach((file) => formData.append("uploaded_images", file));
  if (payload.delete_files?.length) formData.append("delete_files", JSON.stringify(payload.delete_files));
  const { data } = await api.patch<TreatmentImage>(`/api/treatment/images/${imageSessionId}/`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const deleteTreatmentImage = async (imageId: number): Promise<void> => {
  await api.delete(`/api/treatment/images/${imageId}/`);
};

export const recordPayment = async (payload: RecordPaymentPayload): Promise<PaymentRecord> => {
  const formData = new FormData();
  formData.append("customer_treatment", payload.customer_treatment.toString());
  formData.append("treatment_package", payload.treatment_package.toString());
  formData.append("amount", payload.amount.toString());
  formData.append("payment_method", payload.payment_method);
  if (payload.remarks) formData.append("remarks", payload.remarks);
  if (isFileUpload(payload.payment_screenshot)) formData.append("payment_screenshot", payload.payment_screenshot);
  const { data } = await api.post<PaymentRecord>("/api/treatment/payments/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const getTreatmentImages = async (treatmentPackageId: number): Promise<TreatmentImage[]> => {
  const { data } = await api.get<TreatmentImage[]>("/api/treatment/images/", {
    params: { treatment_package: treatmentPackageId },
  });
  return data;
};

export const getTreatmentPayments = async (treatmentPackageId: number): Promise<PaymentRecord[]> => {
  const { data } = await api.get<PaymentRecord[]>("/api/treatment/payments/", {
    params: { treatment_package: treatmentPackageId },
  });
  return data;
};

export const getTreatmentOilInventory = async (franchise?: number | string): Promise<TreatmentOilInventory[]> => {
  const { data } = await api.get<TreatmentOilInventory[] | PaginatedResponse<TreatmentOilInventory>>(
    "/api/treatment/oil-inventory/",
    { params: franchise ? { franchise } : undefined },
  );
  return asList(data);
};

export const updateTreatmentOilInventory = async (
  inventoryId: number,
  payload: { quantity_ml: number },
): Promise<TreatmentOilInventory> => {
  const { data } = await api.patch<TreatmentOilInventory>(
    `/api/treatment/oil-inventory/${inventoryId}/`,
    payload,
  );
  return data;
};

export const getTreatmentOilStocks = async (filters?: TreatmentOilStockFilters): Promise<TreatmentOilStock[]> => {
  const params = Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const { data } = await api.get<TreatmentOilStock[] | PaginatedResponse<TreatmentOilStock>>(
    "/api/treatment/oil-stocks/",
    { params },
  );
  return asList(data);
};

export const createTreatmentOilStock = async (payload: TreatmentOilStockPayload): Promise<TreatmentOilStock> => {
  const { data } = await api.post<TreatmentOilStock>("/api/treatment/oil-stocks/", payload);
  return data;
};

export const updateTreatmentOilStock = async (
  stockId: number,
  payload: Partial<TreatmentOilStockPayload>,
): Promise<TreatmentOilStock> => {
  const { data } = await api.patch<TreatmentOilStock>(`/api/treatment/oil-stocks/${stockId}/`, payload);
  return data;
};

export const deleteTreatmentOilStock = async (stockId: number): Promise<void> => {
  await api.delete(`/api/treatment/oil-stocks/${stockId}/`);
};

export const getTreatmentOilUsageLogs = async (
  filters?: TreatmentOilUsageLogFilters,
): Promise<PaginatedResponse<TreatmentOilUsageLog>> => {
  const params = Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const { data } = await api.get<PaginatedResponse<TreatmentOilUsageLog> | TreatmentOilUsageLog[]>(
    "/api/treatment/oil-usage-logs/",
    { params },
  );
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }
  return data;
};

export const getComplaints = async (
  filters?: ComplaintFilters,
): Promise<PaginatedResponse<Complaint>> => {
  const params = Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const { data } = await api.get<PaginatedResponse<Complaint> | Complaint[]>(
    "/api/treatment/complaints/",
    { params },
  );
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }
  return data;
};

export const createComplaint = async (payload: CreateComplaintPayload): Promise<Complaint> => {
  const { data } = await api.post<Complaint>("/api/treatment/complaints/", payload);
  return data;
};

export const updateComplaint = async (
  id: number,
  payload: UpdateComplaintPayload,
): Promise<Complaint> => {
  const { data } = await api.patch<Complaint>(`/api/treatment/complaints/${id}/`, payload);
  return data;
};

export const deleteComplaint = async (id: number): Promise<void> => {
  await api.delete(`/api/treatment/complaints/${id}/`);
};

export const getCustomerReviews = async (
  filters?: CustomerReviewFilters,
): Promise<PaginatedResponse<CustomerReview>> => {
  const params = Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const { data } = await api.get<PaginatedResponse<CustomerReview> | CustomerReview[]>(
    "/api/treatment/reviews/",
    { params },
  );
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }
  return data;
};

export const createCustomerReview = async (
  payload: CreateCustomerReviewPayload,
): Promise<CustomerReview> => {
  const { data } = await api.post<CustomerReview>("/api/treatment/reviews/", payload);
  return data;
};

export const updateCustomerReview = async (
  id: number,
  payload: UpdateCustomerReviewPayload,
): Promise<CustomerReview> => {
  const { data } = await api.patch<CustomerReview>(`/api/treatment/reviews/${id}/`, payload);
  return data;
};

export const deleteCustomerReview = async (id: number): Promise<void> => {
  await api.delete(`/api/treatment/reviews/${id}/`);
};

export const getTreatmentFollowUps = async (
  filters?: TreatmentFollowUpFilters,
): Promise<PaginatedFollowUpsResponse> => {
  const params = Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const { data } = await api.get<PaginatedFollowUpsResponse | TreatmentFollowUp[]>(
    "/api/treatment/follow-ups/",
    { params },
  );
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }
  return data;
};

export const getTreatmentReports = async (
  filters?: TreatmentReportFilters,
): Promise<PaginatedResponse<TreatmentReport>> => {
  const params = Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const { data } = await api.get<PaginatedResponse<TreatmentReport> | TreatmentReport[]>(
    "/api/treatment/reports/",
    { params },
  );
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }
  return data;
};

export const createTreatmentReport = async (
  payload: TreatmentReportPayload,
): Promise<TreatmentReport> => {
  const { data } = await api.post<TreatmentReport>("/api/treatment/reports/", payload);
  return data;
};

export const updateTreatmentReport = async (
  id: number,
  payload: Partial<TreatmentReportPayload>,
): Promise<TreatmentReport> => {
  const { data } = await api.patch<TreatmentReport>(`/api/treatment/reports/${id}/`, payload);
  return data;
};

export const deleteTreatmentReport = async (id: number): Promise<void> => {
  await api.delete(`/api/treatment/reports/${id}/`);
};

export const downloadTreatmentReport = async (params?: {
  start_date?: string;
  end_date?: string;
  franchise?: number;
}): Promise<void> => {
  const cleanParams = Object.fromEntries(
    Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const response = await api.get("/api/treatment/reports/download/", {
    params: cleanParams,
    responseType: "blob",
  });
  const contentDisposition = response.headers["content-disposition"] as string | undefined;
  const match = contentDisposition?.match(/filename="(.+?)"/);
  const filename = match?.[1] || "treatment_report.xlsx";

  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const transferCustomer = async (
  customerId: number,
  payload: TransferCustomerPayload,
): Promise<TransferCustomerResponse> => {
  const { data } = await api.post<TransferCustomerResponse>(
    `/api/treatment/customers/${customerId}/transfer/`,
    payload,
  );
  return data;
};

export const getCustomerTransferLogs = async (
  filters?: CustomerTransferFilters,
): Promise<PaginatedResponse<CustomerTransferLog>> => {
  const params = Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => value !== undefined && value !== ""),
  );
  const { data } = await api.get<PaginatedResponse<CustomerTransferLog> | CustomerTransferLog[]>(
    "/api/treatment/customer-transfers/",
    { params },
  );
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data };
  }
  return data;
};
