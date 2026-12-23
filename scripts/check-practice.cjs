/* eslint-disable @typescript-eslint/no-require-imports */
// Checks the "Practice by level" question banks: src/lessons/<track>/practice/<lesson>.tsx
//   node scripts/check-practice.cjs                       all banks, errors only
//   node scripts/check-practice.cjs percentages           one bank
//   node scripts/check-practice.cjs percentages --show 1  also print 1 sample per question type
//   node scripts/check-practice.cjs mixed                 the two mixed banks: no lesson missing, rounds spread over the topics
// Every template is run with 400 seeds. Its own `check` (the answer verified a second way) must be true each time.

// Time the questions the way the live site makes them: React's development build is several times slower.
process.env.NODE_ENV ||= "production";

const fs = require("fs");
const path = require("path");
const Module = require("module");
const ts = require("typescript");

const ROOT = path.join(__dirname, "..");
const compile = (module, file) => {
  const out = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    fileName: file,
  });
  module._compile(out.outputText, file);
};
Module._extensions[".ts"] = compile;
Module._extensions[".tsx"] = compile;
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return resolve.call(this, request.startsWith("@/") ? path.join(ROOT, "src", request.slice(2)) : request, ...rest);
};

const { createElement, Fragment } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { mulberry32 } = require("../src/lib/rng.ts");

const args = process.argv.slice(2);
const show = args.includes("--show") ? Number(args[args.indexOf("--show") + 1]) || 1 : 0;
const only = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--show");
const seedBase = args.includes("--seed") ? Number(args[args.indexOf("--seed") + 1]) : 1;

