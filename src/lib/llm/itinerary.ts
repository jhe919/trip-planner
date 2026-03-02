import { z } from "zod";
import type { TripSpec } from "../spec";

const LinkedPlaceSchema = z.object({
  name: z.string().min(1),
  mapsUrl: z.string().url(),
});

const EnhancedBlockSchema = z.object({
  attraction: LinkedPlaceSchema,
  food: LinkedPlaceSchema,
  shopping: LinkedPlaceSchema,
});

export const EnhancedItinerarySchema = z.object({
  days: z.array(
    z.object({
      day: z.number().int().positive(),
      city: z.string().min(1),
      blocks: z.object({
        morning: EnhancedBlockSchema,
        afternoon: EnhancedBlockSchema,
        evening: EnhancedBlockSchema,
      }),
    })
  ),
});

export type EnhancedItinerary = z.infer<typeof EnhancedItinerarySchema>;

type ItineraryDay = {
  day: number;
  city: string;
  blocks: Array<{ label: "morning" | "afternoon" | "evening"; activity: string }>;
};

type PlaceResult = {
  name: string;
  address: string;
  rating: number | null;
  ratingCount: number | null;
  website: string | null;
  mapsUrl: string | null;
  types: string[];
};

export const buildItineraryEnhancePrompt = (
  spec: TripSpec,
  itinerary: ItineraryDay[],
  placesByCity: Record<string, PlaceResult[]>
) => {
  const daySummaries = itinerary.map((day) => ({
    day: day.day,
    city: day.city,
  }));

  const places = Object.fromEntries(
    Object.entries(placesByCity).map(([city, items]) => [
      city,
      items.slice(0, 8).map((place) => ({
        name: place.name,
        address: place.address,
        rating: place.rating,
        mapsUrl: place.mapsUrl,
        types: place.types,
      })),
    ])
  );

  return [
    "You are a travel planner generating specific day-by-day activities.",
    "Use ONLY the provided cities and places.",
    "Do not change the number of days or the city assigned to each day.",
    "For each day, provide morning, afternoon, evening blocks.",
    "Each block must include exactly three place picks: attraction, food, and shopping.",
    "Each place pick must include the exact name and the Google Maps URL from the provided data.",
    "Prefer higher-rated, iconic, and geographically sensible places.",
    "Return JSON only with the exact schema:",
    '{ "days": [{ "day": 1, "city": "Tokyo", "blocks": { "morning": { "attraction": { "name": "...", "mapsUrl": "..." }, "food": { "name": "...", "mapsUrl": "..." }, "shopping": { "name": "...", "mapsUrl": "..." } }, "afternoon": { ... }, "evening": { ... } } }] }',
    `Trip name: ${spec.tripName}. Pace: ${spec.preferences.pace}.`,
    `Days: ${JSON.stringify(daySummaries)}.`,
    `Places by city: ${JSON.stringify(places)}.`,
  ].join("\n");
};

export const mergeEnhancedActivities = (
  baseItinerary: ItineraryDay[],
  enhanced: EnhancedItinerary
) => {
  const map = new Map<number, (typeof enhanced.days)[number]>();
  enhanced.days.forEach((day) => map.set(day.day, day));

  return baseItinerary.map((day) => {
    const enhancedDay = map.get(day.day);
    if (!enhancedDay) return day;

    if (enhancedDay.city.toLowerCase() !== day.city.toLowerCase()) {
      return day;
    }

    const toBlock = (
      label: "morning" | "afternoon" | "evening",
      block: (typeof enhancedDay.blocks)[keyof typeof enhancedDay.blocks]
    ) => ({
      label,
      activity: `Attraction: ${block.attraction.name}; Food: ${block.food.name}; Shopping: ${block.shopping.name}`,
      details: {
        attraction: block.attraction,
        food: block.food,
        shopping: block.shopping,
      },
    });

    return {
      ...day,
      blocks: [
        toBlock("morning", enhancedDay.blocks.morning),
        toBlock("afternoon", enhancedDay.blocks.afternoon),
        toBlock("evening", enhancedDay.blocks.evening),
      ],
    } as ItineraryDay;
  });
};
