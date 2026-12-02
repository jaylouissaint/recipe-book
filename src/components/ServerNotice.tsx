"use client";

import { useUnlocked } from "./EditOnly";

// Shown on unlocked devices when Supabase is behind this website (src/lib/serverStatus.ts): a
// deploy missed a step. Read-only visitors never see it; nothing they do needs the server.
export default function ServerNotice({ behind }: { behind: "database" | "function" | null }) {
  const unlocked = useUnlocked();
  if (!behind || !unlocked) return null;
  return (
    <p role="status" className="no-print relative z-20 mx-4 mt-3 rounded-inner bg-field px-4 py-3 text-sm text-fg md:mx-8 md:mt-4">
      <strong className="font-semibold">The server needs an update.</strong>{" "}
      {behind === "database"
        ? "Undo and earlier versions won’t work until the new database update is run (migration 007). Saving still works."
        : "Some changes can’t be saved until it’s updated: run npm run deploy."}
    </p>
  );
}
