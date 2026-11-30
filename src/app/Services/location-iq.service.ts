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
 * Address autocomplete backed by LocationIQ (same behavior as the mobile app's
 * LocationIqAddressService).
 *
 * The autocomplete response already contains the full address, so results are
 * cached and getPlaceDetails() doesn't make a second request.
 *
 * Uses fetch() instead of HttpClient on purpose, so the app's auth interceptor
 * doesn't attach the user's token to requests sent to a third-party API.
 */
@Injectable({ providedIn: 'root' })
export class LocationIqService {
  // TODO: move the token to an environment/config file instead of hardcoding it.
  private static readonly token = 'pk.e7c310a0124191d3190d2d7004898e98';
  private static readonly cache = new Map<string, any>();

  async searchAddress(query: string): Promise<AddressSuggestion[]> {
    const q = query.trim();
    if (q.length < 2) return [];

    const params = new URLSearchParams({
      key: LocationIqService.token,
      q,
      countrycodes: 'us',
      limit: '10',
      dedupe: '1',
      normalizecity: '1', // guarantees address.city is filled
    });

    const response = await fetch(`https://api.locationiq.com/v1/autocomplete?${params}`);
    // LocationIQ returns 404 when there are no matches
    if (!response.ok) return [];

    const data = await response.json();
    if (!Array.isArray(data)) return [];

    return data.map((item: any) => {
      const placeId = item?.place_id?.toString() ?? '';
      if (placeId) LocationIqService.cache.set(placeId, item);
      return {
        place_id: placeId,
        description: item?.display_name?.toString() ?? '',
      };
    });
  }

  async getPlaceDetails(placeId: string): Promise<AddressDetails> {
    const item = LocationIqService.cache.get(placeId);
    if (!item) {
      throw new Error(`Unknown LocationIQ place_id: ${placeId}`);
    }

    const address = item.address ?? {};
    const a = (key: string): string => (address[key]?.toString() ?? '').trim();
    const first = (...keys: string[]) => keys.map(a).find(v => v) ?? '';

    const houseNumber = a('house_number');
    const road = a('road');
    let city = first('city', 'town', 'village', 'hamlet', 'suburb', 'county');
    let state = a('state');
    let postalCode = a('postcode') || this.postcodeFromText(item.display_name);
    const country = a('country');

    // Some results (roads, areas) come without a city or postcode:
    // look them up from the coordinates.
    if ((!city || !postalCode) && item.lat && item.lon) {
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
    if (!line1) line1 = item.display_place?.toString() ?? '';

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
      fullAddress: item.display_name ?? '',
    };
  }

  /** US ZIP from a display name like "..., Houston, Texas, 77085, USA" (last match, so house numbers are skipped). */
  private postcodeFromText(text: string | undefined): string {
    const matches = (text ?? '').match(/\b\d{5}(?:-\d{4})?\b/g);
    return matches && matches.length > 1 ? matches[matches.length - 1] : '';
  }

  private async reverse(lat: string, lon: string): Promise<any | null> {
    try {
      const params = new URLSearchParams({
        key: LocationIqService.token,
        lat: lat.toString(),
        lon: lon.toString(),
        format: 'json',
        normalizecity: '1',
      });
      const response = await fetch(`https://us1.locationiq.com/v1/reverse?${params}`);
      if (!response.ok) return null;
      const data = await response.json();
      return data?.address ?? null;
    } catch {
      return null;
    }
  }
}
