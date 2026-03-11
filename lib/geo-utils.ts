export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.asin(Math.sqrt(a));
  return Math.round(R * c * 100) / 100;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function createGoogleMapsLink(
  address: string,
  lat?: number,
  lng?: number
): string {
  if (lat !== undefined && lng !== undefined) {
    return `https://www.google.com/maps?q=${lat},${lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${address.replace(/ /g, "+")}`;
}

const MAX_WAYPOINTS_PER_URL = 23;

export function chunkRouteCoords(
  coords: { lat: number; lng: number }[]
): { lat: number; lng: number }[][] {
  const chunks: { lat: number; lng: number }[][] = [];
  let start = 0;
  while (start < coords.length) {
    const end = Math.min(start + MAX_WAYPOINTS_PER_URL + 1, coords.length);
    chunks.push(coords.slice(start, end));
    start = end;
  }
  return chunks;
}

export function buildDirectionsUrl(
  origin: [number, number],
  stops: { lat: number; lng: number }[],
  travelMode: string = "driving"
): string {
  const base = "https://www.google.com/maps/dir/?api=1";
  const originStr = `&origin=${origin[0]},${origin[1]}`;
  const modeStr = `&travelmode=${travelMode}`;

  if (stops.length === 0) return `${base}${originStr}${modeStr}`;

  if (stops.length === 1) {
    return `${base}${originStr}&destination=${stops[0].lat},${stops[0].lng}${modeStr}`;
  }

  const destination = stops[stops.length - 1];
  const waypoints = stops.slice(0, -1);
  const waypointsStr = waypoints.map((s) => `${s.lat},${s.lng}`).join("|");

  return `${base}${originStr}&destination=${destination.lat},${destination.lng}&waypoints=${waypointsStr}${modeStr}`;
}
