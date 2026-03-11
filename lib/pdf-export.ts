"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { PlaceResult } from "./types";
import { scoreLead, scoreLabel } from "./lead-scoring";
import { getLeadMeta } from "./storage";

export function exportToPdf(
  data: PlaceResult[],
  searchLocation?: string,
  searchTerms?: string[],
) {
  const doc = new jsPDF({ orientation: "landscape" });
  const now = new Date();

  // Header
  doc.setFontSize(20);
  doc.setTextColor(40);
  doc.text("ProspectHunt Report", 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(120);
  const subtitle = [
    searchLocation && `Location: ${searchLocation}`,
    searchTerms?.length && `Categories: ${searchTerms.join(", ")}`,
    `${data.length} prospects · ${now.toLocaleDateString()}`,
  ].filter(Boolean).join("  |  ");
  doc.text(subtitle, 14, 26);

  // Summary stats
  const scores = data.map(scoreLead);
  const hot = scores.filter((s) => s >= 80).length;
  const warm = scores.filter((s) => s >= 60 && s < 80).length;
  const avgRating = data.filter((r) => r.rating).reduce((s, r) => s + (r.rating || 0), 0) / (data.filter((r) => r.rating).length || 1);
  const withPhone = data.filter((r) => r.phone?.trim() && r.phone !== "N/A").length;

  doc.setFontSize(9);
  doc.setTextColor(80);
  doc.text(`Hot leads: ${hot}  |  Warm leads: ${warm}  |  Avg rating: ${avgRating.toFixed(1)}  |  With phone: ${withPhone}/${data.length}`, 14, 33);

  // Table
  const rows = data.map((p) => {
    const score = scoreLead(p);
    const { label } = scoreLabel(score);
    const meta = getLeadMeta(p.placeId);
    return [
      `${score} (${label})`,
      meta.status.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase()),
      p.name,
      p.address,
      `${p.distanceKm} km`,
      p.phone || "—",
      p.rating ? `${p.rating} (${p.totalReviews})` : "—",
      p.businessType,
      meta.tags.join(", ") || "—",
      meta.notes || "—",
    ];
  });

  autoTable(doc, {
    startY: 38,
    head: [["Score", "Status", "Name", "Address", "Distance", "Phone", "Rating", "Type", "Tags", "Notes"]],
    body: rows,
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [198, 251, 80], textColor: [10, 10, 10], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 22 },
      2: { cellWidth: 35 },
      3: { cellWidth: 45 },
      4: { cellWidth: 18 },
      5: { cellWidth: 25 },
      6: { cellWidth: 20 },
      7: { cellWidth: 25 },
      8: { cellWidth: 25 },
      9: { cellWidth: 35 },
    },
  });

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(180);
    doc.text(`ProspectHunt · Page ${i}/${pageCount} · Generated ${now.toISOString().slice(0, 16)}`, 14, doc.internal.pageSize.height - 8);
  }

  const parts: string[] = [];
  if (searchLocation) parts.push(searchLocation.split(",")[0].trim());
  if (searchTerms?.length) parts.push(searchTerms.slice(0, 2).join("-"));
  const slug = parts.join("_").replace(/[^a-zA-Z0-9_-]/g, "").substring(0, 40) || "report";
  doc.save(`${slug}_${now.toISOString().slice(0, 10)}.pdf`);
}
