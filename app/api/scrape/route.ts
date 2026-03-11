import { NextRequest } from "next/server";
import {
  geocode,
  nearbySearch,
  placeDetails,
} from "@/lib/google-places";
import { calculateDistance, createGoogleMapsLink } from "@/lib/geo-utils";
import type { PlaceResult, ScrapeProgress } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: NextRequest) {
  const { center, radiusMeters, searchTerms, includeWithWebsite, locations } = await req.json();

  // Support multi-location: either a single center or an array of locations
  const centers: string[] = locations?.length ? locations : [center];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      function send(data: ScrapeProgress) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
        );
      }

      try {
        const allPlaces = new Map<
          string,
          { name: string; vicinity: string; lat: number; lng: number; centerLat: number; centerLng: number }
        >();

        let primaryLat = 0;
        let primaryLng = 0;

        for (let ci = 0; ci < centers.length; ci++) {
          const loc = centers[ci];
          send({ type: "status", message: `Geocoding "${loc}"${centers.length > 1 ? ` (${ci + 1}/${centers.length})` : ""}...` });
          const { lat: centerLat, lng: centerLng } = await geocode(loc);

          if (ci === 0) {
            primaryLat = centerLat;
            primaryLng = centerLng;
          }

          send({
            type: "status",
            message: `Found location: ${centerLat}, ${centerLng}`,
          });

          for (const term of searchTerms) {
            send({ type: "status", message: `Searching for "${term}"${centers.length > 1 ? ` in ${loc}` : ""}...` });
            let pageToken: string | undefined;
            do {
              if (pageToken) await delay(2000);
              const res = await nearbySearch(
                centerLat,
                centerLng,
                term,
                radiusMeters,
                pageToken
              );
              for (const item of res.results) {
                if (!allPlaces.has(item.place_id)) {
                  allPlaces.set(item.place_id, {
                    name: item.name,
                    vicinity: item.vicinity,
                    lat: item.geometry.location.lat,
                    lng: item.geometry.location.lng,
                    centerLat,
                    centerLng,
                  });
                }
              }
              pageToken = res.nextPageToken;
            } while (pageToken);
          }
        }

        const total = allPlaces.size;
        send({
          type: "status",
          message: `Found ${total} unique places. Fetching details...`,
          total,
        });

        const results: PlaceResult[] = [];
        let current = 0;
        let skippedWithWebsite = 0;

        for (const [pid, base] of allPlaces) {
          current++;
          try {
            send({
              type: "status",
              message: `Processing: ${base.name}`,
              current,
              total,
            });
            const det = await placeDetails(pid);

            const hasWeb = !!det.website;

            if (hasWeb && !includeWithWebsite) {
              skippedWithWebsite++;
              await delay(300);
              continue;
            }

            const address = det.formatted_address || base.vicinity;
            const distanceKm = calculateDistance(
              base.centerLat,
              base.centerLng,
              base.lat,
              base.lng
            );

            const types = (det.types || []).filter(
              (t: string) =>
                !["point_of_interest", "establishment", "food", "store"].includes(t)
            );

            let hoursText = "";
            if (det.opening_hours?.weekday_text) {
              hoursText = det.opening_hours.weekday_text.join("; ");
            }

            const place: PlaceResult = {
              name: base.name,
              address,
              mapsLink: createGoogleMapsLink(address, base.lat, base.lng),
              distanceKm,
              lat: base.lat,
              lng: base.lng,
              phone: det.formatted_phone_number || "N/A",
              rating: det.rating ?? null,
              totalReviews: det.user_ratings_total || 0,
              businessType: types.slice(0, 3).join(", ") || "N/A",
              openingHours: hoursText,
              placeId: pid,
              hasWebsite: hasWeb,
              contacted: false,
              notes: "",
            };

            results.push(place);
            send({ type: "result", place, current, total });
            await delay(300);
          } catch (e: any) {
            send({
              type: "status",
              message: `Error processing ${base.name}: ${e.message}`,
              current,
              total,
            });
          }
        }

        results.sort((a, b) => a.distanceKm - b.distanceKm);
        send({
          type: "complete",
          results,
          skippedWithWebsite,
          message: `Done! ${results.length} places found (${skippedWithWebsite} skipped with websites)`,
        });
      } catch (e: any) {
        send({ type: "error", message: e.message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
