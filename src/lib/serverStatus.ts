import "server-only";

// What this website needs from Supabase (docs/HANDOFF.md "Deploying"): the database's
// schema_version() and save-recipe's FUNCTION_VERSION. Raise both with each migration or function
// change the website relies on, so a deploy that missed a step shows a notice on unlocked devices
// instead of failing saves with a puzzling error.
export const NEEDED_DATABASE = 7;
export const NEEDED_FUNCTION = 7;

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const EVERY_5_MIN = { next: { revalidate: 300 } } as const;

export type ServerStatus = { database: number | null; fn: number | null };

// null means it couldn't be asked (offline, Supabase asleep): no notice then.
export async function serverStatus(): Promise<ServerStatus> {
  const [database, fn] = await Promise.all([
    fetch(`${URL}/rest/v1/rpc/schema_version`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: "{}",
      ...EVERY_5_MIN,
    })
      .then(async (res) => (res.ok ? Number(await res.json()) : res.status === 404 ? 0 : null))
      .catch(() => null),
    // An older save-recipe answers GET with 405 ("Use POST"): version 0.
    fetch(`${URL}/functions/v1/save-recipe`, EVERY_5_MIN)
      .then(async (res) => (res.ok ? Number((await res.json()).version) || 0 : res.status === 405 ? 0 : null))
      .catch(() => null),
  ]);
  return { database, fn };
}

// The notice to show, if any: what's behind and the one thing to do about it.
export function behind({ database, fn }: ServerStatus): "database" | "function" | null {
  if (database !== null && database < NEEDED_DATABASE) return "database";
  if (fn !== null && fn < NEEDED_FUNCTION) return "function";
  return null;
}
