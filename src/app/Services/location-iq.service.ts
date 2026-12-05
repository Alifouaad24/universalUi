import { Injectable } from '@angular/core';

export interface AddressSuggestion {
  place_id: string;
  description: string;
}

export interface AddressDetails {
  line1: string;
  line2: string;
  postalCode: string;
  city: string;
  state: string;
  country: string;
  streetNumber: string;
  latitude: number | null;
  longitude: number | null;
  fullAddress: string;
}

/**
 * Address autocomplete backed by Geoapify (drop-in replacement for LocationIqService).
 *
 * The autocomplete response already contains the full address, so results are
 * cached and getPlaceDetails() doesn't make a second request.
 *
 * Uses fetch() instead of HttpClient on purpose, so the app's auth interceptor
 * doesn't attach the user's token to requests sent to a third-party API.
 */
@Injectable({ providedIn: 'root' })
export class GeoapifyService {
  // TODO: move the key to an environment/config file instead of hardcoding it.
  private static readonly apiKey = '69e336ab60ae4cd6ab7bb69a606d1cf5';
  private static readonly baseUrl = 'https://api.geoapify.com/v1/geocode';
  private static readonly cache = new Map<string, any>();

 async searchAddress(query: string): Promise<AddressSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const params = new URLSearchParams({
    apiKey: GeoapifyService.apiKey,
    text: q,
    filter: 'countrycode:us',
    limit: '10',
    lang: 'en',
    format: 'json',
  });

  const url = `${GeoapifyService.baseUrl}/autocomplete?${params}`;
  try {
    const response = await fetch(url);
    const data = await response.json().catch(() => null);
    console.log('[Geoapify]', response.status, data);

    if (!response.ok) return [];

    const results = data?.results;
    if (!Array.isArray(results)) return [];

    return results
      .map((item: any) => {
        const placeId = item?.place_id?.toString() ?? '';
        if (placeId) GeoapifyService.cache.set(placeId, item);
        return {
          place_id: placeId,
          description: item?.formatted?.toString() ?? '',
        };
      })
      .filter(s => s.place_id && s.description);
  } catch (err) {
    console.error('[Geoapify] request failed', err);
    return [];
  }
}

  async getPlaceDetails(placeId: string): Promise<AddressDetails> {
    const item = GeoapifyService.cache.get(placeId);
    if (!item) {
      throw new Error(`Unknown Geoapify place_id: ${placeId}`);
    }

    // Geoapify puts the address fields directly on the result (no nested "address" object)
    const a = (key: string): string => (item[key]?.toString() ?? '').trim();
    const first = (...keys: string[]) => keys.map(a).find(v => v) ?? '';

    const houseNumber = a('housenumber');
    const road = a('street');
    let city = first('city', 'town', 'village', 'hamlet', 'suburb', 'county');
    let state = a('state');
    let postalCode = a('postcode') || this.postcodeFromText(item.formatted);
    const country = a('country');

    // Some results (roads, areas) come without a city or postcode:
    // look them up from the coordinates.
    if ((!city || !postalCode) && item.lat != null && item.lon != null) {
      const rev = await this.reverse(item.lat, item.lon);
      if (rev) {
        const r = (key: string): string => (rev[key]?.toString() ?? '').trim();
        if (!city) city = ['city', 'town', 'village', 'hamlet', 'suburb', 'county'].map(r).find(v => v) ?? '';
        if (!postalCode) postalCode = r('postcode');
        if (!state) state = r('state');
      }
    }

    let line1 = [houseNumber, road].filter(s => s).join(' ');
    if (!line1) line1 = a('name');
    if (!line1) line1 = a('address_line1');

    const line2 = [city, state, country].filter(s => s).join(', ');

    const lat = parseFloat(item.lat);
    const lon = parseFloat(item.lon);

    return {
      line1,
      line2,
      postalCode,
      city,
      state,
      country,
      streetNumber: houseNumber,
      latitude: isNaN(lat) ? null : lat,
      longitude: isNaN(lon) ? null : lon,
      fullAddress: item.formatted ?? '',
    };
  }

  /** US ZIP from a formatted address like "..., Houston, TX 77085, United States of America" (last match, so house numbers are skipped). */
  private postcodeFromText(text: string | undefined): string {
    const matches = (text ?? '').match(/\b\d{5}(?:-\d{4})?\b/g);
    return matches && matches.length > 1 ? matches[matches.length - 1] : '';
  }

  private async reverse(lat: number | string, lon: number | string): Promise<any | null> {
    try {
      const params = new URLSearchParams({
        apiKey: GeoapifyService.apiKey,
        lat: lat.toString(),
        lon: lon.toString(),
        lang: 'en',
        format: 'json',
      });
      const response = await fetch(`${GeoapifyService.baseUrl}/reverse?${params}`);
      if (!response.ok) return null;
      const data = await response.json();
      return data?.results?.[0] ?? null;
    } catch {
      return null;
    }
  }
}