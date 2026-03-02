import { describe, expect, it } from "vitest";
import { buildItinerary, computePerDayBudget } from "./planner";
import type { TripSpec } from "./spec";

const baseSpec: TripSpec = {
  tripName: "Japan Sample",
  totalDays: 5,
  cities: [
    { city: "Tokyo", days: 3 },
    { city: "Osaka", days: 1 },
  ],
  budget: {
    currency: "USD",
    total: 1400,
  },
  preferences: {
    pace: "normal",
    foodLikes: ["ramen"],
  },
  logistics: {
    luggage: "carryon",
    laundryAvailable: false,
    season: "spring",
    weather: "mixed",
  },
};

describe("buildItinerary", () => {
  it("returns exactly totalDays", () => {
    const result = buildItinerary(baseSpec);

    expect(result.itinerary).toHaveLength(baseSpec.totalDays);
  });

  it("pads or truncates cities to match totalDays", () => {
    const result = buildItinerary(baseSpec);
    const cities = result.itinerary.map((day) => day.city);

    expect(cities).toEqual(["Tokyo", "Tokyo", "Tokyo", "Osaka", "Tokyo"]);
  });
});

describe("computePerDayBudget", () => {
  it("derives perDay from total when perDay is missing", () => {
    const budget = computePerDayBudget(baseSpec);

    expect(budget.perDay).toBe(280);
    expect(budget.totalEstimated).toBe(1400);
  });
});
