export interface PlaceResult {
  name: string;
  address: string;
  mapsLink: string;
  distanceKm: number;
  lat: number;
  lng: number;
  phone: string;
  rating: number | null;
  totalReviews: number;
  businessType: string;
  openingHours: string;
  placeId: string;
  hasWebsite: boolean;
  contacted: boolean;
  notes: string;
}

export type LeadStatus = "new" | "contacted" | "interested" | "closed" | "not_interested";

export interface LeadMeta {
  status: LeadStatus;
  notes: string;
  tags: string[];
  score: number;
  updatedAt: string;
}

export interface SearchConfig {
  center: string;
  radiusMeters: number;
  searchTerms: string[];
  includeWithWebsite?: boolean;
  locations?: string[];
}

export interface SavedSearch {
  id: string;
  config: SearchConfig;
  resultCount: number;
  createdAt: string;
  label?: string;
}

export interface SearchHistoryEntry {
  id: string;
  config: SearchConfig;
  resultCount: number;
  timestamp: string;
}

export interface ScrapeProgress {
  type: "status" | "result" | "complete" | "error";
  message?: string;
  current?: number;
  total?: number;
  place?: PlaceResult;
  results?: PlaceResult[];
  skippedWithWebsite?: number;
}
