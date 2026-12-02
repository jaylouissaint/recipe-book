"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

// A date and time in this device's own time zone ("Nov 30, 2026, 3:04 PM"); the server, which
// doesn't know it, renders the date in UTC until the page is live.
export default function LocalTime({ iso }: { iso: string }) {
  const d = new Date(iso);
  const text = useSyncExternalStore(
    noop,
    () => d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
    () => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
  );
  return <time dateTime={iso}>{text}</time>;
}
