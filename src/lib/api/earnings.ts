import { api } from './client';
import type { Earning, EarningsSummary } from './types';

export type EarningsPeriod = 'daily' | 'weekly' | 'monthly';

/** GET /v1/earnings?period= */
export function getEarnings(period: EarningsPeriod = 'daily') {
  return api.get<EarningsSummary>('/v1/earnings', { query: { period } });
}

/** GET /v1/earnings/history */
export function getEarningsHistory() {
  return api.get<Earning[]>('/v1/earnings/history');
}
