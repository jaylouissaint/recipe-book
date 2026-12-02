#!/usr/bin/env node
// npm run deploy (docs/HANDOFF.md "Deploying"): puts a change live in the right order, so the
// website never runs ahead of Supabase.
//   1. The database: is it at the version the website needs (schema_version())? If not, it says
//      which migration files to run in the SQL Editor, and stops. (It can't run them itself: that
//      needs the database password, which stays out of this project.)
//   2. save-recipe: deploys it, then checks it answers with the version the website needs.
//   3. The website: if everything is committed, asks before `git push` (Vercel deploys from GitHub).
// Reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from .env.local.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createInterface } from "node:readline/promises";

function env(name) {
  if (process.env[name]) return process.env[name];
  const file = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
  return file.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "") ?? "";
}
const URL = env("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");
const KEY = env("NEXT_PUBLIC_SUPABASE_ANON_KEY");
if (!URL || !KEY) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are needed (.env.local).");
  process.exit(2);
}
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const status = readFileSync("src/lib/serverStatus.ts", "utf8");
const NEEDED_DATABASE = Number(status.match(/NEEDED_DATABASE = (\d+)/)[1]);
const NEEDED_FUNCTION = Number(status.match(/NEEDED_FUNCTION = (\d+)/)[1]);
const step = (n, text) => console.log(`\n${n}. ${text}`);

// ---- 1. Database
step(1, "Database");
const res = await fetch(`${URL}/rest/v1/rpc/schema_version`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: "{}" });
let db;
if (res.ok) db = Number(await res.json());
else if (res.status === 404) {
  // Before 007 there's no schema_version(): 6 if the categories table exists, else 5 or older.
  db = (await fetch(`${URL}/rest/v1/categories?select=id&limit=1`, { headers })).ok ? 6 : 5;
} else {
  console.error(`Couldn't ask the database (${res.status}). Is the project paused? Open it in Supabase and try again.`);
  process.exit(1);
}
if (db < NEEDED_DATABASE) {
  const todo = readdirSync("supabase/migrations")
    .filter((f) => /^\d{3}_.*\.sql$/.test(f) && !f.includes("rollback") && Number(f.slice(0, 3)) > db && Number(f.slice(0, 3)) <= NEEDED_DATABASE)
    .sort();
  console.log(`   The database is at version ${db}; the website needs ${NEEDED_DATABASE}. In Supabase → SQL Editor, run in order:`);
  for (const f of todo) console.log(`     supabase/migrations/${f}`);
  console.log("   Then run npm run deploy again. Nothing was deployed.");
  process.exit(1);
}
console.log(`   Up to date (version ${db}).`);

// ---- 2. save-recipe
step(2, "save-recipe");
const deploy = spawnSync("supabase", ["functions", "deploy", "save-recipe", "--no-verify-jwt"], { stdio: "inherit" });
if (deploy.status !== 0) {
  console.error("   Deploying save-recipe failed (above). The website wasn't pushed.");
  process.exit(1);
}
let fn = 0;
for (let i = 0; i < 6 && fn < NEEDED_FUNCTION; i++) {
  if (i) await new Promise((r) => setTimeout(r, 5000));
  fn = await fetch(`${URL}/functions/v1/save-recipe`).then((r) => (r.ok ? r.json().then((d) => Number(d.version) || 0) : 0)).catch(() => 0);
}
if (fn < NEEDED_FUNCTION) {
  console.error(`   save-recipe answers version ${fn}, but the website needs ${NEEDED_FUNCTION}. The website wasn't pushed.`);
  process.exit(1);
}
console.log(`   Live (version ${fn}).`);

// ---- 3. Website
step(3, "Website");
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
if (git("status", "--porcelain")) {
  console.log("   There are uncommitted changes. Commit them, then push (or run npm run deploy again).");
  process.exit(0);
}
const ahead = Number(git("rev-list", "--count", "@{u}..HEAD"));
if (!ahead) {
  console.log("   Nothing new to push: the website on GitHub is already this version.");
  process.exit(0);
}
const rl = createInterface({ input: process.stdin, output: process.stdout });
const answer = (await rl.question(`   Push ${ahead} commit${ahead === 1 ? "" : "s"} on ${git("branch", "--show-current")} to GitHub now? Vercel deploys it. (y/N) `)).trim();
rl.close();
if (!/^y/i.test(answer)) {
  console.log("   Not pushed. Push when you're ready.");
  process.exit(0);
}
const push = spawnSync("git", ["push"], { stdio: "inherit" });
process.exit(push.status ?? 1);
