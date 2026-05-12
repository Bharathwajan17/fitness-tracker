import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const createSchema = z.object({
  storage_path: z.string().min(3).max(500),
  caption: z.string().max(500).nullable().optional(),
  taken_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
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
    .from("transformation_photos")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const withUrls = (data ?? []).map((row) => {
    const { data: pub } = supabase.storage
      .from("transformation-photos")
      .getPublicUrl(row.storage_path);
    return { ...row, public_url: pub.publicUrl };
  });

  return NextResponse.json(withUrls);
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

  const prefix = `${user.id}/`;
  if (!parsed.data.storage_path.startsWith(prefix)) {
    return NextResponse.json(
      { error: "storage_path must be under your user folder." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("transformation_photos")
    .insert({
      user_id: user.id,
      storage_path: parsed.data.storage_path,
      caption: parsed.data.caption ?? null,
      taken_at: parsed.data.taken_at ?? null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: pub } = supabase.storage
    .from("transformation-photos")
    .getPublicUrl(data.storage_path);

  return NextResponse.json({ ...data, public_url: pub.publicUrl }, { status: 201 });
}
