import { supabase } from "./supabase";
import { type Category, DEFAULT_CATEGORIES } from "./book";
import type { BookId } from "./books";

// One book's categories in order (migration 006). Before that migration runs, or if the list can't be
// read, the book has the original four, so the site keeps working either way.
export async function listCategories(book: BookId): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, color, position")
    .eq("book", book)
    .order("position");
  if (error || !data?.length) return DEFAULT_CATEGORIES;
  return data.map(({ id, slug, name, color }) => ({ id, slug, name, color }));
}

// How many recipes each category has (Settings shows it when deleting one).
export async function categoryCounts(book: BookId): Promise<Record<string, number>> {
  const { data, error } = await supabase.from("recipes").select("category").eq("book", book).is("deleted_at", null);
  if (error) return {};
  const counts: Record<string, number> = {};
  for (const { category } of data) counts[category] = (counts[category] ?? 0) + 1;
  return counts;
}
