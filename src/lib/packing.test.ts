import { describe, expect, it } from "vitest";
import { buildPackingList } from "./packing";
import type { TripSpec } from "./spec";

const baseSpec: TripSpec = {
  tripName: "Japan Sample",
  totalDays: 10,
  cities: [
    { city: "Tokyo", days: 6 },
    { city: "Osaka", days: 4 },
  ],
  budget: {
    currency: "USD",
    perDay: 150,
  },
  preferences: {
    pace: "normal",
    foodLikes: [],
  },
  logistics: {
    luggage: "carryon",
    laundryAvailable: false,
    season: "spring",
    weather: "mixed",
  },
};

describe("buildPackingList", () => {
  it("returns a deterministic list of essentials", () => {
    const items = buildPackingList(baseSpec);

    expect(items.some((item) => item.item === "tops" && item.quantity > 0)).toBe(true);
    expect(items.some((item) => item.item === "underwear" && item.quantity > 0)).toBe(true);
    expect(items.some((item) => item.item === "travel documents")).toBe(true);
  });

  it("adds rainy-weather items when weather is rainy", () => {
    const rainySpec: TripSpec = {
      ...baseSpec,
      logistics: { ...baseSpec.logistics, weather: "rainy" },
    };

    const items = buildPackingList(rainySpec);

    expect(items.some((item) => item.item === "packable rain jacket")).toBe(true);
    expect(items.some((item) => item.item === "compact umbrella")).toBe(true);
  });

  it("packs fewer tops when laundry is available", () => {
    const laundrySpec: TripSpec = {
      ...baseSpec,
      logistics: { ...baseSpec.logistics, laundryAvailable: true },
    };

    const withLaundry = buildPackingList(laundrySpec);
    const withoutLaundry = buildPackingList(baseSpec);

    const topsWithLaundry = withLaundry.find((item) => item.item === "tops");
    const topsWithoutLaundry = withoutLaundry.find((item) => item.item === "tops");

    expect(topsWithLaundry?.quantity).toBeLessThan(topsWithoutLaundry?.quantity ?? 0);
  });
});
