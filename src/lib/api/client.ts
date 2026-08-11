import { API_TIMEOUT_MS, API_URL } from './config';
import { storage, StorageKeys } from '../storage';
import type { AuthTokens } from './types';

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }

  /** True for network / timeout failures where we never reached the server. */
  get isNetworkError() {
    return this.status === 0;
  }
}

type Tokens = AuthTokens | null;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Skip attaching the bearer token (public endpoints). */
  auth?: boolean;
  query?: Record<string, string | number | undefined | null>;
  signal?: AbortSignal;
}

/**
 * Central API client for the fixxer-backend. Handles auth header injection,
 * transparent access-token refresh on 401, timeouts, and error normalization.
 */
class ApiClient {
  private tokens: Tokens = null;
  private hydrated = false;
  private refreshing: Promise<boolean> | null = null;
  private onSessionExpired: (() => void) | null = null;

  /** Load tokens from secure storage once at startup. */
  async hydrate(): Promise<Tokens> {
    const [accessToken, refreshToken] = await Promise.all([
      storage.get(StorageKeys.accessToken),
      storage.get(StorageKeys.refreshToken),
    ]);
    this.tokens = accessToken && refreshToken ? { accessToken, refreshToken } : null;
    this.hydrated = true;
    return this.tokens;
  }

  isHydrated() {
    return this.hydrated;
  }

  getTokens(): Tokens {
    return this.tokens;
  }

  async setTokens(tokens: AuthTokens): Promise<void> {
    this.tokens = tokens;
    await Promise.all([
      storage.set(StorageKeys.accessToken, tokens.accessToken),
      storage.set(StorageKeys.refreshToken, tokens.refreshToken),
    ]);
  }

  async clearTokens(): Promise<void> {
    this.tokens = null;
    await Promise.all([
      storage.remove(StorageKeys.accessToken),
      storage.remove(StorageKeys.refreshToken),
    ]);
  }

  /** Registered by the auth context to force a logout when refresh fails. */
  setSessionExpiredHandler(handler: (() => void) | null) {
    this.onSessionExpired = handler;
  }

  private buildUrl(path: string, query?: RequestOptions['query']): string {
    const url = new URL(`${API_URL}${path.startsWith('/') ? path : `/${path}`}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private async rawRequest<T>(
    path: string,
    options: RequestOptions,
    accessToken?: string | null,
  ): Promise<T> {
    const { method = 'GET', body, query, signal } = options;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

    if (signal) {
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    let response: Response;
    try {
      response = await fetch(this.buildUrl(path, query), {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timeout);
      const aborted = (err as Error)?.name === 'AbortError';
      throw new ApiError(
        aborted
          ? 'Request timed out. Check your connection and the backend URL.'
          : 'Cannot reach the server. Is the backend running?',
        0,
        err,
      );
    }
    clearTimeout(timeout);

    const text = await response.text();
    let parsed: unknown = undefined;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    if (!response.ok) {
      const message =
        (parsed as { message?: string | string[] })?.message != null
          ? formatMessage((parsed as { message?: string | string[] }).message)
          : `Request failed (${response.status})`;
      throw new ApiError(message, response.status, parsed);
    }

    return parsed as T;
  }

  private async refreshTokens(): Promise<boolean> {
    if (this.refreshing) return this.refreshing;
    const refreshToken = this.tokens?.refreshToken;
    if (!refreshToken) return false;

    this.refreshing = (async () => {
      try {
        const next = await this.rawRequest<AuthTokens>('/v1/auth/refresh', {
          method: 'POST',
          body: { refreshToken },
        });
        await this.setTokens(next);
        return true;
      } catch {
        await this.clearTokens();
        return false;
      } finally {
        this.refreshing = null;
      }
    })();

    return this.refreshing;
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const useAuth = options.auth !== false;
    if (!this.hydrated) await this.hydrate();

    try {
      return await this.rawRequest<T>(
        path,
        options,
        useAuth ? this.tokens?.accessToken : null,
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && useAuth && this.tokens) {
        const refreshed = await this.refreshTokens();
        if (refreshed) {
          return this.rawRequest<T>(path, options, this.tokens?.accessToken);
        }
        this.onSessionExpired?.();
      }
      throw err;
    }
  }

  get<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) {
    return this.request<T>(path, { ...options, method: 'PUT', body });
  }

  delete<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}

function formatMessage(message?: string | string[]): string {
  if (Array.isArray(message)) return message.join('\n');
  return message ?? 'Something went wrong';
}

export const api = new ApiClient();
