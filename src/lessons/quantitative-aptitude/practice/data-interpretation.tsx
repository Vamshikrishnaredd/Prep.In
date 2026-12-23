"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { near, num, opts, pct, pick, ratio, ri, rs, sample, shuffle, textOpts, type Rng, type Template } from "@/lib/practice";

const CITIES = ["Pune", "Indore", "Kochi", "Patna", "Surat", "Jaipur", "Nagpur", "Mysuru"];
const ITEMS = ["Rice", "Wheat", "Sugar", "Pulses", "Tea", "Maize"];
const HEADS = ["Food", "Rent", "Travel", "Fees", "Health", "Savings"];
const YEARS = ["2022", "2023", "2024", "2025"];

const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);
const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
const exact2 = (x: number) => whole(x * 100);

/** A title line, the table under it, then the question. */
function ask(title: string, head: string[], rows: (string | number)[][], question: string) {
  return (
    <div>
      <p className="mb-1 font-medium">{title}</p>
      <div className="overflow-x-auto">
        <table className="border-collapse text-sm">
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i} className="border border-slate-300 bg-slate-50 px-2 py-1 text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className="border border-slate-300 px-2 py-1">
                    {typeof c === "number" ? num(c) : c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2">{question}</p>
    </div>
  );
}

/** Three cities over four years, in multiples of 10. */
function cityTable(rng: Rng) {
  const names = sample(rng, CITIES, 3);
  const data = names.map(() => YEARS.map(() => 10 * ri(rng, 12, 90)));
  const rows = names.map((n, i) => [n, ...data[i]]);
  return { names, data, rows, head: ["City", ...YEARS] };
}

