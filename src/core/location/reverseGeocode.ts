import { ATTENDANCE_CONFIG } from '../constants/appConstants';

/** Readable address for a lat/lng */
export interface PlaceInfo {
  /** Building / shop / road name */
  name?: string;
  /** Suburb / neighbourhood */
  area?: string;
  city?: string;
  district?: string;
  state?: string;
  country?: string;
  postcode?: string;
  /** Full one-line address */
  fullAddress?: string;
}

const first = (...values: unknown[]): string | undefined => {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return undefined;
};

/**
 * lat/lng -> place, area, city, state...
 * Uses OpenStreetMap Nominatim (no key needed). Returns null on any failure:
 * the app keeps working with just the coordinates.
 *
 * To use your own backend / Google instead, change only this function.
 */
export const reverseGeocode = async (
  latitude: number,
  longitude: number,
): Promise<PlaceInfo | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ATTENDANCE_CONFIG.GEOCODE_TIMEOUT_MS);

  try {
    const url =
      `${ATTENDANCE_CONFIG.REVERSE_GEOCODE_URL}?format=jsonv2&addressdetails=1&zoom=18` +
      `&lat=${latitude}&lon=${longitude}`;

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
        'User-Agent': ATTENDANCE_CONFIG.GEOCODE_USER_AGENT,
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      return null;
    }

    const json = await response.json();
    const a = json?.address ?? {};

    return {
      name: first(json?.name, a.amenity, a.building, a.shop, a.office, a.road),
      area: first(a.suburb, a.neighbourhood, a.quarter, a.residential, a.road),
      city: first(a.city, a.town, a.village, a.municipality, a.city_district, a.county),
      district: first(a.state_district, a.county),
      state: first(a.state),
      country: first(a.country),
      postcode: first(a.postcode),
      fullAddress: first(json?.display_name),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

/** "Renew Clinic, Indiranagar" */
export const placeTitle = (place: PlaceInfo | null | undefined): string | undefined =>
  place ? [place.name, place.area].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(', ') || undefined : undefined;

/** "Bengaluru, Karnataka" */
export const placeSubtitle = (place: PlaceInfo | null | undefined): string | undefined =>
  place ? [place.city, place.state].filter(Boolean).join(', ') || undefined : undefined;
