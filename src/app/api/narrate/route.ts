import { z } from "zod";
import { TripSpecSchema } from "@/lib/spec";
import { getLlmProvider } from "@/lib/llm";
import { buildNarrationPrompt } from "@/lib/llm/narrator";

const DayBlockSchema = z.object({
  label: z.string(),
  activity: z.string(),
});

const PlanResultSchema = z.object({
  itinerary: z.array(
    z.object({
      day: z.number(),
      city: z.string(),
      blocks: z.array(DayBlockSchema),
    })
  ),
  budget: z.object({
    currency: z.string(),
    perDay: z.number(),
    totalEstimated: z.number(),
  }),
  packingList: z.array(
    z.object({
      item: z.string(),
      quantity: z.number(),
      essential: z.boolean().optional(),
    })
  ),
});

const NarrateRequestSchema = z.object({
  spec: TripSpecSchema,
  plan: PlanResultSchema,
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parseResult = NarrateRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return Response.json({ error: "Invalid request" }, { status: 400 });
    }

    const provider = getLlmProvider();
    if (!provider) {
      return Response.json(
        { error: "LLM provider not configured" },
        { status: 501 }
      );
    }

    const { spec, plan } = parseResult.data;
    const prompt = buildNarrationPrompt(spec, plan);
    const narration = await provider.generateText(prompt, {
      maxTokens: 350,
      temperature: 0.4,
    });

    return Response.json({ narration }, { status: 200 });
  } catch {
    return Response.json({ error: "Unable to generate narration" }, { status: 500 });
  }
}
