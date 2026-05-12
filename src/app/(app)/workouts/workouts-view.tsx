"use client";

import type { Workout, WorkoutExercise } from "@/types/database";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { format } from "date-fns";

export function WorkoutsView({ initial }: { initial: Workout[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [title, setTitle] = useState("Strength session");
  const [duration, setDuration] = useState("");
  const [calories, setCalories] = useState("");
  const [notes, setNotes] = useState("");
  const [exName, setExName] = useState("");
  const [exSets, setExSets] = useState("3");
  const [exReps, setExReps] = useState("10");
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => exercises, [exercises]);

  function addExercise() {
    if (!exName.trim()) return;
    setExercises((prev) => [
      ...prev,
      {
        name: exName.trim(),
        sets: exSets ? Number(exSets) : undefined,
        reps: exReps ? Number(exReps) : undefined,
      },
    ]);
    setExName("");
  }

  async function saveWorkout() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/workouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        duration_minutes: duration ? Number(duration) : null,
        calories_burned: calories ? Number(calories) : null,
        notes: notes || null,
        exercises: preview,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error?.message ?? j.error ?? "Could not save workout");
      return;
    }
    const created = (await res.json()) as Workout;
    setItems((prev) => [created, ...prev]);
    setTitle("Strength session");
    setDuration("");
    setCalories("");
    setNotes("");
    setExercises([]);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Delete this workout?")) return;
    const res = await fetch(`/api/workouts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((w) => w.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold">Log workout</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Title">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </Field>
          <Field label="Duration (min)">
            <input
              type="number"
              min={0}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </Field>
          <Field label="Calories burned (est.)">
            <input
              type="number"
              min={0}
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </Field>
          <Field label="Notes">
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </Field>
        </div>

        <div className="mt-4 rounded-xl border border-dashed border-zinc-200 p-4 dark:border-zinc-700">
          <p className="text-sm font-medium">Exercises</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              placeholder="Exercise name"
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              className="min-w-[140px] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
            <input
              placeholder="Sets"
              type="number"
              value={exSets}
              onChange={(e) => setExSets(e.target.value)}
              className="w-20 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
            <input
              placeholder="Reps"
              type="number"
              value={exReps}
              onChange={(e) => setExReps(e.target.value)}
              className="w-20 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
            <button
              type="button"
              onClick={addExercise}
              className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Add
            </button>
          </div>
          <ul className="mt-3 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            {preview.map((ex, i) => (
              <li key={`${ex.name}-${i}`}>
                {ex.name}
                {ex.sets != null || ex.reps != null
                  ? ` — ${ex.sets ?? "?"}×${ex.reps ?? "?"}`
                  : ""}
              </li>
            ))}
          </ul>
        </div>

        {error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{String(error)}</p>
        ) : null}
        <button
          type="button"
          onClick={saveWorkout}
          disabled={busy}
          className="mt-4 w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 sm:w-auto sm:px-8"
        >
          {busy ? "Saving…" : "Save workout"}
        </button>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">History</h2>
        {items.length === 0 ? (
          <p className="text-sm text-zinc-500">No workouts yet.</p>
        ) : (
          items.map((w) => (
            <article
              key={w.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{w.title}</h3>
                  <p className="text-xs text-zinc-500">
                    {format(new Date(w.started_at), "MMM d, yyyy HH:mm")}
                    {w.duration_minutes != null
                      ? ` · ${w.duration_minutes} min`
                      : ""}
                    {w.calories_burned != null
                      ? ` · ~${w.calories_burned} kcal`
                      : ""}
                  </p>
                  {w.notes ? (
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                      {w.notes}
                    </p>
                  ) : null}
                  <ul className="mt-2 list-disc pl-5 text-sm text-zinc-600 dark:text-zinc-400">
                    {(w.exercises as WorkoutExercise[]).map((ex, i) => (
                      <li key={i}>
                        {ex.name}
                        {ex.sets != null || ex.reps != null
                          ? ` — ${ex.sets ?? "?"}×${ex.reps ?? "?"}`
                          : ""}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => remove(w.id)}
                  className="text-sm text-red-600 hover:underline dark:text-red-400"
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="font-medium text-zinc-700 dark:text-zinc-300">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
