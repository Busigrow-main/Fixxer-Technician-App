import { Platform } from "react-native";

/**
 * Base URL for the fixxer-backend NestJS API.
 *
 * Set `EXPO_PUBLIC_API_URL` in `.env` to point at your backend. Defaults:
 *  - iOS simulator / web  → http://localhost:3000 (backend .env PORT=3000)
 *  - Android emulator     → http://10.0.2.2:3000 (host loopback)
 *
 * On a physical device you MUST set EXPO_PUBLIC_API_URL to your machine's
 * LAN IP, e.g. http://192.168.29.55:3000
 *
 * NOTE: the technician routes are mounted at `/v1/...` (there is no global
 * `/api` prefix on the backend).
 */
function defaultBaseUrl(): string {
  if (Platform.OS === "android") return "http://10.0.2.2:8080";
  return "http://localhost:8080";
}

export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? defaultBaseUrl()
).replace(/\/$/, "");

export const API_TIMEOUT_MS = 15000;
