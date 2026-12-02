"use client";

import { useEffect, useState } from "react";
import { type SaveProblem, recentProblems } from "@/app/actions";
import { useBook } from "./BookContext";
import { useUnlocked } from "./EditOnly";
import LocalTime from "./LocalTime";
import { Spinner } from "./Feedback";

const ACTIONS: Record<string, string> = {
  save: "Saving a recipe",
  delete: "Deleting a recipe",
  undelete: "Undoing a delete",
  "version-restore": "Restoring a version",
  "upload-url": "Adding a photo or file",
  cooked: "Marking as cooked",
  "groceries-add": "Adding groceries",
  "grocery-check": "Checking off a grocery",
  "groceries-clear": "Clearing groceries",
  "plan-add": "Planning a meal",
  "plan-remove": "Removing a meal",
  "category-save": "Saving a category",
  "category-reorder": "Reordering categories",
  "category-delete": "Deleting a category",
  "category-undelete": "Undoing a category delete",
};

// Account → Recent problems (unlocked devices): the book's last 20 failed saves, as save-recipe
// recorded them (migration 007). Failures that never reached it are in the website's Vercel logs.
export default function RecentProblems() {
  const { id: book, name } = useBook();
  const unlocked = useUnlocked();
  const [state, setState] = useState<{ problems: SaveProblem[] } | { error: string } | null>(null);

  useEffect(() => {
    if (!unlocked) return;
    let live = true;
    recentProblems(book).then((r) => live && setState(r.ok ? { problems: r.problems } : { error: r.error }));
    return () => {
      live = false;
    };
  }, [book, unlocked]);

  if (!unlocked) return null;
  return (
    <section aria-labelledby="problems" className="rounded-card bg-surface p-6 shadow-card">
      <h2 id="problems" className="mb-1 text-lg font-semibold">
        Recent Problems
      </h2>
      <p className="mb-4 text-body text-muted">Changes to {name} that couldn’t be saved, newest first.</p>
      {state === null ? (
        <p className="flex items-center gap-2 text-body text-muted">
          <Spinner /> Loading…
        </p>
      ) : "error" in state ? (
        <p className="text-body text-muted">Couldn’t load them. {state.error}</p>
      ) : state.problems.length === 0 ? (
        <p className="text-body">None recorded.</p>
      ) : (
        <ul className="divide-y divide-divider">
          {state.problems.map((p, i) => (
            <li key={i} className="py-3 first:pt-0 last:pb-0">
              <p className="text-sm text-muted">
                <LocalTime iso={p.at} /> · {ACTIONS[p.action] ?? p.action}
              </p>
              <p className="text-body break-words">{p.message}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
