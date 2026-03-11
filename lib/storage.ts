"use client";

import type { LeadMeta, SavedSearch, SearchHistoryEntry, PlaceResult } from "./types";

const KEYS = {
  leads: "ph_leads",
  history: "ph_history",
  saved: "ph_saved",
  results: "ph_results",
} as const;

function get<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function set(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

// ── Lead metadata (status, notes, tags) keyed by placeId ──

export function getLeadMeta(placeId: string): LeadMeta {
  const all = get<Record<string, LeadMeta>>(KEYS.leads, {});
  return all[placeId] || { status: "new", notes: "", tags: [], score: 0, updatedAt: "" };
}

export function getAllLeadMeta(): Record<string, LeadMeta> {
  return get<Record<string, LeadMeta>>(KEYS.leads, {});
}

export function setLeadMeta(placeId: string, meta: Partial<LeadMeta>) {
  const all = get<Record<string, LeadMeta>>(KEYS.leads, {});
  const existing = all[placeId] || { status: "new", notes: "", tags: [], score: 0, updatedAt: "" };
  all[placeId] = { ...existing, ...meta, updatedAt: new Date().toISOString() };
  set(KEYS.leads, all);
}

export function bulkSetLeadMeta(updates: Record<string, Partial<LeadMeta>>) {
  const all = get<Record<string, LeadMeta>>(KEYS.leads, {});
  for (const [id, meta] of Object.entries(updates)) {
    const existing = all[id] || { status: "new", notes: "", tags: [], score: 0, updatedAt: "" };
    all[id] = { ...existing, ...meta, updatedAt: new Date().toISOString() };
  }
  set(KEYS.leads, all);
}

// ── Search history ──

export function getSearchHistory(): SearchHistoryEntry[] {
  return get<SearchHistoryEntry[]>(KEYS.history, []);
}

export function addSearchHistory(entry: Omit<SearchHistoryEntry, "id" | "timestamp">): SearchHistoryEntry {
  const history = getSearchHistory();
  const item: SearchHistoryEntry = {
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };
  history.unshift(item);
  if (history.length > 50) history.length = 50;
  set(KEYS.history, history);
  return item;
}

export function clearSearchHistory() {
  set(KEYS.history, []);
}

// ── Saved searches ──

export function getSavedSearches(): SavedSearch[] {
  return get<SavedSearch[]>(KEYS.saved, []);
}

export function addSavedSearch(config: SavedSearch["config"], resultCount: number, label?: string): SavedSearch {
  const saved = getSavedSearches();
  const item: SavedSearch = {
    id: crypto.randomUUID(),
    config,
    resultCount,
    createdAt: new Date().toISOString(),
    label,
  };
  saved.unshift(item);
  set(KEYS.saved, saved);
  return item;
}

export function removeSavedSearch(id: string) {
  const saved = getSavedSearches().filter((s) => s.id !== id);
  set(KEYS.saved, saved);
}

// ── Persisted results ──

export function getPersistedResults(): PlaceResult[] {
  return get<PlaceResult[]>(KEYS.results, []);
}

export function setPersistedResults(results: PlaceResult[]) {
  set(KEYS.results, results);
}
