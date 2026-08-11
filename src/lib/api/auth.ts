import { api } from './client';
import type { AuthTokens, SendOtpResponse, VerifyOtpResponse } from './types';

/** POST /v1/auth/send-otp — public. Returns devOtp in non-production. */
export function sendOtp(phone: string) {
  return api.post<SendOtpResponse>('/v1/auth/send-otp', { phone }, { auth: false });
}

/** POST /v1/auth/verify-otp — public. Issues tokens + user (creates tech if new). */
export function verifyOtp(phone: string, otp: string) {
  return api.post<VerifyOtpResponse>(
    '/v1/auth/verify-otp',
    { phone, otp },
    { auth: false },
  );
}

/** POST /v1/auth/refresh — public (refresh token in body). */
export function refresh(refreshToken: string) {
  return api.post<AuthTokens>('/v1/auth/refresh', { refreshToken }, { auth: false });
}

/** POST /v1/auth/logout — revokes the given refresh token. */
export function logout(refreshToken: string) {
  return api.post<void>('/v1/auth/logout', { refreshToken }, { auth: false });
}
