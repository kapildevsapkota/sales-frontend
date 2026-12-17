import { api } from "@/lib/api";
import {
  CustomerTreatment,
  CustomerTreatmentListItem,
  TreatmentPackage,
  TreatmentImage,
  PaymentRecord,
  CreateCustomerPayload,
  CreatePackagePayload,
  UpdateTreatmentPackagePayload,
  RecordPaymentPayload,
} from "@/types/treatment";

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
  dayNumber: number,
  imageFile: File,
): Promise<TreatmentImage> => {
  const formData = new FormData();
  formData.append("treatment_package", packageId.toString());
  formData.append("day_number", dayNumber.toString());
  formData.append("image", imageFile);
  const { data } = await api.post<TreatmentImage>("/api/treatment/images/", formData, {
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
