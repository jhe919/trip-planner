# TripCraft

TripCraft is a constraint-based travel planner that generates a deterministic itinerary, budget summary, packing list, flight options, and popular places based on a validated TripSpec. It blends spec-driven core logic with optional AI narration and activity enhancement that uses real Google Places data.

## Features
- Deterministic itinerary builder with day/city constraints
- Budget math with per-day and total estimates
- Capsule-style packing list based on season, weather, luggage, and laundry
- Popular places per city via Google Places Text Search
- Airport autocomplete + round-trip flight offers via Amadeus
- Optional LLM narration and itinerary enhancement (Gemini)
- Saved trips with Prisma + SQLite

## Tech Stack
- Next.js (App Router) + React + TypeScript
- Tailwind CSS
- Zod (runtime validation)
- Vitest (tests)
- Prisma + SQLite (persistence)
- Google Places API (popular places)
- Amadeus Self-Service API (airports + flights)
- Gemini API (optional LLM)

## Architecture
- `src/lib/spec.ts` — Zod schemas (TripSpec, CityStay)
- `src/lib/planner.ts` — deterministic itinerary + budget math
- `src/lib/packing.ts` — deterministic packing list generator
- `src/lib/validators.ts` — validation helpers
- `src/app/api/plan/route.ts` — planning API
- `src/app/api/places/route.ts` — Google Places integration
- `src/app/api/airports/route.ts` — Amadeus airport search
- `src/app/api/flights/route.ts` — Amadeus flight offers
- `src/app/api/itinerary/route.ts` — LLM enhancement with Places
- `src/app/api/narrate/route.ts` — LLM narration

## Getting Started

### 1) Install dependencies
```bash
npm install
```

### 2) Environment variables
Create a `.env` file in the project root (do not commit it):
```env
# App
DATABASE_URL="file:./dev.db"

# Google Places
GOOGLE_PLACES_API_KEY=your_key

# Amadeus
AMADEUS_API_KEY=your_key
AMADEUS_API_SECRET=your_secret
AMADEUS_BASE_URL=https://test.api.amadeus.com

# Gemini (optional)
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-2.5-flash
```

### 3) Prisma setup
```bash
npx prisma migrate dev --name init
```

### 4) Run the app
```bash
npm run dev
```
Open http://localhost:3000

## Tests
```bash
npm test
```

## Notes and Limitations
- Amadeus **test** environment has limited airport/flight data. For full coverage, request production access and set `AMADEUS_BASE_URL=https://api.amadeus.com`.
- LLM enhancement uses Google Places results only and falls back to deterministic output if validation fails.
- The LLM is optional; the core planner remains deterministic and spec-driven.

## Scripts
- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run start` — start production server
- `npm test` — run tests

## Deployment
Vercel-ready (no secrets required for MVP features). Add the API keys as environment variables in your deployment settings.
