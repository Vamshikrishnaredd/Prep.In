"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { lcm, num, opts, pick, ri, sample, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const NAMES = ["Asha", "Vivek", "Meena", "Farhan", "Lakshmi", "Harpreet", "Joseph", "Nisha", "Karan", "Pooja"];

const mod7 = (n: number) => ((n % 7) + 7) % 7;
const isLeap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
const monthLen = (y: number, m: number) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m];
/** Days of year y that come before month m (0 = January). */
const before = (y: number, m: number) => Array.from({ length: m }, (_, i) => monthLen(y, i)).reduce((a, b) => a + b, 0);
const utc = (y: number, m: number, d: number) => Date.UTC(y, m, d);
/** 0 = Sunday. */
const wd = (y: number, m: number, d: number) => new Date(utc(y, m, d)).getUTCDay();
const between = (a: number, b: number) => Math.round((b - a) / 86400000);
const dateStr = (y: number, m: number, d: number) => `${d} ${MONTHS[m]} ${y}`;
const odd = (n: number) => `${n} odd ${n === 1 ? "day" : "days"}`;
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const nth = (d: number) => `${d}${d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th"}`;
const count = (lo: number, hi: number, ok: (i: number) => boolean) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(ok).length;

/** Weekday options: the right day, the likely slips first, then other days. */
function dayOpts(rng: Rng, correct: number, slips: number[]) {
  return textOpts(rng, DAYS[mod7(correct)], [...slips.map((s) => DAYS[mod7(s)]), ...shuffle(rng, DAYS)]);
}

/** A random date (never 29 February). */
function anyDate(rng: Rng, lo: number, hi: number) {
  const y = ri(rng, lo, hi);
  const m = ri(rng, 0, 11);
  const d = ri(rng, 1, m === 1 ? 28 : monthLen(y, m));
  return { y, m, d };
}

