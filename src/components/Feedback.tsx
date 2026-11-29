"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon } from "./Icons";

// Saving feedback (docs/DESIGN.md "Design system"): while saving, a button is disabled and shows a
// small spinner (aria-busy); after success it shows "Saved" with a check for about two seconds. A
// failed save never shows "Saved". Success messages fade away after about five seconds; errors stay
// until the next action.

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className={`animate-spin ${className}`}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.4" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

// "Saved" for two seconds after `flash()`.
export function useSaved(ms = 2000): [boolean, () => void] {
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const flash = useCallback(() => {
    clearTimeout(timer.current);
    setSaved(true);
    timer.current = setTimeout(() => setSaved(false), ms);
  }, [ms]);
  return [saved, flash];
}

// A button's label: the spinner and `busyText` while working, "Saved" with a check after success,
// otherwise its own label. Put aria-busy={busy} on the button itself.
export function BusyLabel({
  busy,
  saved = false,
  busyText = "Saving…",
  savedText = "Saved",
  children,
}: {
  busy: boolean;
  saved?: boolean;
  busyText?: string;
  savedText?: string;
  children: React.ReactNode;
}) {
  if (busy) {
    return (
      <>
        <Spinner />
        {busyText}
      </>
    );
  }
  if (saved) {
    return (
      <>
        <CheckIcon className="size-4" />
        <span role="status">{savedText}</span>
      </>
    );
  }
  return <>{children}</>;
}

// A success message that fades in, then fades away after about five seconds.
export function Notice({ message, onDone, className = "" }: { message: string; onDone: () => void; className?: string }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => done.current(), 5000);
    return () => clearTimeout(t);
  }, [message]);
  return (
    <p role="status" className={`fade-notice ${className}`}>
      {message}
    </p>
  );
}

// Grey placeholder shapes while a page loads, in the page's own layout. Screen readers hear
// "Loading…". The look check fails if one is still showing once the page has loaded.
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`skeleton ${className}`} />;
}

export function Loading({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div aria-busy="true" className={className}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  );
}
