import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getDashboardSnapshot } from "@/lib/data/dashboard";
import { WeightChart } from "@/components/charts/weight-chart";
import Image from "next/image";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const snap = await getDashboardSnapshot(supabase, user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Hello{snap.profile?.display_name ? `, ${snap.profile.display_name}` : ""}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Last 30 days at a glance — keep logging for sharper AI insights.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Workouts (30d)"
          value={String(snap.totals.workoutsCount)}
          hint="Sessions logged"
        />
        <StatCard
          label="Calories in (7d)"
          value={snap.totals.caloriesIn7d.toLocaleString()}
          hint="From food logs"
        />
        <StatCard
          label="Latest weight"
          value={
            snap.totals.latestWeightKg != null
              ? `${snap.totals.latestWeightKg} kg`
              : "—"
          }
          hint="Most recent entry"
        />
        <StatCard
          label="Avg (chart range)"
          value={
            snap.totals.avgWeightKg != null
              ? `${snap.totals.avgWeightKg.toFixed(1)} kg`
              : "—"
          }
          hint="Across visible logs"
        />
      </section>

      <section className="grid gap-8 lg:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-2">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">Weight trend</h2>
            <Link
              href="/progress"
              className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Log weight
            </Link>
          </div>
          <div className="mt-4">
            <WeightChart data={snap.weightSeries} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-semibold">AI coach</h2>
            <p className="mt-2 line-clamp-6 text-sm text-zinc-600 dark:text-zinc-400">
              {snap.lastInsight?.content ?? "Generate a fresh insight from your last two weeks of data."}
            </p>
            <Link
              href="/coach"
              className="mt-4 inline-flex text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Open coach →
            </Link>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-semibold">Recent meals</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {snap.foodRecent.length === 0 ? (
                <li className="text-zinc-500">No meals logged yet.</li>
              ) : (
                snap.foodRecent.map((f) => (
                  <li
                    key={f.id}
                    className="flex justify-between gap-2 border-b border-zinc-100 pb-2 last:border-0 dark:border-zinc-800"
                  >
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 text-zinc-500">
                      {f.calories} kcal
                    </span>
                  </li>
                ))
              )}
            </ul>
            <Link
              href="/nutrition"
              className="mt-3 inline-flex text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Log food →
            </Link>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Transformation photos</h2>
          <Link
            href="/progress"
            className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
          >
            Manage
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {snap.photosRecent.length === 0 ? (
            <p className="col-span-full text-sm text-zinc-500">
              Upload your first progress photo on the Progress page.
            </p>
          ) : (
            snap.photosRecent.map((p) => {
              const { data } = supabase.storage
                .from("transformation-photos")
                .getPublicUrl(p.storage_path);
              return (
                <div
                  key={p.id}
                  className="relative aspect-[3/4] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800"
                >
                  <Image
                    src={data.publicUrl}
                    alt={p.caption ?? "Progress"}
                    fill
                    className="object-cover"
                    sizes="120px"
                  />
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-zinc-500">{hint}</p>
    </div>
  );
}
