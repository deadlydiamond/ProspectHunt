"use client";

import { useState, useRef, useEffect } from "react";
import { Nav } from "@/components/nav";
import { SearchForm } from "@/components/search-form";
import { ResultsTable } from "@/components/results-table";
import { MapView } from "@/components/map-view";
import { DirectionsPanel } from "@/components/directions-panel";
import { StatsSummary } from "@/components/stats-summary";
import { Dashboard } from "@/components/dashboard";
import { SearchHistory } from "@/components/search-history";
import type { PlaceResult, SearchConfig, ScrapeProgress } from "@/lib/types";
import { addSearchHistory, setPersistedResults, getPersistedResults } from "@/lib/storage";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<ScrapeProgress | null>(null);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [centerCoords, setCenterCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [activeTab, setActiveTab] = useState<"table" | "map" | "dashboard">("table");
  const [mobileView, setMobileView] = useState<"search" | "results">("search");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [lastSearch, setLastSearch] = useState<SearchConfig | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  // Restore persisted results on mount
  useEffect(() => {
    const saved = getPersistedResults();
    if (saved.length > 0) setResults(saved);
  }, []);

  function handleCancel() {
    abortRef.current?.abort();
    setIsLoading(false);
    setProgress(null);
  }

  function handleNewHunt() {
    setResults([]);
    setProgress(null);
    setMobileView("search");
    setPersistedResults([]);
  }

  async function handleSearch(config: SearchConfig) {
    setIsLoading(true);
    setResults([]);
    setProgress({ type: "status", message: "Starting..." });
    setMobileView("results");
    setLastSearch(config);
    setActiveTab("table");
    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
        signal: abortRef.current.signal,
      });

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No response body");

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data: ScrapeProgress = JSON.parse(line.slice(6));
          setProgress(data);

          if (data.type === "status" && data.message?.startsWith("Found location:")) {
            const match = data.message.match(/([\d.-]+), ([\d.-]+)/);
            if (match)
              setCenterCoords({ lat: parseFloat(match[1]), lng: parseFloat(match[2]) });
          }
          if (data.type === "complete" && data.results) {
            setResults(data.results);
            setPersistedResults(data.results);
            addSearchHistory({ config, resultCount: data.results.length });
          }
        }
      }
    } catch (e: any) {
      if (e.name !== "AbortError") {
        setProgress({ type: "error", message: e.message });
      }
    } finally {
      setIsLoading(false);
    }
  }

  const hasResults = !isLoading && results.length > 0;

  const tabs = [
    { key: "table" as const, label: `Results (${results.length})` },
    { key: "map" as const, label: "Map" },
    { key: "dashboard" as const, label: "Analytics" },
  ];

  return (
    <>
      <Nav />
      <div className="h-screen pt-14 flex flex-col md:flex-row bg-[#0a0a0a]">

        {/* ===== LEFT SIDEBAR ===== */}
        <aside className={`shrink-0 border-b md:border-b-0 md:border-r border-white/5 bg-[#0a0a0a] flex flex-col overflow-hidden transition-all duration-300 ${
          sidebarCollapsed ? "hidden md:flex md:w-14" : "w-full md:w-[380px]"
        } ${
          mobileView === "results" && (isLoading || hasResults) ? "hidden md:flex" : "flex"
        }`}>

          {/* Collapsed state */}
          {sidebarCollapsed ? (
            <div className="flex-1 flex flex-col items-center py-3 gap-3">
              <button onClick={() => setSidebarCollapsed(false)} className="w-9 h-9 rounded-lg bg-[#141414] border border-white/5 flex items-center justify-center text-[#8a8a8a] hover:text-white hover:border-white/10 transition-colors" title="Expand search">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6" /></svg>
              </button>
              <button onClick={() => setSidebarCollapsed(false)} className="w-9 h-9 rounded-lg bg-[#141414] border border-white/5 flex items-center justify-center text-[#8a8a8a] hover:text-[#C6FB50] hover:border-[#C6FB50]/20 transition-colors" title="Search">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="6" /><line x1="16" y1="16" x2="21" y2="21" /></svg>
              </button>
            </div>
          ) : (
            <>
              {/* Collapse toggle + history toggle */}
              <div className="hidden md:flex items-center justify-between px-4 py-2.5 border-b border-white/5">
                <span className="text-[10px] font-semibold text-[#555] uppercase tracking-widest">Search</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setShowHistory(!showHistory)}
                    className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                      showHistory ? "text-[#C6FB50] bg-[#C6FB50]/10" : "text-[#555] hover:text-white hover:bg-white/5"
                    }`}
                    title="Search history"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 15" />
                    </svg>
                  </button>
                  <button
                    onClick={() => setSidebarCollapsed(true)}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-[#555] hover:text-white hover:bg-white/5 transition-colors"
                    title="Collapse search"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6" /></svg>
                  </button>
                </div>
              </div>

              {/* Search form + history */}
              <div className="flex-1 overflow-y-auto">
                <div className="p-4">
                  {!isLoading && hasResults && (
                    <button
                      onClick={handleNewHunt}
                      className="w-full text-xs font-semibold text-[#C6FB50] bg-[#C6FB50]/10 px-4 py-2 rounded-full hover:bg-[#C6FB50]/20 transition-colors mb-4"
                    >
                      ← New hunt
                    </button>
                  )}
                  <SearchForm onSubmit={handleSearch} isLoading={isLoading} formRef={formRef} />

                  {showHistory && (
                    <div className="mt-4">
                      <SearchHistory
                        onRunSearch={handleSearch}
                        lastResultCount={results.length}
                        lastConfig={lastSearch}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Sidebar footer */}
              <div className="px-4 py-3 border-t border-white/5">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => formRef.current?.requestSubmit()}
                  className="w-full bg-[#C6FB50] text-[#0a0a0a] text-sm font-bold py-3.5 rounded-full cursor-pointer hover:bg-[#d4fc73] hover:shadow-[0_0_30px_rgba(198,251,80,0.2)] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                        <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-75" />
                      </svg>
                      Scanning...
                    </span>
                  ) : (
                    "Start Hunting"
                  )}
                </button>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[10px] text-[#555]">Google Places API</span>
                  {hasResults && (
                    <span className="text-[10px] font-bold text-[#C6FB50]">{results.length} found</span>
                  )}
                </div>
              </div>
            </>
          )}
        </aside>

        {/* ===== MAIN CONTENT ===== */}
        <main className={`flex-1 flex flex-col overflow-hidden bg-[#111111] ${
          mobileView === "search" && !isLoading && !hasResults ? "hidden md:flex" : "flex"
        }`}>

          {/* Empty state */}
          {!isLoading && results.length === 0 && (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="text-center max-w-md">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-[#C6FB50]/10 text-[#C6FB50] flex items-center justify-center mx-auto mb-4 md:mb-6">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="md:w-9 md:h-9">
                    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                    <line x1="16" y1="16" x2="21" y2="21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <h2 className="text-xl md:text-2xl font-bold text-white mb-2">Ready to hunt</h2>
                <p className="text-sm text-[#8a8a8a] leading-relaxed">
                  Configure your search on the left panel —
                  set a location, radius, and business categories,
                  then hit <span className="text-[#C6FB50] font-medium">Start Hunting</span>.
                </p>
                <div className="flex justify-center gap-8 mt-8 opacity-70">
                  {[
                    { label: "Search", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="6"/><line x1="16" y1="16" x2="21" y2="21"/></svg> },
                    { label: "Analyze", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><rect x="4" y="14" width="4" height="7" rx="1"/><rect x="10" y="9" width="4" height="12" rx="1"/><rect x="16" y="4" width="4" height="17" rx="1"/></svg> },
                    { label: "Map", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg> },
                    { label: "Export", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> },
                  ].map((step, i) => (
                    <div key={i} className="text-center">
                      <div className="flex items-center justify-center mb-1.5">{step.icon}</div>
                      <div className="text-[10px] text-[#555] uppercase tracking-wider">{step.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Scanning state */}
          {isLoading && (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="bg-[#141414] rounded-2xl border border-white/5 p-8 md:p-10 text-center max-w-sm w-full">
                <div className="relative w-16 h-16 md:w-20 md:h-20 mx-auto mb-5 md:mb-6">
                  <div className="absolute inset-0 rounded-full border-2 border-[#C6FB50]/20" />
                  <div className="absolute inset-2 rounded-full border-2 border-[#C6FB50]/30" />
                  <div className="absolute inset-4 rounded-full border-2 border-[#C6FB50]/40" />
                  <div className="absolute inset-0 rounded-full border-t-2 border-[#C6FB50] animate-spin" style={{ animationDuration: "2s" }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#C6FB50] animate-pulse" />
                  </div>
                </div>
                <h3 className="text-lg md:text-xl font-bold text-white mb-1">Scanning...</h3>
                <p className="text-xs md:text-sm text-[#8a8a8a] mb-4 md:mb-5 truncate px-2">{progress?.message || "Preparing..."}</p>
                {progress?.current !== undefined && progress?.total !== undefined && (
                  <div className="mb-4 md:mb-5">
                    <div className="w-full bg-[#1a1a1a] rounded-full h-1.5 md:h-2 overflow-hidden mb-2">
                      <div className="bg-[#C6FB50] h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }} />
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[10px] md:text-xs text-[#555]">{progress.current}/{progress.total}</span>
                      <span className="text-[10px] md:text-xs font-bold text-[#C6FB50]">{Math.round((progress.current / progress.total) * 100)}%</span>
                    </div>
                  </div>
                )}
                <button onClick={handleCancel} className="text-xs md:text-sm font-semibold text-[#8a8a8a] border border-white/10 px-5 md:px-6 py-2 md:py-2.5 rounded-full hover:text-white hover:border-white/20 hover:bg-white/5 transition-all">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Results view */}
          {hasResults && (
            <>
              {/* Tabs */}
              <div className="flex items-center justify-between px-3 md:px-5 py-3 border-b border-white/5 bg-[#0f0f0f] shrink-0 gap-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleNewHunt}
                    className="md:hidden text-xs font-semibold text-[#C6FB50] bg-[#C6FB50]/10 px-3 py-1.5 rounded-full hover:bg-[#C6FB50]/20 transition-colors shrink-0"
                  >
                    ←
                  </button>
                  <div className="flex gap-1">
                    {tabs.map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className={`px-3 md:px-4 py-2 text-xs md:text-sm font-medium rounded-lg transition-colors ${
                          activeTab === tab.key
                            ? "bg-[#C6FB50]/10 text-[#C6FB50]"
                            : "text-[#8a8a8a] hover:text-white hover:bg-white/5"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#555] shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C6FB50]" />
                  <span className="hidden sm:inline">{results.length} prospects</span>
                  <span className="sm:hidden">{results.length}</span>
                </div>
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-auto">
                {activeTab === "table" && (
                  <div className="p-3 md:p-5">
                    <StatsSummary results={results} />
                    <ResultsTable results={results} searchLocation={lastSearch?.center} searchTerms={lastSearch?.searchTerms} />
                  </div>
                )}
                {activeTab === "map" && (
                  <div className="p-3 md:p-5 space-y-4">
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                      <div className="xl:col-span-2">
                        <MapView results={results} centerLat={centerCoords?.lat} centerLng={centerCoords?.lng} />
                      </div>
                      <div>
                        <DirectionsPanel results={results} centerLat={centerCoords?.lat} centerLng={centerCoords?.lng} />
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === "dashboard" && (
                  <div className="p-3 md:p-5">
                    <StatsSummary results={results} />
                    <Dashboard results={results} />
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </>
  );
}
