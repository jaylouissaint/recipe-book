"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { copyRecipe } from "@/app/actions";
import { BOOKS, BOOK_IDS, type BookId, bookPath } from "@/lib/books";
import { useBook } from "./BookContext";
import { useUnlocked } from "./EditOnly";
import { BusyLabel } from "./Feedback";

// "Copy to Jay's Recipes" (or Ramiya's) in the recipe menu: only when the other book is unlocked on
// this device, since the copy is saved with that book's key.
export default function CopyToBook({ recipeId }: { recipeId: string }) {
  const current = useBook().id;
  return (
    <>
      {BOOK_IDS.filter((b) => b !== current).map((to) => (
        <CopyTo key={to} from={current} to={to} recipeId={recipeId} />
      ))}
    </>
  );
}

function CopyTo({ from, to, recipeId }: { from: BookId; to: BookId; recipeId: string }) {
  const unlocked = useUnlocked(to);
  const [result, setResult] = useState<{ slug: string } | { error: string } | null>(null);
  const [copying, startCopying] = useTransition();
  const name = BOOKS[to].name;
  if (!unlocked) return null;

  if (result && "slug" in result) {
    return (
      <Link href={bookPath(to, `/recipe/${result.slug}`)} className="block px-4 py-3 text-body font-semibold text-accent hover:bg-field">
        Copied: Open It in {name}
      </Link>
    );
  }
  return (
    <>
      <button
        type="button"
        disabled={copying}
        aria-busy={copying}
        onClick={() =>
          startCopying(async () => {
            const r = await copyRecipe(from, to, recipeId);
            setResult(r.ok ? { slug: r.slug } : { error: r.error });
          })
        }
        className="flex w-full items-center gap-2 px-4 py-3 text-left text-body hover:bg-field disabled:opacity-60"
      >
        <BusyLabel busy={copying} busyText="Copying…">{`Copy to ${name}`}</BusyLabel>
      </button>
      {result && "error" in result && (
        <p role="alert" className="px-4 pb-3 text-sm text-cover">
          {result.error}
        </p>
      )}
    </>
  );
}
