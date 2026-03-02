const AMADEUS_BASE_URL = process.env.AMADEUS_BASE_URL ?? "https://test.api.amadeus.com";

let tokenCache: { token: string; expiresAt: number } | null = null;

const getAccessToken = async () => {
  const now = Date.now();
  if (tokenCache && tokenCache.expiresAt > now) return tokenCache.token;

  const clientId = process.env.AMADEUS_API_KEY;
  const clientSecret = process.env.AMADEUS_API_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Amadeus credentials not configured");
  }

  const response = await fetch(`${AMADEUS_BASE_URL}/v1/security/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    throw new Error("Unable to authenticate with Amadeus");
  }

  const data = (await response.json()) as {
    access_token: string;
    expires_in: number;
  };

  tokenCache = {
    token: data.access_token,
    expiresAt: now + (data.expires_in - 60) * 1000,
  };

  return data.access_token;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      origin: string;
      destination: string;
      departureDate: string;
      returnDate: string;
      adults?: number;
      nonStop?: boolean;
      currency?: string;
    };

    const { origin, destination, departureDate, returnDate } = body;
    if (!origin || !destination || !departureDate || !returnDate) {
      return Response.json({ error: "Missing flight search fields" }, { status: 400 });
    }

    const token = await getAccessToken();

    const params = new URLSearchParams({
      originLocationCode: origin,
      destinationLocationCode: destination,
      departureDate,
      returnDate,
      adults: String(body.adults ?? 1),
      currencyCode: body.currency ?? "USD",
      max: "10",
    });

    if (body.nonStop) {
      params.set("nonStop", "true");
    }
    const response = await fetch(
      `${AMADEUS_BASE_URL}/v2/shopping/flight-offers?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      return Response.json({ error: "Unable to fetch flights" }, { status: 502 });
    }

    const data = (await response.json()) as {
      data?: Array<{
        id: string;
        price: { total: string; currency: string };
        itineraries: Array<{
          duration: string;
          segments: Array<{
            departure: { iataCode: string; at: string };
            arrival: { iataCode: string; at: string };
            carrierCode: string;
            number: string;
          }>;
        }>;
      }>;
    };

    const offers = (data.data ?? []).map((offer) => {
      const stops = offer.itineraries.map((itinerary) =>
        Math.max(0, itinerary.segments.length - 1)
      );
      return {
        id: offer.id,
        price: {
          total: Number(offer.price.total),
          currency: offer.price.currency,
        },
        itineraries: offer.itineraries.map((itinerary) => ({
          duration: itinerary.duration,
          segments: itinerary.segments.map((segment) => ({
            from: segment.departure.iataCode,
            to: segment.arrival.iataCode,
            departAt: segment.departure.at,
            arriveAt: segment.arrival.at,
            carrier: segment.carrierCode,
            carrierName: segment.carrierCode,
            flightNumber: segment.number,
          })),
        })),
        stops,
      };
    });

    const carrierCodes = Array.from(
      new Set(
        offers.flatMap((offer) =>
          offer.itineraries.flatMap((itinerary) =>
            itinerary.segments.map((segment) => segment.carrier)
          )
        )
      )
    );

    let carrierMap: Record<string, string> = {};
    if (carrierCodes.length > 0) {
      const carrierResponse = await fetch(
        `${AMADEUS_BASE_URL}/v1/reference-data/airlines?airlineCodes=${carrierCodes.join(",")}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (carrierResponse.ok) {
        const carrierData = (await carrierResponse.json()) as {
          data?: Array<{ iataCode: string; businessName?: string; commonName?: string }>;
        };
        carrierMap = (carrierData.data ?? []).reduce<Record<string, string>>(
          (acc, carrier) => {
            acc[carrier.iataCode] =
              carrier.commonName ?? carrier.businessName ?? carrier.iataCode;
            return acc;
          },
          {}
        );
      }
    }

    const enrichedOffers = offers.map((offer) => ({
      ...offer,
      itineraries: offer.itineraries.map((itinerary) => ({
        ...itinerary,
        segments: itinerary.segments.map((segment) => ({
          ...segment,
          carrierName: carrierMap[segment.carrier] ?? segment.carrier,
        })),
      })),
    }));

    return Response.json({ offers: enrichedOffers }, { status: 200 });
  } catch {
    return Response.json({ error: "Unable to fetch flights" }, { status: 500 });
  }
}
