"use client";

import { useRef, useState, useTransition } from "react";
import { deleteCategory, reorderCategories, saveCategory, undeleteCategory } from "@/app/actions";
import { CATEGORY_COLORS, type Category, MAX_CATEGORIES, tabClass } from "@/lib/book";
import { useBook } from "./BookContext";
import { useUnlocked } from "./EditOnly";
import { BusyLabel, Spinner, useSaved } from "./Feedback";
import { CheckIcon, GripIcon, PencilIcon, TrashIcon } from "./Icons";

// Settings → Categories (migration 006): this book's categories, in the order of the book's side
// tabs and the Library's collections. Unlocked devices can add (up to 8), rename, recolor, drag to
// reorder (the handle; arrow keys also move a row), and delete one after moving its recipes to
// another. Locked devices see the list.

type Editing = { id?: string; name: string; color: string };

export default function CategoriesEditor({ counts }: { counts: Record<string, number> }) {
  const { id: book, name: bookName, categories } = useBook();
  const unlocked = useUnlocked();
  const [list, setList] = useState<Category[]>(categories);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; moveTo: string } | null>(null);
  const [error, setError] = useState("");
  const [announce, setAnnounce] = useState("");
  const [busy, startBusy] = useTransition();
  const [orderSaved, flashOrder] = useSaved();
  // What's being saved, so a slow save of the order says so.
  const [saving, setSaving] = useState<"order" | "undo" | null>(null);
  // The category just deleted, offered back with Undo until the next change (migration 007).
  const [undo, setUndo] = useState<{ id: string; name: string; to: string; moved: number } | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const before = useRef<Category[]>(categories);

  // Follow the saved list when it changes (after a save, or a change on another device), except
  // mid-drag. Only a new list counts: ending a drag mustn't put back the old order while it saves.
  const [shown, setShown] = useState(categories);
  if (categories !== shown && !drag) {
    setShown(categories);
    setList(categories);
  }

  // Before migration 006 runs, the book has the built-in four and nothing can be saved.
  const ready = !categories[0]?.id.startsWith("default-");
  const canEdit = unlocked && ready;
  const count = (c: Category) => counts[c.slug] ?? 0;
  const recipes = (n: number) => `${n} ${n === 1 ? "recipe" : "recipes"}`;
  const nameOf = (id: string) => list.find((c) => c.id === id)?.name ?? "";

  function run<R extends { ok: true } | { ok: false; error: string }>(
    task: () => Promise<R>,
    after?: (result: Extract<R, { ok: true }>) => void,
    what: "order" | "undo" | null = null,
  ) {
    setError("");
    if (what !== "undo") setUndo(null);
    setSaving(what);
    startBusy(async () => {
      const result = await task();
      setSaving(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      // The action's revalidatePath already sends back the refreshed page; no second refresh.
      after?.(result as Extract<R, { ok: true }>);
    });
  }

  // ---- reordering
  function saveOrder(next: Category[]) {
    const prev = before.current;
    if (next.map((c) => c.id).join() === prev.map((c) => c.id).join()) return;
    run(
      async () => {
        const result = await reorderCategories(book, next.map((c) => c.id));
        if (!result.ok) setList(prev);
        return result;
      },
      flashOrder,
      "order",
    );
  }

  function move(id: string, by: number) {
    setList((l) => {
      const i = l.findIndex((c) => c.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= l.length) return l;
      const next = [...l];
      next.splice(j, 0, ...next.splice(i, 1));
      setAnnounce(`${next[j].name}, position ${j + 1} of ${next.length}`);
      return next;
    });
  }

  function onPointerDown(e: React.PointerEvent, id: string) {
    if (!canEdit || busy) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    before.current = list;
    setError("");
    setDrag(id);
  }

  // The dragged row swaps with a neighbor once the finger passes that neighbor's middle.
  function onPointerMove(e: React.PointerEvent) {
    if (!drag) return;
    const i = list.findIndex((c) => c.id === drag);
    const prev = list[i - 1] && rows.current.get(list[i - 1].id)?.getBoundingClientRect();
    const next = list[i + 1] && rows.current.get(list[i + 1].id)?.getBoundingClientRect();
    if (prev && e.clientY < prev.top + prev.height / 2) move(drag, -1);
    else if (next && e.clientY > next.top + next.height / 2) move(drag, 1);
  }

  function onPointerUp() {
    if (!drag) return;
    setDrag(null);
    saveOrder(list);
  }

  function onKeyDown(e: React.KeyboardEvent, id: string) {
    if (!canEdit || busy || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    const i = list.findIndex((c) => c.id === id);
    const j = i + (e.key === "ArrowUp" ? -1 : 1);
    if (j < 0 || j >= list.length) return;
    before.current = list;
    const next = [...list];
    next.splice(j, 0, ...next.splice(i, 1));
    setList(next);
    setAnnounce(`${next[j].name}, position ${j + 1} of ${next.length}`);
    saveOrder(next);
  }

  // ---- adding, editing, deleting
  function startAdd() {
    const used = new Set(list.map((c) => c.color));
    setDeleting(null);
    setError("");
    setEditing({ name: "", color: CATEGORY_COLORS.find((c) => !used.has(c.id))?.id ?? CATEGORY_COLORS[0].id });
  }

  function startEdit(c: Category) {
    setDeleting(null);
    setError("");
    setEditing({ id: c.id, name: c.name, color: c.color });
  }

  function cancelEdit() {
    const original = editing?.id ? list.find((c) => c.id === editing.id) : undefined;
    const changed = editing && (editing.id ? editing.name !== original?.name || editing.color !== original?.color : editing.name.trim());
    if (changed && !confirm("Discard your changes to this category?")) return;
    setEditing(null);
    setError("");
  }

  function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    const payload = { ...editing, name: editing.name.trim() };
    run(() => saveCategory(book, payload), () => setEditing(null));
  }

  function startDelete(c: Category) {
    setEditing(null);
    setError("");
    setDeleting({ id: c.id, moveTo: list.find((o) => o.id !== c.id)!.id });
  }

  function submitDelete() {
    if (!deleting) return;
    const gone = { id: deleting.id, name: nameOf(deleting.id), to: nameOf(deleting.moveTo) };
    run(
      () => deleteCategory(book, deleting.id, deleting.moveTo),
      ({ moved }) => {
        setDeleting(null);
        setUndo({ ...gone, moved });
      },
    );
  }

  function undoDelete() {
    if (!undo) return;
    const { id } = undo;
    run(() => undeleteCategory(book, id), () => setUndo(null), "undo");
  }

  const form = (title: string, submit: string) =>
    editing && (
      <form onSubmit={submitEdit} className="slide-in rounded-inner bg-field p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">{title}</h3>
          <div className="panel-actions">
            <button type="button" onClick={cancelEdit} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy || !editing.name.trim()} aria-busy={busy} className="btn btn-primary">
              <BusyLabel busy={busy}>{submit}</BusyLabel>
            </button>
          </div>
        </div>
        <label htmlFor="category-name" className="mt-4 block text-sm font-semibold text-muted">
          Name
        </label>
        <input
          id="category-name"
          autoFocus
          value={editing.name}
          maxLength={30}
          onChange={(e) => setEditing({ ...editing, name: e.target.value })}
          placeholder="Breakfast"
          className="mt-1 h-12 w-full rounded-inner bg-surface px-4 text-base outline-none focus:ring-2 focus:ring-accent/30"
        />
        <fieldset className="mt-4">
          <legend className="text-sm font-semibold text-muted">Color</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => {
              const on = editing.color === c.id;
              return (
                <label
                  key={c.id}
                  title={c.label}
                  className={`${c.className} flex size-11 cursor-pointer items-center justify-center rounded-full shadow-card has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${on ? "ring-3 ring-fg/70" : ""}`}
                >
                  <input type="radio" name="category-color" value={c.id} checked={on} onChange={() => setEditing({ ...editing, color: c.id })} className="sr-only" />
                  <span className="sr-only">{c.label}</span>
                  {on && <CheckIcon className="size-5 text-fg" />}
                </label>
              );
            })}
          </div>
        </fieldset>
      </form>
    );

  return (
    <section aria-labelledby="categories" className="rounded-card bg-surface p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="categories" className="mb-1 text-lg font-semibold">
            Categories
          </h2>
          <p className="text-body text-muted">
            For {bookName}, in the book’s order.{" "}
            {busy && saving === "order" ? (
              <span role="status" className="inline-flex items-center gap-1 align-bottom font-medium text-fg">
                <Spinner />
                Saving order…
              </span>
            ) : orderSaved ? (
              <span role="status" className="inline-flex items-center gap-1 align-bottom font-medium text-fg">
                <CheckIcon className="size-4" />
                Order saved
              </span>
            ) : (
              canEdit && "Drag a row’s handle to reorder."
            )}
          </p>
        </div>
        {canEdit && (
          <div className="panel-actions">
            <button
              type="button"
              onClick={startAdd}
              disabled={list.length >= MAX_CATEGORIES || Boolean(editing && !editing.id)}
              className="btn btn-secondary"
            >
              + Add Category
            </button>
          </div>
        )}
      </div>

      {!ready && unlocked && (
        <p className="mt-3 text-body text-muted">Categories can be changed once the database update (migration 006) has been run.</p>
      )}
      {ready && !unlocked && <p className="mt-3 text-body text-muted">Unlock editing in Account to change them.</p>}
      {canEdit && list.length >= MAX_CATEGORIES && <p className="mt-3 text-sm text-muted">A book can have up to {MAX_CATEGORIES} categories.</p>}

      {editing && !editing.id && <div className="mt-4">{form("New Category", "Add Category")}</div>}

      {undo && (
        <div role="status" className="slide-in mt-4 flex flex-wrap items-center justify-between gap-3 rounded-inner bg-field px-4 py-3">
          <p className="text-body">
            Deleted {undo.name}.{undo.moved > 0 && ` Its ${recipes(undo.moved)} ${undo.moved === 1 ? "is" : "are"} in ${undo.to} now.`}
          </p>
          <button type="button" onClick={undoDelete} disabled={busy} aria-busy={busy} className="btn btn-secondary">
            <BusyLabel busy={busy} busyText="Undoing…">Undo</BusyLabel>
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-cover">
          {error}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <ul className="mt-4 divide-y divide-divider" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        {list.map((c) => {
          const n = count(c);
          if (editing?.id === c.id) {
            return (
              <li key={c.id} ref={(el) => void (el ? rows.current.set(c.id, el) : rows.current.delete(c.id))} className="py-3">
                {form(`Edit ${c.name}`, "Save")}
              </li>
            );
          }
          return (
            <li
              key={c.id}
              ref={(el) => void (el ? rows.current.set(c.id, el) : rows.current.delete(c.id))}
              className={`py-2 ${drag === c.id ? "relative z-10 rounded-inner bg-surface shadow-card" : ""}`}
            >
              <div className="flex items-center gap-3">
                {canEdit && (
                  <button
                    type="button"
                    aria-label={`Move ${c.name}. Drag, or use the up and down arrow keys.`}
                    onPointerDown={(e) => onPointerDown(e, c.id)}
                    onKeyDown={(e) => onKeyDown(e, c.id)}
                    className={`-ml-2 flex size-11 shrink-0 touch-none items-center justify-center rounded-full text-muted select-none hover:bg-field ${drag === c.id ? "cursor-grabbing" : "cursor-grab"}`}
                  >
                    <GripIcon className="size-5" />
                  </button>
                )}
                <span aria-hidden className={`${tabClass(c.color)} size-5 shrink-0 rounded-full`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{c.name}</span>
                  <span className="block text-sm text-muted tabular-nums">{recipes(n)}</span>
                </span>
                {canEdit && (
                  <span className="flex shrink-0">
                    <button type="button" onClick={() => startEdit(c)} aria-label={`Edit ${c.name}`} className="flex size-11 items-center justify-center rounded-full text-muted hover:bg-field hover:text-fg">
                      <PencilIcon className="size-5" />
                    </button>
                    {list.length > 1 && (
                      <button type="button" onClick={() => startDelete(c)} aria-label={`Delete ${c.name}`} className="flex size-11 items-center justify-center rounded-full text-muted hover:bg-field hover:text-cover">
                        <TrashIcon className="size-5" />
                      </button>
                    )}
                  </span>
                )}
              </div>

              {deleting?.id === c.id && (
                <div className="slide-in mt-3 rounded-inner bg-field p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-semibold">Delete {c.name}?</h3>
                    <div className="panel-actions">
                      <button type="button" onClick={() => setDeleting(null)} className="btn btn-secondary">
                        Cancel
                      </button>
                      <button type="button" onClick={submitDelete} disabled={busy} aria-busy={busy} className="btn btn-primary">
                        <BusyLabel busy={busy} busyText="Deleting…">
                          Delete Category
                        </BusyLabel>
                      </button>
                    </div>
                  </div>
                  {n > 0 ? (
                    <label className="mt-3 flex flex-wrap items-center gap-2 text-body">
                      Move its {recipes(n)} to
                      <select
                        value={deleting.moveTo}
                        onChange={(e) => setDeleting({ ...deleting, moveTo: e.target.value })}
                        className="h-11 rounded-inner bg-surface px-3 text-base"
                      >
                        {list
                          .filter((o) => o.id !== c.id)
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  ) : (
                    <p className="mt-3 text-body text-muted">It has no recipes. Links to it will open the whole Library.</p>
                  )}
                  {n > 0 && <p className="mt-2 text-sm text-muted">They’ll show under {nameOf(deleting.moveTo)} in the book and the Library.</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
