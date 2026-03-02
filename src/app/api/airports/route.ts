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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const keyword = searchParams.get("keyword")?.trim();

    if (!keyword) {
      return Response.json({ error: "Missing keyword" }, { status: 400 });
    }

    const token = await getAccessToken();
    const buildUrl = (subType: string, term: string) =>
      `${AMADEUS_BASE_URL}/v1/reference-data/locations?subType=${subType}&keyword=${encodeURIComponent(
        term
      )}&page[limit]=10`;

    const normalizedKeyword =
      keyword.length <= 4 ? keyword.toUpperCase() : keyword;

    const fetchLocations = async (subType: string, term: string) => {
      const response = await fetch(buildUrl(subType, term), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        let detail = "";
        try {
          detail = await response.text();
        } catch {
          detail = "";
        }
        return { error: detail || response.statusText, status: response.status };
      }

      const data = (await response.json()) as {
        data: Array<{
          id: string;
          name: string;
          iataCode?: string;
          subType: string;
          address?: { cityName?: string; countryCode?: string };
        }>;
      };

      return { data: data.data ?? [] };
    };

    const primary = await fetchLocations(
      "AIRPORT,CITY",
      normalizedKeyword
    );

    if ("error" in primary) {
      return Response.json(
        {
          error: "Unable to fetch airports",
          detail: primary.error,
          status: primary.status,
        },
        { status: 502 }
      );
    }

    let resultsRaw = primary.data;

    if (resultsRaw.length === 0 && normalizedKeyword.length <= 4) {
      const fallback = await fetchLocations("AIRPORT", normalizedKeyword);
      if (!("error" in fallback)) {
        resultsRaw = fallback.data;
      }
    }

    const data = {
      data: resultsRaw,
    };

    const filtered = (data.data ?? [])
      .filter((item) => item.iataCode)
      .map((item) => ({
        id: item.id,
        name: item.name,
        iataCode: item.iataCode as string,
        city: item.address?.cityName ?? "",
        country: item.address?.countryCode ?? "",
      }));

    return Response.json({ results: filtered }, { status: 200 });

  } catch {
    return Response.json({ error: "Unable to fetch airports" }, { status: 500 });
  }
}
