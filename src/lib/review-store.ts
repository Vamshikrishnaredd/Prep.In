/**
 * Spaced review, stored in this browser only (localStorage). A card enters the deck the first time
 * the reader rates it in a lesson's "Test your memory" cards; after that its box decides when it is due.
 * Knew it: next box (1, 2, 4, 8, 16, 32, 64 days). Hard: same box again. Forgot: back to box 0, due tomorrow.
 */

export type ReviewCard = {
  key: string;
  href: string;
  front: string;
  back: string;
  box: number;
  due: number;
  seen: number;
  last: number;
};
export type Deck = Record<string, ReviewCard>;
export type Rating = 0 | 1 | 2;

const KEY = "prepin.review.v1";
export const INTERVALS = [1, 2, 4, 8, 16, 32, 64];
export const MASTERED_BOX = 4;

/** Today as a whole local day number. Call only in handlers or effects, never while rendering on the server. */
export function today(): number {
  const d = new Date();
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}

let raw: string | null = null;
let cache: Deck = {};
const listeners = new Set<() => void>();

function read(): Deck {
  let r: string | null = null;
  try {
    r = window.localStorage.getItem(KEY);
  } catch {
    return cache;
  }
  if (r !== raw) {
    raw = r;
    try {
      const parsed: unknown = r ? JSON.parse(r) : {};
      cache = parsed && typeof parsed === "object" ? (parsed as Deck) : {};
    } catch {
      cache = {};
    }
  }
  return cache;
}

function write(next: Deck) {
  cache = next;
  raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    /* storage full or blocked: keep the in-memory copy */
  }
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const getSnapshot = (): Deck => read();
/** On the server (and during hydration) there is no deck yet. */
export const getServerSnapshot = (): Deck | null => null;

export function cardKey(href: string, front: string) {
  return `${href}::${front}`;
}

/** Save a rating and return the updated card. */
export function rateCard(card: { href: string; front: string; back: string }, rating: Rating): ReviewCard {
  const deck = { ...read() };
  const key = cardKey(card.href, card.front);
  const prev = deck[key];
  const t = today();
  let box: number;
  if (rating === 0) box = 0;
  else if (rating === 1) box = prev ? prev.box : 0;
  else box = prev ? Math.min(INTERVALS.length - 1, prev.box + 1) : 1;
  const next: ReviewCard = {
    key,
    href: card.href,
    front: card.front,
    back: card.back,
    box,
    due: t + INTERVALS[box],
    seen: (prev?.seen ?? 0) + 1,
    last: t,
  };
  deck[key] = next;
  write(deck);
  return next;
}

export function dueCards(deck: Deck, day: number): ReviewCard[] {
  return Object.values(deck)
    .filter((c) => c.due <= day)
    .sort((a, b) => a.due - b.due || a.box - b.box);
}

export function inDays(n: number): string {
  if (n <= 0) return "today";
  if (n === 1) return "tomorrow";
  return `in ${n} days`;
}
