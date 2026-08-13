import { api } from './client';
import type { VerificationStatusResponse } from './types';

export type DocumentType = 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE';

/** POST /v1/verification/upload-document — expects an already-hosted fileUrl. */
export function uploadDocument(documentType: DocumentType, fileUrl: string) {
  return api.post<{ status: string; documentId: string }>(
    '/v1/verification/upload-document',
    { documentType, fileUrl },
  );
}

/** GET /v1/verification/status */
export function getVerificationStatus() {
  return api.get<VerificationStatusResponse>('/v1/verification/status');
}
