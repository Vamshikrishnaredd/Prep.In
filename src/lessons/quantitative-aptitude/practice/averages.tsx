"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { near, num, opts, pick, ri, rs, sample, shuffle, unit, type Template } from "@/lib/practice";

const sum = (a: readonly number[]) => a.reduce((s, v) => s + v, 0);
/** `n` whole numbers whose average is exactly `avg`, none below `avg − spread`. */
function around(rng: Parameters<Template["make"]>[0], avg: number, n: number, spread: number): number[] {
  for (;;) {
    const list = Array.from({ length: n - 1 }, () => ri(rng, avg - spread, avg + spread));
    const last = n * avg - sum(list);
    if (last >= avg - spread && last <= avg + spread) return shuffle(rng, [...list, last]);
  }
}
const NAMES = ["Ravi", "Sneha", "Imran", "Divya", "Arjun", "Kavya", "Joseph", "Meena"] as const;

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "list-average",
    level: 1,
    skill: "Average of a list",
    make: (rng) => {
      const n = pick(rng, [5, 6]);
      const avg = ri(rng, 20, 80);
      const list = around(rng, avg, n, 15);
      const total = sum(list);
      const sorted = list.slice().sort((a, b) => a - b);
      return {
        prompt: `What is the average of ${list.join(", ")}?`,
        ...opts(rng, avg, [(sorted[0] + sorted[n - 1]) / 2, avg + 2, avg - 2, sorted[2], avg + 3, avg - 4]),
        solution: `Sum = ${list.join(" + ")} = ${total}.\nThere are ${n} numbers.\nAverage = ${total} ÷ ${n} = ${avg}.`,
        shortcut: `Pick a base near the numbers and average only the gaps from it.`,
        check: sum(list.map((v) => v - avg)) === 0,
      };
    },
  },
  {
    id: "missing-number",
    level: 1,
    skill: "Missing number from the average",
    make: (rng) => {
      const n = pick(rng, [5, 6]);
      const avg = ri(rng, 25, 70);
      const list = around(rng, avg, n, 14);
      const x = list[n - 1];
      const known = list.slice(0, n - 1);
      const s = sum(known);
      return {
        prompt: `The average of ${n} numbers is ${avg}. ${n - 1} of them are ${known.join(", ")}. What is the remaining number?`,
        ...opts(rng, x, [avg, x + avg / 2, x + 5, x - 5, x + 2, x - 2]),
        solution: `Total of all ${n} numbers = ${n} × ${avg} = ${n * avg}.\nTotal of the given numbers = ${s}.\nRemaining number = ${n * avg} − ${s} = ${x}.`,
        shortcut: `The gaps from ${avg} must add to 0, so the missing number cancels the other gaps.`,
        check: (s + x) / n === avg,
      };
    },
  },
  {
    id: "consecutive",
    level: 1,
    skill: "Average of consecutive numbers",
    make: (rng) => {
      const [word, step] = pick(rng, [["consecutive whole numbers", 1], ["consecutive even numbers", 2], ["consecutive odd numbers", 2]] as const);
      let first = ri(rng, 11, 90);
      if (word === "consecutive even numbers" && first % 2) first++;
      if (word === "consecutive odd numbers" && first % 2 === 0) first++;
      const n = pick(rng, [5, 7, 9, 11]);
      const last = first + (n - 1) * step;
      const avg = (first + last) / 2;
      let s = 0;
      for (let i = 0; i < n; i++) s += first + i * step;
      return {
        prompt: `What is the average of ${n} ${word} starting from ${first}?`,
        ...opts(rng, avg, [avg + step, avg - step, first + n / 2, last, (first + n) / 2, avg + 1]),
        solution: `The last number is ${first} + ${n - 1} × ${step} = ${last}.\nWith equal gaps the average is the middle value.\nAverage = (${first} + ${last}) ÷ 2 = ${avg}.`,
        shortcut: `For an odd count the average is the middle term, here term number ${(n + 1) / 2}.`,
        check: s / n === avg,
      };
    },
  },
  {
    id: "total-from-average",
    level: 1,
    skill: "Total from the average",
    make: (rng) => {
      const n = ri(rng, 8, 30);
      const avg = ri(rng, 24, 65);
      const thing = pick(rng, ["parcels", "sacks of rice", "boxes of mangoes", "bags of cement"]);
      const total = n * avg;
      return {
        prompt: `The average weight of ${n} ${thing} is ${avg} kg. What is their total weight?`,
        ...opts(rng, total, [total + avg, total - avg, total + n, total - n, total + 10], unit("kg")),
        solution: `Total = average × number.\nTotal = ${avg} × ${n} = ${num(total)} kg.`,
        shortcut: `Total = average × number is the key to every average question.`,
        check: near(total / n, avg),
      };
    },
  },
  {
    id: "first-multiples",
    level: 1,
    skill: "Average of first n multiples",
    make: (rng) => {
      const k = pick(rng, [3, 4, 6, 7, 8, 9, 11, 12, 13]);
      const n = pick(rng, [5, 7, 9, 11, 13, 15]);
      const avg = (k * (n + 1)) / 2;
      let s = 0;
      for (let i = 1; i <= n; i++) s += k * i;
      return {
        prompt: `What is the average of the first ${n} multiples of ${k}?`,
        ...opts(rng, avg, [(k * n) / 2, k * n, avg + k, avg - k, (n + 1) / 2]),
        solution: `The multiples are ${k} × 1 up to ${k} × ${n}.\nThe average of 1 to ${n} is (1 + ${n}) ÷ 2 = ${(n + 1) / 2}.\nSo the average is ${k} × ${(n + 1) / 2} = ${avg}.`,
        shortcut: `Average = (first + last) ÷ 2 = (${k} + ${k * n}) ÷ 2.`,
        check: s / n === avg,
      };
    },
  },
  {
    id: "same-change",
    level: 1,
    skill: "Every value changes",
    make: (rng) => {
      const n = pick(rng, [8, 10, 12, 15, 20]);
      const avg = ri(rng, 20, 60);
      const m = pick(rng, [2, 3, 4]);
      const c = ri(rng, 2, 9);
      const res = m * avg + c;
      const list = around(rng, avg, n, 10);
      const changed = list.map((v) => m * v + c);
      return {
        prompt: `The average of ${n} numbers is ${avg}. Each number is multiplied by ${m} and then increased by ${c}. What is the new average?`,
        ...opts(rng, res, [avg + c, m * avg, m * (avg + c), avg + m + c, res + n, res - c * 2]),
        solution: `Whatever is done to every number is also done to the average.\nNew average = ${m} × ${avg} + ${c} = ${res}.`,
        shortcut: `The count ${n} does not matter here.`,
        check: near(sum(changed) / n, res),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "replacement",
    level: 2,
    skill: "One person replaced",
    make: (rng) => {
      const n = pick(rng, [6, 8, 10, 12, 15]);
      const d = pick(rng, [1.5, 2, 2.5, 3, 4]);
      const w = ri(rng, 45, 65);
      return replacement(rng, n, d, w);
    },
  },
  {
    id: "new-member",
    level: 2,
    skill: "A new member joins",
    make: (rng) => {
      // School students, and a teacher between 24 and 58 years old.
      let n = 0;
      let avg = 0;
      let d = 0;
      let x = 0;
      do {
        n = ri(rng, 9, 40);
        avg = ri(rng, 10, 17);
        d = pick(rng, [1, 1, 2]);
        x = avg + (n + 1) * d;
      } while (x < 24 || x > 58);
      return {
        prompt: `The average age of ${n} students is ${avg} years. When the teacher's age is included, the average goes up by ${d === 1 ? "one year" : `${d} years`}. What is the teacher's age?`,
        ...opts(rng, x, [avg + n * d, avg + d, x + d, x - 2 * d, (n + 1) * d, x + 5], unit("years")),
        solution: `Old total = ${n} × ${avg} = ${n * avg}.\nNew total = ${n + 1} × ${avg + d} = ${(n + 1) * (avg + d)}.\nTeacher's age = ${(n + 1) * (avg + d)} − ${n * avg} = ${x} years.`,
        shortcut: `Teacher = old average + (new count) × rise = ${avg} + ${n + 1} × ${d}.`,
        check: near((n * avg + x) / (n + 1), avg + d),
      };
    },
  },
  {
    id: "wrong-entry",
    level: 2,
    skill: "One entry read wrongly",
    make: (rng) => {
      for (;;) {
        const n = pick(rng, [10, 20, 25, 40, 50]);
        const avg = ri(rng, 40, 75);
        const right = ri(rng, 30, 95);
        const wrong = ri(rng, 10, 95);
        const change = (right - wrong) / n;
        if (right === wrong || Math.abs(change) < 0.2 || !near(change * 10, Math.round(change * 10))) continue;
        const ans = Math.round((avg + change) * 10) / 10;
        return {
          prompt: `The average marks of ${n} students were found to be ${avg}. Later it was found that a score of ${right} had been read as ${wrong}. What is the correct average?`,
          ...opts(rng, ans, [avg - change, avg + (right - wrong), avg + right / n, avg, ans + 1, ans - 1]),
          solution: `Wrong total = ${n} × ${avg} = ${num(n * avg)}.\nCorrect total = ${num(n * avg)} − ${wrong} + ${right} = ${num(n * avg - wrong + right)}.\nCorrect average = ${num(n * avg - wrong + right)} ÷ ${n} = ${num(ans)}.`,
          shortcut: `Only the difference (right − wrong) ÷ ${n} changes the average.`,
          check: near(ans * n - right + wrong, avg * n),
        };
      }
    },
  },
  {
    id: "batsman",
    level: 2,
    skill: "Batting average after an innings",
    make: (rng) => {
      const name = pick(rng, NAMES);
      const n = ri(rng, 10, 24);
      const d = ri(rng, 2, 5);
      const old = ri(rng, 22, 45);
      const score = old + n * d;
      const now = old + d;
      const th = n === 21 ? "st" : n === 22 ? "nd" : n === 23 ? "rd" : "th";
      let total = old * (n - 1);
      total += score;
      return {
        prompt: `${name} scores ${score} runs in the ${n}${th} innings, and the batting average rises by ${d}. What is the average after the ${n}${th} innings? There was no not-out innings.`,
        ...opts(rng, now, [old, score - n * d + 2 * d, now + d, score - n, now + 2]),
        solution: `Let the old average after ${n - 1} innings be A.\nThe score ${score} must cover A for this innings and the rise of ${d} in all ${n} innings.\nSo A = ${score} − ${n} × ${d} = ${old}.\nNew average = ${old} + ${d} = ${now}.`,
        shortcut: `New average = score − (innings − 1) × rise = ${score} − ${n - 1} × ${d}.`,
        check: near(total / n, now),
      };
    },
  },
  {
    id: "two-groups",
    level: 2,
    skill: "Joining two groups",
    make: (rng) => {
      for (;;) {
        const n1 = 5 * ri(rng, 4, 12);
        const n2 = 5 * ri(rng, 4, 12);
        const a = ri(rng, 40, 80);
        const b = ri(rng, 40, 80);
        const c = (n1 * a + n2 * b) / (n1 + n2);
        if (n1 === n2 || Math.abs(a - b) < 5 || !near(c * 10, Math.round(c * 10))) continue;
        const marks = [...Array<number>(n1).fill(a), ...Array<number>(n2).fill(b)];
        return {
          prompt: `Section A has ${n1} students with an average of ${a} marks. Section B has ${n2} students with an average of ${b} marks. What is the average of both sections together?`,
          ...opts(rng, c, [(a + b) / 2, (n2 * a + n1 * b) / (n1 + n2), c + 2, c - 2, c + 1]),
          solution: `Total of A = ${n1} × ${a} = ${num(n1 * a)}.\nTotal of B = ${n2} × ${b} = ${num(n2 * b)}.\nAverage = (${num(n1 * a)} + ${num(n2 * b)}) ÷ ${n1 + n2} = ${num(c)}.`,
          shortcut: `The answer lies nearer to the average of the bigger section.`,
          check: near(sum(marks) / marks.length, c),
        };
      }
    },
  },
  {
    id: "overlap-days",
    level: 2,
    skill: "Overlapping days",
    make: (rng) => {
      const x = ri(rng, 26, 38);
      const diff = pick(rng, [-2, -1, 1, 2]);
      const thu = ri(rng, 28, 40);
      const mon = thu - 3 * diff;
      const y = x + diff;
      // Tuesday + Wednesday = 3x − Monday
      const tw = 3 * x - mon;
      return {
        prompt: `The average temperature of Monday, Tuesday and Wednesday was ${x}°C. The average of Tuesday, Wednesday and Thursday was ${y}°C. If Thursday was ${thu}°C, what was Monday's temperature?`,
        ...opts(rng, mon, [thu + 3 * diff, thu - diff, thu, mon + 2, mon - 2, x - diff], (v) => `${num(v)}°C`),
        solution: `Mon + Tue + Wed = 3 × ${x} = ${3 * x}.\nTue + Wed + Thu = 3 × ${y} = ${3 * y}.\nThu − Mon = ${3 * y} − ${3 * x} = ${num(3 * diff)}.\nMonday = ${thu} − (${num(3 * diff)}) = ${mon}°C.`,
        shortcut: `Tuesday and Wednesday are common, so only Monday and Thursday make the difference: 3 × (change in average).`,
        check: near((tw + thu) / 3, y) && near((mon + tw) / 3, x),
      };
    },
  },
  {
    id: "remove-member",
    level: 2,
    skill: "Average after one leaves",
    make: (rng) => {
      const n = ri(rng, 6, 12);
      const avg = ri(rng, 40, 75);
      const d = pick(rng, [-3, -2, -1, 1, 2, 3]);
      const rest = avg + d;
      const out = n * avg - (n - 1) * rest;
      const others = Array<number>(n - 1).fill(rest);
      return {
        prompt: `The average of ${n} numbers is ${avg}. When one number is removed, the average of the remaining numbers is ${rest}. Which number was removed?`,
        ...opts(rng, out, [avg - n * d, avg + (n - 1) * d, rest, out + 2 * d, out - d, out + 5]),
        solution: `Old total: ${n} × ${avg} = ${n * avg}.\nTotal left after removing one: ${n - 1} × ${rest} = ${(n - 1) * rest}.\nRemoved number = ${n * avg} − ${(n - 1) * rest} = ${out}.`,
        shortcut: `Removed number = old average − (numbers left) × (rise in average). A fall makes it larger than ${avg}.`,
        check: near((sum(others) + out) / n, avg),
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "bowler",
    level: 3,
    skill: "Bowling average",
    make: (rng) => {
      for (;;) {
        const A = pick(rng, [12.4, 14.6, 16.4, 18.5, 20.5, 22.4, 24.8]);
        const d = pick(rng, [0.2, 0.4, 0.5, 0.6, 0.8]);
        const w = ri(rng, 3, 7);
        const W = 5 * ri(rng, 6, 30);
        const r = Math.round(((A - d) * (W + w) - A * W) * 100) / 100;
        if (!Number.isInteger(r) || r <= 0 || !Number.isInteger(Math.round(A * W * 100) / 100)) continue;
        const found: number[] = [];
        for (let j = 1; j <= 400; j++) if (near((A * j + r) / (j + w), A - d)) found.push(j);
        const name = pick(rng, NAMES);
        return {
          prompt: `${name}'s bowling average is ${num(A)} runs per wicket. In the next match ${name} takes ${w} wickets for ${r} runs, and the average improves (falls) by ${num(d)}. How many wickets had ${name} taken before this match?`,
          ...opts(rng, W, [W + w, Math.round((A * w - r) / d), W - w, W + 10, W - 5]),
          solution: `Let the wickets before be W. The old runs are ${num(A)} × W and the new average is ${num(A - d)}.\nSo ${num(A)} × W + ${r} is equal to ${num(A - d)} × (W + ${w}).\nThis gives ${num(d)} × W = ${num(A - d)} × ${w} − ${r}.\n${num(A - d)} × ${w} − ${r} = ${num(w * (A - d) - r)}, so W = ${num(w * (A - d) - r)} ÷ ${num(d)} = ${W}.`,
          shortcut: `Wickets before = (new average × new wickets − runs) ÷ fall in average.`,
          check: found.length === 1 && found[0] === W,
        };
      }
    },
  },
  {
    id: "family-baby",
    level: 3,
    skill: "Family ages and a new baby",
    make: (rng) => {
      const k = pick(rng, [3, 4, 5]);
      const n = ri(rng, 4, 6);
      const baby = ri(rng, 2, k - 1);
      const A = n * k + baby;
      const ages = around(rng, A, n, 3);
      const nowTotal = sum(ages.map((v) => v + k)) + baby;
      return {
        prompt: `${k} years ago the average age of a family of ${n} members was ${A} years. A baby has been born since then, and the average age of the family is the same today. What is the present age of the baby?`,
        ...opts(rng, baby, [k, A - n * (k - 1), baby + 1, baby - 1, A - (n + 1) * k + n, baby + 2], (v) => (v === 1 ? "1 year" : `${num(v)} years`)),
        solution: `Total ${k} years ago = ${n} × ${A} = ${n * A}.\nEach of the ${n} members is now ${k} years older: ${n * A} + ${n} × ${k} = ${n * A + n * k}.\nTotal today with ${n + 1} members = ${n + 1} × ${A} = ${(n + 1) * A}.\nBaby = ${(n + 1) * A} − ${n * A + n * k} = ${baby} years.`,
        shortcut: `Baby = average − (old members × years) = ${A} − ${n} × ${k}.`,
        check: near(nowTotal / (n + 1), A),
      };
    },
  },
  {
    id: "middle-term",
    level: 3,
    skill: "First half and last half",
    make: (rng) => {
      for (;;) {
        const h = pick(rng, [5, 6, 7]);
        const n = 2 * h - 1;
        const m = ri(rng, 30, 60);
        const a = m + ri(rng, -5, 5);
        const b = m + ri(rng, -5, 5);
        const mid = h * a + h * b - n * m;
        if (mid <= 10 || mid === m || a === b) continue;
        const rest = (n * m - mid) / (n - 1);
        return {
          prompt: `The average of ${n} numbers is ${m}. The average of the first ${h} numbers is ${a} and the average of the last ${h} numbers is ${b}. What is the number in position ${h}?`,
          ...opts(rng, mid, [m, (a + b) / 2, h * (a + b) - (n + 1) * m, mid + h, mid - h, mid + 2 * m - a]),
          solution: `First ${h} total = ${h} × ${a} = ${h * a}. Last ${h} total = ${h} × ${b} = ${h * b}.\nAll ${n} total = ${n} × ${m} = ${n * m}.\nThe number in position ${h} is counted twice, so it is ${h * a} + ${h * b} − ${n * m} = ${mid}.`,
          shortcut: `Number ${h} is in both halves: (first total + last total) − grand total.`,
          check: near((h * a - mid) + mid + (h * b - mid), n * m) && near(rest * (n - 1) + mid, n * m),
        };
      }
    },
  },
  {
    id: "pass-count",
    level: 3,
    skill: "Passed and failed students",
    make: (rng) => {
      for (;;) {
        const N = 10 * ri(rng, 6, 30);
        const p = ri(rng, 55, 80);
        const f = ri(rng, 15, 34);
        const x = ri(rng, Math.ceil(N * 0.4), Math.floor(N * 0.9));
        const total = x * p + (N - x) * f;
        if (total % N !== 0) continue;
        const A = total / N;
        const found: number[] = [];
        for (let j = 0; j <= N; j++) if (j * p + (N - j) * f === N * A) found.push(j);
        return {
          prompt: `The average marks of ${N} candidates is ${A}. The average of those who passed is ${p} and the average of those who failed is ${f}. How many candidates passed?`,
          ...opts(rng, x, [N - x, Math.round((N * A) / p), x + 10, x - 10, Math.round((N * A) / (p + f))]),
          solution: `If all ${N} had failed, the total would be ${N} × ${f} = ${num(N * f)}.\nThe real total is ${N} × ${A} = ${num(total)}.\nEach pass adds ${p} − ${f} = ${p - f} marks.\nPassed = (${num(total)} − ${num(N * f)}) ÷ ${p - f} = ${x}.`,
          shortcut: `By alligation, passed : failed = (${A} − ${f}) : (${p} − ${A}).`,
          check: found.length === 1 && found[0] === x,
        };
      }
    },
  },
  {
    id: "two-wrong",
    level: 3,
    skill: "Two entries wrong",
    make: (rng) => {
      for (;;) {
        const n = pick(rng, [10, 20, 25, 40, 50]);
        const avg = ri(rng, 35, 70);
        const [r1, r2, w1, w2] = sample(rng, Array.from({ length: 70 }, (_, i) => i + 20), 4);
        const net = r1 + r2 - w1 - w2;
        const change = net / n;
        if (net === 0 || !near(change * 10, Math.round(change * 10))) continue;
        const ans = Math.round((avg + change) * 10) / 10;
        return {
          prompt: `The average of ${n} observations was calculated as ${avg}. Later it was noticed that ${r1} had been copied as ${w1} and ${r2} had been copied as ${w2}. What is the correct average?`,
          ...opts(rng, ans, [avg - change, avg + (r1 - w1) / n, avg + (r2 - w2) / n, avg + net, avg, ans + 0.5, ans - 0.5]),
          solution: `Wrong total = ${n} × ${avg} = ${num(n * avg)}.\nCorrect total = ${num(n * avg)} − ${w1} − ${w2} + ${r1} + ${r2} = ${num(n * avg + net)}.\nCorrect average = ${num(n * avg + net)} ÷ ${n} = ${num(ans)}.`,
          shortcut: `Find the net correction (${r1} + ${r2}) − (${w1} + ${w2}), then divide by ${n}.`,
          check: near(ans * n - r1 - r2 + w1 + w2, avg * n),
        };
      }
    },
  },
  {
    id: "odd-extended",
    level: 3,
    skill: "Odd numbers, two more added",
    make: (rng) => {
      const n = pick(rng, [5, 7, 9, 11]);
      // The middle of an odd count of consecutive odd numbers is odd.
      const m = 2 * ri(rng, 8, 40) + 1;
      const list: number[] = [];
      for (let i = 0; i < n; i++) list.push(m - (n - 1) + 2 * i);
      const extended = [...list, list[n - 1] + 2, list[n - 1] + 4];
      const largest = m + n + 3;
      return {
        prompt: `The average of ${n} consecutive odd numbers is ${m}. If the next two consecutive odd numbers are also included, what is the largest number in the new group?`,
        ...opts(rng, largest, [m + 2, largest - 2, largest - 4, m + n, largest + 2, m + 4]),
        solution: `With equal gaps the average is the middle number, ${m}.\nThere are ${(n - 1) / 2} numbers above it, so the largest is ${m} + ${(n - 1) / 2} × 2 = ${m + n - 1}.\nThe next two odd numbers are ${m + n + 1} and ${largest}.\nLargest = ${largest}.`,
        shortcut: `Largest = average + (count − 1), then add 4 for the two new numbers.`,
        check: sum(list) / n === m && Math.max(...extended) === largest && extended.every((v) => v % 2 === 1),
      };
    },
  },
  {
    id: "staff-officers",
    level: 3,
    skill: "Officers and other staff",
    make: (rng) => {
      for (;;) {
        const P = 1000 * ri(rng, 12, 24);
        const S = P + 500 * ri(rng, 2, 10);
        const O = S + 500 * ri(rng, 8, 60);
        const k = ri(rng, 6, 30);
        const other = (k * (O - S)) / (S - P);
        if (!Number.isInteger(other) || other < 20 || other > 900) continue;
        const found: number[] = [];
        for (let j = 1; j <= 1000; j++) if (k * O + j * P === (k + j) * S) found.push(j);
        return {
          prompt: `The average monthly salary of all the workers in an office is ${rs(S)}. The average salary of the ${k} officers is ${rs(O)} and that of the other workers is ${rs(P)}. How many workers are not officers?`,
          ...opts(rng, other, [other + k, Math.round((k * O) / P), Math.round((k * (S - P)) / (O - S)), Math.round((k * (O - P)) / (S - P)) + 10, other - 10, other + 10]),
          solution: `Each officer is ${num(O)} − ${num(S)} = ${rs(O - S)} above the average.\nEach other worker is ${num(S)} − ${num(P)} = ${rs(S - P)} below it.\nThe two sides balance, so the other workers = ${k} × ${num(O - S)} ÷ ${num(S - P)} = ${other}.`,
          shortcut: `Balance the gaps: officers × their surplus = others × their shortfall.`,
          check: found.length === 1 && found[0] === other,
        };
      }
    },
  },
  {
    id: "several-replaced",
    level: 3,
    skill: "Two members replaced",
    make: (rng) => {
      for (;;) {
        const n = pick(rng, [8, 10, 12, 15, 16, 20]);
        const d = pick(rng, [0.5, 1, 1.5, 2]);
        const x = ri(rng, 40, 60);
        const y = ri(rng, 40, 60);
        const newSum = x + y + n * d;
        const ans = newSum / 2;
        if (x === y || !Number.isInteger(newSum)) continue;
        const base = 55;
        const group = [x, y, ...Array<number>(n - 2).fill(base)];
        const after = [ans, ans, ...group.slice(2)];
        return {
          prompt: `The average weight of ${n} persons goes up by ${num(d)} kg when two of them, weighing ${x} kg and ${y} kg, are replaced by two new persons. What is the average weight of the two new persons?`,
          ...opts(rng, ans, [newSum, (x + y) / 2 + d, (x + y) / 2, (x + y) / 2 + n * d, ans + d, (x + y - n * d) / 2], unit("kg")),
          solution: `Total goes up by ${n} × ${num(d)} = ${num(n * d)} kg.\nThe two new persons together weigh ${x} + ${y} + ${num(n * d)} = ${num(newSum)} kg.\nTheir average = ${num(newSum)} ÷ 2 = ${num(ans)} kg.`,
          shortcut: `New average of the two = old average of the two + ${n} × ${num(d)} ÷ 2.`,
          check: near(sum(after) / n - sum(group) / n, d),
        };
      }
    },
  },
];

/** A man is replaced and the average rises: find the newcomer. */
function replacement(rng: Parameters<Template["make"]>[0], n: number, d: number, w: number) {
  const nw = w + n * d;
  const rest = Array<number>(n - 1).fill(60);
  return {
    prompt: `The average weight of ${n} persons increases by ${num(d)} kg when a new person comes in place of one of them who weighs ${w} kg. What is the weight of the new person?`,
    ...opts(rng, nw, [w + d, w + (n + 1) * d, n * d, nw + d, nw - d, nw + 5], unit("kg")),
    solution: `The number of persons stays ${n}, so the total rises by ${n} × ${num(d)} = ${num(n * d)} kg.\nThis rise is the gap between the new and the old person.\nNew weight = ${w} + ${num(n * d)} = ${num(nw)} kg.`,
    shortcut: `New = old + n × rise (use minus if the average falls).`,
    check: near((sum(rest) + nw) / n - (sum(rest) + w) / n, d),
  };
}

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/averages" bank={bank} />;
}
