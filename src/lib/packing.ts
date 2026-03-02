import type { TripSpec } from "./spec";

export type PackingItem = {
  item: string;
  quantity: number;
  essential?: boolean;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const baseTops = (totalDays: number, laundryAvailable: boolean) => {
  const target = laundryAvailable ? Math.ceil(totalDays / 3) + 1 : Math.ceil(totalDays / 2);
  return clamp(target, 3, 10);
};

const baseBottoms = (totalDays: number, laundryAvailable: boolean) => {
  const target = laundryAvailable ? Math.ceil(totalDays / 5) + 1 : Math.ceil(totalDays / 4);
  return clamp(target, 2, 6);
};

const baseUnderwear = (totalDays: number, laundryAvailable: boolean) => {
  const target = laundryAvailable ? Math.ceil(totalDays / 2) + 1 : totalDays;
  return clamp(target, 5, 14);
};

const baseSocks = (totalDays: number, laundryAvailable: boolean) => {
  const target = laundryAvailable ? Math.ceil(totalDays / 2) + 1 : totalDays;
  return clamp(target, 5, 14);
};

const buildWeatherLayering = (season: TripSpec["logistics"]["season"], weather: TripSpec["logistics"]["weather"]) => {
  const items: PackingItem[] = [];

  if (season === "winter") {
    items.push({ item: "insulated jacket", quantity: 1, essential: true });
    items.push({ item: "thermal base layers", quantity: 2 });
    items.push({ item: "beanie", quantity: 1 });
  }

  if (season === "spring" || season === "fall") {
    items.push({ item: "light jacket", quantity: 1, essential: true });
    items.push({ item: "mid-layer sweater", quantity: 1 });
  }

  if (season === "summer") {
    items.push({ item: "breathable tops", quantity: 1 });
    items.push({ item: "sun hat", quantity: 1 });
  }

  if (weather === "rainy") {
    items.push({ item: "packable rain jacket", quantity: 1, essential: true });
    items.push({ item: "compact umbrella", quantity: 1 });
  }

  if (weather === "mixed") {
    items.push({ item: "light rain shell", quantity: 1 });
  }

  return items;
};

const buildLuggageExtras = (luggage: TripSpec["logistics"]["luggage"]) => {
  if (luggage === "backpack") {
    return [
      { item: "packable day bag", quantity: 1 },
      { item: "compression cubes", quantity: 1 },
    ];
  }

  if (luggage === "checked") {
    return [
      { item: "laundry bag", quantity: 1 },
      { item: "extra shoes", quantity: 1 },
    ];
  }

  return [{ item: "packable day bag", quantity: 1 }];
};

export const buildPackingList = (spec: TripSpec): PackingItem[] => {
  const tops = baseTops(spec.totalDays, spec.logistics.laundryAvailable);
  const bottoms = baseBottoms(spec.totalDays, spec.logistics.laundryAvailable);
  const underwear = baseUnderwear(spec.totalDays, spec.logistics.laundryAvailable);
  const socks = baseSocks(spec.totalDays, spec.logistics.laundryAvailable);

  const items: PackingItem[] = [
    { item: "tops", quantity: tops, essential: true },
    { item: "bottoms", quantity: bottoms, essential: true },
    { item: "underwear", quantity: underwear, essential: true },
    { item: "socks", quantity: socks, essential: true },
    { item: "comfortable walking shoes", quantity: 1, essential: true },
    { item: "toiletries kit", quantity: 1, essential: true },
    { item: "travel documents", quantity: 1, essential: true },
    { item: "phone charger", quantity: 1, essential: true },
  ];

  items.push(...buildWeatherLayering(spec.logistics.season, spec.logistics.weather));
  items.push(...buildLuggageExtras(spec.logistics.luggage));

  return items;
};
