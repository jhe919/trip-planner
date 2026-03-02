import { z } from "zod";
import { TripSpecSchema } from "@/lib/spec";
import { getLlmProvider } from "@/lib/llm";
import {
  buildItineraryEnhancePrompt,
  EnhancedItinerarySchema,
  mergeEnhancedActivities,
} from "@/lib/llm/itinerary";

const ItineraryDaySchema = z.object({
  day: z.number(),
  city: z.string(),
  blocks: z.array(
    z.object({
      label: z.enum(["morning", "afternoon", "evening"]),
      activity: z.string(),
      details: z
        .object({
          attraction: z.object({ name: z.string(), mapsUrl: z.string().url() }),
          food: z.object({ name: z.string(), mapsUrl: z.string().url() }),
          shopping: z.object({ name: z.string(), mapsUrl: z.string().url() }),
        })
        .optional(),
    })
  ),
});

const PlaceSchema = z.object({
  name: z.string(),
  address: z.string(),
  rating: z.number().nullable(),
  ratingCount: z.number().nullable(),
  website: z.string().nullable(),
  mapsUrl: z.string().nullable(),
  types: z.array(z.string()),
});

const EnhanceRequestSchema = z.object({
  spec: TripSpecSchema,
  itinerary: z.array(ItineraryDaySchema),
  placesByCity: z.array(
    z.object({
      city: z.string(),
      places: z.array(PlaceSchema),
    })
  ),
});

const extractJson = (text: string) => {
  const match = text.match(/\{[\s\S]*\}/);
  return match ? match[0] : text;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = EnhanceRequestSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const provider = getLlmProvider();
    if (!provider) {
      return Response.json(
        { error: "LLM provider not configured" },
        { status: 501 }
      );
    }

    const { spec, itinerary, placesByCity } = parsed.data;
    const placesRecord = placesByCity.reduce<Record<string, typeof placesByCity[number]["places"]>>(
      (acc, entry) => {
        acc[entry.city] = entry.places;
        return acc;
      },
      {}
    );
    const prompt = buildItineraryEnhancePrompt(spec, itinerary, placesRecord);

    const raw = await provider.generateText(prompt, {
      maxTokens: 800,
      temperature: 0.4,
    });

    const jsonText = extractJson(raw);
    let data: unknown;
    try {
      data = JSON.parse(jsonText);
    } catch {
      return Response.json(
        { error: "LLM response was not valid JSON" },
        { status: 502 }
      );
    }

    const enhanced = EnhancedItinerarySchema.safeParse(data);
    if (!enhanced.success) {
      return Response.json(
        { error: "LLM response failed validation" },
        { status: 502 }
      );
    }

    const merged = mergeEnhancedActivities(itinerary, enhanced.data);

    return Response.json({ itinerary: merged }, { status: 200 });
  } catch {
    return Response.json(
      { error: "Unable to enhance itinerary" },
      { status: 500 }
    );
  }
}
