import { NextRequest, NextResponse } from "next/server";

const AUTOCOMPLETE_URL =
  "https://maps.googleapis.com/maps/api/place/autocomplete/json";

export async function GET(req: NextRequest) {
  const input = req.nextUrl.searchParams.get("input");
  if (!input || input.length < 2) {
    return NextResponse.json({ predictions: [] });
  }

  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "API key not configured" }, { status: 500 });
  }

  const params = new URLSearchParams({
    input,
    key,
  });

  const res = await fetch(`${AUTOCOMPLETE_URL}?${params}`);
  const data = await res.json();

  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    return NextResponse.json({ predictions: [] });
  }

  const predictions = (data.predictions || []).map(
    (p: { description: string; place_id: string }) => ({
      description: p.description,
      placeId: p.place_id,
    })
  );

  return NextResponse.json({ predictions });
}
