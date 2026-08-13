import { api } from './client';
import type { BankDetails, TechnicianProfile } from './types';

export interface UpdateProfilePayload {
  name?: string;
  address?: string;
  city?: string;
  profilePhotoUrl?: string;
  photo?: string;
  bankDetails?: BankDetails;
  upiId?: string;
  email?: string;
}

/** GET /v1/profile */
export function getProfile() {
  return api.get<TechnicianProfile>('/v1/profile');
}

/** PUT /v1/profile */
export function updateProfile(payload: UpdateProfilePayload) {
  return api.put<TechnicianProfile>('/v1/profile', payload);
}

/** POST /v1/profile/profile-picture */
export function setProfilePicture(photoUrl: string) {
  return api.post<TechnicianProfile>('/v1/profile/profile-picture', { photoUrl });
}

/** POST /v1/profile/availability */
export function setAvailability(status: 'AVAILABLE' | 'UNAVAILABLE' | 'ON_JOB') {
  return api.post<TechnicianProfile>('/v1/profile/availability', { status });
}
