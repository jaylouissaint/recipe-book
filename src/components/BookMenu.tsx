"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BOOKS, BOOK_IDS, bookPath, fromPath } from "@/lib/books";
import { useBook } from "./BookContext";
import { useUnlocked } from "./EditOnly";
import { ChevronRightIcon, GearIcon, HelpIcon, PersonIcon, SwapIcon } from "./Icons";

// The top right of every page (docs/DESIGN.md "Getting around", 2026-11-30): How to Use, and a round
// badge with the book's initial that opens the book menu: switch to the other book, Account (who's
// using this, write keys), Settings (categories) and How to Use. In the sidebar it sits at the
// bottom and opens upward.

export function HelpButton({ className = "" }: { className?: string }) {
  const { path } = useBook();
  return (
    <Link href={path("/help")} aria-label="How to Use" title="How to Use" className={`flex size-11 items-center justify-center rounded-full text-fg hover:bg-field hover:text-accent ${className}`}>
      <HelpIcon className="size-6" />
    </Link>
  );
}

export default function BookMenu({ up = false, wide = false }: { up?: boolean; wide?: boolean }) {
  const book = useBook();
  const unlocked = useUnlocked();
  const pathname = fromPath(usePathname()).path;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const other = BOOK_IDS.find((id) => id !== book.id)!;
  const initial = BOOKS[book.id].owner.charAt(0);
  const here = pathname.startsWith("/account") || pathname.startsWith("/settings");

  // Closes on a tap outside, Escape, or going to another page.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const item = "flex items-center gap-3 border-t border-divider px-4 py-3 text-body text-fg hover:bg-field";
  return (
    <div ref={box} className={`relative ${wide ? "w-full" : ""}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${book.name} menu`}
        title={book.name}
        className={
          wide
            ? `flex w-full items-center gap-3 rounded-inner px-3 py-2 text-body hover:bg-field ${here || open ? "bg-field font-semibold" : "text-fg"}`
            : "flex size-11 items-center justify-center rounded-full"
        }
      >
        <span
          aria-hidden
          className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-body font-semibold text-white ${here || open ? "ring-2 ring-accent ring-offset-2 ring-offset-page" : ""}`}
        >
          {initial}
        </span>
        {wide && <span className="truncate">{book.name}</span>}
      </button>

      {open && (
        <div
          className={`slide-in absolute right-0 z-40 w-72 overflow-hidden rounded-card bg-surface shadow-[0_12px_40px_rgb(28_27_25/0.18)] ring-1 ring-black/5 ${
            up ? "bottom-full left-0 mb-2" : "top-full mt-2"
          }`}
        >
          <div className="bg-field px-4 py-3">
            <p className="font-semibold">{book.name}</p>
            <p className="text-sm text-muted">{unlocked ? "Editing unlocked on this device" : "Read only on this device"}</p>
          </div>
          <nav aria-label={`${book.name} menu`}>
            <Link
              href={bookPath(other, "/")}
              onClick={() => {
                document.cookie = `rb_book=${other}; path=/; max-age=31536000; samesite=lax`;
              }}
              className={item}
            >
              <SwapIcon className="size-5 shrink-0" />
              Switch to {BOOKS[other].name}
            </Link>
            <Link href={book.path("/account")} aria-current={pathname.startsWith("/account") ? "page" : undefined} className={item}>
              <PersonIcon className="size-5 shrink-0" />
              <span className="min-w-0 flex-1">
                Account
                <span className="block text-sm text-muted">Who’s using this, write keys</span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-muted" />
            </Link>
            <Link href={book.path("/settings")} aria-current={pathname.startsWith("/settings") ? "page" : undefined} className={item}>
              <GearIcon className="size-5 shrink-0" />
              <span className="min-w-0 flex-1">
                Settings
                <span className="block text-sm text-muted">Categories</span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-muted" />
            </Link>
            <Link href={book.path("/help")} className={item}>
              <HelpIcon className="size-5 shrink-0" />
              <span className="flex-1">How to Use</span>
              <ChevronRightIcon className="size-4 shrink-0 text-muted" />
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
