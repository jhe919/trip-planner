const PLACES_ENDPOINT = "https://places.googleapis.com/v1/places:searchText";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "Google Places API key missing" }, { status: 500 });
    }

    const body = (await request.json()) as {
      cities: string[];
      preferences?: { foodLikes?: string[] };
      pace?: "relaxed" | "normal" | "packed";
      weather?: "dry" | "rainy" | "mixed";
      season?: "winter" | "spring" | "summer" | "fall";
    };

    const cities = body.cities ?? [];
    if (cities.length === 0) {
      return Response.json({ error: "No cities provided" }, { status: 400 });
    }

    const maxResults = body.pace === "packed" ? 8 : body.pace === "relaxed" ? 4 : 6;
    const foodLikes = body.preferences?.foodLikes ?? [];
    const weatherHint = body.weather === "rainy" ? "indoor" : "";

    const results = await Promise.all(
      cities.map(async (city) => {
        const queryParts = [
          foodLikes.length > 0
            ? `top ${foodLikes[0]} spots in ${city}`
            : `top attractions in ${city}`,
          weatherHint,
        ].filter(Boolean);

        const response = await fetch(PLACES_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask":
              "places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.websiteUri,places.googleMapsUri,places.types",
          },
          body: JSON.stringify({
            textQuery: queryParts.join(" "),
            languageCode: "en",
            maxResultCount: maxResults,
          }),
        });

        if (!response.ok) {
          return { city, places: [] };
        }

        const data = (await response.json()) as {
          places?: Array<{
            displayName?: { text?: string };
            formattedAddress?: string;
            rating?: number;
            userRatingCount?: number;
            websiteUri?: string;
            googleMapsUri?: string;
            types?: string[];
          }>;
        };

        const places = (data.places ?? []).map((place) => ({
          name: place.displayName?.text ?? "",
          address: place.formattedAddress ?? "",
          rating: place.rating ?? null,
          ratingCount: place.userRatingCount ?? null,
          website: place.websiteUri ?? null,
          mapsUrl: place.googleMapsUri ?? null,
          types: place.types ?? [],
        }));

        return { city, places };
      })
    );

    return Response.json({ results }, { status: 200 });
  } catch {
    return Response.json({ error: "Unable to fetch places" }, { status: 500 });
  }
}
