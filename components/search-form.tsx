"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { SearchConfig } from "@/lib/types";

interface Prediction {
  description: string;
  placeId: string;
}

interface SearchFormProps {
  onSubmit: (config: SearchConfig) => void;
  isLoading: boolean;
  formRef?: React.RefObject<HTMLFormElement | null>;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function SearchForm({ onSubmit, isLoading, formRef }: SearchFormProps) {
  const [center, setCenter] = useState("");
  const [radius, setRadius] = useState(10000);
  const [terms, setTerms] = useState("");
  const [includeWithWebsite, setIncludeWithWebsite] = useState(false);
  const [multiLocation, setMultiLocation] = useState(false);
  const [extraLocations, setExtraLocations] = useState("");

  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebounce(query, 300);

  const fetchPredictions = useCallback(async (input: string) => {
    if (input.length < 2) { setPredictions([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/autocomplete?input=${encodeURIComponent(input)}`);
      const data = await res.json();
      setPredictions(data.predictions || []);
    } catch { setPredictions([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (isTyping && debouncedQuery.length >= 2) fetchPredictions(debouncedQuery);
  }, [debouncedQuery, isTyping, fetchPredictions]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowDropdown(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleInputChange(val: string) {
    setQuery(val); setCenter(val); setIsTyping(true); setShowDropdown(true); setHighlightIdx(-1);
  }

  function handleSelect(prediction: Prediction) {
    setCenter(prediction.description); setQuery(""); setIsTyping(false); setShowDropdown(false); setPredictions([]);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!showDropdown || predictions.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlightIdx((p) => (p < predictions.length - 1 ? p + 1 : 0)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHighlightIdx((p) => (p > 0 ? p - 1 : predictions.length - 1)); }
    else if (e.key === "Enter" && highlightIdx >= 0) { e.preventDefault(); handleSelect(predictions[highlightIdx]); }
    else if (e.key === "Escape") setShowDropdown(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!center.trim()) { inputRef.current?.focus(); return; }
    const list = terms.split(",").map((t) => t.trim()).filter(Boolean);
    if (list.length === 0) return;
    setShowDropdown(false);

    const config: SearchConfig = {
      center: center.trim(),
      radiusMeters: radius,
      searchTerms: list,
      includeWithWebsite,
    };

    if (multiLocation && extraLocations.trim()) {
      const extras = extraLocations.split("\n").map((l) => l.trim()).filter(Boolean);
      config.locations = [center.trim(), ...extras];
    }

    onSubmit(config);
  }

  const termsList = terms.split(",").map((t) => t.trim()).filter(Boolean);

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
      {/* Location */}
      <div>
        <label className="text-[10px] font-semibold text-[#8a8a8a] uppercase tracking-widest mb-1.5 block">
          Location
        </label>
        <div className="relative" ref={dropdownRef}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C6FB50] z-10">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="currentColor" />
            <circle cx="12" cy="9" r="2" fill="#0a0a0a" />
          </svg>
          {loading && (
            <svg className="animate-spin h-3.5 w-3.5 text-[#C6FB50] absolute right-3 top-1/2 -translate-y-1/2 z-10" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
              <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
            </svg>
          )}
          <input
            ref={inputRef}
            value={isTyping ? query || center : center}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => { if (!isTyping) { setQuery(center); setIsTyping(true); } if (predictions.length > 0) setShowDropdown(true); }}
            onKeyDown={handleKeyDown}
            placeholder="Search a city, area, or address..."
            autoComplete="off"
            className="w-full bg-[#141414] border border-white/5 rounded-xl pl-10 pr-9 py-3 text-sm text-white placeholder:text-[#555] focus:border-[#C6FB50]/30 focus:ring-1 focus:ring-[#C6FB50]/10 outline-none transition-all"
          />

          {showDropdown && predictions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden z-50 shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
              {predictions.map((p, i) => (
                <button
                  key={p.placeId} type="button"
                  onClick={() => handleSelect(p)}
                  onMouseEnter={() => setHighlightIdx(i)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors ${i === highlightIdx ? "bg-[#C6FB50]/10" : "hover:bg-white/5"}`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className={`shrink-0 ${i === highlightIdx ? "text-[#C6FB50]" : "text-[#555]"}`}>
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="currentColor" />
                    <circle cx="12" cy="9" r="2" fill="#0a0a0a" />
                  </svg>
                  <span className={`text-xs truncate ${i === highlightIdx ? "text-white" : "text-[#8a8a8a]"}`}>
                    {p.description}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Multi-location toggle */}
        <button
          type="button"
          onClick={() => setMultiLocation(!multiLocation)}
          className={`mt-2 text-[10px] font-medium px-2 py-1 rounded-full border transition-colors ${
            multiLocation
              ? "text-[#C6FB50] border-[#C6FB50]/30 bg-[#C6FB50]/10"
              : "text-[#555] border-white/5 hover:text-[#8a8a8a]"
          }`}
        >
          + Multi-location
        </button>

        {multiLocation && (
          <textarea
            value={extraLocations}
            onChange={(e) => setExtraLocations(e.target.value)}
            rows={2}
            placeholder="One location per line..."
            className="w-full mt-2 bg-[#141414] border border-white/5 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-[#555] focus:border-[#C6FB50]/30 outline-none resize-none"
          />
        )}
      </div>

      {/* Radius */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[10px] font-semibold text-[#8a8a8a] uppercase tracking-widest">Radius</label>
          <span className="text-xs font-bold text-[#C6FB50] bg-[#C6FB50]/10 px-2 py-0.5 rounded-full">
            {radius >= 1000 ? `${(radius / 1000).toFixed(radius % 1000 === 0 ? 0 : 1)} km` : `${radius} m`}
          </span>
        </div>
        <input
          type="range" min={500} max={50000} step={500} value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#C6FB50]"
          style={{ background: `linear-gradient(to right, #C6FB50 0%, #C6FB50 ${((radius - 500) / 49500) * 100}%, #1a1a1a ${((radius - 500) / 49500) * 100}%, #1a1a1a 100%)` }}
        />
        <div className="flex justify-between mt-0.5">
          <span className="text-[10px] text-[#555]">500m</span>
          <span className="text-[10px] text-[#555]">50km</span>
        </div>
      </div>

      {/* Categories */}
      <div>
        <label className="text-[10px] font-semibold text-[#8a8a8a] uppercase tracking-widest mb-1.5 block">
          Business categories
        </label>
        <textarea
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          rows={2}
          placeholder="e.g. bakery, restaurant, cafe, coffee shop, deli..."
          className="w-full bg-[#141414] border border-white/5 rounded-xl px-3.5 py-3 text-sm text-white placeholder:text-[#555] focus:border-[#C6FB50]/30 focus:ring-1 focus:ring-[#C6FB50]/10 outline-none transition-all resize-none"
        />
        {termsList.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {termsList.map((term, i) => (
              <span key={i} className="text-[10px] px-2 py-1 rounded-full bg-[#1a1a1a] text-[#8a8a8a] border border-white/5">
                {term}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Options */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setIncludeWithWebsite(!includeWithWebsite)}
          className={`flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1.5 rounded-full border transition-colors ${
            includeWithWebsite
              ? "text-[#C6FB50] border-[#C6FB50]/30 bg-[#C6FB50]/10"
              : "text-[#555] border-white/5 hover:text-[#8a8a8a]"
          }`}
        >
          <div className={`w-3 h-3 rounded border flex items-center justify-center shrink-0 transition-colors ${
            includeWithWebsite ? "bg-[#C6FB50] border-[#C6FB50]" : "border-[#555]"
          }`}>
            {includeWithWebsite && (
              <svg width="7" height="7" viewBox="0 0 24 24" fill="none">
                <path d="M5 13l4 4L19 7" stroke="#0a0a0a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          Include competitors (with website)
        </button>
      </div>

    </form>
  );
}
