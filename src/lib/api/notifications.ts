import { api } from './client';
import type { AppNotification } from './types';

/** GET /v1/notifications */
export function listNotifications() {
  return api.get<AppNotification[]>('/v1/notifications');
}

/** POST /v1/notifications/read — omit ids to mark all as read. */
export function markRead(notificationIds?: string[]) {
  return api.post<{ success: boolean }>('/v1/notifications/read', { notificationIds });
}

/** POST /v1/notifications/register-token — Expo push token. */
export function registerPushToken(token: string) {
  return api.post<{ expoPushToken?: string }>('/v1/notifications/register-token', { token });
}
