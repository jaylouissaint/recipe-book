"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { lockEditing, unlockEditing } from "@/app/actions";
import { BOOKS, type BookId } from "@/lib/books";
import { useUnlocked } from "./EditOnly";
import { BusyLabel } from "./Feedback";

// Unlock editing for one book. Each book has its own write key, which only changes that book.
export default function UnlockForm({ book }: { book: BookId }) {
  const unlocked = useUnlocked(book);
  const router = useRouter();
  const [state, unlock, unlocking] = useActionState(unlockEditing, null);
  const [locking, startLock] = useTransition();
  const { name } = BOOKS[book];

  if (unlocked) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body">
          <span className="font-semibold">{name}</span>: <span className="font-semibold text-accent">unlocked</span> on
          this device
        </p>
        <button
          type="button"
          disabled={locking}
          aria-busy={locking}
          onClick={() =>
            startLock(async () => {
              await lockEditing(book);
              router.refresh();
            })
          }
          className="btn btn-secondary"
        >
          <BusyLabel busy={locking} busyText="Locking…">
            Lock
          </BusyLabel>
        </button>
      </div>
    );
  }

  return (
    <form action={unlock}>
      <input type="hidden" name="book" value={book} />
      <p className="text-body">
        <span className="font-semibold">{name}</span>: <span className="text-muted">locked</span>
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Write key for {name}</span>
          <input
            name="key"
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={`Write key for ${name}`}
            className="h-11 w-full rounded-full bg-field px-6 text-base outline-none focus:ring-2 focus:ring-accent/30"
          />
        </label>
        <button
          type="submit"
          disabled={unlocking}
          aria-busy={unlocking}
          className="btn btn-primary"
        >
          <BusyLabel busy={unlocking} busyText="Checking…">
            Unlock
          </BusyLabel>
        </button>
      </div>
      {state && !state.ok && (
        <p role="alert" className="mt-2 text-sm text-cover">
          {state.error}
        </p>
      )}
    </form>
  );
}
