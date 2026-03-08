export interface LatLng {
  lat: number;
  lng: number;
}

/**
 * Extract lat/lng from a Google Maps URL or WhatsApp location link.
 * Supports formats:
 *   https://maps.google.com/?q=17.3850,78.4867
 *   https://www.google.com/maps/@17.3850,78.4867,...
 *   https://goo.gl/maps/... (won't resolve short URLs client-side)
 *   https://maps.app.goo.gl/...
 */
export function extractLatLng(input: string): LatLng | null {
  const trimmed = input.trim();

  // Direct lat,lng input
  const directMatch = trimmed.match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/);
  if (directMatch) {
    return { lat: parseFloat(directMatch[1]), lng: parseFloat(directMatch[2]) };
  }

  // ?q=lat,lng
  const qMatch = trimmed.match(/[?&]q=(-?\d+\.?\d*),(-?\d+\.?\d*)/);
  if (qMatch) {
    return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
  }

  // @lat,lng
  const atMatch = trimmed.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  }

  // place/lat,lng
  const placeMatch = trimmed.match(/place\/(-?\d+\.?\d*),(-?\d+\.?\d*)/);
  if (placeMatch) {
    return { lat: parseFloat(placeMatch[1]), lng: parseFloat(placeMatch[2]) };
  }

  return null;
}

/**
 * Haversine formula: distance between two coordinates in kilometers.
 */
export function haversineDistance(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const calc = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return R * 2 * Math.atan2(Math.sqrt(calc), Math.sqrt(1 - calc));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
