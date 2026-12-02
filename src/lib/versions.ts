import { supabase } from "./supabase";
import type { BookId } from "./books";
import type { RecipeData } from "./versionDiff";

export type RecipeVersion = { id: string; savedAt: string; data: RecipeData };

// A recipe's earlier versions, newest first (migration 007 keeps the last 5). Before 007 runs there
// are none.
export async function listVersions(book: BookId, recipeId: string, limit = 5): Promise<RecipeVersion[]> {
  const { data, error } = await supabase
    .from("recipe_versions")
    .select("id, saved_at, data")
    .eq("book", book)
    .eq("recipe_id", recipeId)
    .order("seq", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data.map((v) => ({ id: v.id, savedAt: v.saved_at, data: v.data as RecipeData }));
}
