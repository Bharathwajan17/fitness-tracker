import { createClient } from "@/lib/supabase/server";
import { getDashboardSnapshot } from "@/lib/data/dashboard";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshot = await getDashboardSnapshot(supabase, user.id);
  return NextResponse.json(snapshot);
}
