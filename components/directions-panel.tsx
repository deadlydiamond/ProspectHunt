"use client";

import { useMemo, useState } from "react";
import { chunkRouteCoords, buildDirectionsUrl } from "@/lib/geo-utils";
import { optimizeRoute, totalRouteDistance } from "@/lib/route-optimizer";
import type { PlaceResult } from "@/lib/types";

interface DirectionsPanelProps {
  results: PlaceResult[];
  centerLat?: number;
  centerLng?: number;
}

export function DirectionsPanel({ results, centerLat, centerLng }: DirectionsPanelProps) {
  const [optimized, setOptimized] = useState(true);

  const { links, totalDist, savedDist } = useMemo(() => {
    if (!centerLat || !centerLng || results.length === 0) return { links: [], totalDist: 0, savedDist: 0 };

    const origin = { lat: centerLat, lng: centerLng };
    const points = results.map((p) => ({ lat: p.lat, lng: p.lng, placeId: p.placeId }));

    // Calculate unoptimized distance
    const unoptDist = totalRouteDistance(origin, points);

    // Optimize if toggled
    const ordered = optimized ? optimizeRoute(origin, points) : points;
    const optDist = totalRouteDistance(origin, ordered);

    const coords = ordered.map((p) => ({ lat: p.lat, lng: p.lng }));
    const chunks = chunkRouteCoords(coords);
    const routeLinks = chunks.map((chunk, i) => ({
      label: `Route ${i + 1}`,
      stops: chunk.length,
      url: buildDirectionsUrl([centerLat, centerLng], chunk),
    }));

    return {
      links: routeLinks,
      totalDist: optDist,
      savedDist: Math.max(0, unoptDist - optDist),
    };
  }, [results, centerLat, centerLng, optimized]);

  if (links.length === 0) return null;

  return (
    <div className="bg-[#141414] rounded-3xl border border-white/5 overflow-hidden h-full">
      <div className="px-6 py-4 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-[#C6FB50]" />
            <span className="text-sm font-semibold text-white">Directions</span>
          </div>
          <span className="text-xs font-medium text-[#C6FB50] bg-[#C6FB50]/10 px-3 py-1 rounded-full">
            {links.length} route(s)
          </span>
        </div>
        {/* Route optimizer toggle */}
        <div className="flex items-center justify-between mt-3">
          <button
            onClick={() => setOptimized(!optimized)}
            className={`flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1.5 rounded-full border transition-colors ${
              optimized
                ? "text-[#C6FB50] border-[#C6FB50]/30 bg-[#C6FB50]/10"
                : "text-[#555] border-white/5 hover:text-[#8a8a8a]"
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
            Optimize route
          </button>
          <div className="text-right">
            <div className="text-[10px] text-[#8a8a8a]">{totalDist.toFixed(1)} km total</div>
            {optimized && savedDist > 0.5 && (
              <div className="text-[10px] text-[#C6FB50]">Saved {savedDist.toFixed(1)} km</div>
            )}
          </div>
        </div>
      </div>

      <div className="p-6 space-y-3">
        <p className="text-xs text-[#8a8a8a] mb-4">
          {results.length} stops split into {links.length} {optimized ? "optimized " : ""}Google Maps route(s).
        </p>

        <div className="space-y-2">
          {links.map((link, i) => (
            <a
              key={i}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-5 py-4 rounded-2xl bg-[#1a1a1a] border border-white/5 hover:border-[#C6FB50]/20 hover:bg-[#C6FB50]/5 transition-all group"
            >
              <div className="flex items-center gap-4">
                <span className="w-10 h-10 rounded-full bg-[#C6FB50]/10 text-[#C6FB50] text-sm font-bold flex items-center justify-center group-hover:bg-[#C6FB50]/20 transition-colors">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <span className="text-sm font-semibold text-white block group-hover:text-[#C6FB50] transition-colors">
                    {link.label}
                  </span>
                  <span className="text-xs text-[#555]">{link.stops} stops</span>
                </div>
              </div>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-[#555] group-hover:text-[#C6FB50] transition-colors">
                <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          ))}
        </div>

        <p className="text-[11px] text-[#555] pt-3">
          Opens Google Maps with turn-by-turn navigation.
        </p>
      </div>
    </div>
  );
}
