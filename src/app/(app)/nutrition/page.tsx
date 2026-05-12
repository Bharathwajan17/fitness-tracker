import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { NutritionView } from "./nutrition-view";
import type { FoodEntry } from "@/types/database";

export default async function NutritionPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data } = await supabase
    .from("food_entries")
    .select("*")
    .eq("user_id", user.id)
    .order("logged_at", { ascending: false })
    .limit(80);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Nutrition</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Track calories and macros — totals feed your dashboard and AI coach.
        </p>
      </div>
      <NutritionView initial={(data ?? []) as FoodEntry[]} />
    </div>
  );
}
