import type { PlaceResult } from "./types";

/**
 * Score a lead 0–100 based on signals.
 * Higher score = hotter prospect (more reviews, higher rating, has phone, no website).
 */
export function scoreLead(p: PlaceResult): number {
  let score = 0;

  // No website is the baseline qualifier (already filtered, but bonus)
  if (!p.hasWebsite) score += 20;

  // Reviews signal established business
  if (p.totalReviews >= 100) score += 25;
  else if (p.totalReviews >= 50) score += 20;
  else if (p.totalReviews >= 20) score += 15;
  else if (p.totalReviews >= 5) score += 10;
  else score += 3;

  // Rating signals quality business worth pitching
  if (p.rating) {
    if (p.rating >= 4.5) score += 20;
    else if (p.rating >= 4.0) score += 15;
    else if (p.rating >= 3.5) score += 10;
    else if (p.rating >= 3.0) score += 5;
  }

  // Has phone = contactable
  if (p.phone && p.phone.trim()) score += 15;

  // Has opening hours = actively maintained listing
  if (p.openingHours && p.openingHours.trim()) score += 10;

  // Closer distance = easier to visit
  if (p.distanceKm <= 2) score += 10;
  else if (p.distanceKm <= 5) score += 7;
  else if (p.distanceKm <= 10) score += 4;

  return Math.min(100, score);
}

export function scoreLabel(score: number): { label: string; color: string } {
  if (score >= 80) return { label: "Hot", color: "#ef4444" };
  if (score >= 60) return { label: "Warm", color: "#f97316" };
  if (score >= 40) return { label: "Cool", color: "#3b82f6" };
  return { label: "Cold", color: "#6b7280" };
}
