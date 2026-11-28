import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, toApiError } from '../api/apiError';

interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
}

/**
 * Handles loading / error / data for any API call.
 * - Cancels the old request when a new one starts
 * - Cancels the request when the screen closes (no memory leaks)
 * - retry() repeats the last call with the same arguments
 *
 * The api function must take an AbortSignal as its FIRST argument.
 */
export const useApi = <T, A extends unknown[] = []>(
  apiCall: (signal: AbortSignal, ...args: A) => Promise<T>,
) => {
  const [state, setState] = useState<ApiState<T>>({ 
    data: null,
    loading: false,
    error: null,
  });

  const callRef = useRef(apiCall);
  const controllerRef = useRef<AbortController | null>(null);
  const lastArgsRef = useRef<A | null>(null);

  useEffect(() => {
    callRef.current = apiCall;
  }, [apiCall]);

  const execute = useCallback(async (...args: A): Promise<T | null> => {

    console.log("----> Check Request")
    console.log(args)
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    lastArgsRef.current = args;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const data = await callRef.current(controller.signal, ...args);
      if (!controller.signal.aborted) {
        setState({ data, loading: false, error: null });
      }
      console.log("------> data")
      console.log(data)
      return data;
    } catch (e) {
      console.log("------> error")
      const error = toApiError(e);
      if (!error.isCancelled && !controller.signal.aborted) {
        setState(prev => ({ ...prev, loading: false, error }));
      }
      return null;
    }
  }, []);

  const retry = useCallback(() => {
    return lastArgsRef.current
      ? execute(...lastArgsRef.current)
      : Promise.resolve(null);
  }, [execute]);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setState({ data: null, loading: false, error: null });
  }, []);

  // Cancel when screen unmounts
  useEffect(() => () => controllerRef.current?.abort(), []);

  return { ...state, execute, retry, reset };
};

export default useApi;
