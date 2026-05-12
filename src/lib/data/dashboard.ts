import type { SupabaseClient } from "@supabase/supabase-js";
import { subDays } from "date-fns";
import type {
  CoachInsight,
  FoodEntry,
  Profile,
  TransformationPhoto,
  WeightLog,
  Workout,
} from "@/types/database";

export interface DashboardSnapshot {
  profile: Profile | null;
  workoutsThisMonth: Pick<Workout, "id" | "started_at" | "duration_minutes" | "calories_burned">[];
  foodRecent: Pick<FoodEntry, "id" | "logged_at" | "name" | "calories">[];
  weightSeries: Pick<WeightLog, "logged_at" | "weight_kg">[];
  photosRecent: Pick<TransformationPhoto, "id" | "storage_path" | "caption" | "created_at">[];
  lastInsight: Pick<CoachInsight, "content" | "created_at"> | null;
  totals: {
    workoutsCount: number;
    caloriesIn7d: number;
    avgWeightKg: number | null;
    latestWeightKg: number | null;
  };
}

export async function getDashboardSnapshot(
  supabase: SupabaseClient,
  userId: string
): Promise<DashboardSnapshot> {
  const since30 = subDays(new Date(), 30).toISOString();
  const since7 = subDays(new Date(), 7).toISOString();

  const [
    profileRes,
    workoutsRes,
    food7Res,
    foodRecentRes,
    weightsRes,
    photosRes,
    insightRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("workouts")
      .select("id, started_at, duration_minutes, calories_burned")
      .eq("user_id", userId)
      .gte("started_at", since30)
      .order("started_at", { ascending: false }),
    supabase
      .from("food_entries")
      .select("calories")
      .eq("user_id", userId)
      .gte("logged_at", since7),
    supabase
      .from("food_entries")
      .select("id, logged_at, name, calories")
      .eq("user_id", userId)
      .order("logged_at", { ascending: false })
      .limit(8),
    supabase
      .from("weight_logs")
      .select("logged_at, weight_kg")
      .eq("user_id", userId)
      .order("logged_at", { ascending: true })
      .limit(90),
    supabase
      .from("transformation_photos")
      .select("id, storage_path, caption, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("coach_insights")
      .select("content, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const workouts = workoutsRes.data ?? [];
  const food7 = food7Res.data ?? [];
  const weights = weightsRes.data ?? [];

  const caloriesIn7d = food7.reduce((s, r) => s + (r.calories ?? 0), 0);
  const latestWeightKg =
    weights.length > 0 ? weights[weights.length - 1].weight_kg : null;
  const avgWeightKg =
    weights.length > 0
      ? weights.reduce((s, r) => s + Number(r.weight_kg), 0) / weights.length
      : null;

  return {
    profile: profileRes.data as Profile | null,
    workoutsThisMonth: workouts as DashboardSnapshot["workoutsThisMonth"],
    foodRecent: (foodRecentRes.data ?? []) as DashboardSnapshot["foodRecent"],
    weightSeries: (weightsRes.data ?? []) as DashboardSnapshot["weightSeries"],
    photosRecent: (photosRes.data ?? []) as DashboardSnapshot["photosRecent"],
    lastInsight: insightRes.data as DashboardSnapshot["lastInsight"],
    totals: {
      workoutsCount: workouts.length,
      caloriesIn7d,
      avgWeightKg,
      latestWeightKg,
    },
  };
}
