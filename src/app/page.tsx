"use client";

import { useEffect, useMemo, useState } from "react";
import SectionCard from "@/components/SectionCard";
import CityRow from "@/components/CityRow";
import ItineraryDayCard from "@/components/ItineraryDayCard";
import PackingChecklist from "@/components/PackingChecklist";

const paceOptions = [
  { value: "relaxed", label: "Relaxed" },
  { value: "normal", label: "Normal" },
  { value: "packed", label: "Packed" },
] as const;

const luggageOptions = [
  { value: "backpack", label: "Backpack" },
  { value: "carryon", label: "Carry-on" },
  { value: "checked", label: "Checked" },
] as const;

const seasonOptions = [
  { value: "winter", label: "Winter" },
  { value: "spring", label: "Spring" },
  { value: "summer", label: "Summer" },
  { value: "fall", label: "Fall" },
] as const;

const weatherOptions = [
  { value: "dry", label: "Dry" },
  { value: "rainy", label: "Rainy" },
  { value: "mixed", label: "Mixed" },
] as const;

type DayBlock = {
  label: "morning" | "afternoon" | "evening";
  activity: string;
  details?: {
    attraction: { name: string; mapsUrl: string };
    food: { name: string; mapsUrl: string };
    shopping: { name: string; mapsUrl: string };
  };
};

type PackingItem = {
  item: string;
  quantity: number;
  essential?: boolean;
};

type PlanResult = {
  itinerary: Array<{ day: number; city: string; blocks: DayBlock[] }>;
  budget: { currency: string; perDay: number; totalEstimated: number };
  packingList: PackingItem[];
};

type ApiErrorDetails = Array<{ path: string; message: string }>;

type CityInput = { city: string; days: string };

type TripPayload = {
  tripName: string;
  totalDays: number;
  cities: Array<{ city: string; days: number }>;
  budget: { currency: string; total?: number; perDay?: number };
  preferences: { pace: "relaxed" | "normal" | "packed"; foodLikes: string[] };
  logistics: {
    luggage: "backpack" | "carryon" | "checked";
    laundryAvailable: boolean;
    season: "winter" | "spring" | "summer" | "fall";
    weather: "dry" | "rainy" | "mixed";
  };
};

type SavedTrip = {
  id: string;
  tripName: string;
  totalDays: number;
  createdAt: string;
};

type AirportOption = {
  id: string;
  name: string;
  iataCode: string;
  city: string;
  country: string;
};

