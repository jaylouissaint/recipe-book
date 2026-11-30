"use client";

import { useEffect, useMemo, useState } from "react";
import { TAGS, isFavorite, tabClass } from "@/lib/book";
import type { Recipe } from "@/lib/types";
import { publicFileUrl } from "@/lib/storage";
import { CheckIcon, CloseIcon, FilterIcon, SearchIcon, StarIcon } from "./Icons";
import LibraryCard from "./LibraryCard";
import { useBook } from "./BookContext";

// Searches what's already on the page (title, ingredients, steps, tags). The database search
// index takes over when the library gets large (website step R4).
function haystack(r: Recipe) {
  return [
    r.title,
    ...r.ingredientGroups.flatMap((g) => [g.name, ...g.items.map((i) => i.item)]),
    ...r.stepGroups.flatMap((g) => [g.title, ...g.steps]),
    ...r.tags.map((t) => t.replace(/-/g, " ")),
  ]
    .join(" ")
    .toLowerCase();
}

// The category tabs and Favorites sit above the list as filters (they were Home's shelves);
// /library?category=mains and ?favorites=1 open with one already on.
export default function LibraryList({ recipes }: { recipes: Recipe[] }) {
  const { categories } = useBook();
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [favorites, setFavorites] = useState(false);

  // Read after loading, so the page itself can stay cached.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const c = params.get("category");
    if (c && categories.some((x) => x.slug === c)) setCategory(c);
    if (params.get("favorites")) setFavorites(true);
  }, [categories]);

  const indexed = useMemo(() => recipes.map((r) => ({ r, text: haystack(r) })), [recipes]);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = indexed
    .filter(({ text }) => words.every((w) => text.includes(w)))
    .filter(({ r }) => !category || r.category === category)
    .filter(({ r }) => tags.every((t) => r.tags.includes(t)))
    .filter(({ r }) => !favorites || isFavorite(r))
    .map(({ r }) => r);
  const tagLabel = (id: string) => TAGS.find((t) => t.id === id)?.label ?? id;
  const toggleTag = (id: string) => setTags((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  const clearAll = () => {
    setTags([]);
    setCategory(null);
    setFavorites(false);
  };
  const chip = (on: boolean) =>
    `rounded-full px-4 py-2 text-sm whitespace-nowrap ${on ? "bg-accent text-white" : "bg-surface text-fg shadow-card"}`;

  return (
    <>
      {/* Search stays in view; tag filters sit behind Filters, which counts the ones that are on. */}
      <div className="flex items-center gap-3">
        <label className="flex h-12 flex-1 items-center gap-2 rounded-full bg-field px-4 text-muted focus-within:ring-2 focus-within:ring-accent/30">
          <SearchIcon className="size-5 shrink-0" />
          <span className="sr-only">Search your library</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your library"
            className="w-full bg-transparent text-base text-fg outline-none"
          />
        </label>
        <button
          type="button"
          onClick={() => setShowFilters((s) => !s)}
          aria-expanded={showFilters}
          className="btn btn-secondary px-4"
        >
          <FilterIcon className="size-5" />
          <span className="max-sm:sr-only">Filters</span>
          {tags.length > 0 && (
            <span className="flex size-6 items-center justify-center rounded-full bg-accent text-xs text-white tabular-nums">
              <span className="sr-only">, </span>
              {tags.length}
              <span className="sr-only"> on</span>
            </span>
          )}
        </button>
      </div>

      {showFilters && (
        <div className="slide-in mt-4 flex flex-wrap gap-2" role="group" aria-label="Tags">
          {TAGS.map((t) => (
            <button key={t.id} type="button" aria-pressed={tags.includes(t.id)} onClick={() => toggleTag(t.id)} className={chip(tags.includes(t.id))}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Collections (2026-11-29): each category, and Favorites, as a tile covered with its newest
          recipe photo (the category's tab color when it has none). Tapping one shows only those. */}
      <ul
        data-scroll-row
        aria-label="Collections"
        className="-mx-4 mt-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] md:overflow-visible md:px-0"
      >
        {[...categories.map((c) => ({ key: c.slug, name: c.name, tint: tabClass(c.color), star: false, of: (r: Recipe) => r.category === c.slug })),
          { key: "favorites", name: "Favorites", tint: "bg-tab-mustard", star: true, of: isFavorite }].map((c) => {
          const on = c.star ? favorites : category === c.key;
          const inIt = recipes.filter(c.of);
          const cover = inIt.filter((r) => r.photoPath).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
          return (
            <li key={c.key} className="w-36 shrink-0 snap-start md:w-auto">
              <button
                type="button"
                aria-pressed={on}
                data-wrap="ok"
                onClick={() => (c.star ? setFavorites((f) => !f) : setCategory(on ? null : c.key))}
                className={`block w-full overflow-hidden rounded-card bg-surface text-left shadow-card transition-transform hover:-translate-y-0.5 ${on ? "ring-3 ring-accent" : ""}`}
              >
                <span className={`relative block h-20 md:h-24 ${c.tint}`}>
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element -- a Supabase public URL, shown as is
                    <img src={publicFileUrl("photos", cover.photoPath!)} alt="" loading="lazy" className="size-full object-cover" />
                  )}
                  {c.star && !cover && <StarIcon filled className="absolute inset-0 m-auto size-8" />}
                  {on && (
                    <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-accent text-white">
                      <CheckIcon className="size-4" />
                    </span>
                  )}
                </span>
                <span className="block px-3 pt-2 pb-3">
                  <span className="nowrap flex items-center gap-2 text-sm font-semibold whitespace-nowrap text-fg">
                    <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${c.tint}`} />
                    {c.name}
                  </span>
                  <span className="nowrap block text-sm whitespace-nowrap text-muted tabular-nums">
                    {inIt.length} {inIt.length === 1 ? "recipe" : "recipes"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* What's filtered, each removable, and how many recipes that leaves */}
      {(tags.length > 0 || shown.length < recipes.length) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => toggleTag(t)}
              aria-label={`Remove the ${tagLabel(t)} filter`}
              className="flex items-center gap-1 rounded-full bg-field py-1 pr-2 pl-3 text-sm whitespace-nowrap text-fg"
            >
              {tagLabel(t)}
              <CloseIcon className="size-4 text-muted" />
            </button>
          ))}
          {shown.length < recipes.length && (
            <span className="text-sm whitespace-nowrap text-muted tabular-nums">
              {shown.length} of {recipes.length} recipes
            </span>
          )}
          {(tags.length > 0 || category || favorites) && (
            <button type="button" onClick={clearAll} className="text-sm font-semibold whitespace-nowrap text-accent">
              Clear All
            </button>
          )}
        </div>
      )}

      {shown.length === 0 ? (
        <p className="mt-12 text-center font-hand text-2xl text-muted">
          {recipes.length === 0 ? "no recipes here yet" : favorites && !category && !words.length ? "no favorites yet: tap a recipe’s star" : "nothing matches that"}
        </p>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((r) => (
            <li key={r.id}>
              <LibraryCard recipe={r} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
