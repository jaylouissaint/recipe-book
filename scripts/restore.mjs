#!/usr/bin/env node
// Puts one book back from a backup (scripts/backup.mjs; docs/HANDOFF.md "Backups"):
//   npm run restore -- <backup folder> --book ramiya [--overwrite] [--dry-run]
//
// - Categories the book doesn't have are added back (same name, color and address).
// - Recipes the book doesn't have are added back as they were: same address, times cooked, dates,
//   deleted or not, with their photo, original and handwritten page (uploaded again if the file is
//   gone). Recipes it already has are left alone, unless --overwrite: then each one goes back to the
//   backup's copy, and today's is kept under the recipe's Earlier Versions.
// - Groceries and the week plan are in backup.json but not put back.
//
// Saves through save-recipe with the book's write key (asked for, or RB_WRITE_KEY), so the database
// and the function must be up to date (migration 007; npm run deploy). --dry-run only says what it
// would do. Reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from .env.local.

import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";

const args = process.argv.slice(2);
const folder = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--book");
const book = args[args.indexOf("--book") + 1];
const overwrite = args.includes("--overwrite");
const dryRun = args.includes("--dry-run");
if (!folder || !["ramiya", "jay"].includes(book) || !args.includes("--book")) {
  console.error("Usage: npm run restore -- <backup folder> --book ramiya|jay [--overwrite] [--dry-run]");
  process.exit(2);
}

function env(name) {
  if (process.env[name]) return process.env[name];
  const file = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
  return file.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "") ?? "";
}
const URL = env("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");
const ANON = env("NEXT_PUBLIC_SUPABASE_ANON_KEY");
if (!URL || !ANON) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are needed (.env.local).");
  process.exit(2);
}
const FUNCTION = `${URL}/functions/v1/save-recipe`;

// The write key, typed without showing it.
async function askKey() {
  if (process.env.RB_WRITE_KEY) return process.env.RB_WRITE_KEY;
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = (s) => rl.output.write(s.includes("\n") || s.startsWith("Write key") ? s : "");
  const key = await new Promise((done) => rl.question(`Write key for ${book}'s book: `, done));
  rl.close();
  process.stdout.write("\n");
  return key.trim();
}

let KEY = "";
async function call(body) {
  const res = await fetch(FUNCTION, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-write-key": KEY },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `save-recipe answered ${res.status}`);
  return data;
}

const backup = JSON.parse(await readFile(join(folder, "backup.json"), "utf8"));
const mine = (rows) => (rows ?? []).filter((r) => r.book === book);
const recipes = mine(backup.recipes);
const categories = mine(backup.categories).sort((a, b) => a.position - b.position);
console.log(`Backup from ${backup.madeAt}: ${recipes.length} recipes and ${categories.length} categories in ${book}'s book.`);

// Is the server ready?
const version = await fetch(FUNCTION).then((r) => (r.ok ? r.json().then((d) => d.version ?? 0) : 0)).catch(() => null);
if (version === null) throw new Error("Couldn't reach save-recipe. Check the internet connection.");
if (version < 7) {
  console.error("save-recipe is older than this script needs. Run `npm run deploy` first.");
  process.exit(1);
}

KEY = await askKey();
const { book: keyBook } = await call({ action: "check" }).catch((e) => {
  console.error(e.message === "Unauthorized" ? "That write key isn't right." : e.message);
  process.exit(1);
});
if (keyBook !== book) {
  console.error(`That's the key for ${keyBook}'s book, not ${book}'s.`);
  process.exit(1);
}

const present = await fetch(`${URL}/rest/v1/recipes?select=id&book=eq.${book}`, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } })
  .then((r) => r.json())
  .then((rows) => new Set(rows.map((r) => r.id)));

// Categories first, so restored recipes have theirs.
let addedCats = 0;
for (const c of categories) {
  if (dryRun) continue;
  const { added } = await call({ action: "backup-category", category: { slug: c.slug, name: c.name, color: c.color, position: c.position } });
  if (added) addedCats++;
}

const publicUrl = (bucket, path) => `${URL}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
const TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif", pdf: "application/pdf", drawing: "application/octet-stream" };

// The file's path on the server: the same if it's still there, else uploaded again from the backup.
async function file(bucket, path, recipeId) {
  if (!path) return path ?? null;
  const there = await fetch(publicUrl(bucket, path), { method: "HEAD" }).then((r) => r.ok).catch(() => false);
  if (there) return path;
  const local = join(folder, "files", bucket, ...path.split("/"));
  if (!existsSync(local)) {
    console.warn(`  ${bucket}/${path} is gone and not in the backup; left off.`);
    return null;
  }
  if (dryRun) return path;
  const ext = path.split(".").pop().toLowerCase();
  const link = await call({ action: "upload-url", bucket, recipeId, ext });
  const res = await fetch(link.uploadUrl, { method: "PUT", headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream" }, body: await readFile(local) });
  if (!res.ok) throw new Error(`Uploading ${bucket}/${path} failed: ${res.status}`);
  return link.path;
}

const byPosition = (a, b) => a.position - b.position;
let restored = 0, skipped = 0, replaced = 0;
for (const r of recipes) {
  if (present.has(r.id)) {
    if (!overwrite) {
      skipped++;
      continue;
    }
    replaced++;
  }
  const payload = {
    id: r.id,
    slug: r.slug,
    title: r.title,
    servings: r.servings,
    prepMin: r.prep_min,
    cookMin: r.cook_min,
    category: r.category,
    tags: r.tags,
    notes: r.notes ?? "",
    source: r.source,
    author: r.author ?? "",
    sourceName: r.source_name ?? "",
    sourceUrl: r.source_url ?? "",
    description: r.description ?? "",
    imported: r.imported ?? false,
    photoPath: await file("photos", r.photo_path, r.id),
    originalFilePath: await file("originals", r.original_file_path, r.id),
    handwritingPath: await file("handwriting", r.handwriting_path, r.id),
    ingredientGroups: [...r.ingredient_groups].sort(byPosition).map((g) => ({
      name: g.name,
      items: [...g.ingredients].sort(byPosition).map(({ quantity, unit, item }) => ({ quantity, unit, item })),
    })),
    stepGroups: [...r.step_groups].sort(byPosition).map((g) => ({ title: g.title, steps: [...g.steps].sort(byPosition).map((s) => s.text) })),
    timesCooked: r.times_cooked ?? 0,
    lastCookedAt: r.last_cooked_at ?? null,
    createdAt: r.created_at,
    deletedAt: r.deleted_at ?? null,
  };
  if (!dryRun) await call({ action: "backup-recipe", recipe: payload });
  restored++;
}

const verb = dryRun ? "Would put back" : "Put back";
console.log(
  `${verb} ${restored} recipes${dryRun ? "" : ` and ${addedCats} categories`}` +
    (overwrite ? ` (${replaced} of them replaced the book's copy, now under Earlier Versions).` : `; ${skipped} already in the book were left alone (--overwrite replaces them).`),
);
