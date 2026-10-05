import { api } from './client';
import type { Job, JobDetail, JobSheet, SparePartInventoryItem } from './types';

export type JobFilter = 'ASSIGNED' | 'COMPLETED' | 'CANCELLED' | 'TODAY';

/** GET /v1/jobs?filter= — list of the technician's bookings. */
export function listJobs(filter?: JobFilter) {
  return api.get<Job[]>('/v1/jobs', { query: { filter } });
}

/** GET /v1/jobs/available — open marketplace jobs for this tech. */
export function listAvailableJobs() {
  return api.get<Job[]>('/v1/jobs/available');
}

/** GET /v1/jobs/:id — formatted job detail. */
export function getJob(jobId: string) {
  return api.get<JobDetail>(`/v1/jobs/${jobId}`);
}

/** POST /v1/jobs/:id/claim — first-wins pickup of an OPEN job. */
export function claimJob(jobId: string) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/claim`);
}

/** POST /v1/jobs/:id/accept */
export function acceptJob(jobId: string) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/accept`);
}

/** POST /v1/jobs/:id/reject */
export function rejectJob(jobId: string, reason: string) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/reject`, { reason });
}

/**
 * POST /v1/jobs/:id/status — advance one step in the flow
 * ASSIGNED → EN_ROUTE → IN_PROGRESS → COMPLETED → PAYMENT_COLLECTED.
 */
export function updateStatus(
  jobId: string,
  status: 'ASSIGNED' | 'EN_ROUTE' | 'IN_PROGRESS' | 'COMPLETED' | 'PAYMENT_COLLECTED',
) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/status`, { status });
}

/** POST /v1/jobs/:id/arrival */
export function markArrival(jobId: string, lat: number, lng: number) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/arrival`, { lat, lng });
}

/** POST /v1/jobs/:id/generate-otp — completion OTP (devOtp in non-prod). */
export function generateCompletionOtp(jobId: string) {
  return api.post<{ sent: boolean; devOtp?: string }>(`/v1/jobs/${jobId}/generate-otp`);
}

/** POST /v1/jobs/:id/verify-otp */
export function verifyCompletionOtp(jobId: string, otp: string) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/verify-otp`, { otp });
}

/** POST /v1/jobs/:id/customer-signature */
export function submitSignature(jobId: string, signatureUrl: string) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/customer-signature`, { signatureUrl });
}

export interface CompletionPayload {
  labourCharge: number;
  partsCharge: number;
  remarks?: string;
  images?: string[];
}

/** POST /v1/jobs/:id/completion — records diagnosis + invoice totals. */
export function submitCompletion(jobId: string, payload: CompletionPayload) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/completion`, payload);
}

/** POST /v1/jobs/:id/payment */
export function collectPayment(jobId: string, method: 'CASH' | 'UPI' | 'CARD') {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/payment`, { method });
}

/** POST /v1/jobs/:id/close */
export function closeJob(jobId: string) {
  return api.post<JobDetail>(`/v1/jobs/${jobId}/close`);
}

/** GET /v1/jobs/:id/job-sheet */
export function getJobSheet(jobId: string) {
  return api.get<JobSheet>(`/v1/jobs/${jobId}/job-sheet`);
}

export interface JobSheetSavePayload {
  productDetails?: {
    brand?: string;
    modelNumber?: string;
    serialNumber?: string;
  };
  jobDetails?: Record<string, string>;
  invoice?: {
    serviceTotal?: number;
    additionalCharges?: { label: string; amount: number }[];
  };
  expectedRevision?: number;
  images?: string[];
  remarks?: string;
}

/** PUT /v1/jobs/:id/job-sheet */
export function saveJobSheet(jobId: string, payload: JobSheetSavePayload) {
  return api.put<JobSheet>(`/v1/jobs/${jobId}/job-sheet`, payload);
}

/** POST /v1/jobs/:id/visits */
export function addVisit(
  jobId: string,
  body: {
    visitId?: string;
    jobDescription?: string;
    timeIn?: string;
    timeOut?: string;
    scheduledDate?: string;
  },
) {
  return api.post(`/v1/jobs/${jobId}/visits`, body);
}

export interface AddPartPayload {
  isThirdParty: boolean;
  sparePartId?: string;
  quantity?: number;
  partName?: string;
  cost?: number;
  vendor?: string;
  warrantyInfo?: string;
  serialNumber?: string;
  installedAt?: string;
  warrantyMonths?: number;
  replacedUsageId?: string;
}

/** POST /v1/jobs/:id/visits/:visitId/parts */
export function addPart(jobId: string, visitId: string, payload: AddPartPayload) {
  return api.post(`/v1/jobs/${jobId}/visits/${visitId}/parts`, payload);
}

/** DELETE /v1/jobs/:id/visits/:visitId/parts/:usageId */
export function removePart(jobId: string, visitId: string, usageId: string) {
  return api.delete(`/v1/jobs/${jobId}/visits/${visitId}/parts/${usageId}`);
}

/** GET /v1/spare-parts — inventory with stock > 0 */
export function searchSpareParts(q?: string, limit = 40) {
  return api.get<{ data: SparePartInventoryItem[]; total: number }>('/v1/spare-parts', {
    query: { q, limit },
  });
}
