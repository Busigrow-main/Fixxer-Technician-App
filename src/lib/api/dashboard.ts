import { api } from './client';
import type { DashboardSummary } from './types';

/** GET /v1/dashboard — requires an active, ID-verified technician. */
export function getDashboard() {
  return api.get<DashboardSummary>('/v1/dashboard');
}

export interface DashboardStats {
  statusBreakdown: { _id: string; count: number }[];
  weeklyEarnings: number;
}

/** GET /v1/dashboard/stats */
export function getDashboardStats() {
  return api.get<DashboardStats>('/v1/dashboard/stats');
}
