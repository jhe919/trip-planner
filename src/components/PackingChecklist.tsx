import { useMemo, useState } from "react";

export type PackingItem = {
  item: string;
  quantity: number;
  essential?: boolean;
};

type PackingChecklistProps = {
  items: PackingItem[];
};

export default function PackingChecklist({ items }: PackingChecklistProps) {
  const sorted = useMemo(() => {
    return [...items].sort((a, b) => {
      if (a.essential && !b.essential) return -1;
      if (!a.essential && b.essential) return 1;
      return a.item.localeCompare(b.item);
    });
  }, [items]);

  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const toggle = (key: string) => {
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-zinc-900">Packing checklist</h3>
      <p className="mt-1 text-sm text-zinc-500">
        Capsule wardrobe counts based on season, weather, and laundry access.
      </p>
      <div className="mt-4 space-y-2">
        {sorted.map((item) => {
          const key = `${item.item}-${item.quantity}`;
          return (
            <label
              key={key}
              className="flex items-center justify-between rounded-xl border border-zinc-100 px-3 py-2 text-sm text-zinc-700"
            >
              <span className="flex items-center gap-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-zinc-300 text-zinc-900"
                  checked={Boolean(checked[key])}
                  onChange={() => toggle(key)}
                />
                <span className={checked[key] ? "line-through text-zinc-400" : ""}>
                  {item.item}
                </span>
                {item.essential ? (
                  <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    essential
                  </span>
                ) : null}
              </span>
              <span className="text-xs font-semibold text-zinc-500">x{item.quantity}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
