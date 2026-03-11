# ProspectHunt

A lead generation tool that finds businesses without websites using the Google Places API. Built for sales teams, agencies, and freelancers who need to identify prospects that could benefit from web development, marketing, or digital services.

## Features

- **Smart Business Discovery** — Search by location and business categories (e.g. "bakery", "restaurant") within a configurable radius (500m–50km)
- **Lead Scoring** — Automatic 0–100 scoring based on reviews, rating, phone availability, hours, and distance. Leads are categorized as Hot, Warm, Cool, or Cold
- **CRM-Lite** — Track lead status (New → Contacted → Interested → Closed), add notes and tags per business, with bulk status actions
- **Reviews Panel** — Click any rating to view Google reviews inline with infinite scroll
- **Multi-Location Search** — Search across multiple locations in a single run
- **Competitor View** — Optionally include businesses that already have websites
- **Route Optimization** — Nearest-neighbor TSP algorithm optimizes visit order and generates chunked Google Maps directions
- **Interactive Map** — Leaflet-powered map view with clustered markers and popup details
- **Analytics Dashboard** — Bar charts for lead score distribution, business types, ratings, and distance breakdown
- **Export** — Excel (.xlsx) and PDF reports with configurable columns. Filenames reflect your search context
- **Search History** — Auto-saved search history with re-run and saved searches
- **Persistence** — All lead metadata, results, and history stored in localStorage

## Tech Stack

- **Framework:** Next.js 16 (App Router) with TypeScript
- **Styling:** Tailwind CSS v4
- **API:** Google Places API (Geocoding, Nearby Search, Place Details, Autocomplete)
- **Streaming:** Server-Sent Events (SSE) for real-time scraping progress
- **Map:** Leaflet + React Leaflet
- **Export:** SheetJS (xlsx), jsPDF + jspdf-autotable

## Getting Started

### Prerequisites

- Node.js 18+
- A [Google Places API key](https://developers.google.com/maps/documentation/places/web-service/get-api-key) with these APIs enabled:
  - Places API
  - Geocoding API

### Setup

```bash
git clone https://github.com/deadlydiamond/ProspectHunt.git
cd ProspectHunt
npm install
```

Create a `.env.local` file:

```
GOOGLE_PLACES_API_KEY=your_api_key_here
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Deploy

The app is ready for Vercel deployment:

```bash
vercel
```

Add `GOOGLE_PLACES_API_KEY` as an environment variable in your Vercel project settings.

## Project Structure

```
app/
  page.tsx              # Main page — sidebar + content layout
  api/
    scrape/route.ts     # SSE endpoint for business discovery
    autocomplete/route.ts # Location autocomplete proxy
    reviews/route.ts    # Google Places reviews fetcher
components/
  search-form.tsx       # Location search with autocomplete
  results-table.tsx     # Lead table with scoring, CRM, reviews
  map-view.tsx          # Leaflet interactive map
  dashboard.tsx         # Analytics bar charts
  directions-panel.tsx  # Route optimizer + Google Maps links
  stats-summary.tsx     # Key metrics bar
  search-history.tsx    # History + saved searches
  nav.tsx               # Top navigation
lib/
  google-places.ts      # Google API wrappers
  geo-utils.ts          # Haversine distance, Maps links, routing
  lead-scoring.ts       # Scoring algorithm
  route-optimizer.ts    # Nearest-neighbor TSP
  storage.ts            # localStorage persistence
  excel-export.ts       # XLSX export
  pdf-export.ts         # PDF report generation
  types.ts              # TypeScript interfaces
```

## How It Works

1. Enter a location and business categories
2. The app geocodes the location, then searches Google Places within your radius
3. Results stream in real-time via SSE as each business is processed
4. Businesses without websites are flagged as prospects and scored
5. Review, filter, tag, and export your leads

## License

MIT
