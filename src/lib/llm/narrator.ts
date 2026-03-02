import type { TripSpec } from "../spec";

type PlanResult = {
  itinerary: Array<{ day: number; city: string; blocks: Array<{ label: string; activity: string }> }>;
  budget: { currency: string; perDay: number; totalEstimated: number };
  packingList: Array<{ item: string; quantity: number; essential?: boolean }>;
};

export const buildNarrationPrompt = (spec: TripSpec, plan: PlanResult) => {
  const pace = spec.preferences.pace;
  const topCities = spec.cities.map((city) => city.city).join(", ");
  const budgetLine = `${plan.budget.currency} ${plan.budget.perDay.toFixed(2)} per day, total ${plan.budget.currency} ${plan.budget.totalEstimated.toFixed(2)}`;
  const topPacking = plan.packingList
    .filter((item) => item.essential)
    .slice(0, 5)
    .map((item) => `${item.item} x${item.quantity}`)
    .join(", ");

  return [
    "You are a helpful travel narrator.",
    "Write a short, friendly 5-7 sentence summary of the trip.",
    "Use a confident, practical tone. Do not invent new cities.",
    `Trip name: ${spec.tripName}.`,
    `Cities: ${topCities}.`,
    `Pace: ${pace}.`,
    `Budget: ${budgetLine}.`,
    `Essentials to pack: ${topPacking}.`,
  ].join("\n");
};
