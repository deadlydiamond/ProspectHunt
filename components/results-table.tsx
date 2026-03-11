"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import type { PlaceResult, LeadStatus, LeadMeta } from "@/lib/types";
import { exportToExcel } from "@/lib/excel-export";
import { exportToPdf } from "@/lib/pdf-export";
import { scoreLead, scoreLabel } from "@/lib/lead-scoring";
import { getAllLeadMeta, setLeadMeta, bulkSetLeadMeta } from "@/lib/storage";

interface Review {
  author: string;
  authorUrl: string;
  profilePhoto: string;
  rating: number;
  text: string;
  time: number;
  relativeTime: string;
  language: string;
}

interface ResultsTableProps {
  results: PlaceResult[];
  searchLocation?: string;
  searchTerms?: string[];
}

type SortKey = "name" | "distanceKm" | "rating" | "totalReviews" | "score";

const STATUS_OPTIONS: { value: LeadStatus; label: string; color: string }[] = [
  { value: "new", label: "New", color: "#8a8a8a" },
  { value: "contacted", label: "Contacted", color: "#3b82f6" },
  { value: "interested", label: "Interested", color: "#f97316" },
  { value: "closed", label: "Closed", color: "#22c55e" },
  { value: "not_interested", label: "Not Interested", color: "#ef4444" },
];

interface ColumnDef {
  key: string;
  label: string;
  sortKey?: SortKey;
  defaultOn: boolean;
  render: (p: PlaceResult, i: number, meta: LeadMeta, score: number) => React.ReactNode;
}

function getColumns(onStatusChange: (id: string, s: LeadStatus) => void): ColumnDef[] {
  return [
    {
      key: "score", label: "Score", sortKey: "score", defaultOn: true,
      render: (_p, _i, _meta, score) => {
        const { label, color } = scoreLabel(score);
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-full" style={{ backgroundColor: `${color}20`, color }}>
            {score}
            <span className="font-normal opacity-70">{label}</span>
          </span>
        );
      },
    },
    {
      key: "status", label: "Status", defaultOn: true,
      render: (p, _i, meta) => {
        const opt = STATUS_OPTIONS.find((o) => o.value === meta.status) || STATUS_OPTIONS[0];
        return (
          <select
            value={meta.status}
            onChange={(e) => onStatusChange(p.placeId, e.target.value as LeadStatus)}
            className="text-[10px] font-semibold px-2 py-1 rounded-full border-0 outline-none cursor-pointer bg-transparent"
            style={{ color: opt.color }}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} style={{ color: "#fff", backgroundColor: "#1a1a1a" }}>
                {o.label}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      key: "name", label: "Name", sortKey: "name", defaultOn: true,
      render: (p) => null, // rendered inline with map button
    },
    {
      key: "address", label: "Address", defaultOn: true,
      render: (p) => <span className="text-xs text-[#8a8a8a] max-w-[200px] truncate block">{p.address}</span>,
    },
    {
      key: "distanceKm", label: "Distance", sortKey: "distanceKm", defaultOn: true,
      render: (p) => <span className="text-sm text-white">{p.distanceKm}<span className="text-[#555] ml-0.5">km</span></span>,
    },
    {
      key: "phone", label: "Phone", defaultOn: true,
      render: (p) => <span className="text-xs text-[#8a8a8a]">{p.phone || "—"}</span>,
    },
    {
      key: "rating", label: "Rating", sortKey: "rating", defaultOn: true,
      render: (p) => null, // rendered inline with reviews button
    },
    {
      key: "totalReviews", label: "Reviews", sortKey: "totalReviews", defaultOn: false,
      render: (p) => <span className="text-xs text-[#8a8a8a]">{p.totalReviews}</span>,
    },
    {
      key: "businessType", label: "Type", defaultOn: true,
      render: (p) => <span className="text-xs px-2.5 py-1 rounded-full bg-white/5 text-[#8a8a8a]">{p.businessType}</span>,
    },
    {
      key: "openingHours", label: "Hours", defaultOn: false,
      render: (p) => <span className="text-xs text-[#8a8a8a] max-w-[180px] truncate block">{p.openingHours || "—"}</span>,
    },
    {
      key: "lat", label: "Latitude", defaultOn: false,
      render: (p) => <span className="text-xs text-[#8a8a8a] font-mono">{p.lat.toFixed(5)}</span>,
    },
    {
      key: "lng", label: "Longitude", defaultOn: false,
      render: (p) => <span className="text-xs text-[#8a8a8a] font-mono">{p.lng.toFixed(5)}</span>,
    },
    {
      key: "placeId", label: "Place ID", defaultOn: false,
      render: (p) => <span className="text-xs text-[#8a8a8a] font-mono max-w-[140px] truncate block">{p.placeId}</span>,
    },
    {
      key: "mapsLink", label: "Link", defaultOn: true,
      render: () => null,
    },
  ];
}

