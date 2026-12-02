import { FAVORITE } from "./book.ts"; // extension so node --test can run this file
import type { IngredientGroup, StepGroup } from "./types";

// A recipe as save-recipe keeps it in recipe_versions (recipe_payload() in migration 007, the same
// shape src/lib/payload.ts sends).
export type RecipeData = {
  id: string;
  slug?: string;
  title: string;
  servings: number | null;
  prepMin: number | null;
  cookMin: number | null;
  category: string;
  tags: string[];
  notes: string;
  source: string;
  originalFilePath: string | null;
  handwritingPath: string | null;
  author: string;
  sourceName: string;
  sourceUrl: string;
  photoPath: string | null;
  description: string;
  imported: boolean;
  ingredientGroups: IngredientGroup[];
  stepGroups: StepGroup[];
};

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const blank = (s: string | null | undefined) => (s ?? "").trim();

// What changed from `before` to `after`, in plain words ("Ingredients", "Starred"), for the list of
// earlier versions. Empty when nothing a person would notice changed.
export function describeChanges(before: RecipeData, after: RecipeData): string[] {
  const out: string[] = [];
  if (blank(before.title) !== blank(after.title)) out.push("Title");
  if (!same(before.ingredientGroups, after.ingredientGroups)) out.push("Ingredients");
  if (!same(before.stepGroups, after.stepGroups)) out.push("Directions");
  if (blank(before.notes) !== blank(after.notes)) out.push("Notes");
  if (before.category !== after.category) out.push("Category");
  if (before.servings !== after.servings) out.push("Servings");
  if (before.prepMin !== after.prepMin || before.cookMin !== after.cookMin) out.push("Times");
  if (blank(before.photoPath) !== blank(after.photoPath)) out.push(after.photoPath ? "Photo" : "Photo removed");
  if (blank(before.handwritingPath) !== blank(after.handwritingPath)) out.push("Handwritten page");
  const starred = (d: RecipeData) => d.tags.includes(FAVORITE);
  if (starred(before) !== starred(after)) out.push(starred(after) ? "Starred" : "Unstarred");
  const otherTags = (d: RecipeData) => d.tags.filter((t) => t !== FAVORITE).sort();
  if (!same(otherTags(before), otherTags(after))) out.push("Tags");
  if (
    blank(before.description) !== blank(after.description) ||
    blank(before.author) !== blank(after.author) ||
    blank(before.sourceName) !== blank(after.sourceName) ||
    blank(before.sourceUrl) !== blank(after.sourceUrl)
  )
    out.push("Details");
  return out;
}