/** Number of 29 Februaries between (m, d) of year y1 and the same date in year y2. */
const leapDays = (y1: number, y2: number, m: number) => (m < 2 ? count(y1, y2 - 1, isLeap) : count(y1 + 1, y2, isLeap));

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "odd-days",
    level: 1,
    skill: "Odd days in N days",
    make: (rng) => {
      const n = ri(rng, 30, 500);
      const r = n % 7;
      let left = n;
      while (left >= 7) left -= 7;
      const all = ["0", "1", "2", "3", "4", "5", "6"];
      return {
        prompt: `How many odd days are there in ${n} days?`,
        ...textOpts(rng, String(r), [String((r + 1) % 7), String((7 - r) % 7), String((r + 6) % 7), ...shuffle(rng, all)]),
        solution: `Take out the full weeks: ${n} = ${Math.floor(n / 7)} × 7 + ${r}.\nThe days left over are the odd days: ${r}.`,
        shortcut: `Odd days = the remainder when you divide by 7, not the number of weeks.`,
        check: left === r,
      };
    },
  },
  {
    id: "after-n-days",
    level: 1,
    skill: "Day after N days",
    make: (rng) => {
      const s = ri(rng, 0, 6);
      const n = ri(rng, 10, 400);
      const r = n % 7;
      let t = s;
      for (let i = 0; i < n; i++) t = t === 6 ? 0 : t + 1;
      return {
        prompt: `Today is ${DAYS[s]}. What day of the week will it be after ${n} days?`,
        ...dayOpts(rng, s + r, [s + r + 1, s - r, s + r - 1]),
        solution: `${n} = ${Math.floor(n / 7)} × 7 + ${r}, so there ${r === 1 ? "is" : "are"} ${odd(r)}.\nMove ${days(r)} forward from ${DAYS[s]}: ${DAYS[mod7(s + r)]}.`,
        shortcut: `Throw away the full weeks and count only the remainder.`,
        check: t === mod7(s + r),
      };
    },
  },
  {
    id: "leap-year",
    level: 1,
    skill: "Spot the leap year",
    make: (rng) => {
      const right = pick(rng, [1600, 2000, 2400, 1916, 1932, 1948, 1964, 1976, 1988, 1996, 2008, 2016, 2024, 2032, 2048, 2072]);
      const century = pick(rng, [1700, 1800, 1900, 2100, 2200, 2300]);
      const others = sample(rng, [1918, 1934, 1946, 1958, 1970, 1986, 1998, 2006, 2014, 2022, 2026, 2038, 2050, 2074], 3);
      const has29 = (y: number) => new Date(utc(y, 1, 29)).getUTCMonth() === 1;
      const picked = textOpts(rng, String(right), [String(century), ...others.map(String)]);
      return {
        prompt: `Which one of these years is a leap year?`,
        ...picked,
        solution: `A leap year divides by 4. A century year must divide by 400.\n${century} is a century year that does not divide by 400, so it is not a leap year.\n${right} passes the test, so the answer is ${right}.`,
        shortcut: `Check century years with 400, all other years with 4 (look at the last two digits).`,
        check: picked.options.filter((o) => has29(Number(o))).join() === String(right),
      };
    },
  },
  {
    id: "days-between",
    level: 1,
    skill: "Days between two dates",
    make: (rng) => {
      const y = ri(rng, 2001, 2040);
      const m1 = ri(rng, 0, 9);
      const m2 = m1 + ri(rng, 1, 2);
      const d1 = ri(rng, 3, monthLen(y, m1) - 2);
      const d2 = ri(rng, 2, 27);
      const both = rng() < 0.5;
      const gap = before(y, m2) - before(y, m1) + d2 - d1;
      const ans = both ? gap + 1 : gap;
      const first = monthLen(y, m1) - d1 + (both ? 1 : 0);
      const middle = m2 - m1 === 2 ? monthLen(y, m1 + 1) : 0;
      const parts = [first, ...(middle ? [middle] : []), d2];
      let steps = both ? 1 : 0;
      for (let t = utc(y, m1, d1); t < utc(y, m2, d2); t += 86400000) steps++;
      return {
        prompt: both
          ? `How many days are there from ${dateStr(y, m1, d1)} to ${dateStr(y, m2, d2)}, counting both of these dates?`
          : `${dateStr(y, m2, d2)} comes how many days after ${dateStr(y, m1, d1)}?`,
        ...opts(rng, ans, [both ? ans - 1 : ans + 1, both ? ans + 1 : ans - 1, ans + 2, ans - 2, ans + 7]),
        solution: `Days in ${MONTHS[m1]} ${both ? `from the ${nth(d1)}, counting it` : `after the ${nth(d1)}`} = ${first}.\n${middle ? `${MONTHS[m1 + 1]} has ${middle} days.\n` : ""}${MONTHS[m2]} gives ${d2} days.\nTotal = ${parts.join(" + ")} = ${ans}.`,
        shortcut: `"Both counted" is one more than the plain difference of the dates.`,
        check: steps === ans,
      };
    },
  },
  {
    id: "next-year-date",
    level: 1,
    skill: "Same date next year",
    make: (rng) => {
      const { y, m, d } = anyDate(rng, 1901, 2098);
      const s = wd(y, m, d);
      const extra = leapDays(y, y + 1, m);
      const k = 1 + extra;
      return {
        prompt: `${dateStr(y, m, d)} is a ${DAYS[s]}. What day of the week is ${dateStr(y + 1, m, d)}?`,
        ...dayOpts(rng, s + k, [s + (extra ? 1 : 2), s - k, s]),
        solution: `${extra ? "A 29 February lies between these two dates, so the gap is 366 days: 2 odd days." : "No 29 February lies between these two dates, so the gap is 365 days: 1 odd day."}\nMove ${days(k)} forward from ${DAYS[s]}: ${DAYS[mod7(s + k)]}.`,
        shortcut: `One year moves the day by 1, or by 2 if a 29 February falls in between.`,
        check: wd(y + 1, m, d) === mod7(s + k),
      };
    },
  },
  {
    id: "yesterday-tomorrow",
    level: 1,
    skill: "Yesterday and tomorrow puzzle",
    make: (rng) => {
      const [g, gText, gVerb] = pick(rng, [
        [-2, "The day before yesterday", "was"],
        [-1, "Yesterday", "was"],
        [1, "Tomorrow", "will be"],
        [2, "The day after tomorrow", "will be"],
      ] as const);
      const day = ri(rng, 0, 6);
      const past = rng() < 0.5;
      const n = ri(rng, 2, 12);
      const offset = past ? -1 - n : 1 + n;
      const today = mod7(day - g);
      const ans = mod7(today + offset);
      let found = -1;
      for (let t = 0; t < 7; t++) if (wd(2023, 0, 1 + t + 7 + g) === day) found = wd(2023, 0, 1 + t + 7 + offset + 14);
      return {
        prompt: `${gText} ${gVerb} ${DAYS[day]}. What day ${past ? `was it ${n} days before yesterday` : `will it be ${n} days after tomorrow`}?`,
        ...dayOpts(rng, ans, [ans + (past ? 1 : -1), day + offset, ans + (past ? -1 : 1)]),
        solution: `First find today: ${gText.toLowerCase()} ${gVerb} ${DAYS[day]}, so today is ${DAYS[today]}.\n${past ? "Yesterday is 1 day back" : "Tomorrow is 1 day ahead"}, so we move 1 + ${n} = ${n + 1} days ${past ? "back" : "ahead"} from today.\nThat gives ${DAYS[ans]}.`,
        shortcut: `Always fix today first, then count one total jump.`,
        check: found === ans,
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "same-year-date",
    level: 2,
    skill: "Another date in the same year",
    make: (rng) => {
      const y = ri(rng, 1901, 2099);
      const m1 = ri(rng, 0, 7);
      const m2 = m1 + ri(rng, 2, 11 - m1);
      const d1 = ri(rng, 1, 27);
      const d2 = ri(rng, 1, 28);
      const s = wd(y, m1, d1);
      const gap = before(y, m2) - before(y, m1) + d2 - d1;
      const rest = monthLen(y, m1) - d1;
      const mid = before(y, m2) - before(y, m1 + 1);
      return {
        prompt: `${dateStr(y, m1, d1)} is a ${DAYS[s]}. What day of the week is ${dateStr(y, m2, d2)}?`,
        ...dayOpts(rng, s + gap, [s + gap + 1, s + gap - 1, s - gap]),
        solution: `Days left in ${MONTHS[m1]} = ${monthLen(y, m1)} − ${d1} = ${rest}. Full months in between = ${days(mid)}. Then ${MONTHS[m2]} adds ${days(d2)}.\nTotal = ${rest} + ${mid} + ${d2} = ${gap}.\n${gap} = ${Math.floor(gap / 7)} × 7 + ${gap % 7}, so ${odd(gap % 7)}.\n${DAYS[s]} + ${days(gap % 7)} = ${DAYS[mod7(s + gap)]}.`,
        shortcut: `Add only the odd days of each month: 31 gives 3, 30 gives 2, 29 gives 1, 28 gives 0.`,
        check: wd(y, m2, d2) === mod7(s + gap),
      };
    },
  },
  {
    id: "any-date",
    level: 2,
    skill: "Weekday of any date",
    make: (rng) => {
      const { y, m, d } = anyDate(rng, 1901, 2099);
      const done = y - 1;
      const c = Math.floor(done / 100);
      const cOdd = [0, 5, 3, 1][c % 4];
      const r = done % 100;
      const lp = Math.floor(r / 4);
      const yOdd = (r + lp) % 7;
      const mDays = before(y, m);
      const total = cOdd + yOdd + (mDays % 7) + (d % 7);
      const ans = total % 7;
      return {
        prompt: `What is the day of the week on ${dateStr(y, m, d)}?`,
        ...dayOpts(rng, ans, [ans + 1, ans - 1, ans + 2]),
        solution: `Completed years = ${done} = ${c * 100} + ${r}. ${c * 100} years give ${odd(cOdd)}.\nThe other ${r} ${r === 1 ? "year has" : "years have"} ${lp} leap ${lp === 1 ? "year" : "years"}: ${r} + ${lp} = ${r + lp}, which leaves ${yOdd} after sevens.\nDays before ${MONTHS[m]} = ${mDays}, leaving ${mDays % 7}. The date ${d} leaves ${d % 7}.\nTotal = ${cOdd} + ${yOdd} + ${mDays % 7} + ${d % 7} = ${total}, which leaves ${ans}. With 0 = Sunday, the day is ${DAYS[ans]}.`,
        shortcut: `100, 200, 300, 400 years give 5, 3, 1, 0 odd days. Count only the completed years.`,
        check: wd(y, m, d) === ans,
      };
    },
  },
  {
    id: "same-calendar",
    level: 2,
    skill: "Next year with the same calendar",
    make: (rng) => {
      const y = ri(rng, 1901, 2070);
      let sum = 0;
      let z = y;
      for (;;) {
        sum += isLeap(z) ? 2 : 1;
        z++;
        if (sum % 7 === 0 && isLeap(z) === isLeap(y)) break;
      }
      let brute = y + 1;
      while (!(wd(brute, 0, 1) === wd(y, 0, 1) && isLeap(brute) === isLeap(y))) brute++;
      const gap = z - y;
      return {
        prompt: `Which is the first year after ${y} that has exactly the same calendar as ${y}?`,
        ...opts(rng, z, [y + 7, gap === 6 ? y + 11 : y + 6, gap === 28 ? y + 11 : y + 28, y + 5, y + 12], String),
        solution: `${y} is ${isLeap(y) ? "a leap" : "an ordinary"} year. Add the odd days year by year (1 for ordinary, 2 for leap).\nWe need a total that divides by 7 and a new year of the same type.\nThis first happens after ${gap} years, with ${sum} odd days: ${sum} = ${sum / 7} × 7.\nThe year is ${y} + ${gap} = ${z}.`,
        shortcut: `A leap year usually repeats after 28 years. An ordinary year usually repeats after 6 or 11 years.`,
        check: brute === z,
      };
    },
  },
  {
    id: "working-days",
    level: 2,
    skill: "Working days in a month",
    make: (rng) => {
      const y = ri(rng, 2001, 2060);
      const m = ri(rng, 0, 11);
      const len = monthLen(y, m);
      const s = wd(y, m, 1);
      const sun1 = 1 + mod7(-s);
      const sundays = [0, 1, 2, 3, 4].map((i) => sun1 + 7 * i).filter((d) => d <= len);
      const sat2 = 1 + mod7(6 - s) + 7;
      const ans = len - sundays.length - 1;
      let work = 0;
      let sats = 0;
      for (let d = 1; d <= len; d++) {
        const w = wd(y, m, d);
        if (w === 6) sats++;
        if (w !== 0 && !(w === 6 && sats === 2)) work++;
      }
      return {
        prompt: `An office is closed on every Sunday and on the second Saturday of the month. ${dateStr(y, m, 1)} is a ${DAYS[s]}. How many working days does the office have in ${MONTHS[m]} ${y}?`,
        ...opts(rng, ans, [len - sundays.length, ans - 1, ans - 2, ans + 2]),
        solution: `${MONTHS[m]} ${y} has ${len} days.\nSundays fall on ${sundays.join(", ")}, so there are ${sundays.length} of them.\nThe second Saturday is the ${nth(sat2)}, which is 1 more holiday.\nWorking days = ${len} − ${sundays.length} − 1 = ${ans}.`,
        shortcut: `Find the first Sunday, then keep adding 7.`,
        check: work === ans,
      };
    },
  },
  {
    id: "years-later",
    level: 2,
    skill: "Same date some years later",
    make: (rng) => {
      const { y, m, d } = anyDate(rng, 1901, 2080);
      const n = ri(rng, 3, 15);
      const s = wd(y, m, d);
      const leaps = leapDays(y, y + n, m);
      const total = n + leaps;
      return {
        prompt: `${dateStr(y, m, d)} is a ${DAYS[s]}. What day of the week is ${dateStr(y + n, m, d)}?`,
        ...dayOpts(rng, s + total, [s + n, s + total + 1, s + total - 1]),
        solution: `There are ${n} years in between, and the number of 29 Februaries in this gap is ${leaps}.\nOdd days = ${n} + ${leaps} = ${total}, which leaves ${total % 7} after sevens.\n${DAYS[s]} + ${days(total % 7)} = ${DAYS[mod7(s + total)]}.`,
        shortcut: `One odd day per year, plus one for every 29 February you actually cross.`,
        check: wd(y + n, m, d) === mod7(s + total),
      };
    },
  },
  {
    id: "year-ends",
    level: 2,
    skill: "First and last day of a year",
    make: (rng) => {
      const y = ri(rng, 1901, 2098);
      const s = wd(y, 0, 1);
      const later = rng() < 0.6;
      const t = later ? y + 1 : y;
      const first = mod7(s + (later ? (isLeap(y) ? 2 : 1) : 0));
      const ans = mod7(first + (isLeap(t) ? 1 : 0));
      return {
        prompt: `1 January ${y} is a ${DAYS[s]}. On what day of the week does the year ${t} end (31 December ${t})?`,
        ...dayOpts(rng, ans, [ans + 1, ans - 1, s]),
        solution: `${later ? `${y} is ${isLeap(y) ? "a leap year (2 odd days)" : "an ordinary year (1 odd day)"}, so 1 January ${t} is a ${DAYS[first]}.\n` : ""}${isLeap(t) ? `${t} is a leap year, so it ends one day after the weekday it began on` : `${t} is an ordinary year, so it ends on the same weekday it began on`}.\nSo 31 December ${t} is a ${DAYS[ans]}.`,
        shortcut: `Ordinary year: first and last day match. Leap year: the last day is one ahead.`,
        check: wd(t, 11, 31) === ans,
      };
    },
  },
  {
    id: "months-match",
    level: 2,
    skill: "Months starting on the same day",
    make: (rng) => {
      for (;;) {
        const y = ri(rng, 1901, 2099);
        const m = ri(rng, 0, 11);
        const all = MONTHS.map((_, i) => i).filter((i) => i !== m);
        const same = all.filter((i) => before(y, i) % 7 === before(y, m) % 7);
        if (!same.length) continue;
        const right = pick(rng, same);
        const wrong = sample(rng, all.filter((i) => !same.includes(i)), 5);
        const gap = Math.abs(before(y, right) - before(y, m));
        const [lo, hi] = right < m ? [right, m] : [m, right];
        return {
          prompt: `In the year ${y}, which of these months begins on the same day of the week as ${MONTHS[m]}?`,
          ...textOpts(rng, MONTHS[right], wrong.map((i) => MONTHS[i])),
          solution: `${y} is ${isLeap(y) ? "a leap" : "an ordinary"} year.\nFrom 1 ${MONTHS[lo]} to 1 ${MONTHS[hi]} there are ${gap} days.\n${gap} = ${gap / 7} × 7, so there are no odd days and both months start on the same weekday.\nThe answer is ${MONTHS[right]}.`,
          shortcut: isLeap(y)
            ? `Leap year matches: Jan, Apr, Jul; Feb, Aug; Mar, Nov; Sep, Dec.`
            : `Ordinary year matches: Jan, Oct; Feb, Mar, Nov; Apr, Jul; Sep, Dec.`,
          check: wd(y, right, 1) === wd(y, m, 1) && wrong.every((i) => wd(y, i, 1) !== wd(y, m, 1)),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "nth-weekday",
    level: 3,
    skill: "Date of the nth weekday",
    make: (rng) => {
      const y = ri(rng, 2001, 2060);
      const m = ri(rng, 0, 11);
      const len = monthLen(y, m);
      const given = ri(rng, 9, 27);
      const s = wd(y, m, given);
      const first = mod7(s - (given - 1));
      const target = ri(rng, 0, 6);
      const k = ri(rng, 2, 4);
      const f = 1 + mod7(target - first);
      const ans = f + 7 * (k - 1);
      const seen: number[] = [];
      for (let d = 1; d <= len; d++) if (wd(y, m, d) === target) seen.push(d);
      const label = (d: number) => `${d} ${MONTHS[m]}`;
      const word = ["", "first", "second", "third", "fourth"][k];
      return {
        prompt: `${dateStr(y, m, given)} is a ${DAYS[s]}. What is the date of the ${word} ${DAYS[target]} of that month?`,
        ...textOpts(rng, label(ans), [ans + 7, ans - 7, ans + 1, ans - 1, ans + 2, ans - 2, ans - 14, ans + 14].filter((d) => d >= 1 && d <= len).map(label)),
        solution: `1 ${MONTHS[m]} is ${given - 1} days before ${given} ${MONTHS[m]}. ${given - 1} days leave ${(given - 1) % 7} after sevens, so 1 ${MONTHS[m]} is a ${DAYS[first]}.\nThe first ${DAYS[target]} is on ${label(f)}.\nThe ${word} one is ${f} + ${7 * (k - 1)} = ${ans}, so the date is ${label(ans)}.`,
        shortcut: `Find the 1st of the month first, then the first such weekday, then add 7s.`,
        check: seen[k - 1] === ans,
      };
    },
  },
  {
    id: "five-times",
    level: 3,
    skill: "Month with five weekdays",
    make: (rng) => {
      const len = pick(rng, [29, 30, 31]);
      const s = ri(rng, 0, 6);
      const extra = len - 28;
      const five = Array.from({ length: extra }, (_, i) => DAYS[mod7(s + i)]);
      const d = ri(rng, 9, 27);
      const ans = mod7(s + d - 1);
      const names = five.map((x) => `five ${x}s`);
      const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
      const fits = [0, 1, 2, 3, 4, 5, 6].filter((st) => five.every((x) => count(0, len - 1, (i) => DAYS[(st + i) % 7] === x) === 5));
      return {
        prompt: `A month of ${len} days has ${list}. What day of the week is the ${nth(d)} of this month?`,
        ...dayOpts(rng, ans, [ans + 1, ans - 1, ans + extra]),
        solution: `${len} days = 4 weeks and ${days(extra)}, so only the first ${extra === 1 ? "weekday of the month comes" : `${extra} weekdays of the month come`} five times.\nSo the 1st is a ${DAYS[s]}.\nFrom the 1st to the ${nth(d)} is ${d} − 1 = ${d - 1} days, which leaves ${(d - 1) % 7} after sevens.\nSo the ${nth(d)} is a ${DAYS[ans]}.`,
        shortcut: `Days beyond 28 give the weekdays that come five times: 29 days, the 1st only; 30 days, the 1st and 2nd; 31 days, the 1st, 2nd and 3rd.`,
        check: fits.length === 1 && mod7(fits[0] + d - 1) === ans,
      };
    },
  },
  {
    id: "clue-dates",
    level: 3,
    skill: "Dates from clues",
    make: (rng) => {
      const len = pick(rng, [30, 31]);
      const [w, v] = sample(rng, [0, 1, 2, 3, 4, 5, 6], 2);
      const second = ri(rng, 8, 14);
      const k = ri(rng, 2, 6);
      const given = second + k;
      const first = mod7(w - (second - 1));
      const lastDay = mod7(first + len - 1);
      const ans = len - mod7(lastDay - v);
      const found: number[] = [];
      for (let st = 0; st < 7; st++) {
        const ds = Array.from({ length: len }, (_, i) => i + 1);
        const ws = ds.filter((x) => (st + x - 1) % 7 === w);
        if (ws[1] + k !== given) continue;
        found.push(Math.max(...ds.filter((x) => (st + x - 1) % 7 === v)));
      }
      return {
        prompt: `In a month of ${len} days, the date that comes ${k} days after the second ${DAYS[w]} is the ${nth(given)}. What is the date of the last ${DAYS[v]} of the month?`,
        ...textOpts(rng, nth(ans), [ans - 7, ans + 1, ans - 1, ans + 2, ans - 2].filter((x) => x >= 1 && x <= len).map(nth)),
        solution: `The second ${DAYS[w]} is ${given} − ${k} = ${second}, that is the ${nth(second)}.\nSo the 1st is a ${DAYS[first]} and the ${nth(len)} is a ${DAYS[lastDay]}.\n${ans === len ? `The ${nth(len)} is itself a ${DAYS[v]}.` : `Go back from the ${nth(len)} to the nearest ${DAYS[v]}: ${len} − ${len - ans} = ${ans}.`}\nThe last ${DAYS[v]} is on the ${nth(ans)}.`,
        shortcut: `Turn the clue into one fixed date and weekday, then work from the end of the month.`,
        check: found.length === 1 && found[0] === ans,
      };
    },
  },
  {
    id: "across-years",
    level: 3,
    skill: "Days between dates in two years",
    make: (rng) => {
      const y1 = ri(rng, 2001, 2040);
      const y2 = y1 + ri(rng, 1, 2);
      const m1 = ri(rng, 0, 11);
      const m2 = ri(rng, 0, 11);
      const d1 = ri(rng, 2, 27);
      const d2 = ri(rng, 2, 27);
      const yearLen = (y: number) => (isLeap(y) ? 366 : 365);
      const rest = yearLen(y1) - before(y1, m1) - d1;
      const mid = y2 - y1 === 2 ? yearLen(y1 + 1) : 0;
      const last = before(y2, m2) + d2;
      const ans = rest + mid + last;
      return {
        prompt: `${dateStr(y2, m2, d2)} comes how many days after ${dateStr(y1, m1, d1)}?`,
        ...opts(rng, ans, [ans + 1, ans - 1, ans + 2, ans - 2, ans + 30], (v) => num(v)),
        solution: `Days left in ${y1} after ${d1} ${MONTHS[m1]} = ${yearLen(y1)} − ${before(y1, m1) + d1} = ${rest}.\n${mid ? `The whole year ${y1 + 1} has ${mid} days.\n` : ""}Days of ${y2} up to ${d2} ${MONTHS[m2]} = ${last}.\nTotal = ${mid ? `${rest} + ${mid} + ${last}` : `${rest} + ${last}`} = ${num(ans)}.`,
        shortcut: `Split at the year ends, and check each year and each February for a leap day.`,
        check: between(utc(y1, m1, d1), utc(y2, m2, d2)) === ans,
      };
    },
  },
  {
    id: "fifty-three",
    level: 3,
    skill: "Weekdays that come 53 times",
    make: (rng) => {
      const y = rng() < 0.5 ? 4 * ri(rng, 476, 524) : ri(rng, 1901, 2099);
      const leap = isLeap(y);
      const m = ri(rng, 2, 11);
      const d = ri(rng, 1, 28);
      const s = wd(y, m, d);
      const passed = before(y, m) + d - 1;
      const jan1 = mod7(s - passed);
      const label = (a: number) => (leap ? `${DAYS[mod7(a)]} and ${DAYS[mod7(a + 1)]}` : DAYS[mod7(a)]);
      const tally = [0, 0, 0, 0, 0, 0, 0];
      for (let t = utc(y, 0, 1); t <= utc(y, 11, 31); t += 86400000) tally[new Date(t).getUTCDay()]++;
      const top = tally.map((c, i) => (c === 53 ? i : -1)).filter((i) => i >= 0);
      const wanted = leap ? [jan1, mod7(jan1 + 1)] : [jan1];
      return {
        prompt: `${dateStr(y, m, d)} is a ${DAYS[s]}. Which ${leap ? "two weekdays come" : "weekday comes"} 53 times in the year ${y}?`,
        ...textOpts(rng, label(jan1), [label(jan1 + 1), label(jan1 - 1), label(s), label(jan1 + 2), label(jan1 - 2), label(jan1 + 3)]),
        solution: `${d} ${MONTHS[m]} is day number ${passed + 1} of ${y}, so it is ${passed} days after 1 January.\n${passed} = ${Math.floor(passed / 7)} × 7 + ${passed % 7}, so go back ${days(passed % 7)}: 1 January is a ${DAYS[jan1]}.\n${leap ? "A leap year has 52 weeks and 2 days, so the first two weekdays come 53 times" : "An ordinary year has 52 weeks and 1 day, so the first weekday comes 53 times"}: ${label(jan1)}.`,
        shortcut: `The extra days of the year are the weekdays of 1 January (and 2 January in a leap year).`,
        check: top.length === wanted.length && wanted.every((w) => top.includes(w)),
      };
    },
  },
  {
    id: "meet-again",
    level: 3,
    skill: "Next common visit day",
    make: (rng) => {
      for (;;) {
        const [a, b, c] = sample(rng, [3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20], 3);
        const l = lcm(lcm(a, b), c);
        if (l > 400 || l % 7 === 0) continue;
        const [p, q, r] = sample(rng, NAMES, 3);
        const s = ri(rng, 0, 6);
        let t = 1;
        while (t % a || t % b || t % c) t++;
        return {
          prompt: `${p} goes to a library every ${a} days, ${q} every ${b} days and ${r} every ${c} days. All three were there together on a ${DAYS[s]}. On what day of the week will they next be there together?`,
          ...dayOpts(rng, s + l, [s + a + b + c, s - l, s + l + 1]),
          solution: `They meet again after the LCM of ${a}, ${b} and ${c}, which is ${l} days.\n${l} = ${Math.floor(l / 7)} × 7 + ${l % 7}, so ${odd(l % 7)}.\n${DAYS[s]} + ${days(l % 7)} = ${DAYS[mod7(s + l)]}.`,
          shortcut: `LCM first, then remainder on dividing by 7.`,
          check: t === l && mod7(s + t) === mod7(s + l),
        };
      }
    },
  },
  {
    id: "century-jump",
    level: 3,
    skill: "Same date centuries away",
    make: (rng) => {
      const { y, m, d } = anyDate(rng, 1801, 2099);
      const k = pick(rng, [100, 100, 100, 200, 200, 300, 400]);
      const back = y - k >= 1601 && rng() < 0.4;
      const lo = back ? y - k : y;
      const hi = lo + k;
      const s = wd(y, m, d);
      const leaps = leapDays(lo, hi, m);
      const total = k + leaps;
      const move = back ? -total : total;
      const t = back ? lo : hi;
      return {
        prompt: `${dateStr(y, m, d)} is a ${DAYS[s]}. What day of the week is ${dateStr(t, m, d)}?`,
        ...dayOpts(rng, s + move, [s - move, s + move + (back ? -1 : 1), s + move + (back ? 1 : -1), s]),
        solution: `The gap is ${k} years. It contains ${leaps} dates of 29 February (century years count only if they divide by 400).\nOdd days = ${k} + ${leaps} = ${total}, which leaves ${total % 7} after sevens.\nMove ${days(total % 7)} ${back ? "back" : "forward"} from ${DAYS[s]}: ${DAYS[mod7(s + move)]}.`,
        shortcut: `400 years always give 0 odd days. For 100 years, count the leap days carefully around century years.`,
        check: wd(t, m, d) === mod7(s + move),
      };
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/calendars" bank={bank} />;
}
