import axios, { AxiosInstance } from 'axios';

import { API_CONFIG } from './config';
import { toApiError } from './apiError';
import { TokenStorage } from './tokenStorage';

/** suspended = the server's text when the account was suspended, once per session */
type UnauthorizedHandler = (suspended?: string) => void;

let onUnauthorized: UnauthorizedHandler | null = null;

/** Call once (e.g. in AppNavigator) to decide what happens on 401 */
export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null) => {
  onUnauthorized = handler;
};

/** Single axios instance for the whole app */
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// -------- LOGGING (debug builds only): one line per request and per response --------
const SECRET_KEYS = /pass(word)?|token|secret|authorization|otp/i;
const MAX_LOG = 1500;

const redact = (v: unknown): unknown => {
  if (Array.isArray(v)) {
    return v.map(redact);
  }
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, SECRET_KEYS.test(k) ? '***' : redact(x)]),
    );
  }
  return v;
};

const show = (v: unknown) => {
  if (v === undefined || v === null || v === '') {
    return '-';
  }
  let text: string;
  try {
    text = typeof v === 'string' ? v : JSON.stringify(redact(v));
  } catch {
    text = String(v);
  }
  return text.length > MAX_LOG ? `${text.slice(0, MAX_LOG)}… (${text.length} chars)` : text;
};

const fullUrl = (c: { baseURL?: string; url?: string }) => `${c.baseURL ?? ''}${c.url ?? ''}`;
const started = new WeakMap<object, number>();

// -------- REQUEST: add token + log --------
apiClient.interceptors.request.use(config => {
  const token = TokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Role id from login, sent on every API call
  const roleId = TokenStorage.getRoleId();
  if (roleId !== null && roleId !== undefined && roleId !== '') {
    config.headers['X-Role-Id'] = String(roleId);
  }

  if (__DEV__) {
    started.set(config, Date.now());
    console.log(
      `[API] → ${config.method?.toUpperCase()} ${fullUrl(config)} | params: ${show(config.params)} | body: ${show(config.data)}`,
    );
  }

  return config;
});

// -------- RESPONSE: log + normalize errors + handle 401 --------
apiClient.interceptors.response.use(
  response => {
    if (__DEV__) {
      const ms = Date.now() - (started.get(response.config) ?? Date.now());
      console.log(
        `[API] ← ${response.status} ${response.config.method?.toUpperCase()} ${fullUrl(response.config)} (${ms}ms) | ${show(response.data)}`,
      );
    }
    return response;
  },
  error => {
    const apiError = toApiError(error);

    if (__DEV__ && !apiError.isCancelled) {
      const cfg = error?.config ?? {};
      const ms = Date.now() - (started.get(cfg) ?? Date.now());
      console.log(
        `[API] ✗ ${apiError.status ?? apiError.type} ${cfg.method?.toUpperCase() ?? ''} ${fullUrl(cfg)} (${ms}ms) | ${apiError.message} | ${show(error?.response?.data)}`,
      );
    }

    const suspended = (error?.response?.data as { code?: unknown } | undefined)?.code === 'ACCOUNT_SUSPENDED';
    if (apiError.type === 'unauthorized' || suspended) {
      // Several calls can fail together: only the first one still has the token, so the user gets one message
      const message = suspended && TokenStorage.get() ? apiError.message : undefined;
      TokenStorage.clear();
      onUnauthorized?.(message);
    }

    return Promise.reject(apiError);
  },
);
