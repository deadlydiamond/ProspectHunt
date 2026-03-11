"use client";

import { useState, useEffect } from "react";
import type { SearchConfig, SavedSearch, SearchHistoryEntry } from "@/lib/types";
import { getSearchHistory, clearSearchHistory, getSavedSearches, addSavedSearch, removeSavedSearch } from "@/lib/storage";

interface SearchHistoryProps {
  onRunSearch: (config: SearchConfig) => void;
  lastResultCount?: number;
  lastConfig?: SearchConfig | null;
}

export function SearchHistory({ onRunSearch, lastResultCount, lastConfig }: SearchHistoryProps) {
  const [tab, setTab] = useState<"history" | "saved">("history");
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [saved, setSaved] = useState<SavedSearch[]>([]);

  useEffect(() => {
    setHistory(getSearchHistory());
    setSaved(getSavedSearches());
  }, []);

  function handleClearHistory() {
    clearSearchHistory();
    setHistory([]);
  }

  function handleSaveSearch() {
    if (!lastConfig) return;
    const item = addSavedSearch(lastConfig, lastResultCount || 0);
    setSaved([item, ...saved]);
  }

  function handleRemoveSaved(id: string) {
    removeSavedSearch(id);
    setSaved(saved.filter((s) => s.id !== id));
  }

  function formatDate(iso: string) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }

  const items = tab === "history" ? history : saved;

  return (
    <div className="bg-[#141414] rounded-2xl border border-white/5 overflow-hidden">
      {/* Tabs */}
      <div className="flex items-center border-b border-white/5">
        {(["history", "saved"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 px-4 py-2.5 text-xs font-medium transition-colors ${
              tab === t ? "text-[#C6FB50] bg-[#C6FB50]/5" : "text-[#555] hover:text-[#8a8a8a]"
            }`}
          >
            {t === "history" ? `History (${history.length})` : `Saved (${saved.length})`}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
        {tab === "history" && history.length > 0 && (
          <button onClick={handleClearHistory} className="text-[10px] text-[#555] hover:text-[#8a8a8a] transition-colors">
            Clear all
          </button>
        )}
        {tab === "saved" && lastConfig && (
          <button onClick={handleSaveSearch} className="text-[10px] text-[#C6FB50] hover:text-[#d4fc73] transition-colors">
            + Save current search
          </button>
        )}
        <span />
      </div>

      {/* List */}
      <div className="max-h-60 overflow-y-auto">
        {items.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-[#555]">
            {tab === "history" ? "No search history yet" : "No saved searches yet"}
          </div>
        ) : (
          items.map((item) => {
            const config = "config" in item ? item.config : (item as SearchHistoryEntry).config;
            const count = "resultCount" in item ? item.resultCount : 0;
            const date = "timestamp" in item ? (item as SearchHistoryEntry).timestamp : (item as SavedSearch).createdAt;
            const id = item.id;

            return (
              <div
                key={id}
                className="flex items-center justify-between px-3 py-2.5 border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors group"
              >
                <button
                  onClick={() => onRunSearch(config)}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="text-xs text-white truncate">{config.center}</div>
                  <div className="text-[10px] text-[#555] truncate">
                    {config.searchTerms.join(", ")} · {(config.radiusMeters / 1000).toFixed(0)}km · {count} results
                  </div>
                </button>
                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <span className="text-[10px] text-[#555]">{formatDate(date)}</span>
                  {tab === "saved" && (
                    <button
                      onClick={() => handleRemoveSaved(id)}
                      className="text-[#555] hover:text-[#ef4444] transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