/** `n` whole percentages in steps of 5 that add to 100. */
function shares(rng: Rng, n: number): number[] {
  for (;;) {
    const p = Array.from({ length: n - 1 }, () => 5 * ri(rng, 2, 8));
    const last = 100 - sum(p);
    if (last >= 10 && last <= 40) return [...p, last];
  }
}

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "cell-difference",
    level: 1,
    skill: "Difference between two cells",
    make: (rng) => {
      for (;;) {
        const t = cityTable(rng);
        const i = ri(rng, 0, 2);
        const [y1, y2] = sample(rng, [0, 1, 2, 3], 2);
        const [hi, lo] = t.data[i][y1] > t.data[i][y2] ? [y1, y2] : [y2, y1];
        const a = t.data[i][hi];
        const b = t.data[i][lo];
        const d = a - b;
        if (d === 0) continue;
        const other = (i + 1) % 3;
        return {
          prompt: ask("Scooters sold by a dealer (in units)", t.head, t.rows, `In ${t.names[i]}, how many more scooters were sold in ${YEARS[hi]} than in ${YEARS[lo]}?`),
          ...opts(rng, d, [a + b, Math.abs(t.data[other][hi] - t.data[other][lo]), d + 100, d + 10, d - 10]),
          solution: `${t.names[i]} row: ${YEARS[hi]} = ${a} and ${YEARS[lo]} = ${b}.\nDifference = ${a} − ${b} = ${d}.`,
          shortcut: `Put a finger on the row first, then pick the two years.`,
          check: b + d === a,
        };
      }
    },
  },
  {
    id: "row-total",
    level: 1,
    skill: "Total of a row",
    make: (rng) => {
      const t = cityTable(rng);
      const i = ri(rng, 0, 2);
      const row = t.data[i];
      const total = sum(row);
      const grand = sum(t.data.flat());
      return {
        prompt: ask("Laptops sold by a company (in units)", t.head, t.rows, `How many laptops were sold in ${t.names[i]} in all four years together?`),
        ...opts(rng, total, [total - row[3], sum(t.data[(i + 1) % 3]), total + 100, total - 10, total + 10]),
        solution: `Add the ${t.names[i]} row.\n${row.join(" + ")} = ${num(total)}.`,
        shortcut: `Pair numbers that make round hundreds before adding.`,
        check: grand - sum(t.data[(i + 1) % 3]) - sum(t.data[(i + 2) % 3]) === total,
      };
    },
  },
  {
    id: "best-year",
    level: 1,
    skill: "Year with the largest total",
    make: (rng) => {
      for (;;) {
        const t = cityTable(rng);
        const totals = YEARS.map((_, j) => sum(t.data.map((r) => r[j])));
        const max = Math.max(...totals);
        if (totals.filter((v) => v === max).length !== 1) continue;
        const k = totals.indexOf(max);
        return {
          prompt: ask("Fans sold by a company (in units)", t.head, t.rows, "In which year were the total sales of the three cities the highest?"),
          ...textOpts(rng, YEARS[k], shuffle(rng, YEARS)),
          solution: `Add each year's column.\n${YEARS.map((y, j) => `${y}: ${t.data.map((r) => r[j]).join(" + ")} = ${num(totals[j])}.`).join("\n")}\nThe highest total is in ${YEARS[k]}.`,
          shortcut: `Compare two columns row by row: add up the gains and losses instead of the full totals.`,
          check: totals.every((v, j) => j === k || t.data.reduce((s, r) => s + r[k] - r[j], 0) > 0),
        };
      }
    },
  },
  {
    id: "share-of-total",
    level: 1,
    skill: "One cell as a percent of the total",
    make: (rng) => {
      const heads = sample(rng, HEADS, 4);
      const p = shares(rng, 4);
      const T = 2000 * ri(rng, 4, 15);
      const amt = p.map((x) => (x * T) / 100);
      const i = ri(rng, 0, 3);
      return {
        prompt: ask(
          "Monthly spending of a family (in ₹)",
          ["Head", "Amount"],
          heads.map((h, j) => [h, amt[j]]),
          `What percent of the total spending is on ${heads[i]}?`,
        ),
        ...opts(rng, p[i], [(amt[i] / (T - amt[i])) * 100, amt[i] / 100, p[i] + 5, p[i] - 5, p[(i + 1) % 4]], pct),
        solution: `Total = ${amt.map((v) => num(v)).join(" + ")} = ${num(T)}.\nShare of ${heads[i]} = ${num(amt[i])} ÷ ${num(T)} × 100 = ${p[i]}%.`,
        shortcut: `The base is the total of all heads, not the other heads.`,
        check: near((p[i] / 100) * sum(amt), amt[i]),
      };
    },
  },
  {
    id: "cell-ratio",
    level: 1,
    skill: "Simplest ratio of two cells",
    make: (rng) => {
      const [a, b] = pick(rng, [[2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [5, 7], [7, 8], [4, 7], [5, 8], [7, 9]] as const);
      const g = 10 * ri(rng, 2, 9);
      const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
      const t = cityTable(rng);
      const [i, k] = sample(rng, [0, 1, 2], 2);
      const j = ri(rng, 0, 3);
      t.data[i][j] = x * g;
      t.data[k][j] = y * g;
      const rows = t.names.map((n, r) => [n, ...t.data[r]]);
      return {
        prompt: ask("Bicycles sold (in units)", t.head, rows, `In ${YEARS[j]}, what is the ratio of sales in ${t.names[i]} to sales in ${t.names[k]}?`),
        ...textOpts(rng, ratio(x, y), [ratio(y, x), ratio(x, x + y), ratio(x + 1, y + 1), ratio(y, x + y), ratio(x + 2, y + 1), ratio(2 * x + 1, 2 * y)]),
        solution: `${t.names[i]} = ${x * g} and ${t.names[k]} = ${y * g} in ${YEARS[j]}.\nDivide both by ${g}: the ratio is ${x} : ${y}.`,
        shortcut: `Keep the order asked in the question: first named, first written.`,
        check: t.data[i][j] * y === t.data[k][j] * x,
      };
    },
  },
  {
    id: "row-average",
    level: 1,
    skill: "Average of a row",
    make: (rng) => {
      for (;;) {
        const t = cityTable(rng);
        const i = ri(rng, 0, 2);
        const row = t.data[i];
        const total = sum(row);
        if (total % 4 !== 0) continue;
        const avg = total / 4;
        return {
          prompt: ask("Mobile phones sold by a shop chain (in units)", t.head, t.rows, `What is the average yearly sale in ${t.names[i]}?`),
          ...opts(rng, avg, [(Math.max(...row) + Math.min(...row)) / 2, total / 3, total / 5, avg + 10, avg - 5]),
          solution: `Total = ${row.join(" + ")} = ${num(total)}.\nAverage = ${num(total)} ÷ 4 = ${num(avg)}.`,
          shortcut: `The average must lie between the smallest and the largest value.`,
          check: near(sum(row.map((v) => v - avg)), 0),
        };
      }
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "percent-increase",
    level: 2,
    skill: "Percent increase between two years",
    make: (rng) => {
      for (;;) {
        const t = cityTable(rng);
        const i = ri(rng, 0, 2);
        const j = ri(rng, 0, 2);
        const p = pick(rng, [10, 15, 20, 25, 30, 40, 50, 60]);
        const old = 20 * ri(rng, 6, 30);
        const nw = (old * (100 + p)) / 100;
        if (!whole(nw)) continue;
        t.data[i][j] = old;
        t.data[i][j + 1] = nw;
        const rows = t.names.map((n, r) => [n, ...t.data[r]]);
        return {
          prompt: ask("Coolers sold by a company (in units)", t.head, rows, `By what percent did sales in ${t.names[i]} rise from ${YEARS[j]} to ${YEARS[j + 1]}?`),
          ...opts(rng, p, [Math.round(((nw - old) / nw) * 10000) / 100, nw - old, p + 5, p - 5, 100 + p], pct),
          solution: `${YEARS[j]} = ${old} and ${YEARS[j + 1]} = ${nw}.\nRise = ${nw} − ${old} = ${nw - old}.\nPercent rise = ${nw - old} ÷ ${old} × 100 = ${p}%.`,
          shortcut: `Divide by the earlier year, never the later one.`,
          check: near(t.data[i][j] * (1 + p / 100), t.data[i][j + 1]),
        };
      }
    },
  },
  {
    id: "ratio-of-totals",
    level: 2,
    skill: "Ratio of two row totals",
    make: (rng) => {
      const [a, b] = pick(rng, [[4, 5], [5, 6], [7, 8], [8, 9], [6, 7], [9, 11], [11, 12]] as const);
      const g = 10 * ri(rng, Math.ceil(120 / a), Math.floor(240 / b));
      const [x, y] = rng() < 0.5 ? [b, a] : [a, b];
      const names = sample(rng, ITEMS, 3);
      const data = names.map(() => YEARS.map(() => 10 * ri(rng, 12, 60)));
      const [i, k] = sample(rng, [0, 1, 2], 2);
      // Split a chosen total into four years that stay close to one another.
      const split = (total: number) => {
        const q = Math.round(total / 40) * 10;
        const first = [0, 1, 2].map(() => q + 10 * ri(rng, -8, 8));
        return [...first, total - sum(first)];
      };
      data[i] = split(x * g);
      data[k] = split(y * g);
      const rows = names.map((n, r) => [n, ...data[r]]);
      return {
        prompt: ask("Grain stock sold by a trader (in quintals)", ["Item", ...YEARS], rows, `What is the ratio of the four-year total of ${names[i]} to that of ${names[k]}?`),
        ...textOpts(rng, ratio(x, y), [ratio(y, x), ratio(x + 1, y + 1), ratio(data[i][3], data[k][3]), ratio(x, x + y), ratio(x - 1, y - 1), ratio(x + 2, y + 1)]),
        solution: `${names[i]} total = ${data[i].join(" + ")} = ${num(x * g)}.\n${names[k]} total = ${data[k].join(" + ")} = ${num(y * g)}.\nDivide both by ${g}: ratio = ${x} : ${y}.`,
        shortcut: `Cancel the common zero first, then look for a common factor.`,
        check: sum(data[i]) * y === sum(data[k]) * x,
      };
    },
  },
  {
    id: "above-average",
    level: 2,
    skill: "Years above the average",
    make: (rng) => {
      for (;;) {
        const years = ["2021", ...YEARS];
        const v = years.map(() => 10 * ri(rng, 20, 90));
        const total = sum(v);
        if (total % 50 !== 0) continue;
        const avg = total / 5;
        const count = v.filter((x) => x > avg).length;
        if (count < 1 || count > 4) continue;
        return {
          prompt: ask(
            "Cars serviced at a garage (in units)",
            ["Year", "Cars"],
            years.map((y, i) => [y, v[i]]),
            "In how many of these years was the number above the five-year average?",
          ),
          options: ["1", "2", "3", "4"],
          answer: count - 1,
          solution: `Total = ${v.join(" + ")} = ${num(total)}.\nAverage = ${num(total)} ÷ 5 = ${num(avg)}.\nYears above ${num(avg)}: ${years.filter((_, i) => v[i] > avg).join(", ")}. So the count is ${count}.`,
          shortcut: `Guess a middle value, add the gaps above and below, and correct the average.`,
          check: v.filter((x) => 5 * x > total).length === count,
        };
      }
    },
  },
  {
    id: "pie-degrees",
    level: 2,
    skill: "Pie chart: degrees to value",
    make: (rng) => {
      for (;;) {
        const heads = sample(rng, HEADS, 5);
        const p = shares(rng, 5);
        const deg = p.map((x) => (x * 18) / 5);
        const [i, k] = sample(rng, [0, 1, 2, 3, 4], 2);
        if (p[i] <= p[k]) continue;
        const T = 2000 * ri(rng, 10, 40);
        const d = ((p[i] - p[k]) * T) / 100;
        return {
          prompt: ask(
            `Monthly budget of a family: ${rs(T)} (pie chart angles)`,
            ["Head", "Angle"],
            heads.map((h, j) => [h, `${num(deg[j])}°`]),
            `How much more is spent on ${heads[i]} than on ${heads[k]}?`,
          ),
          ...opts(rng, d, [((deg[i] - deg[k]) * T) / 100, (deg[i] * T) / 360, ((p[i] + p[k]) * T) / 100, d / 2, d + T / 20], rs),
          solution: `Angle gap = ${num(deg[i])} − ${num(deg[k])} = ${num(deg[i] - deg[k])} degrees.\nA full circle is 360 degrees.\nValue = ${num(deg[i] - deg[k])} ÷ 360 × ${num(T)} = ${rs(d)}.`,
          shortcut: `Subtract the angles first, then convert once.`,
          check: near((d / T) * 360 + deg[k], deg[i]),
        };
      }
    },
  },
  {
    id: "best-growth",
    level: 2,
    skill: "Year with the highest percent growth",
    make: (rng) => {
      for (;;) {
        const years = ["2021", ...YEARS];
        const v = [10 * ri(rng, 10, 40)];
        for (let i = 1; i < 5; i++) v.push(v[i - 1] + 10 * ri(rng, 1, 15));
        const growth = v.slice(1).map((x, i) => ((x - v[i]) / v[i]) * 100);
        const sorted = growth.slice().sort((a, b) => b - a);
        const k = growth.indexOf(sorted[0]);
        const rises = v.slice(1).map((x, i) => x - v[i]);
        // A clear winner that is not simply the biggest rise in units.
        if (sorted[0] - sorted[1] < 3 || rises[k] === Math.max(...rises)) continue;
        return {
          prompt: ask(
            "Output of a factory (in tonnes)",
            ["Year", "Output"],
            years.map((y, i) => [y, v[i]]),
            "In which year was the percent growth over the year before the highest?",
          ),
          ...textOpts(rng, YEARS[k], shuffle(rng, YEARS)),
          solution: `Growth = rise ÷ previous year × 100.\n${YEARS.map((y, i) => `${y}: ${rises[i]} ÷ ${v[i]} × 100 ≈ ${num(growth[i])}%.`).join("\n")}\nThe highest is in ${YEARS[k]}.`,
          shortcut: `Compare the fractions rise/previous. A big rise on a big base can be a small percent.`,
          check: YEARS.every((_, i) => i === k || rises[k] * v[i] > rises[i] * v[k]),
        };
      }
    },
  },
  {
    id: "profit-percent",
    level: 2,
    skill: "Profit percent from income and spending",
    make: (rng) => {
      const exp = YEARS.map(() => 20 * ri(rng, 5, 30));
      const p = YEARS.map(() => pick(rng, [10, 15, 20, 25, 30, 40, 50]));
      const inc = exp.map((e, i) => (e * (100 + p[i])) / 100);
      const i = ri(rng, 0, 3);
      return {
        prompt: ask(
          "Money earned and spent by a firm (₹ lakh)",
          ["Year", "Income", "Spending"],
          YEARS.map((y, j) => [y, inc[j], exp[j]]),
          `What was the profit percent in ${YEARS[i]}? (Profit percent is counted on spending.)`,
        ),
        ...opts(rng, p[i], [Math.round(((inc[i] - exp[i]) / inc[i]) * 10000) / 100, inc[i] - exp[i], p[i] + 5, p[i] - 5, p[(i + 1) % 4]], pct),
        solution: `Profit = ${inc[i]} − ${exp[i]} = ${inc[i] - exp[i]}.\nProfit percent = ${inc[i] - exp[i]} ÷ ${exp[i]} × 100 = ${p[i]}%.`,
        shortcut: `Read across one row only, and divide by spending.`,
        check: near(exp[i] * (1 + p[i] / 100), inc[i]),
      };
    },
  },
  {
    id: "share-points",
    level: 2,
    skill: "Change in share, in points",
    make: (rng) => {
      for (;;) {
        const names = sample(rng, ITEMS, 4);
        const p1 = shares(rng, 4);
        const p2 = shares(rng, 4);
        const T1 = 200 * ri(rng, 2, 8);
        const T2 = T1 + 200 * ri(rng, 1, 4);
        const i = ri(rng, 0, 3);
        if (p2[i] === p1[i]) continue;
        const a = p1.map((x) => (x * T1) / 100);
        const b = p2.map((x) => (x * T2) / 100);
        const d = Math.abs(p2[i] - p1[i]);
        const up = p2[i] > p1[i];
        return {
          prompt: ask(
            "Sales of a grocery store (in kg)",
            ["Item", "2024", "2025"],
            names.map((n, j) => [n, a[j], b[j]]),
            `By how many percentage points did the share of ${names[i]} in total sales ${up ? "rise" : "fall"} from 2024 to 2025?`,
          ),
          ...opts(rng, d, [Math.round((Math.abs(b[i] - a[i]) / a[i]) * 10000) / 100, Math.abs(b[i] - a[i]) / 10, d + 5, d + 10, d - 5, 2 * d], (n) => `${num(n)} points`),
          solution: `Totals: ${a.join(" + ")} = ${num(T1)} and ${b.join(" + ")} = ${num(T2)}.\nShare in 2024: ${num(a[i])} ÷ ${num(T1)} × 100 = ${p1[i]}%.\nShare in 2025: ${num(b[i])} ÷ ${num(T2)} × 100 = ${p2[i]}%.\nChange = ${Math.max(p1[i], p2[i])} − ${Math.min(p1[i], p2[i])} = ${d} points.`,
          shortcut: `Find each year's share first. Points are a plain subtraction of the two shares.`,
          check: near(Math.abs(b[i] / sum(b) - a[i] / sum(a)) * 100, d),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "missing-cells",
    level: 3,
    skill: "Fill the missing cells",
    make: (rng) => {
      const names = sample(rng, CITIES, 3);
      const d = names.map(() => [0, 1, 2].map(() => 10 * ri(rng, 12, 60)));
      const rowT = d.map(sum);
      const colT = [0, 1, 2].map((j) => sum(d.map((r) => r[j])));
      const x = d[0][0];
      const y = d[1][0];
      const ans = rowT[1];
      const rows: (string | number)[][] = [
        [names[0], "?", d[0][1], d[0][2], rowT[0]],
        [names[1], "?", d[1][1], d[1][2], "?"],
        [names[2], d[2][0], d[2][1], d[2][2], rowT[2]],
        ["Total", colT[0], colT[1], colT[2], "?"],
      ];
      return {
        prompt: ask("Books sold by three branches (in units)", ["Branch", "Jan", "Feb", "Mar", "Total"], rows, `How many books did the ${names[1]} branch sell in the three months?`),
        ...opts(rng, ans, [y, d[1][1] + d[1][2], colT[0] - d[2][0] + d[1][1] + d[1][2], ans + 10, ans - 100, rowT[0]]),
        solution: `${names[0]} in Jan = ${num(rowT[0])} − ${d[0][1]} − ${d[0][2]} = ${x}.\n${names[1]} in Jan = ${num(colT[0])} − ${x} − ${d[2][0]} = ${y}.\n${names[1]} total = ${y} + ${d[1][1]} + ${d[1][2]} = ${num(ans)}.`,
        shortcut: `Start with the line that has only one blank.`,
        check: sum(colT) - rowT[0] - rowT[2] === ans,
      };
    },
  },
  {
    id: "passed-women",
    level: 3,
    skill: "Pass percent with a men to women ratio",
    make: (rng) => {
      for (;;) {
        const cols = ["A", "B", "C", "D"];
        const app = cols.map(() => 100 * ri(rng, 3, 15));
        const pp = cols.map(() => pick(rng, [40, 45, 50, 60, 65, 70, 75, 80]));
        const rt = cols.map(() => pick(rng, [[3, 2], [2, 1], [5, 4], [4, 3], [7, 5], [3, 1], [5, 3], [1, 1]] as const));
        const passed = app.map((a, i) => (a * pp[i]) / 100);
        if (passed.some((v, i) => v % (rt[i][0] + rt[i][1]) !== 0)) continue;
        const women = passed.map((v, i) => (v * rt[i][1]) / (rt[i][0] + rt[i][1]));
        const [i, k] = sample(rng, [0, 1, 2, 3], 2).sort();
        const ans = women[i] + women[k];
        const part = (j: number) => `College ${cols[j]}: passed = ${pp[j]}% of ${num(app[j])} = ${num(passed[j])}. Women = ${num(passed[j])} × ${rt[j][1]}/${rt[j][0] + rt[j][1]} = ${num(women[j])}.`;
        return {
          prompt: ask(
            "Exam results of four colleges (M : W is men to women among those who passed)",
            ["College", "Appeared", "Passed", "M : W"],
            cols.map((c, j) => [c, app[j], `${pp[j]}%`, `${rt[j][0]} : ${rt[j][1]}`]),
            `How many women passed from colleges ${cols[i]} and ${cols[k]} together?`,
          ),
          ...opts(rng, ans, [passed[i] + passed[k] - ans, (app[i] * rt[i][1]) / (rt[i][0] + rt[i][1]) + (app[k] * rt[k][1]) / (rt[k][0] + rt[k][1]), passed[i] + passed[k], women[i] + passed[k] - women[k], ans + 20, ans - 30]),
          solution: `${part(i)}\n${part(k)}\nTotal women = ${num(women[i])} + ${num(women[k])} = ${num(ans)}.`,
          shortcut: `Apply the pass percent first, then the ratio. The ratio is for those who passed.`,
          check: near([i, k].reduce((s, j) => s + passed[j] / (1 + rt[j][0] / rt[j][1]), 0), ans),
        };
      }
    },
  },
  {
    id: "caselet",
    level: 3,
    skill: "Paragraph data: the leftover group",
    make: (rng) => {
      for (;;) {
        const T = 100 * ri(rng, 6, 30);
        const s = pick(rng, [30, 35, 40, 45, 50]);
        const [a, b] = pick(rng, [[3, 2], [2, 1], [1, 1], [4, 3], [5, 4], [2, 3]] as const);
        const g = pick(rng, [40, 45, 48, 50]);
        const gs = pick(rng, [30, 40, 45, 50, 60]);
        const gc = pick(rng, [35, 40, 50, 55, 60]);
        const sci = (T * s) / 100;
        const com = ((T - sci) * a) / (a + b);
        const art = T - sci - com;
        const girls = (T * g) / 100;
        const x = (sci * gs) / 100;
        const y = (com * gc) / 100;
        const z = girls - x - y;
        if (![sci, com, girls, x, y].every(whole) || z < 0.2 * art || z > 0.8 * art) continue;
        return {
          prompt: ask(
            "Students of a junior college",
            ["Fact", "Value"],
            [
              ["All students", T],
              ["Science (of all)", `${s}%`],
              ["Commerce : Arts", `${a} : ${b}`],
              ["Girls (of all)", `${g}%`],
              ["Girls in Science", `${gs}%`],
              ["Girls in Commerce", `${gc}%`],
            ],
            "Every student is in exactly one of Science, Commerce and Arts. The last two rows are percents of that stream. How many girls are in Arts?",
          ),
          ...opts(rng, z, [art - z, girls - x, (art * g) / 100, girls - y, z + 20, z - 30]),
          solution: `Science = ${s}% of ${num(T)} = ${num(sci)}. The other ${num(T - sci)} are split ${a} : ${b}, so Commerce = ${num(com)}.\nGirls in all = ${g}% of ${num(T)} = ${num(girls)}.\nGirls in Science = ${gs}% of ${num(sci)} = ${num(x)}. Girls in Commerce = ${gc}% of ${num(com)} = ${num(y)}.\nGirls in Arts = ${num(girls)} − ${num(x)} − ${num(y)} = ${num(z)}.`,
          shortcut: `Fill the total girls first, then take away the two known streams.`,
          check: near((sci * gs) / 100 + (com * gc) / 100 + z, (g / 100) * (sci + com + art)),
        };
      }
    },
  },
  {
    id: "two-pies",
    level: 3,
    skill: "Two pie charts with different totals",
    make: (rng) => {
      for (;;) {
        const heads = sample(rng, HEADS, 4);
        const p1 = shares(rng, 4);
        const p2 = shares(rng, 4);
        const T1 = 1000 * pick(rng, [20, 24, 30, 36, 40, 48, 50, 60]);
        const rise = pick(rng, [20, 25, 50]);
        const T2 = (T1 * (100 + rise)) / 100;
        const i = ri(rng, 0, 3);
        const v1 = (p1[i] * T1) / 100;
        const v2 = (p2[i] * T2) / 100;
        const ch = ((v2 - v1) / v1) * 100;
        if (ch <= 0 || !exact2(ch) || p1[i] === p2[i]) continue;
        return {
          prompt: ask(
            `Monthly spending of a family by head. Total: ${rs(T1)} in 2024, ${rs(T2)} in 2025`,
            ["Head", "2024", "2025"],
            heads.map((h, j) => [h, `${p1[j]}%`, `${p2[j]}%`]),
            `By what percent did the amount spent on ${heads[i]} rise from 2024 to 2025?`,
          ),
          ...opts(rng, ch, [Math.abs(p2[i] - p1[i]), Math.round((Math.abs(p2[i] - p1[i]) / p1[i]) * 10000) / 100, rise, ch + 10, ch / 2, ch + 5], pct),
          solution: `2024 amount = ${p1[i]}% of ${num(T1)} = ${rs(v1)}.\n2025 amount = ${p2[i]}% of ${num(T2)} = ${rs(v2)}.\nRise = ${num(v2)} − ${num(v1)} = ${rs(v2 - v1)}.\nPercent rise = ${num(v2 - v1)} ÷ ${num(v1)} × 100 = ${pct(ch)}.`,
          shortcut: `Compare share × total: (${p2[i]} × ${num(1 + rise / 100)}) with ${p1[i]}. The two percents alone are of different totals.`,
          check: near((p1[i] / 100) * T1 * (1 + ch / 100), (p2[i] / 100) * T2),
        };
      }
    },
  },
  {
    id: "missing-average",
    level: 3,
    skill: "Missing average from the combined average",
    make: (rng) => {
      for (;;) {
        const sec = ["A", "B", "C", "D"];
        const n = sec.map(() => 5 * ri(rng, 4, 12));
        const m = sec.map(() => ri(rng, 48, 82));
        const N = sum(n);
        const S = sum(n.map((x, i) => x * m[i]));
        if (S % N !== 0) continue;
        const all = S / N;
        const k = ri(rng, 0, 3);
        const simple = 4 * all - sum(m) + m[k];
        if (Math.abs(simple - m[k]) < 1) continue;
        const known = S - n[k] * m[k];
        return {
          prompt: ask(
            `Marks in a test. The average of all the students together is ${all}`,
            ["Section", "Students", "Average"],
            sec.map((s, i) => [s, n[i], i === k ? "?" : m[i]]),
            `What is the average of section ${sec[k]}?`,
          ),
          ...opts(rng, m[k], [simple, all, Math.round(known / (N - n[k])), m[k] + 3, m[k] - 4]),
          solution: `All students = ${n.join(" + ")} = ${N}, so total marks = ${N} × ${all} = ${num(S)}.\nMarks of the other three sections = ${num(known)}.\nSection ${sec[k]} total = ${num(S)} − ${num(known)} = ${num(S - known)}.\nAverage = ${num(S - known)} ÷ ${n[k]} = ${m[k]}.`,
          shortcut: `Add each section's (students × gap from ${all}). The missing section must cancel that sum.`,
          check: sum(n.map((x, i) => x * (m[i] - all))) === 0,
        };
      }
    },
  },
  {
    id: "income-from-percent",
    level: 3,
    skill: "Income from profit percents",
    make: (rng) => {
      for (;;) {
        const p = YEARS.map(() => pick(rng, [5, 10, 15, 20, 25, 30, 40, 50, 60]));
        const [i, k] = sample(rng, [0, 1, 2, 3], 2).sort();
        if (p[i] === p[k]) continue;
        const E = 100 * ri(rng, 4, 30);
        const Ii = (E * (100 + p[i])) / 100;
        const Ik = (E * (100 + p[k])) / 100;
        const total = Ii + Ik;
        return {
          prompt: ask(
            "Profit percent of a company, counted on spending",
            ["Year", "Profit"],
            YEARS.map((y, j) => [y, `${p[j]}%`]),
            `The company spent the same amount in ${YEARS[i]} and ${YEARS[k]}, and its total income in these two years was ₹${num(total)} lakh. What was its income in ${YEARS[k]}, in ₹ lakh?`,
          ),
          ...opts(rng, Ik, [Ii, total / 2, E, Math.round((total * p[k]) / (p[i] + p[k])), Ik + 100, Ik - 50]),
          solution: `Let the spending each year be 100. Incomes are ${100 + p[i]} and ${100 + p[k]}, together ${200 + p[i] + p[k]}.\nOne part = ${num(total)} ÷ ${200 + p[i] + p[k]} = ${num(E / 100)}.\nIncome in ${YEARS[k]}: ${100 + p[k]} × ${num(E / 100)} = ${num(Ik)}.`,
          shortcut: `Split the total income in the ratio ${ratio(100 + p[i], 100 + p[k])}.`,
          check: near(Ik / (1 + p[k] / 100), (total - Ik) / (1 + p[i] / 100)),
        };
      }
    },
  },
  {
    id: "share-percent-change",
    level: 3,
    skill: "Percent change in a share",
    make: (rng) => {
      for (;;) {
        const [s1, s2] = pick(rng, [[20, 25], [25, 20], [40, 30], [20, 30], [30, 36], [25, 30], [40, 50], [50, 40], [20, 24], [25, 35], [16, 20], [30, 24]] as const);
        const names = sample(rng, ITEMS, 4);
        const T1 = 100 * ri(rng, 6, 20);
        const T2 = T1 + 100 * ri(rng, 2, 8);
        const a1 = (s1 * T1) / 100;
        const a2 = (s2 * T2) / 100;
        const split = (rest: number) => {
          const u = Math.round((rest * ri(rng, 25, 40)) / 1000) * 10;
          const v = Math.round((rest * ri(rng, 25, 40)) / 1000) * 10;
          return [u, v, rest - u - v];
        };
        const r1 = split(T1 - a1);
        const r2 = split(T2 - a2);
        const i = ri(rng, 0, 3);
        const col1 = [...r1];
        col1.splice(i, 0, a1);
        const col2 = [...r2];
        col2.splice(i, 0, a2);
        const ch = ((s2 - s1) / s1) * 100;
        const amount = ((a2 - a1) / a1) * 100;
        const word = (v: number) => `${num(Math.abs(v))}% ${v > 0 ? "rise" : "fall"}`;
        if (near(Math.abs(amount), Math.abs(ch), 0.01)) continue;
        return {
          prompt: ask(
            "Exports of a port (in thousand tonnes)",
            ["Item", "2024", "2025"],
            names.map((n, j) => [n, col1[j], col2[j]]),
            `What is the percent change in the share of ${names[i]} in total exports from 2024 to 2025?`,
          ),
          ...textOpts(rng, word(ch), [word(s2 - s1), word(Math.round(amount * 100) / 100), word(-ch), word(((s2 - s1) / s2) * 100), word(ch * 2), word((s2 - s1) * 2)]),
          solution: `Totals: ${col1.map((v) => num(v)).join(" + ")} = ${num(T1)} and ${col2.map((v) => num(v)).join(" + ")} = ${num(T2)}.\nShare in 2024: ${num(a1)} ÷ ${num(T1)} × 100 = ${s1}%. Share in 2025: ${num(a2)} ÷ ${num(T2)} × 100 = ${s2}%.\nChange = ${Math.abs(s2 - s1)} ÷ ${s1} × 100 = ${num(Math.abs(ch))}, so it is a ${word(ch)}.`,
          shortcut: `Change in the share is not the change in tonnes, and not the difference in points.`,
          check: near((col1[i] / sum(col1)) * (1 + ch / 100), col2[i] / sum(col2)),
        };
      }
    },
  },
  {
    id: "true-statement",
    level: 3,
    skill: "Which statement is true",
    make: (rng) => {
      for (;;) {
        const names = sample(rng, ITEMS, 3);
        const yrs = ["2023", "2024", "2025"];
        const d = names.map(() => yrs.map(() => 10 * ri(rng, 10, 60)));
        const col = (j: number) => sum(d.map((r) => r[j]));
        const [a, b] = sample(rng, [0, 1, 2], 2);
        const j = ri(rng, 0, 2);
        const pool: { text: string; yes: boolean; again: boolean }[] = [];
        names.forEach((n, i) => {
          pool.push({ text: `${n} sales rose every year`, yes: d[i][1] > d[i][0] && d[i][2] > d[i][1], again: d[i].join() === [...new Set(d[i])].sort((x, y) => x - y).join() });
          pool.push({
            text: `${n} sales grew by more than 25% from 2023 to 2025`,
            yes: ((d[i][2] - d[i][0]) / d[i][0]) * 100 > 25,
            again: 4 * d[i][2] > 5 * d[i][0],
          });
        });
        pool.push({ text: `Over the three years, ${names[a]} sales were higher than ${names[b]} sales`, yes: sum(d[a]) > sum(d[b]), again: d[a].reduce((s, v, k) => s + v - d[b][k], 0) > 0 });
        pool.push({ text: `${names[a]} sales were more than 40% of the ${yrs[j]} total`, yes: (d[a][j] / col(j)) * 100 > 40, again: 3 * d[a][j] > 2 * (col(j) - d[a][j]) });
        pool.push({ text: `The total of all items rose from 2023 to 2024`, yes: col(1) > col(0), again: d.reduce((s, r) => s + r[1] - r[0], 0) > 0 });
        const t = shuffle(rng, pool.filter((s) => s.yes));
        const f = shuffle(rng, pool.filter((s) => !s.yes));
        if (t.length < 1 || f.length < 3) continue;
        const chosen = [t[0], f[0], f[1], f[2]];
        const o = textOpts(rng, t[0].text, [f[0].text, f[1].text, f[2].text]);
        return {
          prompt: ask("Sales of a wholesaler (in quintals)", ["Item", ...yrs], names.map((n, i) => [n, ...d[i]]), "Which one of these statements is true?"),
          ...o,
          solution: `Totals by item: ${names.map((n, i) => `${n} ${num(sum(d[i]))}`).join(", ")}.\nTotals by year: ${yrs.map((y, k) => `${y} ${num(col(k))}`).join(", ")}.\nTest each statement against the table. The only true one is: ${t[0].text}.`,
          shortcut: `Test the quickest statements first (rose every year, then totals) and stop at the true one.`,
          check: chosen.filter((s) => s.again).length === 1 && t[0].again && chosen.every((s) => s.yes === s.again),
        };
      }
    },
  },
];

/** Seconds to aim for at Easy, Medium and Hard. */
export const targets: [number, number, number] = [60, 90, 150];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/data-interpretation" bank={bank} targets={targets} />;
}
