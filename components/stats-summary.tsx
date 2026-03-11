"use client";

import type { PlaceResult } from "@/lib/types";
import { scoreLead, scoreLabel } from "@/lib/lead-scoring";

interface StatsSummaryProps {
  results: PlaceResult[];
}

export function StatsSummary({ results }: StatsSummaryProps) {
  if (results.length === 0) return null;

  const avgRating = results.filter((r) => r.rating).reduce((sum, r) => sum + (r.rating || 0), 0) / (results.filter((r) => r.rating).length || 1);
  const totalReviews = results.reduce((sum, r) => sum + r.totalReviews, 0);
  const withPhone = results.filter((r) => r.phone?.trim()).length;
  const avgDistance = results.reduce((sum, r) => sum + r.distanceKm, 0) / results.length;

  const scores = results.map(scoreLead);
  const hot = scores.filter((s) => s >= 80).length;
  const warm = scores.filter((s) => s >= 60 && s < 80).length;

  // Top categories
  const typeCounts: Record<string, number> = {};
  results.forEach((r) => {
    typeCounts[r.businessType] = (typeCounts[r.businessType] || 0) + 1;
  });
  const topTypes = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const stats = [
    { label: "Avg Rating", value: avgRating.toFixed(1), icon: "★" },
    { label: "Total Reviews", value: totalReviews.toLocaleString(), icon: null },
    { label: "With Phone", value: `${withPhone}/${results.length}`, icon: null },
    { label: "Avg Distance", value: `${avgDistance.toFixed(1)} km`, icon: null },
    { label: "Hot Leads", value: String(hot), color: "#ef4444" },
    { label: "Warm Leads", value: String(warm), color: "#f97316" },
  ];

  return (
    <div className="bg-[#141414] rounded-2xl border border-white/5 p-4 md:p-5 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-[#555] uppercase tracking-widest">Summary</h3>
        {topTypes.length > 0 && (
          <div className="flex items-center gap-1.5">
            {topTypes.map(([type, count]) => (
              <span key={type} className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-[#8a8a8a]">
                {type} ({count})
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <div className="text-lg md:text-xl font-bold" style={{ color: s.color || "#C6FB50" }}>
              {s.icon && <span className="mr-0.5">{s.icon}</span>}
              {s.value}
            </div>
            <div className="text-[10px] text-[#555] mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
