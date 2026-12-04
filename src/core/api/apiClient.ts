import axios, { AxiosInstance } from 'axios';

import { API_CONFIG } from './config';
import { toApiError } from './apiError';
import { TokenStorage } from './tokenStorage';

type UnauthorizedHandler = () => void;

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

// -------- REQUEST: add token + log --------
apiClient.interceptors.request.use(config => {
  const token = TokenStorage.get();

  console.log('URL:', `${config.baseURL}${config.url}`);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Role id from login, sent on every API call
  const roleId = TokenStorage.getRoleId();
  if (roleId !== null && roleId !== undefined && roleId !== '') {
    config.headers['X-Role-Id'] = String(roleId);
  }

  if (__DEV__) {
    console.log("----->check method")
    console.log(config.params)
    console.log(
      `➡️ ${config.method?.toUpperCase()} ${config.url}`,
      config.params ?? config.data ?? '',
    );
  }

  return config;
});

// -------- RESPONSE: log + normalize errors + handle 401 --------
apiClient.interceptors.response.use(
  response => {
    if (__DEV__) {
      console.log(`✅ ${response.status} ${response.config.url}`);
    }
    return response;
  },
  error => {
    const apiError = toApiError(error);

    if (__DEV__ && !apiError.isCancelled) {
      console.log(
        `❌ ${apiError.status ?? apiError.type} ${error?.config?.url ?? ''}`,
        apiError.message,
      );
    }

    if (apiError.type === 'unauthorized') {
      TokenStorage.clear();
      onUnauthorized?.();
    }

    return Promise.reject(apiError);
  },
);
