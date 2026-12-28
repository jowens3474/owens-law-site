"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  TRIED_STORAGE_KEY,
  countTried,
  parseTried,
  toggleTried,
} from "@/lib/food-core.mjs";

// The reader's "Tried It" checklist: a list of spot ids kept in this
// browser's localStorage. It is keyed on spot ids, not ranks, so re-ranking a
// list never moves a checkmark, and a spot on two lists is tried on both.
//
// The store hands React the raw saved string. The server (and the first
// browser render) sees an empty checklist, so the page hydrates without a
// mismatch and then fills in.

const EMPTY = "[]";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Another tab changed the checklist.
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === TRIED_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

// What the page shows when storage is blocked (private modes, strict
// settings): the checklist still works until the reader leaves the page.
let unsaved: string | null = null;

function readSaved(): string {
  if (unsaved !== null) return unsaved;
  try {
    return window.localStorage.getItem(TRIED_STORAGE_KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}
const readOnServer = () => EMPTY;

function save(tried: string[]) {
  const value = JSON.stringify(tried);
  try {
    window.localStorage.setItem(TRIED_STORAGE_KEY, value);
    unsaved = null;
  } catch {
    unsaved = value;
  }
  for (const notify of listeners) notify();
}

function useTried(): string[] {
  const raw = useSyncExternalStore(subscribe, readSaved, readOnServer);
  return useMemo(() => parseTried(raw), [raw]);
}

// The toggle on one entry. `name` makes the button's label specific for
// screen readers ("Tried it: Elvie's").
export function TriedToggle({ spotId, name }: { spotId: string; name: string }) {
  const tried = useTried();
  const on = tried.includes(spotId);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Tried it: ${name}`}
      onClick={() => save(toggleTried(tried, spotId))}
      className={`inline-flex min-h-11 items-center gap-1.5 border px-3 font-sans text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson ${
        on
          ? "border-ink bg-ink text-newsprint"
          : "border-rule text-ink hover:border-ink hover:text-crimson"
      }`}
    >
      <span aria-hidden="true">{on ? "✓" : "+"}</span>
      Tried it
    </button>
  );
}

// "3 of 10 tried", as running text. `prefix` goes in front ("Your passport: ").
export function TriedCount({
  spotIds,
  prefix = "",
}: {
  spotIds: string[];
  prefix?: string;
}) {
  const tried = useTried();
  return (
    <span>
      {prefix}
      {countTried(tried, spotIds)} of {spotIds.length} tried
    </span>
  );
}

// The progress bar over a list, with the same count in words beside it.
export function TriedProgress({ spotIds }: { spotIds: string[] }) {
  const tried = useTried();
  const count = countTried(tried, spotIds);
  const total = spotIds.length;
  const label = `${count} of ${total} tried`;
  return (
    <div className="mt-5">
      <p className="font-sans text-sm font-bold text-ink" aria-live="polite">
        {label}
      </p>
      <div
        role="progressbar"
        aria-label="Spots you have tried"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
        aria-valuetext={label}
        className="mt-2 h-2 w-full max-w-md border border-rule bg-paper"
      >
        <div
          className="h-full bg-crimson transition-[width]"
          style={{ width: total > 0 ? `${(count / total) * 100}%` : "0%" }}
        />
      </div>
    </div>
  );
}