type FlightOffer = {
  id: string;
  price: { total: number; currency: string };
  itineraries: Array<{
    duration: string;
    segments: Array<{
      from: string;
      to: string;
      departAt: string;
      arriveAt: string;
      carrier: string;
      flightNumber: string;
    }>;
  }>;
  stops: number[];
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

const emptyCity: CityInput = { city: "", days: "" };

const sampleTrip = {
  tripName: "Japan Highlights",
  totalDays: "14",
  cities: [
    { city: "Tokyo", days: "8" },
    { city: "Osaka", days: "6" },
  ],
  budgetTotal: "2100",
  budgetPerDay: "",
  currency: "USD",
  pace: "normal",
  foodLikes: "ramen, sushi, coffee",
  luggage: "carryon",
  laundryAvailable: true,
  season: "spring",
  weather: "mixed",
} as const;

export default function Home() {
  const [tripName, setTripName] = useState("");
  const [totalDays, setTotalDays] = useState("");
  const [cities, setCities] = useState<CityInput[]>([{ ...emptyCity }]);
  const [budgetTotal, setBudgetTotal] = useState("");
  const [budgetPerDay, setBudgetPerDay] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [pace, setPace] = useState<"relaxed" | "normal" | "packed">("normal");
  const [foodLikes, setFoodLikes] = useState("");
  const [luggage, setLuggage] = useState<"backpack" | "carryon" | "checked">("carryon");
  const [laundryAvailable, setLaundryAvailable] = useState(false);
  const [season, setSeason] = useState<"winter" | "spring" | "summer" | "fall">("spring");
  const [weather, setWeather] = useState<"dry" | "rainy" | "mixed">("mixed");

  const [result, setResult] = useState<PlanResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [saving, setSaving] = useState(false);
  const [narration, setNarration] = useState<string | null>(null);
  const [narrating, setNarrating] = useState(false);
  const [lastPayload, setLastPayload] = useState<TripPayload | null>(null);
  const [enhancing, setEnhancing] = useState(false);
  const [enhancedItinerary, setEnhancedItinerary] = useState<PlanResult["itinerary"] | null>(null);
  const [enhanceAttempted, setEnhanceAttempted] = useState(false);

  const [originQuery, setOriginQuery] = useState("");
  const [originOptions, setOriginOptions] = useState<AirportOption[]>([]);
  const [originAirport, setOriginAirport] = useState<AirportOption | null>(null);
  const [originError, setOriginError] = useState<string | null>(null);
  const [destinationQuery, setDestinationQuery] = useState("");
  const [destinationOptions, setDestinationOptions] = useState<AirportOption[]>([]);
  const [destinationAirport, setDestinationAirport] = useState<AirportOption | null>(null);
  const [destinationError, setDestinationError] = useState<string | null>(null);
  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [maxPrice, setMaxPrice] = useState("");
  const [nonStopOnly, setNonStopOnly] = useState(false);
  const [flightOffers, setFlightOffers] = useState<FlightOffer[]>([]);
  const [flightsLoading, setFlightsLoading] = useState(false);
  const [flightsError, setFlightsError] = useState<string | null>(null);

  const [placesByCity, setPlacesByCity] = useState<Record<string, PlaceResult[]>>({});
  const [placesLoading, setPlacesLoading] = useState(false);
  const [originTouched, setOriginTouched] = useState(false);
  const [destinationTouched, setDestinationTouched] = useState(false);

  const totalDaysNumber = useMemo(() => Number(totalDays), [totalDays]);
  const flightBudgetCap = useMemo(
    () => (maxPrice ? Number(maxPrice) : null),
    [maxPrice]
  );

  useEffect(() => {
    const loadTrips = async () => {
      try {
        const response = await fetch("/api/trips");
        if (!response.ok) return;
        const data = await response.json();
        setSavedTrips(data.trips ?? []);
      } catch {
        // ignore
      }
    };

    loadTrips();
  }, []);

  useEffect(() => {
    if (destinationTouched) return;
    if (!destinationQuery && cities[0]?.city) {
      setDestinationQuery(cities[0].city);
    }
  }, [cities, destinationQuery, destinationTouched]);

  useEffect(() => {
    const handler = setTimeout(async () => {
      if (originQuery.trim().length < 2) {
        setOriginOptions([]);
        return;
      }
      try {
        const response = await fetch(`/api/airports?keyword=${encodeURIComponent(originQuery)}`);
        const data = await response.json();
        if (!response.ok) {
          setOriginOptions([]);
          setOriginError(data.error ?? "Unable to fetch airports.");
          return;
        }
        setOriginError(null);
        setOriginOptions(data.results ?? []);
      } catch {
        setOriginOptions([]);
        setOriginError("Unable to fetch airports.");
      }
    }, 300);

    return () => clearTimeout(handler);
  }, [originQuery]);

  useEffect(() => {
    const handler = setTimeout(async () => {
      if (destinationQuery.trim().length < 2) {
        setDestinationOptions([]);
        return;
      }
      try {
        const response = await fetch(`/api/airports?keyword=${encodeURIComponent(destinationQuery)}`);
        const data = await response.json();
        if (!response.ok) {
          setDestinationOptions([]);
          setDestinationError(data.error ?? "Unable to fetch airports.");
          return;
        }
        setDestinationError(null);
        setDestinationOptions(data.results ?? []);
      } catch {
        setDestinationOptions([]);
        setDestinationError("Unable to fetch airports.");
      }
    }, 300);

    return () => clearTimeout(handler);
  }, [destinationQuery]);

  const handleCityChange = (index: number, next: CityInput) => {
    setCities((prev) => prev.map((city, idx) => (idx === index ? next : city)));
  };

  const handleAddCity = () => {
    setCities((prev) => [...prev, { ...emptyCity }]);
  };

  const handleRemoveCity = (index: number) => {
    setCities((prev) => prev.filter((_, idx) => idx !== index));
  };

  const applySample = () => {
    setTripName(sampleTrip.tripName);
    setTotalDays(sampleTrip.totalDays);
    setCities(sampleTrip.cities.map((city) => ({ ...city })));
    setBudgetTotal(sampleTrip.budgetTotal);
    setBudgetPerDay(sampleTrip.budgetPerDay);
    setCurrency(sampleTrip.currency);
    setPace(sampleTrip.pace);
    setFoodLikes(sampleTrip.foodLikes);
    setLuggage(sampleTrip.luggage);
    setLaundryAvailable(sampleTrip.laundryAvailable);
    setSeason(sampleTrip.season);
    setWeather(sampleTrip.weather);
    setResult(null);
    setApiError(null);
    setFieldErrors({});
    setNarration(null);
    setPlacesByCity({});
    setFlightOffers([]);
    setEnhancedItinerary(null);
    setEnhanceAttempted(false);
  };

  const applySpecToForm = (spec: TripPayload) => {
    setTripName(spec.tripName ?? "");
    setTotalDays(String(spec.totalDays ?? ""));
    setCities(spec.cities.map((city) => ({ city: city.city, days: String(city.days) })));
    setBudgetTotal(spec.budget.total ? String(spec.budget.total) : "");
    setBudgetPerDay(spec.budget.perDay ? String(spec.budget.perDay) : "");
    setCurrency(spec.budget.currency ?? "USD");
    setPace(spec.preferences.pace ?? "normal");
    setFoodLikes(spec.preferences.foodLikes.join(", "));
    setLuggage(spec.logistics.luggage ?? "carryon");
    setLaundryAvailable(spec.logistics.laundryAvailable ?? false);
    setSeason(spec.logistics.season ?? "spring");
    setWeather(spec.logistics.weather ?? "mixed");
  };

  const mapApiErrors = (details?: ApiErrorDetails) => {
    if (!details) return {};
    return details.reduce<Record<string, string>>((acc, issue) => {
      const key = issue.path || "budget";
      acc[key] = issue.message;
      return acc;
    }, {});
  };

  const buildPayload = (): TripPayload => {
    return {
      tripName: tripName.trim() || "My Trip",
      totalDays: Number(totalDays),
      cities: cities.map((city) => ({
        city: city.city.trim(),
        days: Number(city.days),
      })),
      budget: {
        currency,
        total: budgetTotal ? Number(budgetTotal) : undefined,
        perDay: budgetPerDay ? Number(budgetPerDay) : undefined,
      },
      preferences: {
        pace,
        foodLikes: foodLikes
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      },
      logistics: {
        luggage,
        laundryAvailable,
        season,
        weather,
      },
    };
  };

  const fetchFlights = async () => {
    if (!originAirport || !destinationAirport || !departureDate || !returnDate) {
      return;
    }

    setFlightsLoading(true);
    setFlightsError(null);
    setFlightOffers([]);

    try {
      const response = await fetch("/api/flights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: originAirport.iataCode,
          destination: destinationAirport.iataCode,
          departureDate,
          returnDate,
          adults: Number(passengers) || 1,
          nonStop: nonStopOnly,
          currency,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setFlightsError(data.error ?? "Unable to fetch flights.");
        setFlightsLoading(false);
        return;
      }

      setFlightOffers(data.offers ?? []);
    } catch {
      setFlightsError("Unable to fetch flights.");
    } finally {
      setFlightsLoading(false);
    }
  };

  const fetchPlaces = async (payload: TripPayload) => {
    setPlacesLoading(true);
    try {
      const response = await fetch("/api/places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cities: payload.cities.map((city) => city.city),
          preferences: payload.preferences,
          pace: payload.preferences.pace,
          weather: payload.logistics.weather,
          season: payload.logistics.season,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setPlacesByCity({});
        setPlacesLoading(false);
        return;
      }

      const mapping: Record<string, PlaceResult[]> = {};
      (data.results ?? []).forEach((entry: { city: string; places: PlaceResult[] }) => {
        mapping[entry.city] = entry.places;
      });
      setPlacesByCity(mapping);
    } catch {
      setPlacesByCity({});
    } finally {
      setPlacesLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setApiError(null);
    setFieldErrors({});
    setResult(null);
    setNarration(null);
    setPlacesByCity({});
    setFlightOffers([]);
    setEnhancedItinerary(null);
    setEnhanceAttempted(false);

    const payload = buildPayload();
    setLastPayload(payload);

    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setApiError(data.error ?? "Something went wrong.");
        setFieldErrors(mapApiErrors(data.details));
        setSubmitting(false);
        return;
      }

      setResult(data as PlanResult);
      fetchPlaces(payload);
      fetchFlights();
    } catch {
      setApiError("Unable to reach the planner. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnhanceItinerary = async () => {
    if (!result || !lastPayload) return;
    if (Object.keys(placesByCity).length === 0) return;

    setEnhancing(true);
    setEnhanceAttempted(true);
    setApiError(null);

    try {
      const response = await fetch("/api/itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spec: lastPayload,
          itinerary: result.itinerary,
          placesByCity: Object.entries(placesByCity).map(([city, places]) => ({
            city,
            places,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(
          data.error
            ? `Enhance failed: ${data.error}`
            : "Unable to enhance itinerary."
        );
        if (data.details) {
          // Surface validation errors for debugging
          // eslint-disable-next-line no-console
          console.error("Itinerary enhance validation errors:", data.details);
        }
        setEnhancing(false);
        return;
      }

      setEnhancedItinerary(data.itinerary ?? null);
    } catch {
      setApiError("Unable to enhance itinerary.");
    } finally {
      setEnhancing(false);
    }
  };

  useEffect(() => {
    if (!result || !lastPayload) return;
    if (Object.keys(placesByCity).length === 0) return;
    if (enhancedItinerary) return;
    if (enhancing) return;
    if (enhanceAttempted) return;

    handleEnhanceItinerary();
  }, [placesByCity, result, lastPayload, enhancedItinerary, enhancing, enhanceAttempted]);

  const handleSave = async () => {
    setSaving(true);
    setApiError(null);

    const payload = buildPayload();

    try {
      const response = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(data.error ?? "Unable to save trip.");
        setSaving(false);
        return;
      }

      const listResponse = await fetch("/api/trips");
      if (listResponse.ok) {
        const listData = await listResponse.json();
        setSavedTrips(listData.trips ?? []);
      }
    } catch {
      setApiError("Unable to save trip.");
    } finally {
      setSaving(false);
    }
  };

  const handleLoadTrip = async (id: string) => {
    try {
      const response = await fetch(`/api/trips/${id}`);
      if (!response.ok) return;
      const data = await response.json();
      const spec = data.trip?.spec as TripPayload | undefined;
      const plan = data.trip?.plan as PlanResult | undefined;

      if (spec) {
        applySpecToForm(spec);
        setLastPayload(spec);
        fetchPlaces(spec);
      }
      if (plan) {
        setResult(plan);
        setNarration(null);
      }
    } catch {
      // ignore
    }
  };

  const handleNarrate = async () => {
    if (!result || !lastPayload) return;
    setNarrating(true);
    setApiError(null);

    try {
      const response = await fetch("/api/narrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spec: lastPayload,
          plan: result,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(data.error ?? "Unable to generate narration.");
        setNarrating(false);
        return;
      }

      setNarration(data.narration ?? "");
    } catch {
      setApiError("Unable to generate narration.");
    } finally {
      setNarrating(false);
    }
  };

  const renderAirportOptions = (
    options: AirportOption[],
    onSelect: (option: AirportOption) => void,
    query: string
  ) => {
    const trimmed = query.trim();
    const manualCode =
      options.length === 0 && /^[A-Za-z]{3}$/.test(trimmed)
        ? trimmed.toUpperCase()
        : null;

    if (options.length === 0 && !manualCode) return null;

    return (
      <div className="mt-2 max-h-48 overflow-auto rounded-xl border border-zinc-200 bg-white">
        {manualCode ? (
          <button
            key={`manual-${manualCode}`}
            type="button"
            className="flex w-full items-start justify-between gap-3 px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
            onClick={() =>
              onSelect({
                id: `manual-${manualCode}`,
                name: `Manual IATA code`,
                iataCode: manualCode,
                city: "",
                country: "",
              })
            }
          >
            <span>
              <span className="font-semibold text-zinc-900">{manualCode}</span> · Use this IATA code
              <div className="text-xs text-zinc-500">Manual entry (no lookup)</div>
            </span>
          </button>
        ) : null}
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="flex w-full items-start justify-between gap-3 px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
            onClick={() => onSelect(option)}
          >
            <span>
              <span className="font-semibold text-zinc-900">{option.iataCode}</span> · {option.name}
              <div className="text-xs text-zinc-500">
                {option.city} {option.country ? `(${option.country})` : ""}
              </div>
            </span>
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#f5f5f4,_#fefefe)] px-4 py-12 text-zinc-900">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <header className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                TripCraft
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
                Constraint-based travel planner
              </h1>
            </div>
            <button
              type="button"
              onClick={applySample}
              className="rounded-full border border-zinc-200 bg-white px-5 py-2 text-sm font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-900"
            >
              Sample Trip
            </button>
          </div>
          <p className="max-w-2xl text-lg text-zinc-600">
            Build a deterministic itinerary, budget summary, and a lean packing plan. Start with
            your constraints and let the planner do the math.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <SectionCard
              title="Trip Basics"
              description="Name the trip, how long it lasts, and the cities you will visit."
            >
              <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                Trip name
                <input
                  className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  placeholder="Japan Highlights"
                  value={tripName}
                  onChange={(event) => setTripName(event.target.value)}
                />
              </label>

              <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                Total days
                <input
                  className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  placeholder="14"
                  inputMode="numeric"
                  value={totalDays}
                  onChange={(event) => setTotalDays(event.target.value)}
                />
                {fieldErrors["totalDays"] ? (
                  <span className="text-xs text-red-600">{fieldErrors["totalDays"]}</span>
                ) : null}
              </label>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-zinc-700">Cities</p>
                  <button
                    type="button"
                    onClick={handleAddCity}
                    className="text-sm font-semibold text-zinc-800 hover:text-zinc-950"
                  >
                    + Add city
                  </button>
                </div>

                {cities.map((city, index) => (
                  <CityRow
                    key={`city-${index}`}
                    index={index}
                    city={city.city}
                    days={city.days}
                    onChange={handleCityChange}
                    onRemove={handleRemoveCity}
                    canRemove={cities.length > 1}
                    errorCity={fieldErrors[`cities.${index}.city`]}
                    errorDays={fieldErrors[`cities.${index}.days`]}
                  />
                ))}
              </div>
            </SectionCard>

            <SectionCard
              title="Budget"
              description="Provide a total budget or a per-day budget. We'll derive the other."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Currency
                  <input
                    className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value.toUpperCase())}
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Total budget
                  <input
                    className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    placeholder="2100"
                    inputMode="numeric"
                    value={budgetTotal}
                    onChange={(event) => setBudgetTotal(event.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Per-day budget
                  <input
                    className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    placeholder="150"
                    inputMode="numeric"
                    value={budgetPerDay}
                    onChange={(event) => setBudgetPerDay(event.target.value)}
                  />
                </label>
              </div>
              {fieldErrors["budget"] ? (
                <span className="text-xs text-red-600">{fieldErrors["budget"]}</span>
              ) : null}
            </SectionCard>

            <SectionCard
              title="Preferences"
              description="Set your pace and any food preferences."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Pace
                  <select
                    className="h-11 rounded-lg border border-zinc-200 bg-white px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    value={pace}
                    onChange={(event) => setPace(event.target.value as typeof pace)}
                  >
                    {paceOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Food likes (comma separated)
                  <input
                    className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    placeholder="ramen, sushi"
                    value={foodLikes}
                    onChange={(event) => setFoodLikes(event.target.value)}
                  />
                </label>
              </div>
            </SectionCard>

            <SectionCard
              title="Logistics"
              description="Choose luggage, laundry, and expected season/weather."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Luggage type
                  <select
                    className="h-11 rounded-lg border border-zinc-200 bg-white px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    value={luggage}
                    onChange={(event) =>
                      setLuggage(event.target.value as typeof luggage)
                    }
                  >
                    {luggageOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Season
                  <select
                    className="h-11 rounded-lg border border-zinc-200 bg-white px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    value={season}
                    onChange={(event) => setSeason(event.target.value as typeof season)}
                  >
                    {seasonOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-3 text-sm font-medium text-zinc-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-zinc-300 text-zinc-900"
                    checked={laundryAvailable}
                    onChange={(event) => setLaundryAvailable(event.target.checked)}
                  />
                  Laundry available
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Weather
                  <select
                    className="h-11 rounded-lg border border-zinc-200 bg-white px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    value={weather}
                    onChange={(event) => setWeather(event.target.value as typeof weather)}
                  >
                    {weatherOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </SectionCard>

            <SectionCard
              title="Flights"
              description="Search round-trip flights after you generate the plan."
            >
              <div className="space-y-4">
                <div>
                  <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Origin city or airport
                    <input
                      className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      placeholder="San Francisco"
                      value={originQuery}
                      onChange={(event) => {
                        setOriginQuery(event.target.value);
                        setOriginAirport(null);
                        setOriginTouched(true);
                      }}
                    />
                  </label>
                  {originError ? (
                    <p className="mt-1 text-xs text-red-600">{originError}</p>
                  ) : null}
                  {renderAirportOptions(originOptions, (option) => {
                    setOriginAirport(option);
                    setOriginQuery(`${option.city} (${option.iataCode})`);
                    setOriginOptions([]);
                  }, originQuery)}
                </div>

                <div>
                  <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Destination city or airport
                    <input
                      className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      placeholder="Tokyo"
                      value={destinationQuery}
                      onChange={(event) => {
                        setDestinationQuery(event.target.value);
                        setDestinationAirport(null);
                        setDestinationTouched(true);
                      }}
                    />
                  </label>
                  {destinationError ? (
                    <p className="mt-1 text-xs text-red-600">{destinationError}</p>
                  ) : null}
                  {renderAirportOptions(destinationOptions, (option) => {
                    setDestinationAirport(option);
                    setDestinationQuery(`${option.city} (${option.iataCode})`);
                    setDestinationOptions([]);
                  }, destinationQuery)}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Depart date
                    <input
                      type="date"
                      className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      value={departureDate}
                      onChange={(event) => setDepartureDate(event.target.value)}
                    />
                  </label>

                  <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Return date
                    <input
                      type="date"
                      className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      value={returnDate}
                      onChange={(event) => setReturnDate(event.target.value)}
                    />
                  </label>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Passengers
                    <input
                      className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      inputMode="numeric"
                      value={passengers}
                      onChange={(event) => setPassengers(event.target.value)}
                    />
                  </label>

                  <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Max price
                    <input
                      className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      inputMode="numeric"
                      placeholder="1200"
                      value={maxPrice}
                      onChange={(event) => setMaxPrice(event.target.value)}
                    />
                  </label>

                  <label className="flex items-center gap-3 text-sm font-medium text-zinc-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-zinc-300 text-zinc-900"
                      checked={nonStopOnly}
                      onChange={(event) => setNonStopOnly(event.target.checked)}
                    />
                    Nonstop only
                  </label>
                </div>
              </div>
            </SectionCard>
          </div>

          <div className="space-y-6">
            <SectionCard title="Planner status" description="Review validation feedback and submit.">
              {apiError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {apiError}
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600">
                  Ready to plan. We will validate everything before generating the itinerary.
                </div>
              )}
              <button
                type="submit"
                className="h-12 w-full rounded-xl bg-zinc-900 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-70"
                disabled={submitting}
              >
                {submitting ? "Planning..." : "Generate itinerary"}
              </button>
              <div className="text-xs text-zinc-500">
                {Number.isFinite(totalDaysNumber) && totalDaysNumber > 0
                  ? `Total days: ${totalDaysNumber}`
                  : "Enter a valid total day count to compute a plan."}
              </div>
            </SectionCard>

            {result ? (
              <SectionCard title="Budget summary">
                <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
                  <p className="text-base font-semibold text-zinc-900">
                    {result.budget.currency} {result.budget.perDay.toFixed(2)} / day
                  </p>
                  <p className="mt-1">
                    Estimated total: {result.budget.currency} {result.budget.totalEstimated.toFixed(2)}
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <button
                    type="button"
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-800 transition hover:border-zinc-900 disabled:cursor-not-allowed disabled:opacity-70"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save trip"}
                  </button>
                  <button
                    type="button"
                    className="h-11 w-full rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-800 transition hover:border-zinc-900 disabled:cursor-not-allowed disabled:opacity-70"
                    onClick={handleNarrate}
                    disabled={narrating || !lastPayload}
                  >
                    {narrating ? "Narrating..." : "Generate narration"}
                  </button>
                  <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs text-zinc-600">
                    {enhancing
                      ? "Enhancing itinerary with Places suggestions..."
                      : "Itinerary will auto-enhance using Places data once available."}
                  </div>
                </div>
              </SectionCard>
            ) : null}

            {narration ? (
              <SectionCard title="Narration">
                <p className="text-sm text-zinc-700">{narration}</p>
              </SectionCard>
            ) : null}

            <SectionCard title="Saved trips" description="Reload a saved plan from SQLite.">
              {savedTrips.length === 0 ? (
                <p className="text-sm text-zinc-500">No trips saved yet.</p>
              ) : (
                <div className="space-y-2">
                  {savedTrips.map((trip) => (
                    <button
                      key={trip.id}
                      type="button"
                      className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left text-sm text-zinc-700 transition hover:border-zinc-900"
                      onClick={() => handleLoadTrip(trip.id)}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-900">{trip.tripName}</span>
                        <span className="text-xs text-zinc-500">{trip.totalDays} days</span>
                      </div>
                      <span className="text-xs text-zinc-500">
                        {new Date(trip.createdAt).toLocaleDateString()}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        </form>

        {result ? (
          <section className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-semibold text-zinc-900">Itinerary</h2>
                <span className="text-sm text-zinc-500">
                  {result.itinerary.length} days
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {(enhancedItinerary ?? result.itinerary).map((day) => (
                  <ItineraryDayCard
                    key={`day-${day.day}`}
                    day={day.day}
                    city={day.city}
                    blocks={day.blocks}
                  />
                ))}
              </div>
            </div>

            <PackingChecklist items={result.packingList} />
          </section>
        ) : null}

        {result ? (
          <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <SectionCard title="Popular places">
              {placesLoading ? (
                <p className="text-sm text-zinc-500">Loading places...</p>
              ) : (
                <div className="space-y-6">
                  {Object.entries(placesByCity).map(([city, places]) => (
                    <div key={city}>
                      <h3 className="text-lg font-semibold text-zinc-900">{city}</h3>
                      {places.length === 0 ? (
                        <p className="text-sm text-zinc-500">No places returned.</p>
                      ) : (
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          {places.map((place) => (
                            <div
                              key={`${city}-${place.name}`}
                              className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700"
                            >
                              <p className="font-semibold text-zinc-900">{place.name}</p>
                              <p className="text-xs text-zinc-500">{place.address}</p>
                              <div className="mt-2 text-xs text-zinc-500">
                                {place.rating ? `Rating ${place.rating} · ${place.ratingCount ?? 0} reviews` : ""}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Flight offers">
              {!originAirport || !destinationAirport ? (
                <p className="text-sm text-zinc-500">Select origin and destination airports first.</p>
              ) : null}
              {flightsLoading ? (
                <p className="text-sm text-zinc-500">Loading flight offers...</p>
              ) : null}
              {flightsError ? (
                <p className="text-sm text-red-600">{flightsError}</p>
              ) : null}
              {flightOffers.length === 0 && !flightsLoading ? (
                <p className="text-sm text-zinc-500">No offers yet. Generate plan or refine search.</p>
              ) : null}
              {flightOffers.length > 0 ? (
                <div className="space-y-3">
                  {flightOffers.slice(0, 5).map((offer) => (
                    <div
                      key={offer.id}
                      className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-zinc-900">
                          {offer.price.currency} {offer.price.total.toFixed(2)}
                        </p>
                        {flightBudgetCap ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                              offer.price.total <= flightBudgetCap
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {offer.price.total <= flightBudgetCap
                              ? "Within budget"
                              : "Above budget"}
                          </span>
                        ) : null}
                        <span className="text-xs text-zinc-500">
                          Stops: {offer.stops.join(" / ")}
                        </span>
                      </div>
                      <div className="mt-2 space-y-1 text-xs text-zinc-500">
                        {offer.itineraries.map((itinerary, idx) => (
                          <div key={`${offer.id}-${idx}`}>
                            {itinerary.segments
                              .map((segment) => {
                                const date = segment.departAt.slice(0, 10);
                                const carrierLabel = segment.carrierName
                                  ? `${segment.carrierName} ${segment.carrier}${segment.flightNumber}`
                                  : `${segment.carrier}${segment.flightNumber}`;
                                return `${segment.from} → ${segment.to} ${date} · ${carrierLabel}`;
                              })
                              .join(" | ")}
                          </div>
                        ))}
                      </div>
                      <a
                        className="mt-3 inline-flex text-xs font-semibold text-zinc-900 underline-offset-4 hover:underline"
                        href={`https://www.google.com/travel/flights?q=Flights%20from%20${encodeURIComponent(
                          originAirport?.iataCode ?? ""
                        )}%20to%20${encodeURIComponent(
                          destinationAirport?.iataCode ?? ""
                        )}%20on%20${encodeURIComponent(
                          departureDate
                        )}%20returning%20${encodeURIComponent(returnDate)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Search this route on Google Flights
                      </a>
                    </div>
                  ))}
                </div>
              ) : null}
              <button
                type="button"
                className="mt-4 h-11 w-full rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-800 transition hover:border-zinc-900 disabled:cursor-not-allowed disabled:opacity-70"
                onClick={fetchFlights}
                disabled={flightsLoading || !originAirport || !destinationAirport || !departureDate || !returnDate}
              >
                {flightsLoading ? "Searching..." : "Find flights"}
              </button>
            </SectionCard>
          </section>
        ) : null}
      </main>
    </div>
  );
}
