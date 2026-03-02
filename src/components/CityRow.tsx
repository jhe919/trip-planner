type CityRowProps = {
  city: string;
  days: string;
  index: number;
  onChange: (index: number, next: { city: string; days: string }) => void;
  onRemove: (index: number) => void;
  canRemove: boolean;
  errorCity?: string;
  errorDays?: string;
};

export default function CityRow({
  city,
  days,
  index,
  onChange,
  onRemove,
  canRemove,
  errorCity,
  errorDays,
}: CityRowProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto] md:items-end">
        <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
          City
          <input
            className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
            placeholder="Tokyo"
            value={city}
            onChange={(event) => onChange(index, { city: event.target.value, days })}
          />
          {errorCity ? <span className="text-xs text-red-600">{errorCity}</span> : null}
        </label>

        <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
          Days
          <input
            className="h-11 rounded-lg border border-zinc-200 px-3 text-zinc-900 focus:border-zinc-900 focus:outline-none"
            placeholder="4"
            inputMode="numeric"
            value={days}
            onChange={(event) => onChange(index, { city, days: event.target.value })}
          />
          {errorDays ? <span className="text-xs text-red-600">{errorDays}</span> : null}
        </label>

        <button
          type="button"
          className={`h-11 rounded-lg border px-4 text-sm font-semibold transition ${
            canRemove
              ? "border-zinc-200 text-zinc-700 hover:border-zinc-900 hover:text-zinc-900"
              : "cursor-not-allowed border-zinc-100 text-zinc-300"
          }`}
          onClick={() => onRemove(index)}
          disabled={!canRemove}
        >
          Remove
        </button>
      </div>
    </div>
  );
}
