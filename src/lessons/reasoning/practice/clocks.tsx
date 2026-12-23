"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { frac, mixed, near, num, opts, pick, ri, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

/* Times are kept as whole numbers of elevenths of a minute after 12:00, so every meeting time is exact. */
const HALF = 3960; // 6 hours, and also 180° in units of 1/22 degree
const TURN = 7920; // 360° in units of 1/22 degree
const pad = (n: number) => String(n).padStart(2, "0");
const hourName = (h: number) => ((h + 11) % 12) + 1;
/** "4:35" from minutes after 12:00. */
const hm = (t: number) => {
  const v = ((t % 720) + 720) % 720;
  return `${hourName(Math.floor(v / 60))}:${pad(v % 60)}`;
};
/** "4:21 9/11" from an hour and elevenths of a minute past it. */
const at = (h: number, k: number) => `${hourName(h)}:${pad(Math.floor(k / 11))}${k % 11 ? ` ${k % 11}/11` : ""}`;
/** "21 9/11" minutes from elevenths. */
const mins = (k: number) => mixed(k, 11);
const deg = (n: number) => `${num(n)}°`;
/** Gap between the hands (units of 1/22 degree, 0 to 360°) at t elevenths of a minute after 12:00. */
const gap = (t: number) => (11 * t) % TURN;
/** First moment strictly after `from` (elevenths) at which the gap is one of `targets`. */
function nextAt(from: number, targets: number[]) {
  let t = from + 1;
  while (!targets.includes(gap(t))) t++;
  return t;
}
/** Smaller angle at h:m, found by moving both hands one minute at a time from 12:00. */
function stepAngle(h: number, m: number) {
  let hour = 0;
  let minute = 0;
  for (let i = 0; i < (h % 12) * 60 + m; i++) {
    hour = (hour + 0.5) % 360;
    minute = (minute + 6) % 360;
  }
  const d = Math.abs(hour - minute);
  return Math.min(d, 360 - d);
}
/** A clock time on a 24-hour day as "4:30 p.m.". */
const ampm = (t: number) => {
  const v = ((t % 1440) + 1440) % 1440;
  if (v === 720) return "12:00 noon";
  return `${hourName(Math.floor(v / 60))}:${pad(v % 60)} ${v < 720 ? "a.m." : "p.m."}`;
};
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "12 May", `n` days after `d` of month `m` in a year that is not a leap year. */
const dayAfter = (m: number, d: number, n: number) => {
  const x = new Date(Date.UTC(2027, m, d + n));
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`;
};
const timeOpts = (rng: Rng, right: number, wrong: number[]) => textOpts(rng, hm(right), [...wrong, right + 60, right - 60, right + 30].map(hm));

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "angle-on-hour",
    level: 1,
    skill: "Angle on the hour",
    make: (rng) => {
      const reflex = rng() < 0.4;
      const h = pick(rng, reflex ? [1, 2, 3, 4, 5, 7, 8, 9, 10, 11] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
      const small = Math.min(30 * h, 360 - 30 * h);
      const ans = reflex ? 360 - small : small;
      const brute = stepAngle(h, 0);
      return {
        prompt: `What is the ${reflex ? "reflex angle" : "angle"} between the two hands of a clock at ${h} o'clock?`,
        ...opts(rng, ans, [360 - ans, ans + 30, ans - 30, h * 6, ans + 60], deg),
        solution: `Each hour mark is 30° apart. At ${h} o'clock the hour hand is ${h} × 30 = ${30 * h}° from 12.\nThe smaller angle is ${small}°.${reflex ? `\nReflex angle = 360 − ${small} = ${ans}°.` : ""}\nThe answer is ${ans}°.`,
        shortcut: reflex ? `Reflex means the bigger angle: 360° minus the small one.` : `Angle = 30 × hours, and if it crosses 180° take it from 360°.`,
        check: ans === (reflex ? 360 - brute : brute),
      };
    },
  },
  {
    id: "angle-half-hour",
    level: 1,
    skill: "Angle at half past",
    make: (rng) => {
      const h = ri(rng, 1, 12);
      const hourAt = 30 * (h % 12) + 15;
      const d = Math.abs(180 - hourAt);
      return {
        prompt: `Find the angle between the hour hand and the minute hand at ${h}:30.`,
        ...opts(rng, d, [Math.abs(180 - 30 * (h % 12)), d + 15, d - 15, d + 30, 360 - d], deg),
        solution: `The minute hand is on the 6, which is 180° from 12.\nThe hour hand is halfway past ${h}: ${h % 12} × 30 + 15 = ${hourAt}°.\nAngle = ${Math.max(180, hourAt)} − ${Math.min(180, hourAt)} = ${d}°.`,
        shortcut: `At half past, the hour hand has moved an extra 15°. Do not leave it on the hour number.`,
        check: d === stepAngle(h, 30),
      };
    },
  },
  {
    id: "minute-turn",
    level: 1,
    skill: "Degrees turned by the minute hand",
    make: (rng) => {
      const h = ri(rng, 1, 11);
      const a = ri(rng, 0, 25);
      const d = ri(rng, 6, 34);
      const b = a + d;
      let turned = 0;
      for (let i = a; i < b; i++) turned += 6;
      return {
        prompt: `How many degrees does the minute hand turn from ${h}:${pad(a)} to ${h}:${pad(b)}?`,
        ...opts(rng, 6 * d, [d, d / 2, 6 * d + 30, 6 * d - 30, 5 * d], deg),
        solution: `Time passed = ${b} − ${a} = ${d} minutes.\nThe minute hand turns 6° every minute: ${d} × 6 = ${6 * d}°.`,
        shortcut: `Minute hand: 6° a minute, because 360° ÷ 60 = 6°.`,
        check: turned === 6 * d,
      };
    },
  },
  {
    id: "hour-turn",
    level: 1,
    skill: "Degrees turned by the hour hand",
    make: (rng) => {
      const h = ri(rng, 1, 8);
      const m = 10 * ri(rng, 1, 5);
      const total = 60 * h + m;
      let turned = 0;
      for (let i = 0; i < total; i++) turned += 0.5;
      return {
        prompt: `How many degrees does the hour hand turn in ${h} ${h === 1 ? "hour" : "hours"} ${m} minutes?`,
        ...opts(rng, total / 2, [30 * h, 30 * h + m, total, total / 2 + 30, total / 2 - 15], deg),
        solution: `Total time = ${h} × 60 + ${m} = ${total} minutes.\nThe hour hand turns 0.5° a minute: ${total} × 0.5 = ${num(total / 2)}°.`,
        shortcut: `Hour hand: 30° for each hour, and half a degree for each extra minute.`,
        check: near(turned, total / 2),
      };
    },
  },
  {
    id: "mirror-simple",
    level: 1,
    skill: "Mirror time on the hour",
    make: (rng) => {
      const h = ri(rng, 1, 11);
      const m = rng() < 0.5 ? 0 : 30;
      const shown = h * 60 + m;
      const ans = 720 - shown;
      let found = -1;
      for (let t = 0; t < 720; t++) if ((6 * (t % 60)) % 360 === (360 - 6 * m) % 360 && (t / 2) % 360 === (360 - shown / 2) % 360) found = t;
      return {
        prompt: `A clock shows ${hm(shown)}. What time will its image show in a mirror placed beside the clock?`,
        ...timeOpts(rng, ans, [ans + 60, ans - 60, shown + 360, shown]),
        solution: `A side mirror swaps left and right, so real time and image time add up to 12:00.\nImage time = 12:00 − ${hm(shown)} = ${hm(ans)}.${ans < 60 ? "\nOn a clock face, 0 hours is read as 12." : ""}`,
        shortcut: `Image = 11:60 − real time.`,
        check: found === ans % 720,
      };
    },
  },
  {
    id: "minutes-for-angle",
    level: 1,
    skill: "Time taken to turn an angle",
    make: (rng) => {
      const hourHand = rng() < 0.5;
      const m = hourHand ? 2 * ri(rng, 8, 90) : ri(rng, 7, 55);
      const rate = hourHand ? 0.5 : 6;
      const angle = m * rate;
      let t = 0;
      let turned = 0;
      while (turned < angle) {
        turned += rate;
        t++;
      }
      return {
        prompt: `How many minutes does the ${hourHand ? "hour" : "minute"} hand take to turn through ${num(angle)}°?`,
        ...opts(rng, m, [hourHand ? angle / 6 : angle * 2, angle, hourHand ? angle : angle / 30, m + 5, m - 5], (v) => `${num(v)} minutes`),
        solution: `The ${hourHand ? "hour hand turns 0.5°" : "minute hand turns 6°"} in 1 minute.\nTime = ${num(angle)} ÷ ${rate} = ${m} minutes.`,
        shortcut: `Hour hand 0.5° a minute, minute hand 6° a minute. Check which hand is asked.`,
        check: t === m && turned === angle,
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "angle-hm",
    level: 2,
    skill: "Angle at any time",
    make: (rng) => {
      const h = ri(rng, 1, 12);
      const m = pick(rng, [4, 8, 10, 12, 14, 16, 18, 20, 22, 24, 25, 26, 28, 32, 35, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54]);
      const hp = 30 * (h % 12);
      const raw = Math.abs(hp - 5.5 * m);
      const ans = raw > 180 ? 360 - raw : raw;
      const naive = Math.abs(hp - 6 * m);
      return {
        prompt: `What is the angle between the hands of a clock at ${h}:${pad(m)}?`,
        ...opts(rng, ans, [Math.min(naive, 360 - naive), ans + m / 2, Math.abs(ans - m / 2), 180 - ans, ans + 30, ans - 30], deg),
        solution: `Angle = |30 × ${h % 12} − 5.5 × ${m}| = |${hp} − ${num(5.5 * m)}| = ${num(raw)}°.\n${raw > 180 ? `This is more than 180°, so take 360 − ${num(raw)} = ${num(ans)}°.` : `It is not more than 180°, so the angle is ${num(ans)}°.`}`,
        shortcut: `θ = |30H − 5.5M|. Use H = 0 for 12 o'clock. If θ is more than 180°, take 360° − θ.`,
        check: near(stepAngle(h, m), ans),
      };
    },
  },
  {
    id: "next-meet",
    level: 2,
    skill: "When the hands next meet",
    make: (rng) => {
      const h = ri(rng, 1, 10);
      const past = 60 * h; // the hands meet 60h/11 minutes past h, which is 60h elevenths
      const m = ri(rng, 2, Math.floor((past - 1) / 11));
      const k = past - 11 * m;
      const t = nextAt((h * 60 + m) * 11, [0]) - (h * 60 + m) * 11;
      const label = (v: number) => `${mins(v)} ${v === 11 ? "minute" : "minutes"}`;
      return {
        prompt: `The time is ${h}:${pad(m)}. After how many minutes will the two hands next lie exactly over each other?`,
        ...textOpts(rng, label(k), [past, 55 * h - 11 * m, k + 60, k + 11 * 5, Math.abs(k - 11 * 5)].filter((v) => v > 0).map(label)),
        solution: `Between ${h} and ${h + 1} the hands meet at 60 × ${h} ÷ 11 = ${mins(past)} minutes past ${h}.\nIt is now ${m} minutes past ${h}.\nWait = ${mins(past)} − ${m} = ${label(k)}.`,
        shortcut: `The meeting point after H o'clock is 60H ÷ 11 minutes.`,
        check: t === k,
      };
    },
  },
  {
    id: "opposite",
    level: 2,
    skill: "Hands in a straight line opposite",
    make: (rng) => {
      const h = pick(rng, [1, 2, 3, 4, 7, 8, 9, 10, 11, 12]);
      const base = h % 12;
      // Minutes past h in elevenths: (60h + 360) / 11 before 6, (60h − 360) / 11 after 6.
      const k = base < 6 ? 60 * base + 360 : 60 * base - 360;
      const k0 = base * 660;
      const m = ri(rng, 0, Math.floor((k - 1) / 11));
      const t = nextAt(k0 + 11 * m, [HALF]) - k0;
      const meet = 60 * base;
      return {
        prompt: `It is now ${h}:${pad(m)}. At what time will the two hands next point in exactly opposite directions?`,
        ...textOpts(rng, at(h, k), [meet, k + 60, k - 60, Math.abs(720 - k), k + 55, k - 55].filter((v) => v >= 0 && v < 660).map((v) => at(h, v))),
        solution: `The minute hand must be 180° away from the hour hand.\nAt ${h} o'clock the hour hand is ${30 * base}° ahead. Minutes past the hour = (${30 * base} ${base < 6 ? "+" : "−"} 180) ÷ 5.5 = ${mins(k)}.\nThis is later than ${h}:${pad(m)}, so the time is ${at(h, k)}`,
        shortcut: base < 6 ? `For H below 6 use (60H + 360) ÷ 11, with H = 0 for 12 o'clock.` : `For H above 6 use (60H − 360) ÷ 11.`,
        check: t === k,
      };
    },
  },
  {
    id: "mirror-minutes",
    level: 2,
    skill: "Mirror time with minutes",
    make: (rng) => {
      const h = ri(rng, 1, 11);
      let m = ri(rng, 1, 58);
      if (m === 30) m = 31;
      const shown = h * 60 + m;
      const ans = 720 - shown;
      let found = -1;
      // Find the time whose two hand angles are the left-right reverse of the image.
      for (let t = 0; t < 720; t++) if ((6 * (t % 60) + 6 * (ans % 60)) % 360 === 0 && (t / 2 + ans / 2) % 360 === 0) found = t;
      return {
        prompt: `In a mirror hung beside it, a clock appears to show ${hm(shown)}. What is the actual time?`,
        ...timeOpts(rng, ans, [ans + 60, 720 - h * 60 + m, shown + 360, ans - 60]),
        solution: `A side mirror swaps left and right: image time + real time = 12:00.\nReal time = 11:60 − ${hm(shown)} = ${hm(ans)}.${ans < 60 ? "\nOn a clock face, 0 hours is read as 12." : ""}`,
        shortcut: `Take minutes from 60 and hours from 11.`,
        check: found === shown,
      };
    },
  },
  {
    id: "striking",
    level: 2,
    skill: "Clock strikes and gaps",
    make: (rng) => {
      const g = ri(rng, 2, 6);
      const n = ri(rng, 3, 7);
      const k = ri(rng, n + 2, 12);
      const T = g * (n - 1);
      const ans = g * (k - 1);
      const strikes = Array.from({ length: k }, (_, i) => i * g);
      return {
        prompt: `A wall clock takes ${T} seconds to strike ${n} o'clock, with equal gaps between strikes. How many seconds will it take to strike ${k} o'clock?`,
        ...opts(rng, ans, [(T * k) / n, g * k, ans + g * 2, ans - g, T + (k - n)], (v) => `${num(v)} seconds`),
        solution: `${n} strikes have ${n} − 1 = ${n - 1} gaps.\nOne gap = ${T} ÷ ${n - 1} = ${g} seconds.\n${k} strikes have ${k - 1} gaps: ${k - 1} × ${g} = ${ans} seconds.`,
        shortcut: `Count gaps, not strikes.`,
        check: strikes[k - 1] - strikes[0] === ans && strikes[n - 1] === T,
      };
    },
  },
  {
    id: "water-image",
    level: 2,
    skill: "Reflection in water",
    make: (rng) => {
      let m = ri(rng, 1, 59);
      if (m === 15 || m === 45) m += 2;
      const h = ri(rng, 1, 12);
      const ans = (30 - m + 60) % 60;
      const mark = (v: number) => `${v} ${v === 1 ? "minute" : "minutes"}`;
      // Flip the tip of the minute hand top to bottom and read its mark again.
      const a = (m * Math.PI) / 30;
      const seen = Math.round(((Math.atan2(Math.sin(a), -Math.cos(a)) * 30) / Math.PI + 60) % 60) % 60;
      return {
        prompt: `A clock showing ${h}:${pad(m)} is seen as a reflection in still water below it (top and bottom swap). At which minute mark does the reflected minute hand point?`,
        ...opts(rng, ans, [60 - m, m, (m + 30) % 60, (90 - m + 10) % 60, ans + 5], mark, { allowZero: true }),
        solution: `In water, the 12 and 6 ends swap, while left stays left.\nSo minute mark m goes to 30 − m (add 60 if this is below 0).\n30 − ${m} = ${num(30 - m)}${30 - m < 0 ? `, and ${num(30 - m)} + 60 = ${ans}` : ""}.\nThe reflected minute hand is at ${mark(ans)}.`,
        shortcut: `Water image: mark from 30 (or 90). A side mirror uses 60 − m, so do not mix them.`,
        check: seen === ans,
      };
    },
  },
  {
    id: "next-right-angle",
    level: 2,
    skill: "Next right angle",
    make: (rng) => {
      const h = ri(rng, 1, 11);
      const m = ri(rng, 0, 50);
      const from = (h * 60 + m) * 11;
      const t = nextAt(from, [HALF / 2, (3 * HALF) / 2]);
      // The right angles fall at (60H ± 180) / 11 and (60H ± 540) / 11 minutes past H.
      const list: number[] = [];
      for (let H = h; H <= h + 1; H++) for (const d of [-540, -180, 180, 540]) if (60 * (H % 12) + d >= 0 && 60 * (H % 12) + d < 660) list.push(H * 660 + 60 * (H % 12) + d);
      const first = Math.min(...list.filter((v) => v > from));
      const label = (v: number) => at(Math.floor(v / 660), v % 660);
      const H = Math.floor(t / 660);
      const k = t % 660;
      const plus = k - 60 * (H % 12);
      const later = nextAt(t, [HALF / 2, (3 * HALF) / 2]);
      return {
        prompt: `It is now ${h}:${pad(m)}. At what time will the two hands next be at right angles to each other?`,
        ...textOpts(rng, label(t), [label(later), label(t + 60), label(Math.max(0, t - 60)), label(t + 55), label(t + 660)]),
        solution: `Right angles come at (60H ± 180) ÷ 11 or (60H ± 540) ÷ 11 minutes past H.\nThe first such moment after ${h}:${pad(m)} has H = ${hourName(H)}: (${60 * (H % 12)} ${plus < 0 ? "−" : "+"} ${Math.abs(plus)}) ÷ 11 = ${mins(k)} minutes.\nThe time is ${label(t)}.`,
        shortcut: `Right angle means the hands differ by 90° either way, so there are two chances in most hours.`,
        check: first === t,
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "faulty-true-time",
    level: 3,
    skill: "True time from a fast or slow clock",
    make: (rng) => {
      for (;;) {
        const gains = rng() < 0.5;
        const g = pick(rng, [2, 3, 4, 5, 6, 10, 12, 15]);
        const hours = ri(rng, 3, 14);
        const start = 60 * ri(rng, 5, 9);
        const rate = gains ? 60 + g : 60 - g;
        const shown = start + rate * hours;
        const truth = start + 60 * hours;
        if (shown >= 1440 || truth >= 1440) continue;
        let h = 0;
        let seen = start;
        while (seen !== shown) {
          seen += rate;
          h++;
        }
        const elapsed = shown - start;
        return {
          prompt: `A clock ${gains ? "gains" : "loses"} ${g} minutes every true hour. It is set to the correct time at ${ampm(start)} What is the true time when this clock shows ${ampm(shown)} on the same day?`,
          ...textOpts(rng, ampm(truth), [shown, shown + (gains ? -1 : 1) * g * Math.floor(elapsed / 60), truth + 60, truth - 60, truth + g, truth - g].map(ampm)),
          solution: `In 60 true minutes the clock shows ${rate} minutes.\nIt has shown ${num(elapsed)} minutes since ${ampm(start)}\nTrue hours = ${num(elapsed)} ÷ ${rate} = ${hours}.\nTrue time = ${ampm(start)} + ${hours} hours, that is ${ampm(truth)}`,
          shortcut: `Use the ratio true : shown = 60 : ${rate}. Do not just subtract the gain from the shown time.`,
          check: start + 60 * h === truth,
        };
      }
    },
  },
  {
    id: "next-correct-date",
    level: 3,
    skill: "Date when a gaining clock is right again",
    make: (rng) => {
      const k = pick(rng, [4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24]);
      const n = 720 / k;
      const m = ri(rng, 0, 7);
      const d = ri(rng, 1, 28);
      const gains = rng() < 0.6;
      let err = 0;
      let passed = 0;
      do {
        err = (err + (gains ? k : 720 - k)) % 720;
        passed++;
      } while (err !== 0);
      const answer = dayAfter(m, d, n);
      return {
        prompt: `An ordinary 12-hour clock ${gains ? "gains" : "loses"} ${k} minutes in every 24 hours. It is set right at noon on ${d} ${MONTHS[m]} in a year that is not a leap year. On which date will it next show the correct time at noon?`,
        ...textOpts(rng, answer, [2 * n, n - 1, n + 1, n / 2, n + 2].map((x) => dayAfter(m, d, x))),
        solution: `A 12-hour clock is right again when it has ${gains ? "gained" : "lost"} 12 hours = 720 minutes.\nDays needed = 720 ÷ ${k} = ${n}.\nCounting ${n} days after ${d} ${MONTHS[m]} gives ${answer}.`,
        shortcut: `The dial repeats every 12 hours, so use 720 minutes, not 1,440.`,
        check: passed === n && dayAfter(m, d, passed) === answer,
      };
    },
  },
  {
    id: "two-faulty",
    level: 3,
    skill: "One fast clock and one slow clock",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 2, 8);
        const b = ri(rng, 2, 8);
        const n = ri(rng, 3, 10);
        const D = (a + b) * n;
        const start = 60 * ri(rng, 6, 10);
        if (a === b) continue;
        let h = 0;
        while (h * (60 + a) - h * (60 - b) !== D) h++;
        const fast = start + n * (60 + a);
        const truth = start + 60 * n;
        return {
          prompt: `Two clocks are set right at ${ampm(start)} One gains ${a} minutes and the other loses ${b} minutes in every hour of true time. When the two clocks are ${D} minutes apart for the first time, what time does the faster clock show?`,
          ...textOpts(rng, ampm(fast), [truth, start + n * (60 - b), start + n * (60 + b), fast + 60, fast - 60, truth + D].map(ampm)),
          solution: `The clocks move apart by ${a} + ${b} = ${a + b} minutes every true hour.\nTrue hours = ${D} ÷ ${a + b} = ${n}.\nThe faster clock gains ${n} × ${a} = ${n * a} minutes in this time.\nTrue time is ${ampm(truth)}, so it shows ${ampm(fast)}`,
          shortcut: `Opposite errors add up: gain + loss per hour.`,
          check: h === n && start + h * (60 + a) === fast,
        };
      }
    },
  },
  {
    id: "count-positions",
    level: 3,
    skill: "Counting right angles or overlaps",
    make: (rng) => {
      const [name, targets, per, short, endAt, shortHours] = pick(rng, [
        ["at right angles to each other", [HALF / 2, (3 * HALF) / 2], 2, [2, 8], [3, 9], "from 2 to 3 and from 8 to 9"],
        ["exactly over each other", [0], 1, [11], [0], "from 11 to 12"],
        ["in exactly opposite directions", [HALF], 1, [5], [6], "from 5 to 6"],
      ] as const);
      const from = ri(rng, 1, 11);
      const len = ri(rng, 4, Math.min(14, 23 - from)); // the end stays on the same day
      const to = from + len;
      const hours = Array.from({ length: len }, (_, i) => (from + i) % 12);
      const lows = hours.filter((x) => (short as readonly number[]).includes(x)).length;
      const last = (endAt as readonly number[]).includes(to % 12) ? 1 : 0;
      const ans = per * len - lows + last;
      let seen = 0;
      for (let t = from * 660; t <= to * 660; t++) if ((targets as readonly number[]).includes(gap(t))) seen++;
      const clock = (h: number) => ampm(60 * h);
      return {
        prompt: `How many times are the two hands of a clock ${name} from ${clock(from)} to ${clock(to)} on the same day, counting both end moments?`,
        ...opts(rng, ans, [per * len, ans - 1, ans + 1, per * len + 1, ans + 2]),
        solution: `Count each hour from its start up to just before the next hour: ${len} hours, usually ${per} ${per === 1 ? "time" : "times"} each.\nThe hours ${shortHours} have one time less. Such hours in this period: ${lows}.\nMoment exactly at the end, ${clock(to)}: ${last}.\nTotal = ${per} × ${len} − ${lows} + ${last} = ${ans}.`,
        shortcut: `In 12 hours: 22 right angles, 11 overlaps, 11 opposites. So never just multiply the hours.`,
        check: seen === ans,
      };
    },
  },
  {
    id: "both-times",
    level: 3,
    skill: "Both times for a given angle",
    make: (rng) => {
      for (;;) {
        const h = ri(rng, 1, 11);
        const th = 5 * ri(rng, 4, 32);
        const sols = [...new Set([th, -th, 360 - th, th - 360].map((d) => 60 * h + 2 * d).filter((k) => k > 0 && k < 660))].sort((x, y) => x - y);
        if (sols.length !== 2) continue;
        const found: number[] = [];
        for (let k = 0; k < 660; k++) {
          const g = gap(h * 660 + k);
          if (g === 22 * th || g === TURN - 22 * th) found.push(k);
        }
        const [p, q] = sols;
        // Degrees the minute hand has gained by then: 30h plus or minus th, or plus or minus (360 − th).
        const gain = (k: number) => {
          const d = k / 2 - 30 * h;
          return `${30 * h} ${d < 0 ? "−" : "+"} ${Math.abs(d)} = ${num(k / 2)}`;
        };
        const pair = (x: number, y: number) => `${at(h, x)} and ${at(h, y)}`;
        const wrong = [
          [p + 60, q - 60],
          [p, q - 60],
          [p + 60, q],
          [p - 30, q + 30],
          [p + 55, q + 55],
          [p - 55, q - 55],
        ]
          .filter(([x, y]) => x >= 0 && y < 660 && x < y)
          .map(([x, y]) => pair(x, y));
        return {
          prompt: `At which two times between ${h} and ${hourName(h + 1)} o'clock is the angle between the hands exactly ${th}°?`,
          ...textOpts(rng, pair(p, q), shuffle(rng, wrong)),
          solution: `At ${h} o'clock the hour hand is ${30 * h}° ahead. The minute hand gains 5.5° a minute.\nThe hands are ${th}° apart when the gap, measured one way round, is ${th}° or 360 − ${th} = ${360 - th}°.\nFirst time: gain needed = ${gain(p)}°, so it takes ${mins(p)} minutes.\nSecond time: gain needed = ${gain(q)}°, so it takes ${mins(q)} minutes.\nThe times are ${pair(p, q)}.`,
          shortcut: `Minutes = (60H ± 2θ) ÷ 11. Try θ and also 360° − θ, and keep the values from 0 to 60.`,
          check: found.length === 2 && found[0] === p && found[1] === q,
        };
      }
    },
  },
  {
    id: "slow-then-fast",
    level: 3,
    skill: "When a drifting clock was right",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 2, 15);
        const b = ri(rng, 2, 15);
        const days = ri(rng, 2, 4);
        const span = 24 * days;
        if (a === b || (a * span) % (a + b)) continue;
        const h = (a * span) / (a + b);
        const s = ri(rng, 0, 6);
        const start = 60 * ri(rng, 6, 11);
        // "12:00 a.m." is easy to misread, so no answer or option falls at midnight.
        const midnight = (hrs: number) => (start + 60 * hrs) % 1440 === 0;
        if (midnight(h)) continue;
        const label = (hrs: number) => {
          const t = start + 60 * hrs;
          return `${DAYS[(s + Math.floor(t / 1440)) % 7]}, ${ampm(t)}`;
        };
        const slowFirst = rng() < 0.5;
        let t = 0;
        while (-a * span + (a + b) * t !== 0) t++;
        const [w1, w2] = slowFirst ? ["slow", "fast"] : ["fast", "slow"];
        return {
          prompt: `A clock is ${a} minutes ${w1} at ${ampm(start)} on ${DAYS[s]}. It ${slowFirst ? "gains" : "loses"} time at a steady rate and is ${b} minutes ${w2} at ${ampm(start)} on ${DAYS[(s + days) % 7]}, ${days} days later. When did it show the correct time?`,
          ...textOpts(rng, label(h), [span - h, span / 2, h + 12, h - 12, h + 24, h - 24, h + 6, h - 6, h + 3].filter((x) => x > 0 && x < span && !midnight(x)).map(label)),
          solution: `From ${a} minutes ${w1} to ${b} minutes ${w2} is a change of ${a} + ${b} = ${a + b} minutes in ${span} hours.\nTo be right it must first make up ${a} minutes.\nHours needed = ${a} × ${span} ÷ ${a + b} = ${h}.\n${h} hours after ${DAYS[s]} ${ampm(start)} is ${label(h)}`,
          shortcut: `Split the total time in the ratio of the two errors: ${a} : ${b}.`,
          check: t === h && near(h / (span - h), a / b),
        };
      }
    },
  },
  {
    id: "meet-interval",
    level: 3,
    skill: "Hands meet at a wrong interval",
    make: (rng) => {
      const p = pick(rng, [61, 62, 63, 64, 66, 67, 68, 69, 70]);
      const [T, label] = pick(rng, [[1440, "24 hours"], [720, "12 hours"], [2880, "48 hours"]] as const);
      // Correct clock: the hands meet every 720/11 minutes. Faulty one: every p true minutes.
      const top = Math.abs(720 - 11 * p);
      const gains = 720 > 11 * p;
      const change = (top * T) / (11 * p);
      const say = (g: boolean, x: number, y: number) => `${g ? "Gains" : "Loses"} ${mixed(x, y)} minutes`;
      const right = say(gains, top * T, 11 * p);
      const shown = (T / p) * (720 / 11);
      return {
        prompt: `The hands of a faulty clock meet every ${p} minutes of true time. How much does this clock gain or lose in ${label} of true time?`,
        ...textOpts(rng, right, [say(!gains, top * T, 11 * p), say(gains, top * T, 11 * 720), say(gains, Math.abs(65 - p) * T, p), say(!gains, Math.abs(65 - p) * T, p), say(gains, top * T, 11 * 65)].filter((x) => !x.includes(" 0 "))),
        solution: `A correct clock has the hands meet every 65 5/11 = 720/11 minutes.\nHere they meet every ${p} minutes, so the clock ${gains ? "gains" : "loses"} ${frac(top, 11)} minutes in each ${p} minutes.\nIn ${label} = ${num(T)} minutes it ${gains ? "gains" : "loses"} ${frac(top, 11)} × ${num(T)} ÷ ${p} = ${mixed(top * T, 11 * p)} minutes.\n${right}.`,
        shortcut: `Compare with 65 5/11 minutes, not 65. A shorter interval means the clock is fast.`,
        check: near(Math.abs(shown - T), change) && shown > T === gains,
      };
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="reasoning/clocks" bank={bank} />;
}
