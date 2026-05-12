export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface WorkoutExercise {
  name: string;
  sets?: number;
  reps?: number;
  weight_kg?: number;
  notes?: string;
}

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  height_cm: number | null;
  goal_weight_kg: number | null;
  timezone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Workout {
  id: string;
  user_id: string;
  title: string;
  started_at: string;
  duration_minutes: number | null;
  calories_burned: number | null;
  notes: string | null;
  exercises: WorkoutExercise[];
  created_at: string;
}

export interface FoodEntry {
  id: string;
  user_id: string;
  logged_at: string;
  name: string;
  calories: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  notes: string | null;
  created_at: string;
}

export interface WeightLog {
  id: string;
  user_id: string;
  logged_at: string;
  weight_kg: number;
  notes: string | null;
  created_at: string;
}

export interface TransformationPhoto {
  id: string;
  user_id: string;
  storage_path: string;
  caption: string | null;
  taken_at: string | null;
  created_at: string;
}

export interface CoachInsight {
  id: string;
  user_id: string;
  prompt_summary: string | null;
  content: string;
  model: string | null;
  created_at: string;
}
