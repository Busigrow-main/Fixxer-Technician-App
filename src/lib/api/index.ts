export { api, ApiError } from './client';
export { API_URL } from './config';
export * from './types';

import * as auth from './auth';
import * as onboarding from './onboarding';
import * as verification from './verification';
import * as profile from './profile';
import * as dashboard from './dashboard';
import * as jobs from './jobs';
import * as earnings from './earnings';
import * as notifications from './notifications';

/** Grouped, namespaced access to every technician-platform endpoint. */
export const Api = {
  auth,
  onboarding,
  verification,
  profile,
  dashboard,
  jobs,
  earnings,
  notifications,
};

export { auth, onboarding, verification, profile, dashboard, jobs, earnings, notifications };
