import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  Coordinates,
  LocationError,
  LocationErrorType,
  LocationService,
  toLocationError,
} from './locationService';

export type LocationStatus = 'idle' | 'loading' | 'ready' | 'error';

interface Options {
  /** Ask permission + read location as soon as the screen opens (default true) */
  autoLoad?: boolean;
  /** Saved location older than this is read again (default 5 minutes) */
  maxAgeMs?: number;
}

const DEFAULT_MAX_AGE_MS = 5 * 60 * 1000;

/**
 * Gets the location early and keeps it ready.
 * - Starts when the screen opens (permission popup + GPS)
 * - Stores the last position, so actions don't wait
 * - If the user fixes the problem in Settings / turns GPS on and comes back,
 *   it tries again automatically
 */
export const useCurrentLocation = ({
  autoLoad = true,
  maxAgeMs = DEFAULT_MAX_AGE_MS,
}: Options = {}) => {
  const [status, setStatus] = useState<LocationStatus>(autoLoad ? 'loading' : 'idle');
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [error, setError] = useState<LocationError | null>(null);

  const savedRef = useRef<{ coords: Coordinates; at: number } | null>(null);
  const pendingRef = useRef<Promise<Coordinates> | null>(null);
  const lastErrorTypeRef = useRef<LocationErrorType | null>(null);
  const mountedRef = useRef(true);

  /** Ask permission + read position. Joins a read already in progress. Throws LocationError. */
  const load = useCallback((): Promise<Coordinates> => {
    if (pendingRef.current) {
      return pendingRef.current;
    }

    setStatus('loading');
    setError(null);

    const promise = LocationService.getRequiredLocation()
      .then(result => {
        savedRef.current = { coords: result, at: Date.now() };
        lastErrorTypeRef.current = null;
        if (mountedRef.current) {
          setCoords(result);
          setStatus('ready');
        }
        return result;
      })
      .catch((reason: unknown) => {
        const locationError = toLocationError(reason);
        lastErrorTypeRef.current = locationError.type;
        if (mountedRef.current) {
          setError(locationError);
          setStatus('error');
        }
        throw locationError;
      })
      .finally(() => {
        pendingRef.current = null;
      });

    pendingRef.current = promise;
    return promise;
  }, []);

  /** True when a saved position exists and is not too old */
  const hasFreshCoords = useCallback(() => {
    const saved = savedRef.current;
    return Boolean(saved && Date.now() - saved.at < maxAgeMs);
  }, [maxAgeMs]);

  /**
   * Position for an action (e.g. login):
   * saved one if fresh (instant), otherwise reads again / waits for the read in progress.
   * Throws LocationError.
   */
  const getCoords = useCallback(async (): Promise<Coordinates> => {
    const saved = savedRef.current;
    if (saved && Date.now() - saved.at < maxAgeMs) {
      return saved.coords;
    }
    return load();
  }, [load, maxAgeMs]);

  // Start as soon as the screen opens
  useEffect(() => {
    mountedRef.current = true;
    if (autoLoad) {
      load().catch(() => undefined); // shown through status / error
    }
    return () => {
      mountedRef.current = false;
    };
  }, [autoLoad, load]);

  // Back from Settings / after turning GPS on: try again automatically.
  // (Not after a plain "Don't allow", so the popup never loops.)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      const lastError = lastErrorTypeRef.current;
      const canRetry =
        lastError === 'blocked' || lastError === 'unavailable' || lastError === 'timeout';

      if (state === 'active' && canRetry && !pendingRef.current) {
        load().catch(() => undefined);
      }
    });
    return () => subscription.remove();
  }, [load]);

  return {
    coords,
    status,
    error,
    load,
    getCoords,
    hasFreshCoords,
  };
};

export default useCurrentLocation;
