const GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json";
const PLACES_NEARBY_URL =
  "https://maps.googleapis.com/maps/api/place/nearbysearch/json";
const PLACE_DETAILS_URL =
  "https://maps.googleapis.com/maps/api/place/details/json";

function getApiKey(): string {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY not set");
  return key;
}

export async function geocode(
  address: string
): Promise<{ lat: number; lng: number }> {
  const res = await fetch(
    `${GEOCODE_URL}?address=${encodeURIComponent(address)}&key=${getApiKey()}`
  );
  const data = await res.json();
  if (data.status !== "OK" || !data.results?.length) {
    throw new Error(
      `Geocoding failed: ${data.status} - ${data.error_message || "Unknown"}`
    );
  }
  const loc = data.results[0].geometry.location;
  return { lat: loc.lat, lng: loc.lng };
}

export async function nearbySearch(
  lat: number,
  lng: number,
  keyword: string,
  radius: number,
  pageToken?: string
): Promise<{ results: any[]; nextPageToken?: string }> {
  const params = new URLSearchParams({
    key: getApiKey(),
    location: `${lat},${lng}`,
    radius: String(radius),
    keyword,
  });
  if (pageToken) params.set("pagetoken", pageToken);

  const res = await fetch(`${PLACES_NEARBY_URL}?${params}`);
  const data = await res.json();
  if (!["OK", "ZERO_RESULTS"].includes(data.status)) {
    throw new Error(
      `Nearby search failed: ${data.status} - ${data.error_message || "Unknown"}`
    );
  }
  return { results: data.results || [], nextPageToken: data.next_page_token };
}

export async function placeDetails(placeId: string): Promise<any> {
  const fields =
    "name,formatted_address,formatted_phone_number,geometry,website,place_id,opening_hours,rating,user_ratings_total,types,business_status,url";
  const params = new URLSearchParams({
    key: getApiKey(),
    place_id: placeId,
    fields,
  });

  const res = await fetch(`${PLACE_DETAILS_URL}?${params}`);
  const data = await res.json();
  if (data.status !== "OK") {
    throw new Error(
      `Place details failed: ${data.status} - ${data.error_message || "Unknown"}`
    );
  }
  return data.result;
}

export async function placeReviews(placeId: string): Promise<any> {
  const fields = "name,rating,user_ratings_total,reviews";
  const params = new URLSearchParams({
    key: getApiKey(),
    place_id: placeId,
    fields,
    reviews_sort: "newest",
  });

  const res = await fetch(`${PLACE_DETAILS_URL}?${params}`);
  const data = await res.json();
  if (data.status !== "OK") {
    throw new Error(
      `Place reviews failed: ${data.status} - ${data.error_message || "Unknown"}`
    );
  }
  return data.result;
}
