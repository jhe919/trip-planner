import { prisma } from "@/lib/db";
import { TripSpecSchema } from "@/lib/spec";
import { buildItinerary } from "@/lib/planner";
import { buildPackingList } from "@/lib/packing";

export async function GET() {
  const trips = await prisma.trip.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      tripName: true,
      totalDays: true,
      createdAt: true,
    },
  });

  return Response.json({ trips }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parseResult = TripSpecSchema.safeParse(body);

    if (!parseResult.success) {
      return Response.json({ error: "Invalid TripSpec" }, { status: 400 });
    }

    const spec = parseResult.data;
    const plan = buildItinerary(spec);
    const packingList = buildPackingList(spec);

    const trip = await prisma.trip.create({
      data: {
        tripName: spec.tripName,
        totalDays: spec.totalDays,
        spec,
        plan: {
          ...plan,
          packingList,
        },
      },
    });

    return Response.json({ id: trip.id }, { status: 201 });
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
