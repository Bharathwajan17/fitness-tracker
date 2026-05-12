import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { WorkoutsView } from "./workouts-view";
import type { Workout } from "@/types/database";

export default async function WorkoutsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data } = await supabase
    .from("workouts")
    .select("*")
    .eq("user_id", user.id)
    .order("started_at", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Workouts</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Log sessions with exercises as structured data for analytics and AI.
        </p>
      </div>
      <WorkoutsView initial={(data ?? []) as Workout[]} />
    </div>
  );
}
