#!/usr/bin/env node
// Backup of both recipe books (docs/HANDOFF.md "Backups"): every recipe (deleted ones too), its
// earlier versions, categories, groceries, the week plan, and every photo, original and handwritten
// page, into one folder. Run weekly by .github/workflows/backup.yml, which keeps it as a download for
// 90 days. Put one back with `npm run restore` (scripts/restore.mjs).
//
// Only reads, with the public read key (the same one the website uses):
//   SUPABASE_URL=… SUPABASE_ANON_KEY=… node scripts/backup.mjs <folder>
// (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY work too). Prints counts only.

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const URL = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const OUT = process.argv[2];
if (!URL || !KEY || !OUT) {
  console.error("Usage: SUPABASE_URL=… SUPABASE_ANON_KEY=… node scripts/backup.mjs <folder>");
  process.exit(2);
}
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` };

// A whole table, 1000 rows at a time. `optional`: a table a migration adds (missing -> []).
async function table(name, select = "*", { optional = false, order = "id" } = {}) {
  const rows = [];
  // PostgREST refuses spaces in select (supabase-js strips them for the website).
  const columns = encodeURIComponent(select.replace(/\s+/g, ""));
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${URL}/rest/v1/${name}?select=${columns}&order=${order}`, {
      headers: { ...headers, Range: `${from}-${from + 999}`, "Range-Unit": "items" },
    });
    if (optional && res.status === 404) return null;
    if (!res.ok) throw new Error(`Reading ${name} failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
    const page = await res.json();
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

const RECIPE_SELECT = `*, ingredient_groups ( name, position, ingredients ( quantity, unit, item, position ) ), step_groups ( title, position, steps ( text, position ) )`;

const recipes = await table("recipes", RECIPE_SELECT);
const data = {
  madeAt: new Date().toISOString(),
  schemaVersion: await fetch(`${URL}/rest/v1/rpc/schema_version`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: "{}" })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null),
  recipes,
  recipeVersions: await table("recipe_versions", "*", { optional: true }),
  categories: await table("categories", "*", { optional: true }),
  groceryItems: await table("grocery_items"),
  mealPlan: await table("meal_plan"),
};

// Every stored file a recipe (or an earlier version of one) points to.
const files = new Map();
const add = (bucket, path) => path && files.set(`${bucket}/${path}`, { bucket, path });
for (const r of recipes) {
  add("photos", r.photo_path);
  add("originals", r.original_file_path);
  add("handwriting", r.handwriting_path);
}
for (const v of data.recipeVersions ?? []) {
  add("photos", v.data.photoPath);
  add("originals", v.data.originalFilePath);
  add("handwriting", v.data.handwritingPath);
}

await mkdir(OUT, { recursive: true });
let saved = 0;
const missing = [];
for (const { bucket, path } of files.values()) {
  const res = await fetch(`${URL}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`);
  if (!res.ok) {
    missing.push(`${bucket}/${path}`);
    continue;
  }
  const dest = join(OUT, "files", bucket, ...path.split("/"));
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
  saved++;
}
data.missingFiles = missing;

await writeFile(join(OUT, "backup.json"), JSON.stringify(data, null, 1));
await writeFile(
  join(OUT, "README.txt"),
  `Recipe book backup, ${data.madeAt}\n\n` +
    "backup.json: every recipe (deleted ones too, with deleted_at set), earlier versions, categories,\n" +
    "groceries and the week plan, as stored. files/: photos, originals and handwritten pages.\n\n" +
    "To put recipes back, in the project folder:\n  npm run restore -- <this folder> --book ramiya   (or --book jay)\n" +
    "See docs/HANDOFF.md \"Backups\".\n",
);

const count = (rows) => (rows ? rows.length : "none (table not there yet)");
console.log(`Recipes: ${recipes.length} (${recipes.filter((r) => r.deleted_at).length} deleted)`);
console.log(`Earlier versions: ${count(data.recipeVersions)}`);
console.log(`Categories: ${count(data.categories)}, grocery items: ${data.groceryItems.length}, planned meals: ${data.mealPlan.length}`);
console.log(`Files: ${saved} saved, ${missing.length} missing`);
if (recipes.length === 0) {
  console.error("No recipes at all: something is wrong with the database or the key.");
  process.exit(1);
}
