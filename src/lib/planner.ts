import type { TripSpec } from "./spec";

export type DayBlock = {
  label: "morning" | "afternoon" | "evening";
  activity: string;
};

export type ItineraryDay = {
  day: number;
  city: string;
  blocks: DayBlock[];
};

export type BudgetSummary = {
  currency: string;
  perDay: number;
  totalEstimated: number;
};

export type PlanResult = {
  itinerary: ItineraryDay[];
  budget: BudgetSummary;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

const buildDayBlocks = (city: string, pace: TripSpec["preferences"]["pace"]): DayBlock[] => {
  if (pace === "relaxed") {
    return [
      { label: "morning", activity: `Slow start and a local breakfast in ${city}` },
      { label: "afternoon", activity: `One main attraction or museum in ${city}` },
      { label: "evening", activity: `Early dinner and a relaxed walk in ${city}` },
    ];
  }

  if (pace === "packed") {
    return [
      { label: "morning", activity: `Top landmark + neighborhood walk in ${city}` },
      { label: "afternoon", activity: `Second attraction + street food in ${city}` },
      { label: "evening", activity: `Night market or nightlife spot in ${city}` },
    ];
  }

  return [
    { label: "morning", activity: `Coffee + a signature sight in ${city}` },
    { label: "afternoon", activity: `Cultural district and lunch in ${city}` },
    { label: "evening", activity: `Dinner + scenic stroll in ${city}` },
  ];
};

const expandCitiesByDays = (spec: TripSpec): string[] => {
  const expanded: string[] = [];

  for (const stay of spec.cities) {
    for (let i = 0; i < stay.days; i += 1) {
      expanded.push(stay.city);
    }
  }

  if (expanded.length > spec.totalDays) {
    return expanded.slice(0, spec.totalDays);
  }

  if (expanded.length < spec.totalDays) {
    let index = 0;
    while (expanded.length < spec.totalDays) {
      expanded.push(spec.cities[index % spec.cities.length].city);
      index += 1;
    }
  }

  return expanded;
};

export const computePerDayBudget = (spec: TripSpec): BudgetSummary => {
  const perDay =
    spec.budget.perDay ?? (spec.budget.total ? spec.budget.total / spec.totalDays : 0);
  const normalizedPerDay = round2(perDay);

  return {
    currency: spec.budget.currency,
    perDay: normalizedPerDay,
    totalEstimated: round2(normalizedPerDay * spec.totalDays),
  };
};

export const buildItinerary = (spec: TripSpec): PlanResult => {
  const cityPlan = expandCitiesByDays(spec);
  const itinerary = cityPlan.map((city, index) => ({
    day: index + 1,
    city,
    blocks: buildDayBlocks(city, spec.preferences.pace),
  }));

  return {
    itinerary,
    budget: computePerDayBudget(spec),
  };
};
