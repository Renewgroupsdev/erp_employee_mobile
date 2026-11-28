import { Linking, PermissionsAndroid, Platform } from 'react-native';
import Geolocation, {
  GeolocationError,
  GeolocationOptions,
  GeolocationResponse,
} from '@react-native-community/geolocation';

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy: number;
  /** true = came from a fake GPS / mock location app (Android) or simulated (iOS 15+) */
  mocked?: boolean;
}

/** The library sends `mocked` at runtime but doesn't type it */
type PositionWithMock = GeolocationResponse & { mocked?: boolean };

const toCoordinates = (position: PositionWithMock): Coordinates => ({
  latitude: position.coords.latitude,
  longitude: position.coords.longitude,
  accuracy: position.coords.accuracy,
  mocked: position.mocked === true,
});

export type LocationPermissionStatus = 'granted' | 'denied' | 'blocked';

export type LocationErrorType =
  | 'denied' // user said no (can ask again)
  | 'blocked' // user said "don't ask again" / denied on iOS: only Settings can fix it
  | 'unavailable' // GPS / location services are off, or no signal
  | 'timeout' // took too long
  | 'unknown';

export class LocationError extends Error {
  readonly type: LocationErrorType;

  constructor(type: LocationErrorType, message: string) {
    super(message);
    this.name = 'LocationError';
    this.type = type;
    Object.setPrototypeOf(this, LocationError.prototype);
  }
}

const MESSAGES: Record<LocationErrorType, string> = {
  denied: 'Allow location access to log in.',
  blocked: 'Location access is turned off for this app. Turn it on in Settings to log in.',
  unavailable: 'Couldn’t get your location. Turn on location (GPS) and try again.',
  timeout: 'Getting your location took too long. Move to an open area and try again.',
  unknown: 'Couldn’t get your location. Try again.',
};

// We ask for permission ourselves (below), so the library never prompts on its own
Geolocation.setRNConfiguration({
  skipPermissionRequests: true,
  authorizationLevel: 'whenInUse',
  locationProvider: 'auto',
});

/* ------------------------------------------------------------------
 * Permission
 * ------------------------------------------------------------------ */
const requestAndroidPermission = async (): Promise<LocationPermissionStatus> => {
  const FINE = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
  const COARSE = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION;

  // Already allowed (precise or approximate)?
  const [hasFine, hasCoarse] = await Promise.all([
    PermissionsAndroid.check(FINE),
    PermissionsAndroid.check(COARSE),
  ]);
  if (hasFine || hasCoarse) {
    return 'granted';
  }

  const result = await PermissionsAndroid.requestMultiple([FINE, COARSE]);
  const { GRANTED, NEVER_ASK_AGAIN } = PermissionsAndroid.RESULTS;

  // Android 12+: user may allow only "approximate" location: that's fine
  if (result[FINE] === GRANTED || result[COARSE] === GRANTED) {
    return 'granted';
  }
  if (result[FINE] === NEVER_ASK_AGAIN || result[COARSE] === NEVER_ASK_AGAIN) {
    return 'blocked';
  }
  return 'denied';
};

const requestIOSPermission = () =>
  new Promise<LocationPermissionStatus>(resolve => {
    Geolocation.requestAuthorization(
      () => resolve('granted'),
      // iOS asks only once: after a "Don't Allow", only Settings can change it
      () => resolve('blocked'),
    );
  });

/* ------------------------------------------------------------------
 * Position
 * ------------------------------------------------------------------ */
const mapGeolocationError = (error: GeolocationError): LocationError => {
  switch (error.code) {
    case 1:
      return new LocationError('blocked', MESSAGES.blocked);
    case 2:
      return new LocationError('unavailable', MESSAGES.unavailable);
    case 3:
      return new LocationError('timeout', MESSAGES.timeout);
    default:
      return new LocationError('unknown', MESSAGES.unknown);
  }
};

const readPosition = (options: GeolocationOptions) =>
  new Promise<Coordinates>((resolve, reject) => {
    Geolocation.getCurrentPosition(
      position => resolve(toCoordinates(position)),
      error => reject(mapGeolocationError(error)),
      options,
    );
  });

const HIGH_ACCURACY: GeolocationOptions = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 10000, // a fix from the last 10 s is fine
};

const LOW_ACCURACY: GeolocationOptions = {
  enableHighAccuracy: false,
  timeout: 15000,
  maximumAge: 60000,
};

export const toLocationError = (error: unknown): LocationError =>
  error instanceof LocationError
    ? error
    : new LocationError('unknown', MESSAGES.unknown);

/* ------------------------------------------------------------------
 * Public API
 * ------------------------------------------------------------------ */
export const LocationService = {
  /** Asks for location permission if needed. Never throws. */
  async requestPermission(): Promise<LocationPermissionStatus> {
    try {
      return Platform.OS === 'android'
        ? await requestAndroidPermission()
        : await requestIOSPermission();
    } catch {
      return 'denied';
    }
  },

  /** Current position. Tries GPS first, then a faster network fix. Throws LocationError. */
  async getCurrentPosition(): Promise<Coordinates> {
    try {
      return await readPosition(HIGH_ACCURACY);
    } catch (error) {
      const locationError = toLocationError(error);
      // Indoors GPS often fails: retry once with network location
      if (locationError.type === 'timeout' || locationError.type === 'unavailable') {
        return readPosition(LOW_ACCURACY);
      }
      throw locationError;
    }
  },

  /** Permission check + current position in one call. Throws LocationError. */
  async getRequiredLocation(): Promise<Coordinates> {
    const status = await LocationService.requestPermission();

    if (status !== 'granted') {
      throw new LocationError(status, MESSAGES[status]);
    }

    return LocationService.getCurrentPosition();
  },

  /**
   * Live position updates (foreground). Returns a function that stops watching.
   * Permission must already be granted.
   */
  watch(
    onFix: (coords: Coordinates) => void,
    onError: (error: LocationError) => void,
    options: { distanceFilter?: number; interval?: number } = {},
  ): () => void {
    const id = Geolocation.watchPosition(
      position => onFix(toCoordinates(position)),
      error => onError(mapGeolocationError(error)),
      {
        enableHighAccuracy: true,
        distanceFilter: options.distanceFilter ?? 0,
        interval: options.interval ?? 10000,
        fastestInterval: 5000,
        maximumAge: 5000,
        timeout: 20000,
      },
    );
    return () => Geolocation.clearWatch(id);
  },

  /** Opens this app's page in the phone Settings */
  openSettings: () => Linking.openSettings(),

  /** Opens the phone's Location (GPS) on/off page. iOS: app settings. */
  openLocationSettings: () =>
    Platform.OS === 'android'
      ? Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(() =>
          Linking.openSettings(),
        )
      : Linking.openSettings(),
};
