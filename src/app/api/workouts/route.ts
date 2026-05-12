import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const exerciseSchema = z.object({
  name: z.string().min(1),
  sets: z.number().int().positive().optional(),
  reps: z.number().int().positive().optional(),
  weight_kg: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

const createSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  started_at: z.string().datetime().optional(),
  duration_minutes: z.number().int().nonnegative().nullable().optional(),
  calories_burned: z.number().int().nonnegative().nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
  exercises: z.array(exerciseSchema).default([]),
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
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 100);

  const { data, error } = await supabase
    .from("workouts")
    .select("*")
    .eq("user_id", user.id)
    .order("started_at", { ascending: false })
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

  const json = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const body = parsed.data;
  const { data, error } = await supabase
    .from("workouts")
    .insert({
      user_id: user.id,
      title: body.title ?? "Workout",
      started_at: body.started_at ?? new Date().toISOString(),
      duration_minutes: body.duration_minutes ?? null,
      calories_burned: body.calories_burned ?? null,
      notes: body.notes ?? null,
      exercises: body.exercises,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}
