import * as XLSX from "xlsx";
import type { PlaceResult } from "./types";
import { scoreLead, scoreLabel } from "./lead-scoring";
import { getLeadMeta } from "./storage";

const COLUMN_MAP: Record<string, { header: string; value: (p: PlaceResult) => string | number }> = {
  score: { header: "Score", value: (p) => scoreLead(p) },
  status: { header: "Status", value: (p) => {
    const meta = getLeadMeta(p.placeId);
    return meta.status.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase());
  }},
  name: { header: "Name", value: (p) => p.name },
  address: { header: "Address", value: (p) => p.address },
  distanceKm: { header: "Distance (km)", value: (p) => p.distanceKm },
  phone: { header: "Phone", value: (p) => p.phone },
  rating: { header: "Rating", value: (p) => p.rating ?? "N/A" },
  totalReviews: { header: "Reviews", value: (p) => p.totalReviews },
  businessType: { header: "Type", value: (p) => p.businessType },
  openingHours: { header: "Opening Hours", value: (p) => p.openingHours },
  lat: { header: "Latitude", value: (p) => p.lat },
  lng: { header: "Longitude", value: (p) => p.lng },
  placeId: { header: "Place ID", value: (p) => p.placeId },
  mapsLink: { header: "Maps Link", value: (p) => p.mapsLink },
};

export function exportToExcel(
  data: PlaceResult[],
  visibleColumns?: string[],
  filename: string = "results.xlsx"
) {
  const cols = visibleColumns
    ? visibleColumns.filter((k) => COLUMN_MAP[k])
    : Object.keys(COLUMN_MAP);

  const rows = data.map((p) => {
    const row: Record<string, string | number> = {};
    for (const key of cols) {
      const col = COLUMN_MAP[key];
      row[col.header] = col.value(p);
    }
    // Always add tags and notes if they exist
    const meta = getLeadMeta(p.placeId);
    if (meta.tags.length > 0) row["Tags"] = meta.tags.join(", ");
    if (meta.notes) row["Notes"] = meta.notes;
    return row;
  });

  const ws = XLSX.utils.json_to_sheet(rows);

  if (rows.length > 0) {
    const colWidths = Object.keys(rows[0]).map((key) => ({
      wch: Math.min(
        50,
        Math.max(
          key.length,
          ...rows.map((r) => String((r as any)[key] || "").length)
        ) + 2
      ),
    }));
    ws["!cols"] = colWidths;
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Results");
  XLSX.writeFile(wb, filename);
}
