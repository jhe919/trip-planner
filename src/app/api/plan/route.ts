import { z } from "zod";
import { TripSpecSchema } from "@/lib/spec";
import { buildItinerary } from "@/lib/planner";
import { buildPackingList } from "@/lib/packing";

const formatZodError = (error: z.ZodError) => {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parseResult = TripSpecSchema.safeParse(body);

    if (!parseResult.success) {
      return Response.json(
        { error: "Invalid TripSpec", details: formatZodError(parseResult.error) },
        { status: 400 }
      );
    }

    const plan = buildItinerary(parseResult.data);
    const packingList = buildPackingList(parseResult.data);

    return Response.json(
      {
        ...plan,
        packingList,
      },
      { status: 200 }
    );
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
