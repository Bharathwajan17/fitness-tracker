import { createClient } from "@/lib/supabase/server";
import { getOpenAI } from "@/lib/openai";
import { NextResponse } from "next/server";
import { subDays } from "date-fns";
import { z } from "zod";

const postSchema = z.object({
  focus: z.enum(["general", "nutrition", "training", "mindset"]).optional(),
  question: z.string().max(2000).optional(),
});

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get("limit") ?? 20), 50);

  const { data, error } = await supabase
    .from("coach_insights")
    .select("id, prompt_summary, content, model, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const openai = getOpenAI();
  if (!openai) {
    return NextResponse.json(
      { error: "AI coach is not configured (missing OPENAI_API_KEY)." },
      { status: 503 }
    );
  }

  const json = await request.json().catch(() => ({}));
  const parsed = postSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const since = subDays(new Date(), 14).toISOString();
  const [profileRes, workoutsRes, foodRes, weightRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("workouts")
      .select("title, started_at, duration_minutes, calories_burned, exercises, notes")
      .eq("user_id", user.id)
      .gte("started_at", since)
      .order("started_at", { ascending: false })
      .limit(25),
    supabase
      .from("food_entries")
      .select("name, calories, protein_g, carbs_g, fat_g, logged_at")
      .eq("user_id", user.id)
      .gte("logged_at", since)
      .order("logged_at", { ascending: false })
      .limit(40),
    supabase
      .from("weight_logs")
      .select("logged_at, weight_kg")
      .eq("user_id", user.id)
      .order("logged_at", { ascending: false })
      .limit(14),
  ]);

  const profile = profileRes.data;
  const workouts = workoutsRes.data ?? [];
  const food = foodRes.data ?? [];
  const weights = weightRes.data ?? [];

  const totalCalories = food.reduce((s, r) => s + (r.calories ?? 0), 0);
  const focus = parsed.data.focus ?? "general";
  const question = parsed.data.question?.trim();

  const contextBlock = JSON.stringify(
    {
      focus,
      profile: {
        display_name: profile?.display_name,
        goal_weight_kg: profile?.goal_weight_kg,
        height_cm: profile?.height_cm,
      },
      last14Days: {
        workoutSessions: workouts.length,
        foodLogCount: food.length,
        totalLoggedCalories: totalCalories,
        recentWeights: weights,
        sampleWorkouts: workouts.slice(0, 5),
        sampleMeals: food.slice(0, 8),
      },
    },
    null,
    2
  );

  const system = `You are an expert fitness and nutrition coach. The user is tracking workouts, food, and weight in an app. 
Be concise, encouraging, and actionable. Use markdown with short headings and bullet lists where helpful.
Personalize advice using the JSON context. If data is sparse, say what to log next for better insights.
Focus area: ${focus}.`;

  const userMsg =
    (question ? `User question: ${question}\n\n` : "") +
    `Context (JSON):\n${contextBlock}`;

  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_COACH_MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: system },
      { role: "user", content: userMsg },
    ],
    temperature: 0.7,
    max_tokens: 1200,
  });

  const content =
    completion.choices[0]?.message?.content?.trim() ??
    "No response generated.";

  const model = completion.model;
  const summary =
    question?.slice(0, 120) ??
    `Coach insight (${focus})`;

  const { data: inserted, error: insErr } = await supabase
    .from("coach_insights")
    .insert({
      user_id: user.id,
      prompt_summary: summary,
      content,
      model,
    })
    .select("id, content, model, created_at")
    .single();

  if (insErr) {
    return NextResponse.json({ error: insErr.message }, { status: 500 });
  }

  return NextResponse.json(inserted, { status: 201 });
}
