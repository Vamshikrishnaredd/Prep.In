// Progress in the "Practice by level" drills, kept in this browser only (localStorage).

export type PracticeMode = "1" | "2" | "3" | "mix" | "weak";

export type LessonPractice = {
  /** Questions answered so far. */
  tried: number;
  /** Best score per mode, as a percentage. */
  best: Partial<Record<PracticeMode, number>>;
  /** Question types to repeat: +1 for a miss, −1 for a right answer, removed at 0. */
  miss: Record<string, number>;
};
export type PracticeLog = Record<string, LessonPractice>;

const KEY = "prepin.practice.v1";
const EMPTY: PracticeLog = {};

let raw: string | null = null;
let cache: PracticeLog = EMPTY;
const listeners = new Set<() => void>();

export function readPractice(): PracticeLog {
  let r: string | null = null;
  try {
    r = window.localStorage.getItem(KEY);
  } catch {
    return cache;
  }
  if (r !== raw) {
    raw = r;
    try {
      const parsed: unknown = r ? JSON.parse(r) : EMPTY;
      cache = parsed && typeof parsed === "object" ? (parsed as PracticeLog) : EMPTY;
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}

export function serverPractice(): PracticeLog {
  return EMPTY;
}

export function subscribePractice(cb: () => void): () => void {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** Saves a finished round. */
export function savePracticeRound(lesson: string, mode: PracticeMode, answers: { id: string; ok: boolean }[]) {
  const log = readPractice();
  const old = log[lesson] ?? { tried: 0, best: {}, miss: {} };
  const miss = { ...old.miss };
  for (const a of answers) {
    const n = (miss[a.id] ?? 0) + (a.ok ? -1 : 1);
    if (n > 0) miss[a.id] = Math.min(n, 3);
    else delete miss[a.id];
  }
  const score = Math.round((100 * answers.filter((a) => a.ok).length) / answers.length);
  const next: PracticeLog = {
    ...log,
    [lesson]: { tried: old.tried + answers.length, best: { ...old.best, [mode]: Math.max(old.best[mode] ?? 0, score) }, miss },
  };
  cache = next;
  raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    /* storage full or blocked: keep the in-memory copy */
  }
  listeners.forEach((l) => l());
}
