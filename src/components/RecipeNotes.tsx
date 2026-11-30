"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveRecipe } from "@/app/actions";
import type { Recipe } from "@/lib/types";
import { recipePayload } from "@/lib/uploadPhoto";
import { useBook } from "./BookContext";
import { useUnlocked } from "./EditOnly";
import { BusyLabel, useSaved } from "./Feedback";

// Notes near the top of the recipe page (2026-11-29), where they're seen before cooking. They're
// the recipe's notes field, one note per line; "+ Add Note" puts a dated line at the top
// ("Nov 29, 2026 — Used less sugar"), so the newest comes first. Lines without a date (older notes,
// or ones typed on the writing page) show as they are. No database change.
const DATED = /^([A-Z][a-z]{2} \d{1,2}, \d{4}) — (.+)$/;

export default function RecipeNotes({ recipe }: { recipe: Recipe }) {
  const unlocked = useUnlocked();
  const { id: book } = useBook();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();
  const [saved, flash] = useSaved();
  const lines = (recipe.notes ?? "").split(/\n+/).map((l) => l.trim()).filter(Boolean);

  if (!lines.length && !unlocked) return null;

  function cancel() {
    if (text.trim() && !confirm("Discard this note?")) return;
    setAdding(false);
    setText("");
    setError("");
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const note = text.trim().replace(/\s*\n+\s*/g, " ");
    if (!note) return;
    const date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    setError("");
    startSaving(async () => {
      const result = await saveRecipe(book, { ...recipePayload(recipe), notes: [`${date} — ${note}`, ...lines].join("\n") });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setAdding(false);
      setText("");
      flash();
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="notes" className="mt-6 max-w-3xl rounded-card bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="notes" className="text-xl font-medium">
          Notes
        </h2>
        {unlocked &&
          (adding ? (
            <div className="panel-actions">
              <button type="button" onClick={cancel} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" form="add-note" disabled={saving || !text.trim()} aria-busy={saving} className="btn btn-primary">
                <BusyLabel busy={saving}>Save Note</BusyLabel>
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setAdding(true)} className="btn btn-secondary">
              <BusyLabel busy={false} saved={saved}>
                + Add Note
              </BusyLabel>
            </button>
          ))}
      </div>

      {adding && (
        <form id="add-note" onSubmit={save} className="slide-in mt-4">
          <label htmlFor="add-note-text" className="sr-only">
            New note
          </label>
          <input
            id="add-note-text"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Used less sugar"
            className="h-12 w-full rounded-inner bg-field px-4 font-hand text-xl text-ink outline-none focus:ring-2 focus:ring-accent/30"
          />
          <p className="mt-2 text-sm text-muted">Saved with today’s date, at the top.</p>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-cover">
          {error}
        </p>
      )}

      {lines.length > 0 ? (
        <ul className="mt-3 divide-y divide-divider">
          {lines.map((line, i) => {
            const m = line.match(DATED);
            return (
              <li key={i} className="py-2">
                {m && <p className="text-sm text-muted tabular-nums">{m[1]}</p>}
                <p className="font-hand text-xl leading-8 text-ink">{m ? m[2] : line}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        !adding && <p className="mt-2 text-body text-muted">What you changed, and how it turned out.</p>
      )}
    </section>
  );
}
