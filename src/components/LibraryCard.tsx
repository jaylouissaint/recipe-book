"use client";

import Link from "next/link";
import { sourceLabel } from "@/lib/format";
import type { Recipe } from "@/lib/types";
import FavoriteStar from "./FavoriteStar";
import Thumb from "./Thumb";
import { useBook } from "./BookContext";

// One row of the Library: the picture, then the title in handwriting and one quiet line of facts
// (where it's from, who wrote it, times cooked). The only icon is the favorite star, on the
// picture's corner; it sits outside the link, so tapping it doesn't open the recipe.
export default function LibraryCard({ recipe }: { recipe: Recipe }) {
  const { path } = useBook();
  const cooked = recipe.timesCooked;
  return (
    <div className="relative transition-transform hover:-translate-y-0.5">
      <Link href={path(`/recipe/${recipe.slug}`)} className="flex items-start gap-4 rounded-card bg-surface p-2 pr-4 shadow-card">
        <Thumb recipe={recipe} className="size-22 shrink-0" />
        <div className="min-w-0 flex-1 py-1">
          <p className="font-hand text-xl leading-6 text-ink">{recipe.title}</p>
          <p className="mt-1 text-sm text-muted">
            {sourceLabel(recipe).text}
            {recipe.author && <> · by {recipe.author}</>}
            {cooked > 0 && (
              <>
                {" · "}
                <span aria-hidden className="whitespace-nowrap tabular-nums">Cooked {cooked}×</span>
                <span className="sr-only">Cooked {cooked} {cooked === 1 ? "time" : "times"}</span>
              </>
            )}
          </p>
        </div>
      </Link>
      {/* Over the picture's top right corner (the picture is 5.5rem wide, from 0.5rem in). */}
      <div className="absolute top-1 left-[3.5rem]">
        <FavoriteStar recipe={recipe} />
      </div>
    </div>
  );
}
