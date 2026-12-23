"use client";

import { useSyncExternalStore } from "react";

// One shared media query for every chart on the page. Matches Tailwind's `max-sm:`.
const QUERY = "(max-width: 639.98px)";
let mql: MediaQueryList | null = null;
const query = () => (mql ??= window.matchMedia(QUERY));

function subscribe(fn: () => void) {
  const m = query();
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
}

/** True on phone-width screens. Pages are prerendered with the wide layout, so this is false until hydration. */
export function usePhone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => query().matches,
    () => false,
  );
}
