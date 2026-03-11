"use client";

import { useMemo } from "react";
import type { PlaceResult } from "@/lib/types";
import { scoreLead, scoreLabel } from "@/lib/lead-scoring";

interface DashboardProps {
  results: PlaceResult[];
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-[#8a8a8a] w-24 truncate shrink-0">{label}</span>
      <div className="flex-1 h-4 bg-[#1a1a1a] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-[10px] font-bold text-white w-8 text-right">{value}</span>
    </div>
  );
}

export function Dashboard({ results }: DashboardProps) {
  const data = useMemo(() => {
    // Score distribution
    const scores = results.map(scoreLead);
    const scoreBuckets = { hot: 0, warm: 0, cool: 0, cold: 0 };
    scores.forEach((s) => {
      if (s >= 80) scoreBuckets.hot++;
      else if (s >= 60) scoreBuckets.warm++;
      else if (s >= 40) scoreBuckets.cool++;
      else scoreBuckets.cold++;
    });

    // By business type
    const typeCounts: Record<string, number> = {};
    results.forEach((r) => {
      typeCounts[r.businessType] = (typeCounts[r.businessType] || 0) + 1;
    });
    const types = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const typeMax = types[0]?.[1] || 0;

    // Rating distribution
    const ratingBuckets = { "4.5+": 0, "4.0-4.4": 0, "3.5-3.9": 0, "3.0-3.4": 0, "<3.0": 0, "No rating": 0 };
    results.forEach((r) => {
      if (!r.rating) ratingBuckets["No rating"]++;
      else if (r.rating >= 4.5) ratingBuckets["4.5+"]++;
      else if (r.rating >= 4.0) ratingBuckets["4.0-4.4"]++;
      else if (r.rating >= 3.5) ratingBuckets["3.5-3.9"]++;
      else if (r.rating >= 3.0) ratingBuckets["3.0-3.4"]++;
      else ratingBuckets["<3.0"]++;
    });
    const ratingMax = Math.max(...Object.values(ratingBuckets));

    // Distance distribution
    const distBuckets = { "0-2km": 0, "2-5km": 0, "5-10km": 0, "10-20km": 0, "20km+": 0 };
    results.forEach((r) => {
      if (r.distanceKm <= 2) distBuckets["0-2km"]++;
      else if (r.distanceKm <= 5) distBuckets["2-5km"]++;
      else if (r.distanceKm <= 10) distBuckets["5-10km"]++;
      else if (r.distanceKm <= 20) distBuckets["10-20km"]++;
      else distBuckets["20km+"]++;
    });
    const distMax = Math.max(...Object.values(distBuckets));

    return { scoreBuckets, types, typeMax, ratingBuckets, ratingMax, distBuckets, distMax };
  }, [results]);

  if (results.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Lead Score Distribution */}
      <div className="bg-[#141414] rounded-2xl border border-white/5 p-4 md:p-5">
        <h3 className="text-xs font-semibold text-[#555] uppercase tracking-widest mb-3">Lead Score</h3>
        <div className="space-y-2">
          <Bar label="Hot (80+)" value={data.scoreBuckets.hot} max={results.length} color="#ef4444" />
          <Bar label="Warm (60-79)" value={data.scoreBuckets.warm} max={results.length} color="#f97316" />
          <Bar label="Cool (40-59)" value={data.scoreBuckets.cool} max={results.length} color="#3b82f6" />
          <Bar label="Cold (<40)" value={data.scoreBuckets.cold} max={results.length} color="#6b7280" />
        </div>
      </div>

      {/* Business Types */}
      <div className="bg-[#141414] rounded-2xl border border-white/5 p-4 md:p-5">
        <h3 className="text-xs font-semibold text-[#555] uppercase tracking-widest mb-3">By Category</h3>
        <div className="space-y-2">
          {data.types.map(([type, count]) => (
            <Bar key={type} label={type} value={count} max={data.typeMax} color="#C6FB50" />
          ))}
        </div>
      </div>

      {/* Rating Distribution */}
      <div className="bg-[#141414] rounded-2xl border border-white/5 p-4 md:p-5">
        <h3 className="text-xs font-semibold text-[#555] uppercase tracking-widest mb-3">Rating Distribution</h3>
        <div className="space-y-2">
          {Object.entries(data.ratingBuckets).map(([label, count]) => (
            <Bar key={label} label={label} value={count} max={data.ratingMax} color="#C6FB50" />
          ))}
        </div>
      </div>

      {/* Distance Distribution */}
      <div className="bg-[#141414] rounded-2xl border border-white/5 p-4 md:p-5">
        <h3 className="text-xs font-semibold text-[#555] uppercase tracking-widest mb-3">Distance Distribution</h3>
        <div className="space-y-2">
          {Object.entries(data.distBuckets).map(([label, count]) => (
            <Bar key={label} label={label} value={count} max={data.distMax} color="#C6FB50" />
          ))}
        </div>
      </div>
    </div>
  );
}
