"use client";

import type { FoodEntry } from "@/types/database";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { format } from "date-fns";

export function NutritionView({ initial }: { initial: FoodEntry[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayTotal = useMemo(() => {
    const d = new Date().toISOString().slice(0, 10);
    return items
      .filter((i) => i.logged_at.slice(0, 10) === d)
      .reduce((s, i) => s + i.calories, 0);
  }, [items]);

  async function addMeal() {
    if (!name.trim() || !calories) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/food-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        calories: Number(calories),
        protein_g: protein ? Number(protein) : null,
        carbs_g: carbs ? Number(carbs) : null,
        fat_g: fat ? Number(fat) : null,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(typeof j.error === "string" ? j.error : "Could not save meal");
      return;
    }
    const row = (await res.json()) as FoodEntry;
    setItems((prev) => [row, ...prev]);
    setName("");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFat("");
    router.refresh();
  }

  async function remove(id: string) {
    const res = await fetch(`/api/food-entries/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-brand-50 to-white p-4 dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950 sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Today
          </p>
          <p className="text-3xl font-bold tabular-nums">{todayTotal} kcal</p>
        </div>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 sm:mt-0 sm:text-right">
          Log everything you eat for accurate trends.
        </p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold">Add meal</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="text-sm font-medium">
            Calories
            <input
              type="number"
              min={0}
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="text-sm font-medium">
            Protein (g)
            <input
              type="number"
              min={0}
              step="0.1"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="text-sm font-medium">
            Carbs (g)
            <input
              type="number"
              min={0}
              step="0.1"
              value={carbs}
              onChange={(e) => setCarbs(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Fat (g)
            <input
              type="number"
              min={0}
              step="0.1"
              value={fat}
              onChange={(e) => setFat(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
        </div>
        {error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <button
          type="button"
          onClick={addMeal}
          disabled={busy}
          className="mt-4 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Log meal"}
        </button>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Recent entries</h2>
        {items.length === 0 ? (
          <p className="text-sm text-zinc-500">No meals logged yet.</p>
        ) : (
          items.map((f) => (
            <div
              key={f.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div>
                <p className="font-medium">{f.name}</p>
                <p className="text-xs text-zinc-500">
                  {format(new Date(f.logged_at), "MMM d, HH:mm")} · {f.calories}{" "}
                  kcal
                  {f.protein_g != null ? ` · P ${f.protein_g}g` : ""}
                  {f.carbs_g != null ? ` · C ${f.carbs_g}g` : ""}
                  {f.fat_g != null ? ` · F ${f.fat_g}g` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remove(f.id)}
                className="text-red-600 hover:underline dark:text-red-400"
              >
                Remove
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
