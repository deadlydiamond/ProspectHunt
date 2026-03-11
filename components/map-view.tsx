"use client";

import { useEffect, useState } from "react";
import type { PlaceResult } from "@/lib/types";
import dynamic from "next/dynamic";

const MapContainer = dynamic(() => import("react-leaflet").then((m) => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((m) => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((m) => m.Marker), { ssr: false });
const Popup = dynamic(() => import("react-leaflet").then((m) => m.Popup), { ssr: false });
const Polyline = dynamic(() => import("react-leaflet").then((m) => m.Polyline), { ssr: false });

interface MapViewProps {
  results: PlaceResult[];
  centerLat?: number;
  centerLng?: number;
}

export function MapView({ results, centerLat, centerLng }: MapViewProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => { setIsMounted(true); }, []);

  if (!isMounted || results.length === 0) {
    return (
      <div className="bg-[#141414] rounded-3xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#C6FB50]/30" />
          <span className="text-sm font-semibold text-white">Map</span>
        </div>
        <div className="h-[450px] flex items-center justify-center text-[#555] text-sm">
          Run a search to see prospects on the map
        </div>
      </div>
    );
  }

  const mapCenter: [number, number] =
    centerLat && centerLng ? [centerLat, centerLng] : [results[0].lat, results[0].lng];

  const routeCoords: [number, number][] = results.map((p) => [p.lat, p.lng]);

  return (
    <div className="bg-[#141414] rounded-3xl border border-white/5 overflow-hidden">
      <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#C6FB50]" />
          <span className="text-sm font-semibold text-white">Map</span>
        </div>
        <span className="text-xs font-medium text-[#C6FB50] bg-[#C6FB50]/10 px-3 py-1 rounded-full">
          {results.length} pins
        </span>
      </div>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <div className="h-[450px]">
        <MapContainer center={mapCenter} zoom={13} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          {results.map((p, i) => (
            <Marker key={p.placeId} position={[p.lat, p.lng]}>
              <Popup>
                <div style={{ fontFamily: "system-ui", fontSize: "13px" }}>
                  <strong>{i + 1}. {p.name}</strong><br />
                  <span style={{ color: "#666" }}>{p.address}</span><br />
                  <span style={{ color: "#666" }}>{p.distanceKm} km away</span><br />
                  {p.phone !== "N/A" && <><span style={{ color: "#666" }}>{p.phone}</span><br /></>}
                  {p.rating && <><span style={{ color: "#888" }}>★ {p.rating} ({p.totalReviews})</span><br /></>}
                  <a href={p.mapsLink} target="_blank" rel="noopener noreferrer" style={{ color: "#7ac624" }}>
                    Open in Maps
                  </a>
                </div>
              </Popup>
            </Marker>
          ))}
          {routeCoords.length > 1 && (
            <Polyline positions={routeCoords} color="#C6FB50" weight={2} opacity={0.4} dashArray="6 4" />
          )}
        </MapContainer>
      </div>
    </div>
  );
}
