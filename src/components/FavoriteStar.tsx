"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { saveRecipe } from "@/app/actions";
import { FAVORITE, isFavorite } from "@/lib/book";
import type { Recipe } from "@/lib/types";
import { recipePayload } from "@/lib/uploadPhoto";
import { useUnlocked } from "./EditOnly";
import { useBook } from "./BookContext";
import { StarIcon } from "./Icons";

// The favorite star on the corner of a Library card's picture, in a small cream circle so it reads
// on any photo or tint (a 44px tap area around a 32px circle). Tapping it on an unlocked device adds the
// recipe to Favorites on Home (or takes it off); locked devices just see the favorites' stars.
export default function FavoriteStar({ recipe }: { recipe: Recipe }) {
  const unlocked = useUnlocked();
  const { id: book } = useBook();
  const router = useRouter();
  const [on, setOn] = useState(isFavorite(recipe));
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();

  // A failed save's message stays until the next tap anywhere (the next action), so it's never
  // missed but never left over the cards either.
  useEffect(() => {
    if (!error) return;
    const clear = () => setError("");
    document.addEventListener("pointerdown", clear, { once: true });
    return () => document.removeEventListener("pointerdown", clear);
  }, [error]);

  if (!unlocked) {
    return on ? (
      <span className="flex size-11 items-center justify-center">
        <span className="flex size-8 items-center justify-center rounded-full bg-page shadow-card">
          <StarIcon filled className="size-5" />
        </span>
        <span className="sr-only">Favorite</span>
      </span>
    ) : null;
  }

  function toggle() {
    const next = !on;
    setOn(next);
    setError("");
    startSaving(async () => {
      const others = recipe.tags.filter((t) => t !== FAVORITE);
      const result = await saveRecipe(book, { ...recipePayload(recipe), tags: next ? [...others, FAVORITE] : others });
      if (!result.ok) {
        setOn(!next);
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        disabled={saving}
        aria-busy={saving}
        aria-pressed={on}
        aria-label={on ? `${recipe.title} is a favorite. Tap to take it off Favorites` : `Add ${recipe.title} to Favorites`}
        className="group flex size-11 items-center justify-center rounded-full disabled:opacity-60"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-page shadow-card group-hover:bg-field">
          <StarIcon filled={on} className={`size-5 ${on ? "" : "text-muted"}`} />
        </span>
      </button>
      {error && (
        <p role="alert" className="pointer-events-none absolute top-11 left-0 z-10 w-60 rounded-inner bg-surface px-3 py-2 text-sm text-cover shadow-card">
          {error}
        </p>
      )}
    </>
  );
}
