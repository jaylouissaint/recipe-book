"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { undeleteRecipe, undoLastSave } from "@/app/actions";
import { useBook } from "./BookContext";
import { useUnlocked } from "./EditOnly";
import { BusyLabel } from "./Feedback";
import { CloseIcon } from "./Icons";

// Undo right after a change to a recipe (docs/DESIGN.md "Undo and earlier versions"). The writing
// page adds ?saved=<id> to the recipe's address after saving an existing recipe, and
// ?deleted=<id>&title=… to the Library's after a delete. Undo puts back the version before the save,
// or brings the recipe back. × (or any other page) dismisses it.
export default function UndoBanner() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const book = useBook();
  const unlocked = useUnlocked();
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  const saved = params.get("saved");
  const deleted = params.get("deleted");
  if (!unlocked || (!saved && !deleted)) return null;

  const dismiss = () => router.replace(pathname, { scroll: false });
  const undo = () =>
    start(async () => {
      setError("");
      const result = deleted ? await undeleteRecipe(book.id, deleted) : await undoLastSave(book.id, saved!);
      if (!result.ok) return setError(result.error);
      router.replace(book.path(`/recipe/${result.slug}`), { scroll: false });
    });

  return (
    <div role="status" className="slide-in no-print relative z-20 mx-4 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-inner bg-field py-2 pr-2 pl-4 md:mx-8 md:mt-4">
      <p className="min-w-0 flex-1 text-body">
        {deleted ? `Deleted “${params.get("title") ?? "the recipe"}”.` : params.get("restored") ? "Earlier version restored." : "Changes saved."}
        {error && <span className="block text-sm text-cover">{error}</span>}
      </p>
      <button type="button" onClick={undo} disabled={busy} aria-busy={busy} className="btn btn-secondary">
        <BusyLabel busy={busy} busyText="Undoing…">
          Undo
        </BusyLabel>
      </button>
      <button type="button" onClick={dismiss} aria-label="Dismiss" className="flex size-11 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-fg">
        <CloseIcon className="size-5" />
      </button>
    </div>
  );
}