const plain = (node) => (typeof node === "string" ? node : render(node));
const render = (node) =>
  renderToStaticMarkup(createElement(Fragment, null, node))
    .replace(/<\/(td|th)>/g, " | ")
    .replace(/<\/(tr|p|div|li)>|<br\/?>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'");

const BAD = [
  [/NaN|undefined|Infinity|\[object|\bnull\b/, "broken value"],
  [/\d\.\d{5,}/, "long decimal"],
  [/\d\s*[x*]\s*\d/, "use × for multiplication"],
  [/\bRs\.?\s?\d/, "use ₹"],
  [/(^|[\s(=])-\d/, "use − (U+2212) for a minus sign"],
  [/\d - \d/, "use − (U+2212) for subtraction"],
  [/\b1 (days|hours|minutes|years|months|men|women|people|persons|workers|litres|marks|students|apples)\b/, "plural after 1"],
];

// Recomputes the arithmetic written in a solution: every "expression = value" and "a = b" must really hold.
// Exact for "=", within 1% for "≈".
const TOKEN = String.raw`(?:₹?\d+(?:,\d+)*(?:\.\d+)?%?|√|[()×÷+−/²³]|of\b|\s)`;
const SUFFIX = new RegExp(`${TOKEN}+$`);
const PREFIX = new RegExp(`^${TOKEN}+`);
function value(expr, percent) {
  let e = expr.trim().replace(/[₹,]/g, "");
  if (!/\d/.test(e)) return null;
  e = e
    .replace(/(\d+) (\d+)\/(\d+)/g, "($1+$2/$3)")
    .replace(/(\d+(?:\.\d+)?)%/g, percent ? "($1/100)" : "$1")
    .replace(/√\s*(\d+(?:\.\d+)?|\([^()]*\))/g, "Math.sqrt($1)")
    .replace(/²/g, "**2")
    .replace(/³/g, "**3")
    .replace(/\bof\b/g, "*")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/(\d|\))\s*\(/g, "$1*(")
    .replace(/\)\s*(\d)/g, ")*$1");
  if (/\d\s+\d/.test(e)) return null;
  try {
    const v = Function(`"use strict";return (${e})`)();
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
function badSums(text) {
  const out = [];
  for (const line of text.split(/\n|[.;:?!](?=\s|$)|, (?=[^\d]|\d+ [×÷+−])|→/)) {
    const parts = line.split(/([=≈])/);
    for (let i = 1; i < parts.length; i += 2) {
      const L = parts[i - 1].match(SUFFIX)?.[0];
      const R = parts[i + 1].match(PREFIX)?.[0];
      if (!L || !R) continue;
      const after = parts[i + 1].slice(R.length);
      if (/^(hours?|h|minutes?|min|days?|weeks?|years?|months?|m|km|kg|₹)\s*(and )?\d/.test(after) || /^[°a-zA-Z]*\s*:\s*\d/.test(after) || /[a-zA-Z:^°]$/.test(R.trim())) continue;
      if (/[:^]\s*$/.test(parts[i - 1].slice(0, parts[i - 1].length - L.length)) || /^\s*:/.test(after)) continue;
      if (/[A-Za-z]$/.test(parts[i - 1].slice(0, parts[i - 1].length - L.length)) && !/^\s/.test(L)) continue;
      if (!/[×÷+−/²³√]|of/.test(L.trim().replace(/^−/, "") + R.trim().replace(/^−/, ""))) continue;
      const ls = [value(L, false), value(L, true)].filter((v) => v !== null);
      const rs = [value(R, false), value(R, true)].filter((v) => v !== null);
      if (!ls.length || !rs.length) continue;
      const tol = parts[i] === "≈" ? 0.01 : 1e-6;
      if (!ls.some((a) => rs.some((b) => Math.abs(a - b) <= tol * Math.max(1e-3, Math.abs(a), Math.abs(b))))) out.push(`${L.trim()} ${parts[i]} ${R.trim()}`);
    }
  }
  return out;
}

const files = [];
for (const track of ["quantitative-aptitude", "reasoning"]) {
  const dir = path.join(ROOT, "src/lessons", track, "practice");
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith(".tsx")) files.push([track, f.replace(".tsx", ""), path.join(dir, f)]);
}

let failed = 0;
let types = 0;
for (const [track, slug, file] of files) {
  if (only.length && !only.includes(slug)) continue;
  const errors = [];
  const warns = [];
  const bank = require(file).bank;
  if (!Array.isArray(bank)) {
    console.log(`FAIL ${track}/${slug}: must export \`bank\``);
    failed++;
    continue;
  }
  // practice/mixed.tsx only joins the lesson banks, which are checked on their own: make sure none is missing.
  if (slug === "mixed") {
    const lessonBanks = files.filter(([t, s]) => t === track && s !== "mixed");
    const want = lessonBanks.reduce((sum, [, , f]) => sum + require(f).bank.length, 0);
    const pages = [...new Set(bank.map((t) => (t.topic ? t.topic.href : "")))];
    if (bank.length !== want) errors.push(`has ${bank.length} types, but the ${lessonBanks.length} lesson banks have ${want}: add the missing bank to practice/mixed.tsx`);
    if (pages.length !== lessonBanks.length) errors.push(`covers ${pages.length} lessons, expected ${lessonBanks.length}`);
    if (new Set(bank.map((t) => t.id)).size !== bank.length) errors.push("duplicate template id");
    for (const href of pages) if (!href || !fs.existsSync(path.join(ROOT, "src/lessons", `${href.slice(1)}.tsx`))) errors.push(`no lesson page for "${href}"`);
    // A round must take turns between the topics and never repeat a question type.
    const { buildRound } = require("../src/components/viz/level-drill.tsx");
    for (const mode of ["1", "2", "3", "mix"]) {
      for (const size of [10, 25, 50]) {
        for (let k = 0; k < 40 && errors.length < 6; k++) {
          const round = buildRound(bank, mode, size, 1000 + k, []);
          const per = pages.map((p) => round.filter((x) => x.t.topic.href === p).length);
          if (round.length !== size) errors.push(`a "${mode}" round of ${size} has ${round.length} questions`);
          if (Math.max(...per) - Math.min(...per) > 1) errors.push(`a "${mode}" round of ${size} is not spread evenly over the topics (${per.join(" ")})`);
          if (new Set(round.map((x) => x.t.id)).size !== round.length) errors.push(`a "${mode}" round of ${size} repeats a question type`);
          if (mode === "mix" && round.some((x, i) => i > 0 && x.t.level < round[i - 1].t.level)) errors.push(`a "mix" round of ${size} does not go from easy to hard`);
        }
      }
    }
    if (errors.length) failed++;
    console.log(`${errors.length ? "FAIL" : "ok  "} ${track}/${slug}: ${bank.length} types joined from ${pages.length} lessons`);
    errors.forEach((e) => console.log(`   ERROR ${e}`));
    continue;
  }
  const n = [1, 2, 3].map((l) => bank.filter((t) => t.level === l).length);
  types += bank.length;
  n.forEach((c, i) => c < 6 && errors.push(`only ${c} templates at level ${i + 1} (need 6)`));
  if (new Set(bank.map((t) => t.id)).size !== bank.length) errors.push("duplicate template id");
  if (new Set(bank.map((t) => t.skill)).size !== bank.length) errors.push("duplicate skill name");

  for (const t of bank) {
    const say = (m, list = errors) => list.length < 40 && !list.some((e) => e.startsWith(`${t.id}: ${m.split(" [")[0]}`)) && list.push(`${t.id}: ${m}`);
    const prompts = new Set();
    const slots = new Set();
    let extreme = [0, 0];
    let numeric = 0;
    let missing = 0;
    let bare = 0;
    let bareAt = "";
    let makeMs = 0;
    const N = 400;
    for (let k = 0; k < N; k++) {
      let q;
      try {
        const m0 = process.hrtime.bigint();
        q = t.make(mulberry32(seedBase * 100003 + k * 7919));
        makeMs += Number(process.hrtime.bigint() - m0) / 1e6;
      } catch (e) {
        say(`throws ${e.message}`);
        break;
      }
      const at = ` [seed ${k}]`;
      const prompt = plain(q.prompt);
      const solution = plain(q.solution);
      const all = [prompt, solution, plain(q.shortcut ?? ""), ...q.options].join("\n");
      prompts.add(prompt + q.options.slice().sort().join("|"));
      slots.add(q.answer);
      if (q.check !== true) say(`check is ${q.check}${at}: ${prompt.slice(0, 140)}`);
      if (q.options.length < 4 || q.options.length > 5) say(`${q.options.length} options${at}`);
      if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== q.options.length) say(`repeated option${at}: ${q.options.join(" / ")}`);
      if (!(q.answer >= 0 && q.answer < q.options.length)) say(`answer index ${q.answer}${at}`);
      if (prompt.length < 12) say(`prompt too short${at}`);
      if (solution.length < 25) say(`solution too short${at}`);
      for (const [re, why] of BAD) {
        const m = all.match(re);
        if (m) say(`${why}${at}: "${all.slice(Math.max(0, m.index - 25), m.index + 25).replace(/\n/g, " ")}"`);
      }
      for (const b of badSums(`${solution}\n${plain(q.shortcut ?? "")}`)) say(`wrong sum${at}: "${b}" (use ≈ for a rounded value)`);
      // 1265 should be written 1,265. Years are left alone in the calendar lesson and in data tables.
      const scan = slug === "data-interpretation" ? all.replace(/(?<![\d,.])(?:19|20)\d\d(?![\d,])/g, "year") : all;
      const big = slug === "calendars" ? null : scan.match(/(?<![\d,.])\d{4,}(?![\d,])/);
      if (big) {
        bare++;
        bareAt ||= scan.slice(Math.max(0, big.index - 30), big.index + 20).replace(/\n/g, " ");
      }
      const right = q.options[q.answer] ?? "";
      const norm = (s) => s.replace(/[\s,]/g, "").toLowerCase();
      if (!norm(solution).includes(norm(right))) missing++;
      const vals = q.options.map((o) => parseFloat(o.replace(/[^\d.−]/g, "").replace("−", "-")));
      if (vals.every(Number.isFinite) && new Set(vals).size === vals.length) {
        numeric++;
        if (vals[q.answer] === Math.max(...vals)) extreme[0]++;
        if (vals[q.answer] === Math.min(...vals)) extreme[1]++;
      }
      if (k < show) console.log(`\n[${slug}/${t.id}] L${t.level} ${t.skill}\nQ ${prompt}\n  ${q.options.map((o, i) => `${i === q.answer ? "*" : ""}${"ABCDE"[i]}) ${o}`).join("   ")}\nS ${solution}${q.shortcut ? `\nT ${plain(q.shortcut)}` : ""}`);
    }
    // Only the time spent making questions counts, not the time this script spends reading them.
    if (makeMs > 4000) say(`slow: ${Math.round(makeMs)} ms to make ${N} questions`);
    if (prompts.size < 12) say(`only ${prompts.size} different questions in ${N}`);
    if (slots.size < 2) say("answer is always the same letter", warns);
    if (bare) say(`a number of 1,000 or more is written without commas in ${bare}/${N} (wrap it in num() or rs()): "${bareAt}"`, warns);
    if (missing > N * 0.25) say(`the solution does not state the chosen option's text in ${missing}/${N}`, warns);
    if (numeric > N * 0.8 && (extreme[0] > numeric * 0.85 || extreme[1] > numeric * 0.85)) say(`the answer is almost always the ${extreme[0] > extreme[1] ? "largest" : "smallest"} option`, warns);
  }
  if (errors.length) failed++;
  console.log(`${errors.length ? "FAIL" : "ok  "} ${track}/${slug}: ${n.join("+")} types${warns.length ? `, ${warns.length} warnings` : ""}`);
  errors.forEach((e) => console.log(`   ERROR ${e}`));
  if (only.length) warns.forEach((e) => console.log(`   warn  ${e}`));
}
console.log(`${types} question types checked, ${failed} banks failed`);
process.exit(failed ? 1 : 0);
