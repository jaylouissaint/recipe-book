"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { restoreVersion } from "@/app/actions";
import { useBook } from "./BookContext";
import EditOnly from "./EditOnly";
import { BusyLabel } from "./Feedback";

// Restore on Earlier Versions (unlocked devices): puts that version back and opens the recipe, which
// offers Undo (going back to the copy it replaced).
export default function RestoreVersion({ versionId, recipeId }: { versionId: string; recipeId: string }) {
  const { id: book, path } = useBook();
  const router = useRouter();
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  const restore = () =>
    start(async () => {
      setError("");
      const result = await restoreVersion(book, versionId);
      if (!result.ok) return setError(result.error);
      router.push(path(`/recipe/${result.slug}?saved=${recipeId}&restored=1`));
    });
  return (
    <EditOnly>
      <div className="flex flex-col items-end gap-1">
        <button type="button" onClick={restore} disabled={busy} aria-busy={busy} className="btn btn-secondary">
          <BusyLabel busy={busy} busyText="Restoring…">
            Restore
          </BusyLabel>
        </button>
        {error && (
          <p role="alert" className="max-w-60 text-right text-sm text-cover">
            {error}
          </p>
        )}
      </div>
    </EditOnly>
  );
}
