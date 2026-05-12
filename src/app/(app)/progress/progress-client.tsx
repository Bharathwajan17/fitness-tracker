"use client";

import { WeightChart } from "@/components/charts/weight-chart";
import type { TransformationPhoto, WeightLog } from "@/types/database";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

type PhotoRow = TransformationPhoto & { publicUrl: string };

export function ProgressClient({
  initialWeights,
  initialPhotos,
}: {
  initialWeights: WeightLog[];
  initialPhotos: PhotoRow[];
}) {
  const router = useRouter();
  const [weights, setWeights] = useState(initialWeights);
  const [photos, setPhotos] = useState(initialPhotos);
  const [kg, setKg] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function logWeight() {
    if (!kg) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/weight-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        weight_kg: Number(kg),
        logged_at: date,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(typeof j.error === "string" ? j.error : "Could not save weight");
      return;
    }
    const row = (await res.json()) as WeightLog;
    setWeights((prev) => {
      const next = prev.filter((w) => w.logged_at !== row.logged_at);
      next.push(row);
      next.sort(
        (a, b) =>
          new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime()
      );
      return next;
    });
    setKg("");
    router.refresh();
  }

  async function deletePhoto(id: string) {
    const res = await fetch(`/api/transformation-photos/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    }
  }

  async function onPickFile(file: File) {
    setUploadBusy(true);
    setError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");
      const path = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/\s+/g, "-")}`;
      const { error: upErr } = await supabase.storage
        .from("transformation-photos")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (upErr) throw upErr;

      const meta = await fetch("/api/transformation-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storage_path: path,
          caption: caption || null,
          taken_at: date,
        }),
      });
      if (!meta.ok) {
        const j = await meta.json().catch(() => ({}));
        throw new Error(j.error ?? "Could not save photo metadata");
      }
      const row = (await meta.json()) as TransformationPhoto & {
        public_url: string;
      };
      setPhotos((prev) => [
        { ...row, publicUrl: row.public_url },
        ...prev,
      ]);
      setCaption("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploadBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold">Weight</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <label className="text-sm font-medium">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 block rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="text-sm font-medium">
            Weight (kg)
            <input
              type="number"
              step="0.1"
              min={0}
              value={kg}
              onChange={(e) => setKg(e.target.value)}
              className="mt-1 block w-32 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={logWeight}
              disabled={busy}
              className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
        {error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <div className="mt-6">
          <WeightChart
            data={weights.map((w) => ({
              logged_at: w.logged_at,
              weight_kg: Number(w.weight_kg),
            }))}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold">Transformation photos</h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Files upload to Supabase Storage under your user id (RLS enforced).
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <label className="text-sm font-medium">
            Caption (optional)
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="mt-1 block min-w-[200px] rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="inline-flex cursor-pointer items-end">
            <span className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
              {uploadBusy ? "Uploading…" : "Choose photo"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploadBusy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void onPickFile(f);
              }}
            />
          </label>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p) => (
            <figure
              key={p.id}
              className="group relative overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800"
            >
              <div className="relative aspect-[3/4]">
                <Image
                  src={p.publicUrl}
                  alt={p.caption ?? "Transformation"}
                  fill
                  className="object-cover"
                  sizes="200px"
                />
              </div>
              <figcaption className="p-2 text-xs text-zinc-600 dark:text-zinc-400">
                {p.caption ?? "—"}
              </figcaption>
              <button
                type="button"
                onClick={() => deletePhoto(p.id)}
                className="absolute right-2 top-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white opacity-0 transition group-hover:opacity-100"
              >
                Delete
              </button>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
