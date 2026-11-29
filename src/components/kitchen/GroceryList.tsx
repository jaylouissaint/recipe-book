"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { addGroceries, checkGrocery, clearGroceries } from "@/app/actions";
import type { GroceryItem } from "@/lib/groceries";
import { publicFileUrl } from "@/lib/storage";
import { useUnlocked } from "../EditOnly";
import { CartIcon, CloseIcon, PlusIcon } from "../Icons";
import { useOnline } from "../Offline";
import { useBook } from "../BookContext";
import { Spinner } from "../Feedback";

// Check-offs that couldn't be saved yet (no signal in the store), by item id. Kept in this browser
// and sent when the connection is back; until then the list shows them as checked.
const PENDING = "rb-grocery-pending";
type Pending = Record<string, boolean>;

function readPending(): Pending {
  try {
    return JSON.parse(localStorage.getItem(PENDING) ?? "{}");
  } catch {
    return {};
  }
}

function writePending(p: Pending) {
  try {
    if (Object.keys(p).length) localStorage.setItem(PENDING, JSON.stringify(p));
    else localStorage.removeItem(PENDING);
  } catch {}
}

const OFFLINE = "You’re offline. Adding and clearing work again when you’re back online.";

// Groceries (docs/DESIGN.md): one list, not sorted by aisle or date. Check things off at the
// store; "Group by recipe" is optional. Changes show at once and save in the background, and
// check-offs made with no signal save when it's back.
export default function GroceryList({ initial }: { initial: GroceryItem[] }) {
  const router = useRouter();
  const unlocked = useUnlocked();
  const { id: book, path } = useBook();
  const [items, setItems] = useState(initial);
  const [grouped, setGrouped] = useState(false);
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false); // the "Add an item" field is open
  const [error, setError] = useState("");
  const [busy, startBusy] = useTransition();
  const [waiting, setWaiting] = useState(0);
  const online = useOnline();

  // The list as the server has it, with check-offs still waiting to save on top.
  useEffect(() => {
    const pending = readPending();
    setItems(initial.map((i) => (i.id in pending ? { ...i, checked: pending[i.id] } : i)));
    setWaiting(Object.keys(pending).length);
  }, [initial]);

  const remember = useCallback((id: string, checked: boolean) => {
    const pending = { ...readPending(), [id]: checked };
    writePending(pending);
    setWaiting(Object.keys(pending).length);
  }, []);

  // Send waiting check-offs whenever there's a connection.
  useEffect(() => {
    if (!online || !unlocked) return;
    const pending = readPending();
    const ids = Object.keys(pending);
    if (!ids.length) return;
    (async () => {
      for (const id of ids) {
        try {
          const r = await checkGrocery(book, id, pending[id]);
          if (!r.ok) setError(r.error);
        } catch {
          return; // still no connection: try again next time
        }
        const left = readPending();
        if (left[id] === pending[id]) delete left[id];
        writePending(left);
        setWaiting(Object.keys(left).length);
      }
    })();
  }, [online, unlocked, book]);
  useEffect(() => {
    try {
      setGrouped(localStorage.getItem("rb-groceries-grouped") === "1");
    } catch {}
  }, []);

  function setGroupedSaved(on: boolean) {
    setGrouped(on);
    try {
      localStorage.setItem("rb-groceries-grouped", on ? "1" : "0");
    } catch {}
  }

  function toggle(item: GroceryItem) {
    if (!unlocked) return;
    setError("");
    const checked = !item.checked;
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, checked } : i)));
    if (!navigator.onLine) return remember(item.id, checked);
    checkGrocery(book, item.id, checked).then(
      (r) => {
        if (r.ok) return;
        setItems((list) => list.map((i) => (i.id === item.id ? { ...i, checked: item.checked } : i)));
        setError(r.error);
      },
      () => remember(item.id, checked), // no connection after all: save it later
    );
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const lines = [text.trim()].filter(Boolean);
    if (!lines.length) return;
    setError("");
    if (!navigator.onLine) return setError(OFFLINE);
    startBusy(async () => {
      const r = await addGroceries(book, lines).catch(() => ({ ok: false as const, error: OFFLINE }));
      if (!r.ok) return setError(r.error);
      setItems((list) => [...list, ...r.items.map((i) => ({ ...i, recipe: null }))]);
      setText("");
    });
  }

  function clear(onlyChecked: boolean) {
    if (!onlyChecked && !confirm("Clear the whole list?")) return;
    setError("");
    if (!navigator.onLine) return setError(OFFLINE);
    startBusy(async () => {
      const r = await clearGroceries(book, onlyChecked).catch(() => ({ ok: false as const, error: OFFLINE }));
      if (!r.ok) return setError(r.error);
      setItems((list) => (onlyChecked ? list.filter((i) => !i.checked) : []));
      router.refresh();
    });
  }

  // Checked items move to the bottom, so what's left to buy stays at the top.
  const ordered = [...items.filter((i) => !i.checked), ...items.filter((i) => i.checked)];
  const sections = grouped ? groupByRecipe(ordered) : [{ key: "all", title: "", slug: "", items: ordered }];
  const anyChecked = items.some((i) => i.checked);

  return (
    <>
      {/* Heading with its actions at the top right; on phones they drop below it. */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl leading-none md:text-5xl">Groceries</h1>
        {unlocked && (
          <div className="panel-actions gap-x-6 text-body font-semibold text-accent">
            {items.length > 0 && (
              <>
                <button type="button" onClick={() => clear(true)} disabled={busy || !anyChecked} className="whitespace-nowrap disabled:opacity-40">
                  Clear Checked
                </button>
                <button type="button" onClick={() => clear(false)} disabled={busy} className="whitespace-nowrap">
                  Clear All
                </button>
              </>
            )}
            {!adding && (
              <button type="button" onClick={() => setAdding(true)} className="btn btn-primary">
                + Add Item
              </button>
            )}
          </div>
        )}
      </div>

      {!unlocked && (
        <p className="mb-4 rounded-inner bg-field px-4 py-3 text-body">
          This is the list read-only.{" "}
          <Link href={path("/settings")} className="font-semibold text-accent underline underline-offset-4">
            Unlock in Settings
          </Link>{" "}
          to check things off and add to it.
        </p>
      )}

      {unlocked && adding && (
        <form onSubmit={add} className="slide-in mb-4 flex items-center gap-2 rounded-full bg-surface pr-2 pl-6 shadow-card focus-within:ring-2 focus-within:ring-accent">
          <label className="sr-only" htmlFor="grocery-add">
            Add an item
          </label>
          <input
            id="grocery-add"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add an item, e.g. 1 dozen eggs"
            autoComplete="off"
            autoFocus
            className="h-14 min-w-0 flex-1 bg-transparent font-hand text-xl text-ink outline-none placeholder:font-sans placeholder:text-body placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            aria-busy={busy}
            aria-label="Add to the list"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-white disabled:opacity-40"
          >
            {busy ? <Spinner className="size-5" /> : <PlusIcon className="size-5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (text.trim() && !confirm("Discard the item you typed?")) return;
              setText("");
              setAdding(false);
            }}
            aria-label="Close"
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-field"
          >
            <CloseIcon className="size-5" />
          </button>
        </form>
      )}

      {waiting > 0 && (
        <p role="status" className="mb-4 rounded-inner bg-field px-4 py-3 text-body">
          {waiting} check-off{waiting === 1 ? "" : "s"} saved on this device, sent when you’re back online.
        </p>
      )}

      {error && (
        <p role="alert" className="mb-4 rounded-inner bg-field px-4 py-3 text-body text-cover">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <div className="flex flex-col items-center rounded-card bg-surface px-6 py-12 text-center shadow-card">
          <CartIcon className="size-10 text-muted" />
          <p className="mt-4 font-hand text-2xl text-ink">your list is empty</p>
          <p className="mt-2 max-w-sm text-body text-muted">
            “Add to Groceries” on any recipe puts its ingredients here, ready to check off at the store.
          </p>
        </div>
      ) : (
        <>
          <label className="mb-3 flex w-fit cursor-pointer items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={grouped} onChange={(e) => setGroupedSaved(e.target.checked)} className="size-4 accent-accent" />
            Group by recipe
          </label>
          {sections.map((s) => (
            <section key={s.key} className="mb-6" aria-label={s.title || "Grocery list"}>
              {grouped && (
                <h2 className="mb-2 text-xs font-semibold tracking-widest text-muted uppercase">
                  {s.slug ? <Link href={path(`/recipe/${s.slug}`)} className="hover:underline">{s.title}</Link> : s.title}
                </h2>
              )}
              <ul className="space-y-2">
                {s.items.map((item) => (
                  <li key={item.id}>
                    <Row item={item} onToggle={() => toggle(item)} canCheck={unlocked} showRecipe={!grouped} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </>
  );
}

function Row({ item, onToggle, canCheck, showRecipe }: { item: GroceryItem; onToggle: () => void; canCheck: boolean; showRecipe: boolean }) {
  const { path } = useBook();
  return (
    <div className={`flex items-center gap-3 rounded-card bg-surface py-2 pr-2 pl-4 shadow-card`}>
      <label className={`flex min-h-12 flex-1 items-center gap-3 ${canCheck ? "cursor-pointer" : ""}`}>
        <input type="checkbox" checked={item.checked} onChange={onToggle} disabled={!canCheck} className="size-5 shrink-0 accent-accent" />
        <span className={`font-hand text-xl ${item.checked ? "text-muted line-through" : "text-ink"}`}>{item.text}</span>
      </label>
      {showRecipe && item.recipe && (
        <Link href={path(`/recipe/${item.recipe.slug}`)} title={item.recipe.title} aria-label={`From ${item.recipe.title}`} className="shrink-0">
          {item.recipe.photoPath ? (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs, shown as is
            <img src={publicFileUrl("photos", item.recipe.photoPath)} alt="" className="size-10 rounded-inner object-cover" />
          ) : (
            <span className="flex size-10 items-center justify-center rounded-inner bg-field font-hand text-xl text-ink">
              {item.recipe.title.trim().charAt(0).toUpperCase()}
            </span>
          )}
        </Link>
      )}
    </div>
  );
}

function groupByRecipe(items: GroceryItem[]) {
  const sections: { key: string; title: string; slug: string; items: GroceryItem[] }[] = [];
  for (const item of items) {
    const key = item.recipe?.id ?? "own";
    let s = sections.find((x) => x.key === key);
    if (!s) {
      s = { key, title: item.recipe?.title ?? "Added by hand", slug: item.recipe?.slug ?? "", items: [] };
      sections.push(s);
    }
    s.items.push(item);
  }
  return sections;
}
