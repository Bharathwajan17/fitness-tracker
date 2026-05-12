import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ProgressClient } from "./progress-client";
import type { TransformationPhoto, WeightLog } from "@/types/database";

export default async function ProgressPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const [weightsRes, photosRes] = await Promise.all([
    supabase
      .from("weight_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("logged_at", { ascending: true })
      .limit(365),
    supabase
      .from("transformation_photos")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const weights = (weightsRes.data ?? []) as WeightLog[];
  const photos = (photosRes.data ?? []) as TransformationPhoto[];
  const photosWithUrls = photos.map((p) => {
    const { data } = supabase.storage
      .from("transformation-photos")
      .getPublicUrl(p.storage_path);
    return { ...p, publicUrl: data.publicUrl };
  });

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Progress</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Weight trend and transformation photos in one place.
        </p>
      </div>
      <ProgressClient initialWeights={weights} initialPhotos={photosWithUrls} />
    </div>
  );
}
