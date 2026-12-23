"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { frac, lcm, near, num, opts, pick, ratio, ri, sample, unit, type Template } from "@/lib/practice";

/** 200 -> "3 hours 20 minutes" */
function hm(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  const hours = h === 1 ? "1 hour" : `${h} hours`;
  const mins = m === 1 ? "1 minute" : `${m} minutes`;
  return h === 0 ? mins : m === 0 ? hours : `${hours} ${mins}`;
}
/** Minutes after midnight -> "10:30 am" */
function clock(min: number): string {
  const h = Math.floor(min / 60) % 24;
  const m = Math.round(min % 60);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
/** Seconds -> "6 min 40 s" */
function ms(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m === 0 ? `${s} s` : s === 0 ? `${m} min` : `${m} min ${s} s`;
}
/** 1 -> "1 hour", 2.5 -> "2.5 hours" */
const hrs = (n: number) => `${num(n)} ${n === 1 ? "hour" : "hours"}`;
const kmh = unit("km/h");
const km = unit("km");
const metres = unit("m");
const secs = unit("seconds");
const NAMES = ["Asha", "Vikram", "Meena", "Rahul", "Farida", "Suresh", "Lakshmi", "Harpreet", "Joseph", "Nisha"] as const;

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "convert-units",
    level: 1,
    skill: "Changing km/h and m/s",
    make: (rng) => {
      const v = 9 * ri(rng, 4, 16);
      const s = (v * 5) / 18;
      const what = pick(rng, ["train", "car", "bus", "goods train", "van"]);
      if (rng() < 0.5) {
        return {
          prompt: `A ${what} runs at ${v} km/h. What is its speed in metres per second?`,
          ...opts(rng, s, [(v * 18) / 5, v / 3.6 + 5, v / 3, s - 2.5, s + 2.5], unit("m/s")),
          solution: `To change km/h into m/s, multiply by 5/18.\n${v} × 5/18 = ${num(s)} m/s.`,
          shortcut: `36 km/h is 10 m/s. Every other speed is a multiple of this pair.`,
          check: near((s * 3600) / 1000, v),
        };
      }
      return {
        prompt: `A ${what} runs at ${num(s)} m/s. What is its speed in km/h?`,
        ...opts(rng, v, [(s * 5) / 18, s * 3, v + 9, v - 9, s * 4], kmh),
        solution: `To change m/s into km/h, multiply by 18/5.\n${num(s)} × 18/5 = ${v} km/h.`,
        shortcut: `10 m/s is 36 km/h. The km/h number is always the bigger one.`,
        check: near((v * 1000) / 3600, s),
      };
    },
  },
  {
    id: "journey-time",
    level: 1,
    skill: "Time for a journey",
    make: (rng) => {
      for (;;) {
        const v = pick(rng, [40, 45, 48, 50, 54, 60, 64, 72, 75, 80]);
        const min = 15 * ri(rng, 5, 26);
        const d = (v * min) / 60;
        if (!Number.isInteger(d) || min % 60 === 0) continue;
        const h = Math.floor(min / 60);
        const rest = min % 60;
        return {
          prompt: `A bus runs at a steady ${v} km/h. How long does it take to cover ${d} km?`,
          // The classic slip reads the decimal part of the hours as minutes.
          ...opts(rng, min, [h * 60 + Math.round((rest / 60) * 100), min + 15, min - 15, min + 30, h * 60 + 60 - rest], hm),
          solution: `Time = distance ÷ speed.\n${d} ÷ ${v} = ${frac(d, v)} hours.\nThat is ${hm(min)}.`,
          shortcut: `Turn the part of an hour into minutes by multiplying by 60, not by 100.`,
          check: near((v / 60) * min, d),
        };
      }
    },
  },
  {
    id: "distance-covered",
    level: 1,
    skill: "Distance from speed and time",
    make: (rng) => {
      const name = pick(rng, NAMES);
      const v = pick(rng, [12, 16, 18, 20, 24]);
      const min = 15 * ri(rng, 5, 15);
      const d = (v * min) / 60;
      const h = Math.floor(min / 60);
      const rest = min % 60;
      return {
        prompt: `${name} cycles at ${v} km/h for ${hm(min)}. What distance does ${name} cover?`,
        ...opts(rng, d, [v * (h + rest / 100), v * h, d + v / 4, d - v / 4, v * (h + 1)], km),
        solution: `Write the time in hours: ${min} ÷ 60 = ${frac(min, 60)} hours.\nDistance = speed × time.\n${v} × ${frac(min, 60)} = ${num(d)} km.`,
        shortcut: `In 15 minutes the distance is a quarter of the speed. Count the quarter hours.`,
        check: near(d / (v / 60), min),
      };
    },
  },
  {
    id: "walking-speed",
    level: 1,
    skill: "Speed from distance and minutes",
    make: (rng) => {
      for (;;) {
        const name = pick(rng, NAMES);
        const v = pick(rng, [3, 4, 4.5, 5, 6]);
        const min = ri(rng, 8, 55);
        const m = (v * 1000 * min) / 60;
        if (!Number.isInteger(m / 50)) continue;
        return {
          prompt: `${name} walks ${num(m)} metres in ${min} minutes. What is this walking speed in km/h?`,
          ...opts(rng, v, [m / min / 10, m / 1000, v + 1, v - 0.5, v + 1.5], kmh),
          solution: `Distance in km: ${num(m)} ÷ 1,000 = ${num(m / 1000, 3)} km.\nTime in hours: ${min} ÷ 60 = ${frac(min, 60)} of an hour.\nSpeed = ${num(m / 1000, 3)} × 60 ÷ ${min} = ${num(v)} km/h.`,
          shortcut: `Metres per minute × 60 ÷ 1,000 gives km/h.`,
          check: near(v * (min / 60) * 1000, m),
        };
      }
    },
  },
  {
    id: "train-pole",
    level: 1,
    skill: "Train crossing a pole",
    make: (rng) => {
      for (;;) {
        const s = pick(rng, [10, 15, 20, 25, 30, 35, 40]);
        const t = ri(rng, 4, 30);
        const L = s * t;
        if (L < 100 || L > 400) continue;
        const v = (s * 18) / 5;
        return {
          prompt: `A train ${L} m long runs at ${v} km/h. How long does it take to cross a pole?`,
          ...opts(rng, t, [L / v, (2 * L) / s, t + 2, t - 2, t * 2], secs),
          solution: `Speed in m/s: ${v} × 5/18 = ${s} m/s.\nTo cross a pole the train covers only its own length.\nTime = ${L} ÷ ${s} = ${t} seconds.`,
          shortcut: `Change km/h to m/s first, because the length is in metres.`,
          check: near(((v * 1000) / 3600) * t, L),
        };
      }
    },
  },
  {
    id: "boat-speed",
    level: 1,
    skill: "Downstream and upstream speed",
    make: (rng) => {
      const u = ri(rng, 9, 24);
      const v = ri(rng, 2, 4);
      const down = rng() < 0.5;
      const ans = down ? u + v : u - v;
      return {
        prompt: `A boat can go at ${u} km/h in still water. The stream flows at ${v} km/h. What is the speed of the boat ${down ? "downstream" : "upstream"}?`,
        ...opts(rng, ans, [down ? u - v : u + v, u, u + 2 * v, u - 2 * v, ans + 1], kmh),
        solution: down
          ? `Downstream the stream helps the boat, so add.\n${u} + ${v} = ${ans} km/h.`
          : `Upstream the stream works against the boat, so subtract.\n${u} − ${v} = ${ans} km/h.`,
        shortcut: `Down = boat + stream. Up = boat − stream.`,
        check: near(down ? ans - v : ans + v, u),
      };
    },
  },
  {
    id: "average-equal",
    level: 1,
    skill: "Average speed, equal distances",
    make: (rng) => {
      const [a, b] = pick(rng, [[20, 30], [30, 60], [40, 60], [45, 90], [36, 45], [24, 40], [30, 45], [40, 120], [60, 90], [21, 28], [30, 70], [50, 75]] as const);
      const avg = (2 * a * b) / (a + b);
      const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
      const who = pick(rng, ["A van", "A car", "A scooter", "A jeep"]);
      return {
        prompt: `${who} goes from one town to another at ${x} km/h and returns by the same road at ${y} km/h. What is the average speed for the whole trip?`,
        ...opts(rng, avg, [(a + b) / 2, b - a, avg + 2, avg - 4, avg + 4], kmh),
        solution: `The two distances are equal, so average speed = 2ab ÷ (a + b).\n2 × ${x} × ${y} = ${num(2 * a * b)} and ${x} + ${y} = ${a + b}.\n${num(2 * a * b)} ÷ ${a + b} = ${num(avg)} km/h.`,
        shortcut: `Never take the simple mean here. The answer is always a little below it.`,
        check: near(360 / avg, 180 / x + 180 / y),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "train-platform",
    level: 2,
    skill: "Train crossing a platform",
    make: (rng) => {
      for (;;) {
        const s = pick(rng, [10, 15, 20, 25, 30]);
        const L = 10 * ri(rng, 10, 40);
        const t = ri(rng, 12, 60);
        const P = s * t - L;
        if (P < 100 || P > 600 || P % 10 !== 0) continue;
        const v = (s * 18) / 5;
        return {
          prompt: `A train ${L} m long, running at ${v} km/h, crosses a platform in ${t} seconds. How long is the platform?`,
          ...opts(rng, P, [s * t, s * t + L, P + 30, P + 50, P - 50], metres),
          solution: `Speed in m/s: ${v} × 5/18 = ${s} m/s.\nDistance covered in ${t} seconds = ${s} × ${t} = ${s * t} m.\nThis is train + platform, so platform = ${s * t} − ${L} = ${P} m.`,
          shortcut: `Pole: the train covers L. Platform: it covers L + P.`,
          check: near((L + P) / ((v * 1000) / 3600), t),
        };
      }
    },
  },
  {
    id: "trains-opposite",
    level: 2,
    skill: "Two trains in opposite directions",
    make: (rng) => {
      for (;;) {
        const a = 9 * ri(rng, 4, 12);
        const b = 9 * ri(rng, 4, 12);
        const s = ((a + b) * 5) / 18;
        const L1 = 10 * ri(rng, 10, 40);
        const L2 = 10 * ri(rng, 10, 40);
        const t = (L1 + L2) / s;
        if (a === b || L1 === L2 || !Number.isInteger(t * 5)) continue;
        return {
          prompt: `Two trains ${L1} m and ${L2} m long run on parallel tracks in opposite directions at ${a} km/h and ${b} km/h. In how many seconds do they cross each other?`,
          ...opts(rng, t, [(L1 + L2) / ((Math.abs(a - b) * 5) / 18), L1 / s, (L1 + L2) / (a + b), t + 3, t - 2], secs),
          solution: `They move towards each other, so add the speeds: ${a} + ${b} = ${a + b} km/h.\nIn m/s: ${a + b} × 5/18 = ${num(s)} m/s.\nDistance = ${L1} + ${L2} = ${L1 + L2} m.\nTime = ${L1 + L2} ÷ ${num(s)} = ${num(t)} seconds.`,
          shortcut: `Both lengths are covered. Opposite ways: add the speeds.`,
          check: near(((a * 1000) / 3600) * t + ((b * 1000) / 3600) * t, L1 + L2),
        };
      }
    },
  },
  {
    id: "late-early",
    level: 2,
    skill: "Late at one speed, early at another",
    make: (rng) => {
      for (;;) {
        const [a, b] = pick(rng, [[10, 12], [10, 15], [12, 15], [12, 16], [12, 18], [15, 18], [15, 20], [16, 20], [20, 24]] as const);
        const late = ri(rng, 2, 15);
        const early = ri(rng, 2, 15);
        const d = (a * b * (late + early)) / (60 * (b - a));
        if (d > 30 || d < 3 || !Number.isInteger(d * 2)) continue;
        const name = pick(rng, NAMES);
        if ((d / b) * 60 <= early) continue;
        return {
          prompt: `If ${name} cycles to college at ${a} km/h, ${name} is ${late} minutes late. At ${b} km/h, ${name} is ${early} minutes early. How far is the college?`,
          ...opts(rng, d, [(a * b * Math.abs(late - early)) / (60 * (b - a)), (a * b) / (b - a), ((a + b) / 2) * ((late + early) / 60), d + 2, d - 1], km),
          solution: `The two travel times differ by ${late} + ${early} = ${late + early} minutes, that is ${frac(late + early, 60)} of an hour.\nFor 1 km the difference is 1/${a} − 1/${b} = ${frac(b - a, a * b)} hours.\nDistance = (${frac(late + early, 60)}) ÷ (${frac(b - a, a * b)}) = ${num(d)} km.`,
          shortcut: `Distance = a × b ÷ (b − a) × time gap in hours. Late and early gaps add up.`,
          check: near((d / a) * 60 - late, (d / b) * 60 + early),
        };
      }
    },
  },
  {
    id: "boat-and-stream",
    level: 2,
    skill: "Boat and stream from two trips",
    make: (rng) => {
      for (;;) {
        const u = ri(rng, 8, 20);
        const v = ri(rng, 2, 5);
        const t1 = ri(rng, 2, 5);
        const t2 = ri(rng, 2, 8);
        const d1 = (u + v) * t1;
        const d2 = (u - v) * t2;
        if (t1 === t2 && d1 === d2) continue;
        const askStream = rng() < 0.5;
        const ans = askStream ? v : u;
        return {
          prompt: `A boat goes ${d1} km downstream in ${t1} hours and ${d2} km upstream in ${t2} hours. What is the speed of the ${askStream ? "stream" : "boat in still water"}?`,
          ...opts(rng, ans, [askStream ? u : v, askStream ? 2 * v : u + v, askStream ? v + 1 : u - v, ans + 2, ans - 1], kmh),
          solution: `Downstream speed = ${d1} ÷ ${t1} = ${u + v} km/h.\nUpstream speed = ${d2} ÷ ${t2} = ${u - v} km/h.\n${askStream ? `Stream = half the difference: (${u + v} − ${u - v}) ÷ 2 = ${v} km/h.` : `Boat = half the sum: (${u + v} + ${u - v}) ÷ 2 = ${u} km/h.`}`,
          shortcut: `Boat = (down + up) ÷ 2. Stream = (down − up) ÷ 2.`,
          check: near(d1 / (u + v), t1) && near(d2 / (u - v), t2) && (askStream ? near(u + ans, d1 / t1) : near(ans - v, d2 / t2)),
        };
      }
    },
  },
  {
    id: "slower-than-usual",
    level: 2,
    skill: "Walking at a fraction of usual speed",
    make: (rng) => {
      const [p, q] = pick(rng, [[2, 3], [3, 4], [4, 5], [5, 6], [3, 5], [4, 7], [5, 7]] as const);
      const k = ri(rng, 2, 9);
      const late = (q - p) * k;
      const usual = p * k;
      const name = pick(rng, NAMES);
      return {
        prompt: `Walking at ${p}/${q} of the usual speed, ${name} reaches the office ${late} minutes late. How long does ${name} usually take?`,
        ...opts(rng, usual, [q * k, late, late * q, usual + late * 2, usual - k], hm),
        solution: `At ${p}/${q} of the speed, the time becomes ${q}/${p} of the usual time.\nThe extra time is ${q}/${p} − 1 = ${frac(q - p, p)} of the usual time.\nSo usual time = ${late} ÷ (${frac(q - p, p)}) = ${usual} minutes.\nThat is ${hm(usual)}.`,
        shortcut: `Usual time = late time × ${p} ÷ (${q} − ${p}).`,
        check: near((usual * q) / p - usual, late),
      };
    },
  },
  {
    id: "catch-up",
    level: 2,
    skill: "One vehicle chasing another",
    make: (rng) => {
      for (;;) {
        const a = 5 * ri(rng, 6, 11);
        const b = a + 5 * ri(rng, 2, 6);
        const head = 30 * ri(rng, 1, 5);
        const t = (a * head) / (b - a);
        const d = (b * t) / 60;
        if (b > 90 || t % 15 !== 0 || t > 480 || !Number.isInteger(d)) continue;
        const gap = (a * head) / 60;
        return {
          prompt: `A bus leaves a depot at ${a} km/h. After ${hm(head)}, a car leaves the same depot on the same road at ${b} km/h. How far from the depot does the car catch the bus?`,
          ...opts(rng, d, [gap, (a * t) / 60 - gap, (b * head) / 60, d + gap, d + b / 2], km),
          solution: `Head start of the bus = ${a} × ${frac(head, 60)} = ${num(gap)} km.\nThe car gains ${b} − ${a} = ${b - a} km every hour.\nTime to catch = ${num(gap)} × 60 ÷ ${b - a} = ${t} minutes.\nDistance = ${b} × ${t} ÷ 60 = ${d} km.`,
          shortcut: `Time to catch = head start ÷ difference of speeds. Then use the chaser's speed.`,
          check: near((d / a) * 60 - head, (d / b) * 60),
        };
      }
    },
  },
  {
    id: "stoppage",
    level: 2,
    skill: "Stoppage minutes per hour",
    make: (rng) => {
      for (;;) {
        const v = pick(rng, [45, 48, 50, 54, 60, 64, 72, 75, 80, 90]);
        const stop = ri(rng, 4, 20);
        const w = (v * (60 - stop)) / 60;
        if (!Number.isInteger(w)) continue;
        return {
          prompt: `Without stops a bus averages ${v} km/h. With stops it averages ${w} km/h. For how many minutes does it stop in each hour?`,
          ...opts(rng, stop, [v - w, Math.round(((v - w) * 60) / w), 60 - stop, stop + 2, stop - 2], unit("minutes")),
          solution: `Because of stops, it covers ${v} − ${w} = ${v - w} km less in an hour.\nAt ${v} km/h it needs ${v - w} ÷ ${v} × 60 = ${stop} minutes for that distance.\nSo it stops for ${stop} minutes.`,
          shortcut: `Stop minutes = (difference ÷ faster speed) × 60.`,
          check: near((v * (60 - stop)) / 60, w),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "two-platforms",
    level: 3,
    skill: "Train and two platforms",
    make: (rng) => {
      for (;;) {
        const s = pick(rng, [10, 15, 20, 25, 30]);
        const L = 10 * ri(rng, 10, 35);
        const t1 = ri(rng, 10, 36);
        const t2 = t1 + ri(rng, 3, 15);
        const P1 = s * t1 - L;
        const P2 = s * t2 - L;
        if (P1 < 80 || P2 > 700 || P1 % 10 !== 0 || P2 % 10 !== 0) continue;
        return {
          prompt: `A train crosses a platform ${P1} m long in ${t1} seconds and a platform ${P2} m long in ${t2} seconds. How long is the train?`,
          ...opts(rng, L, [s * t1, P2 - P1, s * t2 - P1, L + 50, L - 50], metres),
          solution: `The train is the same, so the extra ${P2} − ${P1} = ${P2 - P1} m takes the extra ${t2} − ${t1} = ${t2 - t1} seconds.\nSpeed = ${P2 - P1} ÷ ${t2 - t1} = ${s} m/s.\nIn ${t1} seconds it covers ${s} × ${t1} = ${s * t1} m.\nTrain length = ${s * t1} − ${P1} = ${L} m.`,
          shortcut: `Difference of platforms ÷ difference of times = speed.`,
          check: near((L + P1) / t1, (L + P2) / t2),
        };
      }
    },
  },
  {
    id: "meet-later-start",
    level: 3,
    skill: "Two trains start at different times",
    make: (rng) => {
      for (;;) {
        const a = 5 * ri(rng, 8, 18);
        const b = 5 * ri(rng, 8, 18);
        const s1 = ri(rng, 5, 8);
        const gap = ri(rng, 1, 2);
        const half = ri(rng, 3, 10);
        const t = half / 2;
        const D = a * gap + (a + b) * t;
        if (!Number.isInteger(D) || D > 900) continue;
        const meet = (s1 + gap) * 60 + half * 30;
        const wrongStart = Math.round(((D / (a + b)) * 60) / 5) * 5;
        return {
          prompt: `Stations P and Q are ${D} km apart. A train leaves P for Q at ${clock(s1 * 60)} at ${a} km/h. Another train leaves Q for P at ${clock((s1 + gap) * 60)} at ${b} km/h. At what time do they meet?`,
          ...opts(rng, meet, [s1 * 60 + wrongStart, (s1 + gap) * 60 + wrongStart, meet - gap * 60, meet + 30, meet - 30], clock),
          solution: `Before the second train starts, the first covers ${a} × ${gap} = ${a * gap} km.\nDistance left = ${D} − ${a * gap} = ${D - a * gap} km.\nThey close it at ${a} + ${b} = ${a + b} km/h.\nTime = ${D - a * gap} ÷ ${a + b} = ${num(t)} hours after ${clock((s1 + gap) * 60)}.\nThey meet at ${clock(meet)}.`,
          shortcut: `Remove the head start first, then divide by the sum of the speeds.`,
          check: near((a * (meet - s1 * 60)) / 60 + (b * (meet - (s1 + gap) * 60)) / 60, D),
        };
      }
    },
  },
  {
    id: "after-meeting",
    level: 3,
    skill: "Times taken after meeting",
    make: (rng) => {
      for (;;) {
        const [m, n] = pick(rng, [[3, 2], [4, 3], [5, 4], [2, 3], [3, 4], [4, 5], [5, 3], [3, 5]] as const);
        const k = pick(rng, [0.25, 0.5, 1]);
        const s = ri(rng, 8, 30);
        const a = m * s;
        const b = n * s;
        const tA = k * n * n;
        const tB = k * m * m;
        if (a < 36 || b < 36 || a > 120 || b > 120 || tA > 16 || tB > 16) continue;
        const D = a * tA + b * tB;
        return {
          prompt: `Two trains start at the same time from stations X and Y towards each other. After they meet, the first train takes ${hm(tA * 60)} to reach Y and the second takes ${hm(tB * 60)} to reach X. If the first train runs at ${a} km/h, what is the speed of the second?`,
          ...opts(rng, b, [(a * tA) / tB, (a * tB) / tA, (a * m) / n, b + 10, b - 5], kmh),
          solution: `Speed of first : speed of second = √(second's time) : √(first's time).\nAfter meeting, the second train needs ${hrs(tB)} and the first needs ${hrs(tA)}.\n√(${num(tB)} ÷ ${num(tA)}) = ${frac(m, n)}, so the speeds are in the ratio ${ratio(m, n)}.\nSecond speed = ${a} × ${n} ÷ ${m} = ${b} km/h.`,
          shortcut: `a : b = √t₂ : √t₁. The train that needs longer after meeting is the slower one.`,
          // They meet when a × T + b × T = whole distance; then each finishes the other's part.
          check: (() => {
            const T = D / (a + b);
            return near((D - a * T) / a, tA) && near((D - b * T) / b, tB);
          })(),
        };
      }
    },
  },
  {
    id: "circular-start",
    level: 3,
    skill: "Circular track: meeting at the start",
    make: (rng) => {
      for (;;) {
        const L = pick(rng, [300, 450, 600, 900, 1200, 1500, 1800]);
        const [a, b] = sample(rng, [10, 12, 15, 18, 20, 24], 2);
        const la = (L * 18) / (5 * a);
        const lb = (L * 18) / (5 * b);
        if (!Number.isInteger(la) || !Number.isInteger(lb)) continue;
        const t = lcm(la, lb);
        const rel = (L * 18) / (5 * Math.abs(a - b));
        const opp = (L * 18) / (5 * (a + b));
        const [x, y] = sample(rng, NAMES, 2);
        let brute = 1;
        while (brute < 100000 && !((a * 5 * brute) % (18 * L) === 0 && (b * 5 * brute) % (18 * L) === 0)) brute++;
        return {
          prompt: `${x} and ${y} start together from the same point on a circular track ${num(L)} m long and cycle in the same direction at ${a} km/h and ${b} km/h. After how long will they first be together at the starting point again?`,
          ...opts(rng, t, [Math.round(rel), Math.round(opp), Math.max(la, lb), la + lb, t * 2], ms),
          solution: `Change the speeds to m/s by × 5/18.\nOne lap takes ${x} ${num(L)} ÷ (${a} × 5/18) = ${num(la)} seconds.\nOne lap takes ${y} ${num(L)} ÷ (${b} × 5/18) = ${num(lb)} seconds.\nBoth are at the start after the LCM of ${num(la)} and ${num(lb)}, which is ${num(t)} seconds.\nThat is ${ms(t)}.`,
          shortcut: `"At the starting point" means LCM of lap times. "Meet anywhere" means track ÷ relative speed.`,
          check: brute === t,
        };
      }
    },
  },
  {
    id: "race-chain",
    level: 3,
    skill: "Races beaten by metres",
    make: (rng) => {
      for (;;) {
        const D = pick(rng, [200, 400, 500, 600, 800, 1000]);
        const x = 5 * ri(rng, 2, 20);
        const y = 5 * ri(rng, 2, 20);
        const z = x + y - (x * y) / D;
        if (x > D / 5 || y > D / 5 || !Number.isInteger(z)) continue;
        const [a, b, c] = sample(rng, NAMES, 3);
        return {
          prompt: `In a ${num(D)} m race, ${a} beats ${b} by ${x} m. In another ${num(D)} m race, ${b} beats ${c} by ${y} m. Each runs at the same speed in every race. By how many metres will ${a} beat ${c} in a ${num(D)} m race?`,
          ...opts(rng, z, [x + y, x + y + (x * y) / D, Math.abs(x - y), z - 5, z + 10], metres),
          solution: `When ${a} runs ${num(D)} m, ${b} runs ${num(D)} − ${x} = ${num(D - x)} m.\nWhen ${b} runs ${num(D)} m, ${c} runs ${num(D - y)} m.\nSo when ${b} runs ${num(D - x)} m, ${c} runs ${num(D - x)} × ${num(D - y)} ÷ ${num(D)} = ${num(D - z)} m.\n${a} beats ${c} by ${num(D)} − ${num(D - z)} = ${z} m.`,
          shortcut: `Do not just add the two leads. Answer = x + y − xy ÷ race length.`,
          check: near((D - z) / D, ((D - x) / D) * ((D - y) / D)),
        };
      }
    },
  },
  {
    id: "round-trip-stream",
    level: 3,
    skill: "Stream speed from a round trip",
    make: (rng) => {
      for (;;) {
        const u = ri(rng, 8, 20);
        const v = ri(rng, 2, Math.min(6, u - 5));
        const d = lcm(u + v, u - v) * ri(rng, 1, 3);
        const T = d / (u + v) + d / (u - v);
        if (d > 200 || T > 15 || !Number.isInteger(T * 2)) continue;
        return {
          prompt: `A boat whose speed in still water is ${u} km/h goes ${d} km downstream and comes back to the start. The whole trip takes ${hm(T * 60)}. What is the speed of the stream?`,
          ...opts(rng, v, [u - (2 * d) / T, v + 1, v - 1, v + 2, 2 * v], kmh),
          solution: `Let the stream be v km/h. Then ${d}/(${u} + v) + ${d}/(${u} − v) = ${num(T)}.\nTry v = ${v}: the time downstream is ${d} ÷ ${u + v} = ${frac(d, u + v)} (in hours).\nThe time upstream is ${d} ÷ ${u - v} = ${frac(d, u - v)} (in hours).\nThe total is ${hrs(T)}, so the stream is ${v} km/h.`,
          shortcut: `Put the options into the two times and see which gives the total. Or use u² − v² = 2ud ÷ T.`,
          check: near((2 * u * d) / (u * u - v * v), T),
        };
      }
    },
  },
  {
    id: "man-and-cyclist",
    level: 3,
    skill: "Train passes a walker and a cyclist",
    make: (rng) => {
      for (;;) {
        const V = 3 * ri(rng, 14, 30);
        const w = ri(rng, 3, 6);
        const c = ri(rng, 12, 24);
        const L = 5 * ri(rng, 20, 80);
        const t1 = (L * 18) / (5 * (V - w));
        const t2 = (L * 18) / (5 * (V - c));
        if (!Number.isInteger(t1) || !Number.isInteger(t2) || t1 === t2) continue;
        return {
          prompt: `A train passes a man walking at ${w} km/h in ${t1} seconds and a cyclist riding at ${c} km/h in ${t2} seconds. Both are moving in the same direction as the train. What is the length of the train?`,
          ...opts(rng, L, [(V * 5 * t1) / 18, (V * 5 * t2) / 18, L + 25, L - 25, L + 50], metres),
          solution: `Let the train's speed be V km/h. The length is the same both times:\n(V − ${w}) × ${t1} = (V − ${c}) × ${t2}.\nSolving, V = (${c} × ${t2} − ${w} × ${t1}) ÷ (${t2} − ${t1}).\n(${num(c * t2)} − ${num(w * t1)}) ÷ ${t2 - t1} = ${V} km/h.\nLength = (${V} − ${w}) × 5/18 × ${t1} = ${L} m.`,
          shortcut: `Same direction: subtract the speeds. Equate the two lengths to get the train's speed first.`,
          check: near(((V - c) * 1000 * t2) / 3600, L) && near(((V - w) * 1000 * t1) / 3600, L),
        };
      }
    },
  },
  {
    id: "two-part-journey",
    level: 3,
    skill: "Journey split between two speeds",
    make: (rng) => {
      for (;;) {
        const [a, b] = sample(rng, [30, 40, 45, 50, 60, 75, 80], 2);
        const t1 = ri(rng, 2, 8) / 2;
        const t2 = ri(rng, 2, 8) / 2;
        const d1 = a * t1;
        const d2 = b * t2;
        const T = t1 + t2;
        const D = d1 + d2;
        if (!Number.isInteger(d1) || !Number.isInteger(d2)) continue;
        return {
          prompt: `A man drives ${D} km in ${hm(T * 60)}. He covers the first part at ${a} km/h and the rest at ${b} km/h. How long is the first part?`,
          ...opts(rng, d1, [d2, D / 2, a * T - d2, d1 + a / 2, d1 - 15], km),
          solution: `If the whole ${hrs(T)} were at ${b} km/h, he would cover ${b} × ${num(T)} = ${num(b * T)} km.\nThe real distance differs by ${num(Math.abs(D - b * T))} km.\nEach hour at ${a} km/h changes the distance by ${Math.abs(a - b)} km.\nTime at ${a} km/h = ${num(Math.abs(D - b * T))} ÷ ${Math.abs(a - b)} = ${num(t1)}, so that is ${hrs(t1)}.\nFirst part = ${a} × ${num(t1)} = ${d1} km.`,
          shortcut: `Alligation on speeds: the average ${D} ÷ ${num(T)} splits the TIME between the two speeds.`,
          check: near(d1 / a + (D - d1) / b, T),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/speed-distance" bank={bank} />;
}
