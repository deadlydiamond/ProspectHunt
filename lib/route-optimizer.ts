import { calculateDistance } from "./geo-utils";

interface Point {
  lat: number;
  lng: number;
  placeId: string;
}

/**
 * Nearest-neighbor TSP approximation.
 * Returns indices in optimized visit order.
 */
export function optimizeRoute(
  origin: { lat: number; lng: number },
  points: Point[]
): Point[] {
  if (points.length <= 1) return points;

  const remaining = [...points];
  const ordered: Point[] = [];
  let current = origin;

  while (remaining.length > 0) {
    let nearestIdx = 0;
    let nearestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const d = calculateDistance(current.lat, current.lng, remaining[i].lat, remaining[i].lng);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }

    const next = remaining.splice(nearestIdx, 1)[0];
    ordered.push(next);
    current = next;
  }

  return ordered;
}

/**
 * Calculate total route distance in km.
 */
export function totalRouteDistance(
  origin: { lat: number; lng: number },
  points: Point[]
): number {
  if (points.length === 0) return 0;
  let total = calculateDistance(origin.lat, origin.lng, points[0].lat, points[0].lng);
  for (let i = 1; i < points.length; i++) {
    total += calculateDistance(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  }
  return Math.round(total * 100) / 100;
}
