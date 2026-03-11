import { NextRequest, NextResponse } from "next/server";

const PLACE_DETAILS_URL =
  "https://maps.googleapis.com/maps/api/place/details/json";

function getApiKey(): string {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY not set");
  return key;
}

async function fetchReviews(placeId: string, sort: string) {
  const params = new URLSearchParams({
    key: getApiKey(),
    place_id: placeId,
    fields: "name,rating,user_ratings_total,reviews",
    reviews_sort: sort,
  });
  const res = await fetch(`${PLACE_DETAILS_URL}?${params}`);
  const data = await res.json();
  if (data.status !== "OK") {
    throw new Error(`Place reviews failed: ${data.status} - ${data.error_message || "Unknown"}`);
  }
  return data.result;
}

function mapReview(r: any) {
  return {
    author: r.author_name,
    authorUrl: r.author_url,
    profilePhoto: r.profile_photo_url,
    rating: r.rating,
    text: r.text,
    time: r.time,
    relativeTime: r.relative_time_description,
    language: r.language,
  };
}

export async function GET(req: NextRequest) {
  const placeId = req.nextUrl.searchParams.get("placeId");
  if (!placeId) {
    return NextResponse.json({ error: "placeId required" }, { status: 400 });
  }

  try {
    // Fetch both sort orders in parallel to get up to ~10 unique reviews
    const [relevant, newest] = await Promise.all([
      fetchReviews(placeId, "most_relevant"),
      fetchReviews(placeId, "newest"),
    ]);

    // Deduplicate by author + time
    const seen = new Set<string>();
    const allReviews: any[] = [];

    for (const r of [...(relevant.reviews || []), ...(newest.reviews || [])]) {
      const key = `${r.author_name}_${r.time}`;
      if (!seen.has(key)) {
        seen.add(key);
        allReviews.push(mapReview(r));
      }
    }

    // Sort by time descending (newest first)
    allReviews.sort((a, b) => b.time - a.time);

    return NextResponse.json({
      name: relevant.name,
      rating: relevant.rating,
      totalReviews: relevant.user_ratings_total,
      reviews: allReviews,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
