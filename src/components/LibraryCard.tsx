"use client";

import Link from "next/link";
import type { Recipe } from "@/lib/types";
import FavoriteStar from "./FavoriteStar";
import { PotIcon } from "./Icons";
import SourceLine from "./SourceLine";
import Thumb from "./Thumb";
import { useBook } from "./BookContext";

// One row of the Library, like the Deglaze "My Recipes" cards. The favorite star sits in the
// top right corner, outside the link, so tapping it doesn't open the recipe.
export default function LibraryCard({ recipe }: { recipe: Recipe }) {
  const { path } = useBook();
  return (
    <div className="relative transition-transform hover:-translate-y-0.5">
      <Link
        href={path(`/recipe/${recipe.slug}`)}
        className="flex items-center gap-4 rounded-card bg-surface p-2 pr-12 shadow-card"
      >
        <Thumb recipe={recipe} className="size-22 shrink-0" />
        <div className="min-w-0 flex-1 py-1">
          <div className="flex items-center justify-between gap-2">
            <SourceLine recipe={recipe} />
            {recipe.timesCooked > 0 && (
              <span className="flex shrink-0 items-center gap-1 text-sm text-muted tabular-nums" title={`Cooked ${recipe.timesCooked} times`}>
                <PotIcon className="size-4" />
                <span className="sr-only">Cooked </span>
                {recipe.timesCooked}
                <span className="sr-only"> {recipe.timesCooked === 1 ? "time" : "times"}</span>
              </span>
            )}
          </div>
          <p className="mt-1 font-hand text-xl leading-6 text-ink">{recipe.title}</p>
          {recipe.author && <p className="mt-1 text-sm text-muted">by {recipe.author}</p>}
        </div>
      </Link>
      <div className="absolute top-2 right-2">
        <FavoriteStar recipe={recipe} />
      </div>
    </div>
  );
}
