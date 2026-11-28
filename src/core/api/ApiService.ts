import { AxiosRequestConfig } from 'axios';
import { apiClient } from './apiClient';

/** Extra options: params, headers, signal (for cancel), timeout... */
export type RequestOptions = Omit<AxiosRequestConfig, 'url' | 'method' | 'data'>;

/**
 * API hit class.
 * Every method returns the response body directly (typed with <T>)
 * and throws ApiError on failure.
 */
class ApiService {
  async get<T>(url: string, options?: RequestOptions): Promise<T> {
    const response = await apiClient.get<T>(url, options);
    return response.data;
  }

  async post<T, B = unknown>(
    url: string,
    body?: B,
    options?: RequestOptions,
  ): Promise<T> {
    console.log("-----> URL")
    console.log(url)
    const response = await apiClient.post<T>(url, body, options);
    return response.data;
  }

  async put<T, B = unknown>(
    url: string,
    body?: B,
    options?: RequestOptions,
  ): Promise<T> {
    const response = await apiClient.put<T>(url, body, options);
    return response.data;
  }

  async patch<T, B = unknown>(
    url: string,
    body?: B,
    options?: RequestOptions,
  ): Promise<T> {
    const response = await apiClient.patch<T>(url, body, options);
    return response.data;
  }

  async delete<T>(url: string, options?: RequestOptions): Promise<T> {
    const response = await apiClient.delete<T>(url, options);
    return response.data;
  }

  /** Image / file upload with progress (0 - 100) */
  async upload<T>(
    url: string,
    formData: FormData,
    onProgress?: (percent: number) => void,
    options?: RequestOptions,
  ): Promise<T> {
    const response = await apiClient.post<T>(url, formData, {
      ...options,
      headers: { ...options?.headers, 'Content-Type': 'multipart/form-data' },
      onUploadProgress: event => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      },
    });
    return response.data;
  }
}

/** One shared instance */
const Api = new ApiService();

export default Api;
