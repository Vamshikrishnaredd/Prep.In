"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { dueCards, getServerSnapshot, getSnapshot, subscribe, today } from "@/lib/review-store";

/** Header link to the Review page, with the number of cards due today. */
export function ReviewLink() {
  const deck = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const due = deck ? dueCards(deck, today()).length : 0;
  return (
    <Link
      href="/review"
      className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-zinc-700 sm:py-1.5 hover:bg-zinc-100 hover:text-zinc-900"
      aria-label={due > 0 ? `Review, ${due} cards due` : "Review"}
    >
      Review
      {due > 0 && <span className="min-w-5 rounded-full bg-violet-600 px-1.5 text-center text-[11px] font-bold leading-5 text-white tabular-nums">{due}</span>}
    </Link>
  );
}
