import { z } from "zod";

/**
 * CityStay = one city and how many days you will stay there.
 * Example: { city: "Tokyo", days: 8 }
 */
export const CityStaySchema = z.object({
  city: z.string().min(1, "City name cannot be empty"),
  days: z.number().int().positive("Days must be a positive integer"),
});

/**
 * TripSpec = the full "contract" of what our planner needs.
 * We validate this at runtime on /api/plan before building an itinerary.
 */
export const TripSpecSchema = z
  .object({
    tripName: z.string().min(1).default("My Trip"),

    totalDays: z.number().int().positive("totalDays must be a positive integer"),

    cities: z
      .array(CityStaySchema)
      .min(1, "You must provide at least one city"),

    budget: z.object({
      currency: z.string().default("USD"),
      total: z.number().positive("Total budget must be > 0").optional(),
      perDay: z.number().positive("Per-day budget must be > 0").optional(),
    }),

    preferences: z.object({
      pace: z.enum(["relaxed", "normal", "packed"]).default("normal"),
      foodLikes: z.array(z.string()).default([]),
    }),

    logistics: z.object({
      luggage: z.enum(["backpack", "carryon", "checked"]).default("carryon"),
      laundryAvailable: z.boolean().default(false),
      season: z.enum(["winter", "spring", "summer", "fall"]).default("spring"),
      weather: z.enum(["dry", "rainy", "mixed"]).default("mixed"),
    }),
  })
  .refine(
    (spec) => !!(spec.budget.total || spec.budget.perDay),
    { message: "Provide either a total budget or a per-day budget." }
  );

/**
 * TripSpec TypeScript type derived from the Zod schema.
 * This keeps runtime validation (Zod) and dev-time typing (TS) in sync.
 */
export type TripSpec = z.infer<typeof TripSpecSchema>;
