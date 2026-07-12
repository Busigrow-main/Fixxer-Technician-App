import { api } from './client';
import type { OnboardingProgress, TechnicianProfile } from './types';

export interface ProfilePayload {
  name?: string;
  address?: string;
  city?: string;
  pincode?: string;
  experience?: number;
  aadhaarNumber?: string;
  panNumber?: string;
  serviceCategories?: string[];
  categories?: string[];
}

export interface JoiningFeeOrder {
  orderId: string;
  amount: number;
  gateway: string;
  gatewayOrder: {
    orderId: string;
    amount: number;
    currency: string;
    [key: string]: unknown;
  };
}

/** GET /v1/onboarding/status */
export function getStatus() {
  return api.get<OnboardingProgress>('/v1/onboarding/status');
}

/** GET /v1/onboarding/progress (status + percent) */
export function getProgress() {
  return api.get<OnboardingProgress>('/v1/onboarding/progress');
}

/** POST /v1/onboarding/check-pincode — public */
export function checkPincode(pincode: string) {
  return api.post<{ allowed: boolean; city?: string }>(
    '/v1/onboarding/check-pincode',
    { pincode },
    { auth: false },
  );
}

/** POST /v1/onboarding/profile */
export function saveProfile(payload: ProfilePayload) {
  return api.post<TechnicianProfile>('/v1/onboarding/profile', payload);
}

/** POST /v1/onboarding/service-categories */
export function setServiceCategories(categories: string[]) {
  return api.post<TechnicianProfile>('/v1/onboarding/service-categories', {
    categories,
  });
}

/** POST /v1/onboarding/pay-joining-fee — creates a gateway order. */
export function createJoiningFeeOrder() {
  return api.post<JoiningFeeOrder>('/v1/onboarding/pay-joining-fee');
}

/**
 * POST /v1/onboarding/payment/webhook — public.
 * Exposed here so the app can self-confirm a mock payment in dev while a real
 * payment gateway callback isn't wired. (See docs/required-apis-gap.md.)
 */
export function confirmPaymentMock(orderId: string) {
  return api.post<{ success: boolean; alreadyProcessed?: boolean }>(
    '/v1/onboarding/payment/webhook',
    { orderId, status: 'PAID' },
    { auth: false },
  );
}

/** POST /v1/onboarding/events — analytics breadcrumb. */
export function logEvent(event: string, step?: number, metadata?: Record<string, unknown>) {
  return api.post('/v1/onboarding/events', { event, step, metadata });
}