const MIN_COLUMNS = 2;

export function ResultsTable({ results, searchLocation, searchTerms }: ResultsTableProps) {
  const [filter, setFilter] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [sortAsc, setSortAsc] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [visibleCols, setVisibleCols] = useState<Set<string>>(() => {
    const cols = getColumns(() => {});
    return new Set(cols.filter((c) => c.defaultOn).map((c) => c.key));
  });
  const [showColPicker, setShowColPicker] = useState(false);
  const [mapPopup, setMapPopup] = useState<PlaceResult | null>(null);
  const [reviewsPopup, setReviewsPopup] = useState<PlaceResult | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewsShown, setReviewsShown] = useState(5);
  const [leadMetas, setLeadMetas] = useState<Record<string, LeadMeta>>({});
  const [detailPanel, setDetailPanel] = useState<PlaceResult | null>(null);
  const [tagInput, setTagInput] = useState("");
  const colPickerRef = useRef<HTMLDivElement>(null);
  const reviewsScrollRef = useRef<HTMLDivElement>(null);
  const reviewsSentinelRef = useRef<HTMLDivElement>(null);

  // Load lead metas from storage and compute scores
  useEffect(() => {
    const stored = getAllLeadMeta();
    const updated: Record<string, Partial<LeadMeta>> = {};
    results.forEach((r) => {
      const score = scoreLead(r);
      if (!stored[r.placeId] || stored[r.placeId].score !== score) {
        updated[r.placeId] = { score };
      }
    });
    if (Object.keys(updated).length > 0) {
      bulkSetLeadMeta(updated);
    }
    setLeadMetas({ ...getAllLeadMeta() });
  }, [results]);

  const handleStatusChange = useCallback((placeId: string, status: LeadStatus) => {
    setLeadMeta(placeId, { status });
    setLeadMetas({ ...getAllLeadMeta() });
  }, []);

  const handleNotesChange = useCallback((placeId: string, notes: string) => {
    setLeadMeta(placeId, { notes });
    setLeadMetas({ ...getAllLeadMeta() });
  }, []);

  const handleAddTag = useCallback((placeId: string, tag: string) => {
    const meta = leadMetas[placeId] || { status: "new", notes: "", tags: [], score: 0, updatedAt: "" };
    if (tag && !meta.tags.includes(tag)) {
      setLeadMeta(placeId, { tags: [...meta.tags, tag] });
      setLeadMetas({ ...getAllLeadMeta() });
    }
  }, [leadMetas]);

  const handleRemoveTag = useCallback((placeId: string, tag: string) => {
    const meta = leadMetas[placeId] || { status: "new", notes: "", tags: [], score: 0, updatedAt: "" };
    setLeadMeta(placeId, { tags: meta.tags.filter((t) => t !== tag) });
    setLeadMetas({ ...getAllLeadMeta() });
  }, [leadMetas]);

  const openReviews = useCallback(async (place: PlaceResult) => {
    setReviewsPopup(place);
    setReviews([]);
    setReviewsShown(5);
    setReviewsError("");
    setReviewsLoading(true);
    try {
      const res = await fetch(`/api/reviews?placeId=${encodeURIComponent(place.placeId)}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setReviews(data.reviews || []);
    } catch (e: any) {
      setReviewsError(e.message || "Failed to load reviews");
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  // Infinite scroll for reviews
  useEffect(() => {
    const sentinel = reviewsSentinelRef.current;
    const container = reviewsScrollRef.current;
    if (!sentinel || !container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setReviewsShown((prev) => prev + 5);
        }
      },
      { root: container, threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [reviewsPopup, reviews.length]);

  const columns = useMemo(() => getColumns(handleStatusChange), [handleStatusChange]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (colPickerRef.current && !colPickerRef.current.contains(e.target as Node)) setShowColPicker(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const activeColumns = useMemo(
    () => columns.filter((c) => visibleCols.has(c.key)),
    [visibleCols, columns]
  );

  const scores = useMemo(() => {
    const map: Record<string, number> = {};
    results.forEach((r) => { map[r.placeId] = scoreLead(r); });
    return map;
  }, [results]);

  const filtered = useMemo(() => {
    let items = results;
    if (filter) {
      const lower = filter.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(lower) ||
          p.address.toLowerCase().includes(lower) ||
          p.businessType.toLowerCase().includes(lower) ||
          (leadMetas[p.placeId]?.tags || []).some((t) => t.toLowerCase().includes(lower)) ||
          (leadMetas[p.placeId]?.status || "").includes(lower)
      );
    }
    items = [...items].sort((a, b) => {
      if (sortKey === "score") {
        return sortAsc ? (scores[a.placeId] || 0) - (scores[b.placeId] || 0) : (scores[b.placeId] || 0) - (scores[a.placeId] || 0);
      }
      const av = a[sortKey] ?? 0;
      const bv = b[sortKey] ?? 0;
      if (typeof av === "string")
        return sortAsc ? av.localeCompare(bv as string) : (bv as string).localeCompare(av);
      return sortAsc ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return items;
  }, [results, filter, sortKey, sortAsc, scores, leadMetas]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(key === "name"); }
  }

  function sortIcon(key: SortKey) {
    if (sortKey !== key) return "↕";
    return sortAsc ? "↑" : "↓";
  }

  function toggleOne(placeId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(placeId)) next.delete(placeId);
      else next.add(placeId);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((p) => p.placeId)));
  }

  function toggleColumn(key: string) {
    setVisibleCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        if (next.size <= MIN_COLUMNS) return prev;
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  // Bulk status for selected
  function bulkSetStatus(status: LeadStatus) {
    const updates: Record<string, Partial<LeadMeta>> = {};
    selected.forEach((id) => { updates[id] = { status }; });
    bulkSetLeadMeta(updates);
    setLeadMetas({ ...getAllLeadMeta() });
  }

  const allSelected = filtered.length > 0 && selected.size === filtered.length;
  const someSelected = selected.size > 0 && selected.size < filtered.length;

  function getExportData() {
    return selected.size > 0 ? results.filter((p) => selected.has(p.placeId)) : results;
  }

  function handleExport() {
    const cols = Array.from(visibleCols);
    const parts: string[] = [];
    if (searchLocation) parts.push(searchLocation.split(",")[0].trim());
    if (searchTerms?.length) parts.push(searchTerms.slice(0, 3).join("-"));
    const slug = parts.join("_").replace(/[^a-zA-Z0-9_-]/g, "").substring(0, 60) || "results";
    const filename = `${slug}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    exportToExcel(getExportData(), cols, filename);
  }

  function handlePdfExport() {
    exportToPdf(getExportData(), searchLocation, searchTerms);
  }

  const getMeta = (id: string): LeadMeta => leadMetas[id] || { status: "new", notes: "", tags: [], score: 0, updatedAt: "" };

  return (
    <div className="bg-[#141414] rounded-3xl overflow-hidden border border-white/5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 px-4 md:px-6 py-4 md:py-5 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-3 flex-wrap">
            <span className="text-sm font-semibold text-white">
              {filtered.length} prospects
            </span>
            <span className="text-[10px] md:text-xs px-2 md:px-3 py-1 rounded-full bg-[#C6FB50]/10 text-[#C6FB50] font-medium">
              No website
            </span>
            {selected.size > 0 && (
              <span className="text-[10px] md:text-xs px-2 md:px-3 py-1 rounded-full bg-white/5 text-white font-medium">
                {selected.size} selected
              </span>
            )}
          </div>
          {/* Bulk actions */}
          {selected.size > 0 && (
            <div className="flex items-center gap-1">
              {STATUS_OPTIONS.filter((o) => o.value !== "new").map((o) => (
                <button
                  key={o.value}
                  onClick={() => bulkSetStatus(o.value)}
                  className="text-[10px] font-medium px-2 py-1 rounded-full border border-white/5 hover:bg-white/5 transition-colors"
                  style={{ color: o.color }}
                  title={`Mark as ${o.label}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <svg
              width="16" height="16" viewBox="0 0 24 24" fill="none"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#555]"
            >
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <line x1="16" y1="16" x2="21" y2="21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              placeholder="Filter..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm text-white placeholder:text-[#555] bg-[#1a1a1a] border border-white/5 rounded-full w-32 md:w-44 focus:border-[#C6FB50]/30 outline-none transition-colors"
            />
          </div>

          {/* Column picker */}
          <div className="relative" ref={colPickerRef}>
            <button
              onClick={() => setShowColPicker(!showColPicker)}
              className={`flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-full border transition-colors ${
                showColPicker
                  ? "bg-[#C6FB50]/10 border-[#C6FB50]/30 text-[#C6FB50]"
                  : "bg-[#1a1a1a] border-white/5 text-[#8a8a8a] hover:text-white hover:border-white/10"
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" />
                <circle cx="9" cy="6" r="1.5" fill="currentColor" /><circle cx="15" cy="12" r="1.5" fill="currentColor" /><circle cx="9" cy="18" r="1.5" fill="currentColor" />
              </svg>
              <span className="hidden md:inline">Columns</span>
              <span className="text-[10px] opacity-60">{visibleCols.size}/{columns.length}</span>
            </button>

            {showColPicker && (
              <div className="absolute right-0 top-full mt-1.5 w-52 bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden z-50 shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
                <div className="px-3.5 py-2.5 border-b border-white/5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-semibold text-[#555] uppercase tracking-widest">Toggle columns</span>
                    <span className="text-[10px] text-[#555] block mt-0.5">Min {MIN_COLUMNS} required</span>
                  </div>
                  <button
                    onClick={() => setVisibleCols(new Set(columns.filter((c) => c.defaultOn).map((c) => c.key)))}
                    className="text-[10px] font-medium text-[#C6FB50] hover:text-[#d4fc73] transition-colors"
                  >
                    Reset
                  </button>
                </div>
                <div className="max-h-60 overflow-y-auto py-1">
                  {columns.map((col) => {
                    const isOn = visibleCols.has(col.key);
                    const isLocked = isOn && visibleCols.size <= MIN_COLUMNS;
                    return (
                      <button
                        key={col.key}
                        onClick={() => !isLocked && toggleColumn(col.key)}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-left transition-colors ${
                          isLocked ? "opacity-40 cursor-not-allowed" : "hover:bg-white/5"
                        }`}
                      >
                        <div className={`w-3.5 h-3.5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isOn ? "bg-[#C6FB50] border-[#C6FB50]" : "border-[#555]"
                        }`}>
                          {isOn && (
                            <svg width="8" height="8" viewBox="0 0 24 24" fill="none">
                              <path d="M5 13l4 4L19 7" stroke="#0a0a0a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </div>
                        <span className={`text-xs ${isOn ? "text-white" : "text-[#8a8a8a]"}`}>{col.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-semibold text-[#C6FB50] bg-[#C6FB50]/10 px-3 md:px-4 py-2 rounded-full hover:bg-[#C6FB50]/20 transition-colors"
            title="Export as Excel"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="hidden sm:inline">{selected.size > 0 ? `XLSX (${selected.size})` : "XLSX"}</span>
          </button>
          <button
            onClick={handlePdfExport}
            className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-semibold text-[#8a8a8a] bg-white/5 px-3 md:px-4 py-2 rounded-full hover:bg-white/10 hover:text-white transition-colors"
            title="Export as PDF"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" />
            </svg>
            <span className="hidden sm:inline">PDF</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="max-h-[500px] overflow-auto">
        <table className="w-full min-w-[600px]">
          <thead className="sticky top-0 bg-[#111111] z-10">
            <tr>
              <th className="px-3 md:px-5 py-3 text-left">
                <button
                  onClick={toggleAll}
                  className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                    allSelected ? "bg-[#C6FB50] border-[#C6FB50]" : someSelected ? "border-[#C6FB50] bg-[#C6FB50]/20" : "border-[#555] hover:border-[#8a8a8a]"
                  }`}
                >
                  {(allSelected || someSelected) && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                      {allSelected ? (
                        <path d="M5 13l4 4L19 7" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      ) : (
                        <line x1="6" y1="12" x2="18" y2="12" stroke="#C6FB50" strokeWidth="3" strokeLinecap="round" />
                      )}
                    </svg>
                  )}
                </button>
              </th>
              <th className="px-3 md:px-5 py-3 text-left text-xs font-semibold text-[#555] uppercase tracking-wider">#</th>
              {activeColumns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3 md:px-5 py-3 text-left text-xs font-semibold text-[#555] uppercase tracking-wider ${
                    col.sortKey ? "cursor-pointer hover:text-[#8a8a8a] select-none" : ""
                  }`}
                  onClick={col.sortKey ? () => toggleSort(col.sortKey!) : undefined}
                >
                  {col.label} {col.sortKey ? sortIcon(col.sortKey) : ""}
                </th>
              ))}
              <th className="px-3 md:px-5 py-3 text-left text-xs font-semibold text-[#555] uppercase tracking-wider">Details</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, i) => {
              const meta = getMeta(p.placeId);
              const score = scores[p.placeId] || 0;
              return (
                <tr
                  key={p.placeId}
                  className={`border-t border-white/[0.03] transition-colors ${
                    selected.has(p.placeId) ? "bg-[#C6FB50]/5" : "hover:bg-white/[0.02]"
                  }`}
                >
                  <td className="px-3 md:px-5 py-3 md:py-4">
                    <button
                      onClick={() => toggleOne(p.placeId)}
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                        selected.has(p.placeId) ? "bg-[#C6FB50] border-[#C6FB50]" : "border-[#555] hover:border-[#8a8a8a]"
                      }`}
                    >
                      {selected.has(p.placeId) && (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                          <path d="M5 13l4 4L19 7" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                  </td>
                  <td className="px-3 md:px-5 py-3 md:py-4 text-xs text-[#555]">{i + 1}</td>
                  {activeColumns.map((col) => (
                    <td key={col.key} className="px-3 md:px-5 py-3 md:py-4">
                      {col.key === "name" ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-white">{p.name}</span>
                          <button onClick={() => setMapPopup(p)} className="text-[#8a8a8a] hover:text-[#C6FB50] transition-colors shrink-0" title="View on map">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" /><circle cx="12" cy="9" r="2.5" />
                            </svg>
                          </button>
                        </div>
                      ) : col.key === "rating" ? (
                        p.rating ? (
                          <button
                            onClick={() => openReviews(p)}
                            className="inline-flex items-center gap-1 text-xs font-semibold bg-[#C6FB50]/10 text-[#C6FB50] px-2.5 py-1 rounded-full hover:bg-[#C6FB50]/20 transition-colors"
                            title="View reviews"
                          >
                            ★ {p.rating}
                            <span className="text-[#555] font-normal">({p.totalReviews})</span>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="ml-0.5 opacity-50">
                              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" />
                            </svg>
                          </button>
                        ) : <span className="text-xs text-[#555]">—</span>
                      ) : col.key === "mapsLink" ? (
                        <a href={p.mapsLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#C6FB50]/10 text-[#C6FB50] hover:bg-[#C6FB50]/20 transition-colors" title="Open in Google Maps">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
                          </svg>
                        </a>
                      ) : col.render(p, i, meta, score)}
                    </td>
                  ))}
                  <td className="px-3 md:px-5 py-3 md:py-4">
                    <button
                      onClick={() => setDetailPanel(detailPanel?.placeId === p.placeId ? null : p)}
                      className="text-[10px] font-medium text-[#8a8a8a] hover:text-white px-2 py-1 rounded-full border border-white/5 hover:border-white/10 transition-colors"
                    >
                      {meta.tags.length > 0 && <span className="text-[#C6FB50] mr-1">{meta.tags.length} tags</span>}
                      {meta.notes ? "✎" : "+"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Detail Panel (Notes + Tags) */}
      {detailPanel && (
        <div className="border-t border-white/5 bg-[#0f0f0f] px-4 md:px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-white">{detailPanel.name}</h4>
            <button onClick={() => setDetailPanel(null)} className="text-[#555] hover:text-white transition-colors">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Tags */}
          <div className="mb-3">
            <label className="text-[10px] font-semibold text-[#555] uppercase tracking-widest block mb-1.5">Tags</label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {getMeta(detailPanel.placeId).tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full bg-[#C6FB50]/10 text-[#C6FB50]">
                  {tag}
                  <button onClick={() => handleRemoveTag(detailPanel.placeId, tag)} className="hover:text-white">×</button>
                </span>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (tagInput.trim()) {
                    handleAddTag(detailPanel.placeId, tagInput.trim());
                    setTagInput("");
                  }
                }}
                className="inline-flex"
              >
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="Add tag..."
                  className="text-[10px] bg-transparent border border-white/5 rounded-full px-2 py-1 w-20 text-white placeholder:text-[#555] outline-none focus:border-[#C6FB50]/30"
                />
              </form>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-[10px] font-semibold text-[#555] uppercase tracking-widest block mb-1.5">Notes</label>
            <textarea
              value={getMeta(detailPanel.placeId).notes}
              onChange={(e) => handleNotesChange(detailPanel.placeId, e.target.value)}
              placeholder="Add notes about this lead..."
              rows={2}
              className="w-full bg-[#141414] border border-white/5 rounded-xl px-3 py-2 text-xs text-white placeholder:text-[#555] focus:border-[#C6FB50]/30 outline-none resize-none"
            />
          </div>
        </div>
      )}

      {/* Map Popup */}
      {mapPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setMapPopup(null)}>
          <div className="bg-[#141414] border border-white/10 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] w-[600px] max-w-[92vw] overflow-hidden mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 md:px-5 py-3 md:py-4 border-b border-white/5">
              <div>
                <h3 className="text-sm font-bold text-white">{mapPopup.name}</h3>
                <p className="text-xs text-[#8a8a8a] mt-0.5">{mapPopup.address}</p>
              </div>
              <button onClick={() => setMapPopup(null)} className="text-[#555] hover:text-white transition-colors">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="w-full h-[250px] md:h-[350px]">
              <iframe
                src={`https://www.google.com/maps?q=${mapPopup.lat},${mapPopup.lng}&z=16&output=embed`}
                className="w-full h-full border-0"
                loading="lazy"
                allowFullScreen
              />
            </div>
            <div className="flex items-center justify-between px-4 md:px-5 py-3 border-t border-white/5">
              <div className="flex items-center gap-2 md:gap-3 text-[10px] md:text-xs text-[#8a8a8a]">
                {mapPopup.phone && <span>{mapPopup.phone}</span>}
                {mapPopup.rating && <span className="text-[#C6FB50]">★ {mapPopup.rating} ({mapPopup.totalReviews})</span>}
                <span>{mapPopup.distanceKm} km</span>
              </div>
              <a href={mapPopup.mapsLink} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#C6FB50] hover:underline">
                Open in Google Maps →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Reviews Popup */}
      {reviewsPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setReviewsPopup(null)}>
          <div className="bg-[#141414] border border-white/10 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] w-[560px] max-w-[92vw] max-h-[85vh] flex flex-col overflow-hidden mx-4" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 shrink-0">
              <div>
                <h3 className="text-sm font-bold text-white">{reviewsPopup.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  {reviewsPopup.rating && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C6FB50]">
                      ★ {reviewsPopup.rating}
                    </span>
                  )}
                  <span className="text-xs text-[#555]">{reviewsPopup.totalReviews} reviews total</span>
                </div>
              </div>
              <button onClick={() => setReviewsPopup(null)} className="text-[#555] hover:text-white transition-colors">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Reviews list — infinite scroll */}
            <div ref={reviewsScrollRef} className="overflow-y-auto flex-1 p-5 space-y-4">
              {reviewsLoading && (
                <div className="flex items-center justify-center py-12">
                  <svg className="animate-spin h-6 w-6 text-[#C6FB50]" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                  </svg>
                  <span className="ml-3 text-sm text-[#8a8a8a]">Loading reviews...</span>
                </div>
              )}

              {reviewsError && (
                <div className="text-center py-8">
                  <p className="text-sm text-red-400">{reviewsError}</p>
                </div>
              )}

              {!reviewsLoading && !reviewsError && reviews.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-[#555]">No reviews available</p>
                </div>
              )}

              {reviews.slice(0, reviewsShown).map((review, idx) => (
                <div key={idx} className="bg-[#1a1a1a] rounded-xl border border-white/5 p-4">
                  <div className="flex items-start gap-3">
                    {review.profilePhoto ? (
                      <img src={review.profilePhoto} alt="" className="w-8 h-8 rounded-full shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#C6FB50]/10 text-[#C6FB50] flex items-center justify-center text-xs font-bold shrink-0">
                        {review.author?.[0] || "?"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">{review.author}</span>
                        <span className="text-[10px] text-[#555] shrink-0">{review.relativeTime}</span>
                      </div>
                      <div className="flex items-center gap-0.5 mt-1">
                        {Array.from({ length: 5 }).map((_, s) => (
                          <svg key={s} width="12" height="12" viewBox="0 0 24 24" fill={s < review.rating ? "#C6FB50" : "#333"}>
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                          </svg>
                        ))}
                      </div>
                      {review.text && (
                        <p className="text-xs text-[#8a8a8a] mt-2 leading-relaxed whitespace-pre-wrap">{review.text}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Scroll sentinel — triggers loading more when visible */}
              {reviews.length > reviewsShown && (
                <div ref={reviewsSentinelRef} className="flex items-center justify-center py-4">
                  <svg className="animate-spin h-4 w-4 text-[#C6FB50]" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                  </svg>
                  <span className="ml-2 text-[10px] text-[#555]">Scroll for more...</span>
                </div>
              )}

              {!reviewsLoading && reviews.length > 0 && reviewsShown >= reviews.length && (
                <p className="text-center text-[10px] text-[#555] pt-2">
                  All {reviews.length} available reviews loaded
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
