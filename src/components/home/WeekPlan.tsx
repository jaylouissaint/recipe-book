"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { addMeal, removeMeal } from "@/app/actions";
import type { Meal } from "@/lib/plan";
import type { Recipe } from "@/lib/types";
import { useUnlocked } from "../EditOnly";
import GrocerySheet, { type GrocerySection } from "../kitchen/GrocerySheet";
import { CloseIcon, MinusIcon, PlusIcon } from "../Icons";
import Thumb from "../Thumb";
import { BusyLabel, Skeleton } from "../Feedback";
import { useBook } from "../BookContext";

// This week's meals (docs/DESIGN.md "Home"): today and the next 6 days, each with recipes or a
// plain note ("leftovers"). "Add the week to Groceries" opens the grocery sheet with every planned
// recipe at its planned servings. Days are the browser's own calendar days.

const DAYS = 7;

function localDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dayLabel(day: string, i: number) {
  if (i === 0) return "Today";
  if (i === 1) return "Tomorrow";
  const d = new Date(`${day}T12:00:00`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); // "Wed, Nov 26"
}

// A recipe's ingredients at the planned servings.
function factorFor(meal: Meal, recipe: Recipe) {
  return meal.servings && recipe.servings ? meal.servings / recipe.servings : 1;
}

export default function WeekPlan({ meals: initial, recipes }: { meals: Meal[] | null; recipes: Recipe[] }) {
  const unlocked = useUnlocked();
  const { id: book, path } = useBook();
  const [meals, setMeals] = useState(initial ?? []);
  const [days, setDays] = useState<string[]>([]);
  const [adding, setAdding] = useState<string | null>(null); // the day being added to
  const [sheet, setSheet] = useState(0);
  const [error, setError] = useState("");
  const addDialog = useRef<HTMLDialogElement>(null);
  const groceryDialog = useRef<HTMLDialogElement>(null);
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);

  useEffect(() => setMeals(initial ?? []), [initial]);
  // Today in this browser's time zone (the server doesn't know it).
  useEffect(() => {
    const now = new Date();
    setDays(Array.from({ length: DAYS }, (_, i) => localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i))));
  }, []);

  if (initial === null) {
    return (
      <section aria-labelledby="week" className="rounded-card bg-surface p-6 shadow-card">
        <h2 id="week" className="text-2xl font-medium">
          This week
        </h2>
        <p className="mt-2 text-body text-muted">Planning the week needs a one-time database update (migration 002). See docs/HANDOFF.md.</p>
      </section>
    );
  }

  const week = meals.filter((m) => days.includes(m.day));
  const sections: GrocerySection[] = week.flatMap((m) => {
    const r = m.recipeId ? byId.get(m.recipeId) : undefined;
    return r && r.ingredientGroups.length
      ? [{ title: `${dayLabel(m.day, days.indexOf(m.day))}: ${r.title}`, recipe: r, factor: factorFor(m, r) }]
      : [];
  });

  function openAdd(day: string) {
    setError("");
    setAdding(day);
    addDialog.current?.showModal();
  }

  async function remove(meal: Meal) {
    setError("");
    setMeals((list) => list.filter((m) => m.id !== meal.id));
    const r = await removeMeal(book, meal.id);
    if (!r.ok) {
      setMeals((list) => [...list, meal]);
      setError(r.error);
    }
  }

  return (
    <section aria-labelledby="week">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="week" className="text-xl font-medium md:text-2xl">
          This week
        </h2>
        {sections.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setSheet((n) => n + 1);
              groceryDialog.current?.showModal();
            }}
            aria-label="Add the week to Groceries"
            className="btn btn-primary"
          >
            {/* Short on phones, where the heading and button share a narrow row */}
            <span className="md:hidden">+ Groceries</span>
            <span className="hidden md:inline">Add the Week to Groceries</span>
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mb-3 rounded-inner bg-field px-4 py-2 text-sm text-cover">
          {error}
        </p>
      )}
      <ol data-scroll-row aria-busy={days.length === 0 || undefined} className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 md:-mx-8 md:scroll-px-8 md:px-8">
        {/* Until the browser's own date is known: seven day-shaped placeholders */}
        {days.length === 0 &&
          Array.from({ length: DAYS }, (_, i) => (
            <li key={i} aria-hidden className="w-44 shrink-0 rounded-card bg-surface p-3 shadow-card md:w-56 md:p-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="mt-3 h-10 w-full" />
              <Skeleton className="mt-3 h-4 w-12" />
            </li>
          ))}
        {days.map((day, i) => {
          const today = meals.filter((m) => m.day === day);
          return (
            <li key={day} className="flex w-44 shrink-0 snap-start flex-col rounded-card bg-surface p-3 shadow-card md:w-56 md:p-4">
              <h3 className={`text-sm font-semibold tracking-widest whitespace-nowrap uppercase tabular-nums ${i === 0 ? "text-accent" : "text-muted"}`}>{dayLabel(day, i)}</h3>
              <ul className="mt-2 flex-1 space-y-2">
                {today.map((m) => {
                  const r = m.recipeId ? byId.get(m.recipeId) : undefined;
                  return (
                    <li key={m.id} className="flex items-center gap-2">
                      {r ? (
                        <Link href={path(`/recipe/${r.slug}`)} className="flex min-w-0 flex-1 items-center gap-2">
                          <Thumb recipe={r} className="size-10 shrink-0" />
                          <span className="min-w-0">
                            <span className="block truncate font-hand text-lg leading-6 text-ink">{r.title}</span>
                            {m.servings && <span className="block text-xs whitespace-nowrap text-muted tabular-nums">serves {m.servings}</span>}
                          </span>
                        </Link>
                      ) : (
                        <span className="min-w-0 flex-1 truncate font-hand text-lg text-ink">{m.note || "a recipe that was deleted"}</span>
                      )}
                      {unlocked && (
                        <button
                          type="button"
                          onClick={() => remove(m)}
                          aria-label={`Remove ${r?.title ?? m.note} from ${dayLabel(day, i)}`}
                          className="shrink-0 rounded-full p-2 text-muted hover:bg-field"
                        >
                          <CloseIcon className="size-4" />
                        </button>
                      )}
                    </li>
                  );
                })}
                {today.length === 0 && <li className="font-hand text-lg text-muted">nothing yet</li>}
              </ul>
              {unlocked && (
                <button type="button" onClick={() => openAdd(day)} className="mt-3 self-start text-sm font-semibold text-accent">
                  + Add
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <dialog
        ref={addDialog}
        onClick={(e) => e.target === addDialog.current && addDialog.current.close()}
        onClose={() => setAdding(null)}
        aria-label="Add a meal"
        className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-lg rounded-t-sheet bg-surface p-0 text-fg backdrop:bg-black/30 md:mb-auto md:rounded-sheet"
      >
        {adding && (
          <AddMeal
            key={adding}
            day={adding}
            label={dayLabel(adding, days.indexOf(adding))}
            recipes={recipes}
            onCancel={() => addDialog.current?.close()}
            onAdded={(meal) => {
              setMeals((list) => [...list, meal]);
              addDialog.current?.close();
            }}
          />
        )}
      </dialog>

      <dialog
        ref={groceryDialog}
        onClick={(e) => e.target === groceryDialog.current && groceryDialog.current.close()}
        aria-label="Add the week to Groceries"
        className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-lg rounded-t-sheet bg-surface p-0 text-fg backdrop:bg-black/30 md:mb-auto md:rounded-sheet"
      >
        {sheet > 0 && <GrocerySheet key={sheet} heading="The week’s groceries" sections={sections} close={() => groceryDialog.current?.close()} />}
      </dialog>
    </section>
  );
}

// Pick a recipe (and how many it should serve) or write a note, for one day.
function AddMeal({
  day,
  label,
  recipes,
  onAdded,
  onCancel,
}: {
  day: string;
  label: string;
  recipes: Recipe[];
  onAdded: (meal: Meal) => void;
  onCancel: () => void;
}) {
  const [query, setQuery] = useState("");
  const { id: book } = useBook();
  const [picked, setPicked] = useState<Recipe | null>(null);
  const [servings, setServings] = useState<number | null>(null);
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = recipes.filter((r) => words.every((w) => r.title.toLowerCase().includes(w)));

  function save(meal: { recipeId?: string; note?: string; servings?: number }) {
    setError("");
    startSaving(async () => {
      const r = await addMeal(book, { day, ...meal });
      if (r.ok) onAdded(r.meal);
      else setError(r.error);
    });
  }

  function cancel() {
    if (note.trim() && !confirm("Discard the note you wrote?")) return;
    onCancel();
  }

  return (
    <div className="flex max-h-[85dvh] flex-col">
      <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-divider" />
      {/* Heading with its actions at the top right; on phones they drop below it. */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-4">
        <h2 className="font-serif text-3xl">Add to {label}</h2>
        <div className="panel-actions">
          <button type="button" onClick={cancel} className="btn btn-secondary">
            Cancel
          </button>
          {noting ? (
            <button type="submit" form="meal-note" disabled={saving || !note.trim()} aria-busy={saving} className="btn btn-primary">
              <BusyLabel busy={saving} busyText="Adding…">
                Add Note
              </BusyLabel>
            </button>
          ) : (
            <button
              type="button"
              disabled={!picked || saving}
              aria-busy={saving}
              onClick={() => picked && save({ recipeId: picked.id, servings: servings ?? undefined })}
              className="btn btn-primary"
            >
              <BusyLabel busy={saving} busyText="Adding…">
                Add Meal
              </BusyLabel>
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mx-6 mt-3 rounded-inner bg-field px-4 py-3 text-sm text-cover">
          {error}
        </p>
      )}

      {picked ? (
        <div className="px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3">
            <Thumb recipe={picked} className="size-14 shrink-0" />
            <p className="min-w-0 flex-1 font-hand text-2xl text-ink">{picked.title}</p>
            <button type="button" onClick={() => setPicked(null)} className="text-sm whitespace-nowrap text-muted underline underline-offset-4">
              Change
            </button>
          </div>
          {picked.servings != null && (
            <div className="mt-6 flex items-center gap-4">
              <span className="text-body">Serves</span>
              <button
                type="button"
                onClick={() => setServings((s) => Math.max(1, (s ?? picked.servings!) - 1))}
                aria-label="Fewer servings"
                className="flex size-10 items-center justify-center rounded-full bg-field"
              >
                <MinusIcon className="size-5" />
              </button>
              <span className="w-8 text-center font-hand text-2xl text-ink tabular-nums">{servings ?? picked.servings}</span>
              <button
                type="button"
                onClick={() => setServings((s) => Math.min(100, (s ?? picked.servings!) + 1))}
                aria-label="More servings"
                className="flex size-10 items-center justify-center rounded-full bg-field"
              >
                <PlusIcon className="size-5" />
              </button>
            </div>
          )}
          {!picked.ingredientGroups.length && (
            <p className="mt-4 text-sm text-muted">This recipe has no typed ingredients yet, so it won’t add anything to Groceries.</p>
          )}
        </div>
      ) : noting ? (
        <form
          id="meal-note"
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim()) save({ note: note.trim() });
          }}
          className="slide-in px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            autoFocus
            placeholder="leftovers, eating out…"
            aria-label="A note for the day"
            className="h-12 w-full rounded-full bg-field px-4 font-hand text-xl text-ink outline-none placeholder:font-sans placeholder:text-body focus:ring-2 focus:ring-accent/30"
          />
          <button
            type="button"
            onClick={() => {
              if (note.trim() && !confirm("Discard the note you wrote?")) return;
              setNote("");
              setNoting(false);
            }}
            className="mt-3 text-sm font-semibold whitespace-nowrap text-accent"
          >
            Pick a Recipe Instead
          </button>
        </form>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a recipe"
            aria-label="Find a recipe"
            className="h-12 w-full rounded-full bg-field px-4 text-base outline-none focus:ring-2 focus:ring-accent/30"
          />
          <button type="button" onClick={() => setNoting(true)} className="mt-3 text-sm font-semibold whitespace-nowrap text-accent">
            + Add Note
          </button>
          <ul className="mt-2 divide-y divide-divider" data-wrap="ok">
            {shown.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPicked(r);
                    setServings(null);
                  }}
                  className="flex w-full items-center gap-3 py-3 text-left"
                >
                  <Thumb recipe={r} className="size-10 shrink-0" />
                  <span className="font-hand text-xl text-ink">{r.title}</span>
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="py-4 text-center font-hand text-xl text-muted">nothing matches that</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
