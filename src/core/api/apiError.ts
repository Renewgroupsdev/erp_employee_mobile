import axios from 'axios';

export type ApiErrorType =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'server'
  | 'client'
  | 'cancelled'
  | 'unknown';

/** One error shape for the whole app */
export class ApiError extends Error {
  readonly type: ApiErrorType;
  readonly status?: number;
  readonly data?: unknown;

  constructor(
    type: ApiErrorType,
    message: string,
    status?: number,
    data?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.type = type;
    this.status = status;
    this.data = data;
    // Keeps `instanceof ApiError` working after Babel transpiles classes
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  get isCancelled() {
    return this.type === 'cancelled';
  }
}

const getServerMessage = (data: unknown): string | undefined => {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    return typeof message === 'string' ? message : undefined;
  }
  return undefined;
};

/** Converts any error (axios, JS, unknown) into ApiError */
export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isCancel(error)) {
    return new ApiError('cancelled', 'Request cancelled.');
  }

  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError('timeout', 'The request took too long. Try again.');
    }

    if (!error.response) {
      return new ApiError(
        'network',
        'No internet connection. Check your network and try again.',
      );
    }

    const { status, data } = error.response;
    const serverMessage = getServerMessage(data);

    if (status === 401) {
      return new ApiError(
        'unauthorized',
        serverMessage ?? 'Your session expired. Log in again.',
        status,
        data,
      );
    }

    if (status >= 500) {
      return new ApiError(
        'server',
        serverMessage ?? 'The server is not responding. Try again later.',
        status,
        data,
      );
    }

    return new ApiError(
      'client',
      serverMessage ?? `Request failed (${status}).`,
      status,
      data,
    );
  }

  return new ApiError('unknown', 'Something went wrong. Try again.');
};
