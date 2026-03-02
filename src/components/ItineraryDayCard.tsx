type DayBlock = {
  label: "morning" | "afternoon" | "evening";
  activity: string;
  details?: {
    attraction: { name: string; mapsUrl: string };
    food: { name: string; mapsUrl: string };
    shopping: { name: string; mapsUrl: string };
  };
};

const splitTaggedActivity = (text: string) => {
  const parts = text.split(/(Attraction:|Food:|Shopping:)/g).filter(Boolean);
  const segments: Array<{ label: string; value: string }> = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (part === "Attraction:" || part === "Food:" || part === "Shopping:") {
      const value = parts[i + 1] ? parts[i + 1].trim() : "";
      segments.push({ label: part.replace(":", ""), value });
      i += 1;
    }
  }
  return segments.length > 0 ? segments : [{ label: "Plan", value: text }];
};

type ItineraryDayCardProps = {
  day: number;
  city: string;
  blocks: DayBlock[];
};

export default function ItineraryDayCard({ day, city, blocks }: ItineraryDayCardProps) {
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-zinc-900">Day {day}</h3>
        <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          {city}
        </span>
      </div>
      <div className="mt-4 space-y-3 text-sm text-zinc-700">
        {blocks.map((block) => (
          <div key={`${day}-${block.label}`} className="flex gap-3">
            <span className="w-24 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {block.label}
            </span>
            <div className="flex-1 space-y-1">
              {block.details ? (
                <>
                  <p className="text-sm">
                    <span className="font-semibold text-zinc-800">Attraction:</span>{" "}
                    <a
                      className="underline-offset-4 hover:underline"
                      href={block.details.attraction.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {block.details.attraction.name}
                    </a>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold text-zinc-800">Food:</span>{" "}
                    <a
                      className="underline-offset-4 hover:underline"
                      href={block.details.food.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {block.details.food.name}
                    </a>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold text-zinc-800">Shopping:</span>{" "}
                    <a
                      className="underline-offset-4 hover:underline"
                      href={block.details.shopping.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {block.details.shopping.name}
                    </a>
                  </p>
                </>
              ) : (
                splitTaggedActivity(block.activity).map((segment) => (
                  <p key={`${day}-${block.label}-${segment.label}`} className="text-sm">
                    <span className="font-semibold text-zinc-800">{segment.label}:</span>{" "}
                    {segment.value}
                  </p>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
