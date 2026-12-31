/* eslint-disable @typescript-eslint/no-require-imports */
// Checks the Telugu Vastu lessons against the English ones.
//
//   node scripts/check-telugu.cjs                        everything
//   node scripts/check-telugu.cjs room-placement ...     only these lessons
//   node scripts/check-telugu.cjs --rules                only the rule texts and the fixed labels
//   node scripts/check-telugu.cjs --pairs room-placement print English and Telugu side by side
//   node scripts/check-telugu.cjs --plans-only --plans=600 --seed=2 --unused
//                                                        only the plan maker: 600 plans of the second row of plots and homes, and
//                                                        the Telugu sentences that none of them needed
//
// For every text it checks: there is a Telugu version, it has the same {places} to fill in, the same numbers and the
// same directions. A lesson is also rendered in both languages: the two must have the same blocks in the same order.
// "FAIL" lines must be fixed. "look" lines are for a person to read: they are often fine.

const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src");
const ts = require("typescript");

/* ------------------------------------------------------------------ load TypeScript files in plain Node */
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  const r = request.startsWith("@/") ? path.join(SRC, request.slice(2)) : request;
  if (path.isAbsolute(r) || r.startsWith(".")) {
    const base = path.isAbsolute(r) ? r : path.resolve(path.dirname(parent.filename), r);
    for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return resolve.call(this, r, parent, ...rest);
};
for (const ext of [".ts", ".tsx"]) {
  require.extensions[ext] = (m, file) =>
    m._compile(
      ts.transpileModule(fs.readFileSync(file, "utf8"), { fileName: file, compilerOptions: { module: "commonjs", target: "es2022", jsx: "react-jsx", esModuleInterop: true } }).outputText,
      file,
    );
}

const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const R = require("../src/lib/vastu/rules.ts");
const { RULES_TE } = require("../src/lib/vastu/te.ts");
const { UI_TE } = require("../src/lib/te-ui.ts");
const { TeluguVastu } = require("../src/components/vastu/te-provider.tsx");

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const numberOf = (flag, usual) => Number(args.find((a) => a.startsWith(`--${flag}=`))?.split("=")[1] ?? usual);
const wanted = args.filter((a) => !a.startsWith("--"));

let fails = 0;
let looks = 0;
const cut = (s, n = 150) => (s.length > n ? `${s.slice(0, n)}…` : s);
function fail(what, text, more = "") {
  fails++;
  console.log(`FAIL  ${what}: ${cut(JSON.stringify(text), 210)}${more ? `\n      ${more}` : ""}`);
}
function look(what, text, more = "") {
  looks++;
  console.log(`look  ${what}: ${cut(JSON.stringify(text), 210)}${more ? `\n      ${more}` : ""}`);
}

/* ------------------------------------------------------------------ what two versions of a text must share */
const EN_DIR = [
  ["ఈశాన్యం", /\bnorth-?eastern\b|\bnorth-east(?:erly|wards?)?\b|\bNE\b|\bIshanya\b/gi],
  ["ఆగ్నేయం", /\bsouth-?eastern\b|\bsouth-east(?:erly|wards?)?\b|\bSE\b|\bAgneya\b/gi],
  ["నైరుతి", /\bsouth-?western\b|\bsouth-west(?:erly|wards?)?\b|\bSW\b|\bNairutya\b/gi],
  ["వాయవ్యం", /\bnorth-?western\b|\bnorth-west(?:erly|wards?)?\b|\bNW\b|\bVayavya\b/gi],
  ["ఉత్తరం", /\b[Nn]orth(?:ern|wards?)?\b|(?<!['’])\bN\b(?!\.)|\bUttara\b/g],
  ["దక్షిణం", /\b[Ss]outh(?:ern|wards?)?\b|(?<!['’])\bS\b(?!\.)|\bDakshina\b/g],
  ["తూర్పు", /\b[Ee]ast(?:ern|wards?)?\b|(?<!['’])\bE\b(?!\.)|\bPurva\b/g],
  ["పడమర", /\b[Ww]est(?:ern|wards?)?\b|(?<!['’])\bW\b(?!\.)|\bPaschima\b/g],
];
const TE_DIR = [
  ["ఈశాన్యం", /ఈశాన్య/g],
  ["ఆగ్నేయం", /ఆగ్నేయ/g],
  ["నైరుతి", /నైరు/g],
  ["వాయవ్యం", /వాయవ్య/g],
  ["ఉత్తరం", /ఉత్తర|(?<![\u0C00-\u0C7F])ఉ(?![\u0C00-\u0C7F])/g],
  ["దక్షిణం", /దక్షిణ|(?<![\u0C00-\u0C7F])ద(?![\u0C00-\u0C7F])/g],
  ["తూర్పు", /తూర్పు|పూర్వ(?=\s|$)|(?<![\u0C00-\u0C7F])తూ(?![\u0C00-\u0C7F])/g],
  ["పడమర", /పడమ|పశ్చిమ|(?<![\u0C00-\u0C7F])ప(?![\u0C00-\u0C7F])/g],
];
function directions(text, table) {
  let s = text.replace(/\{\w+\}/g, " ");
  const out = new Map();
  for (const [name, re] of table) {
    let n = 0;
    s = s.replace(re, () => (n++, " "));
    if (n) out.set(name, n);
  }
  return out;
}
const numbers = (s) => (s.replace(/(\d),(?=\d{2,3}\b)/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).sort();
const places = (s) => (s.match(/\{\w+\}/g) ?? []).sort();

// Latin words a Telugu reader meets as they are, plus names of sources that are printed in English.
const LATIN_OK =
  /^(?:G|B|Q|BHK|ft|in|sq|m|mm|cm|kg|IS|NBC|RCC|PCC|PVC|WC|TV|AC|LED|GRETIL|GO|Ms|No|A|C|D|L|U|x|v|vs|DTCP|HMDA|GHMC|CRDA|RERA|LPG|GPS|QR|Prep|In|Google|YouTube|Part|OK|MCB|RCCB|AAC|M|Fe|SBC|FSI|FAR|LRS|BRS|TS|bPASS|II|III|IV|VI|VII|VIII|IX|X|I|V)$/;

/** Compares one English text with its Telugu version. */
function compare(where, en, te, { strict = true, latinOk } = {}) {
  const report = strict ? fail : look;
  const a = places(en).join(" "), b = places(te).join(" ");
  if (a !== b) fail(`${where}: places to fill in differ`, te, `English ${a || "none"}, Telugu ${b || "none"}`);
  const na = numbers(en).join(" "), nb = numbers(te).join(" ");
  if (na !== nb) report(`${where}: numbers differ`, te, `English ${na || "none"} | Telugu ${nb || "none"} | ${cut(en, 260)}`);
  const da = directions(en, EN_DIR), db = directions(te, TE_DIR);
  const only = (x, y) => [...x.keys()].filter((k) => !y.has(k));
  const missing = only(da, db), extra = only(db, da);
  if (missing.length || extra.length) report(`${where}: directions differ`, te, `${missing.length ? `not in Telugu: ${missing.join(", ")} ` : ""}${extra.length ? `only in Telugu: ${extra.join(", ")} ` : ""}| ${cut(en, 260)}`);
  if (!latinOk) {
    const latin = (te.replace(/\{\w+\}/g, " ").replace(/https?:\S+/g, " ").match(/[A-Za-z]+/g) ?? []).filter((w) => !LATIN_OK.test(w));
    if (latin.length) look(`${where}: English letters in the Telugu`, te, latin.join(" "));
  }
  if (/\s[.,?!]/.test(te.replace(/\s\.\d/g, ""))) look(`${where}: space before a mark`, te);
}

/* ------------------------------------------------------------------ rule texts and fixed labels */
const NO_TELUGU = new Set(["FIT_COLOR", "ZONE_GRID"]);
const CODES = new Set(["best", "ok", "avoid", "never", "brahma", "inner", "outer"]); // values that code reads, never shown
const SKIP_KEYS = new Set(["kind", "key", "telugu", "corner", "second", "zone", "fit", "url", "symbol", "color"]);
function ruleTexts() {
  const out = new Map();
  const walk = (v, key, name) => {
    if (typeof v === "string") {
      if (!SKIP_KEYS.has(key) && !CODES.has(v) && /[A-Za-z]{2}/.test(v) && !/^#[0-9a-f]{3,8}$/i.test(v) && !out.has(v)) out.set(v, name);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key, name));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k, name);
  };
  for (const [name, v] of Object.entries(R)) if (typeof v !== "function" && !NO_TELUGU.has(name)) walk(v, name, name);
  return out;
}

function checkRules() {
  const texts = ruleTexts();
  for (const [text, table] of texts) {
    const te = RULES_TE[text];
    if (te === undefined) fail(`rules.ts ${table}: no Telugu`, text);
    else compare(`rules.ts ${table}`, text, te, { latinOk: table === "SOURCES" });
  }
  for (const [key, te] of Object.entries(RULES_TE)) if (!te.trim()) fail("te.ts: empty text", key);
  for (const [en, te] of Object.entries(UI_TE)) compare("te-ui.ts", en, te);
  for (const d of R.DIRECTIONS) if (RULES_TE[d.name].replace(/ం$/, "") !== d.telugu.replace(/ం$/, "") && d.key !== "C") look("te.ts: not the name used in rules.ts", d.telugu, RULES_TE[d.name]);
  console.log(`rule texts: ${texts.size}, fixed labels: ${Object.keys(UI_TE).length}`);
}

/* ------------------------------------------------------------------ the figures of a lesson */
const VISIBLE = new Set(["title", "caption", "label", "ariaLabel", "aria-label", "tag", "placeholder", "hint", "note", "unit", "alt"]);
/** "px-3 py-2 text-left": names of styles, not a text. */
const isStyle = (s) => /(?:^|\s)(?:[a-z-]+:)*[a-z]+(?:-[a-z]+)*-(?:\d|\[)/.test(s);
const looksLikeText = (s) => !isStyle(s) && /[A-Za-z]{2}/.test(s) && (/^[A-Z“"(]/.test(s.trim()) || /[a-z] [a-z]/.test(s)) && !/^[\w-]+(?:\[[^\]]*\])?$/.test(s.trim().replace(/^[A-Z][a-z]+$/, "Word x"));

/** Reads a figure file: the literal texts given to t(), and the texts that never reach it. */
function figureTexts(file) {
  const src = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const keys = new Map(); // text -> line, given to t() as a literal
  const loose = []; // texts on the page that are not given to t()
  const strings = []; // every other string that reads like a sentence or a name
  const lineOf = (n) => src.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  const isT = (n) => ts.isCallExpression(n) && ts.isIdentifier(n.expression) && (n.expression.text === "t" || n.expression.text === "tr");
  const inT = (n) => {
    for (let p = n.parent; p && !ts.isStatement(p); p = p.parent) if (isT(p)) return true;
    return false;
  };
  const styleAttr = (n) => {
    for (let p = n.parent; p; p = p.parent) {
      if (ts.isJsxAttribute(p)) return !VISIBLE.has(p.name.getText());
      if (ts.isStatement(p) || ts.isJsxElement(p)) return false;
    }
    return false;
  };
  const visit = (n) => {
    if (ts.isImportDeclaration(n) || ts.isTypeNode(n) || ts.isTypeAliasDeclaration(n) || ts.isInterfaceDeclaration(n)) return;
    // te ? Telugu : English. The English half needs no Telugu.
    if (ts.isConditionalExpression(n) && n.condition.getText() === "te") return visit(n.whenTrue);
    if (ts.isExpressionStatement(n) && ts.isStringLiteral(n.expression)) return; // "use client"
    if (isT(n)) {
      const collect = (e) => {
        if (!e) return;
        if (ts.isStringLiteralLike(e)) keys.set(e.text, lineOf(e));
        else if (ts.isConditionalExpression(e)) [e.whenTrue, e.whenFalse].forEach(collect);
        else if (ts.isParenthesizedExpression(e)) collect(e.expression);
        else if (ts.isBinaryExpression(e)) [e.left, e.right].forEach(collect);
      };
      collect(n.arguments[0]);
      const use = n.arguments[2];
      if (use && ts.isStringLiteralLike(use) && !ts.isStringLiteralLike(n.arguments[0])) keys.uses = true;
    }
    if (ts.isJsxElement(n) && n.openingElement.attributes.properties.some((a) => ts.isJsxAttribute(a) && a.name.getText() === "lang")) return;
    if (ts.isJsxText(n) && /[A-Za-z]{2}/.test(n.text)) loose.push([lineOf(n), n.text.trim()]);
    if (ts.isJsxAttribute(n) && VISIBLE.has(n.name.getText()) && n.initializer && ts.isStringLiteral(n.initializer) && /[A-Za-z]{2}/.test(n.initializer.text)) loose.push([lineOf(n), n.initializer.text]);
    if (ts.isTemplateExpression(n) && !styleAttr(n) && !inT(n)) {
      const text = n.head.text + n.templateSpans.map((s) => `{}${s.literal.text}`).join("");
      if (/[A-Za-z]{3}/.test(text.replace(/\{\}/g, " ")) && /[A-Za-z]{3,} |^[A-Z][a-z]+| [a-z]{3,}/.test(text)) strings.push([lineOf(n), text, true]);
    } else if (ts.isStringLiteralLike(n) && !ts.isJsxAttribute(n.parent) && !styleAttr(n) && !inT(n) && looksLikeText(n.text)) strings.push([lineOf(n), n.text, false]);
    ts.forEachChild(n, visit);
  };
  visit(src);
  return { keys, loose, strings };
}

/* ------------------------------------------------------------------ the text blocks of a rendered page */
const BLOCKS = new Set(["p", "li", "td", "th", "h1", "h2", "h3", "h4", "figcaption", "button", "summary", "text", "option", "div", "label", "a", "dt", "dd", "caption"]);
const VOID = new Set(["br", "img", "input", "hr", "meta", "link"]);
const ENTITY = { amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'", nbsp: " " };
const decode = (s) => s.replace(/&([#\w]+);/g, (m, e) => ENTITY[e] ?? m);
/**
 * Every block with its own text, in order; an aria-label counts as a block of its own. A table can be laid out in two
 * ways on a phone, which depends on the length of its texts: the phone-only column labels are left out here. So are
 * names in the other language (<span lang="te"> in English, <span lang="en"> in Telugu).
 */
function blocksOf(html) {
  const out = [];
  const stack = [{ tag: "root", text: "", at: 0 }];
  const blockOf = () => stack.findLast((e) => e.block) ?? stack[0];
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g;
  let closed = false; // an element has just ended: the next one is read as a new word ("A" "North", not "ANorth")
  for (let m; (m = re.exec(html)); ) {
    if (closed && m[5] === undefined && !m[1]) blockOf().text += " ";
    closed = m[1] === "/";
    if (m[5] !== undefined) {
      if (!stack.some((e) => e.skip)) blockOf().text += decode(m[5]);
      continue;
    }
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const e = stack.pop();
      if (e?.block && e.text.trim()) out[e.at] = { tag: e.tag, text: e.text.replace(/\s+/g, " ").trim() };
      continue;
    }
    const aria = /\saria-label="([^"]*)"/.exec(m[3] ?? "");
    if (aria) out.push({ tag: "aria-label", text: decode(aria[1]) });
    if (m[4] || VOID.has(tag)) continue;
    const block = BLOCKS.has(tag) && !(tag === "div" && stack.at(-1).tag === "td");
    stack.push({ tag, block, skip: /\sclass="(?:[^"]*\s)?sm:hidden|\slang="/.test(m[3] ?? ""), text: "", at: block ? out.push(null) - 1 : 0 });
  }
  return out.filter(Boolean);
}

const TE = path.join(SRC, "lessons/vastu/te");
function checkLesson(slug) {
  const before = [fails, looks];
  console.log(`\n=== ${slug}`);
  const { words } = require(path.join(TE, `${slug}.words.ts`));
  const lesson = require(path.join(TE, `${slug}.tsx`));
  const own = { ...words };
  // The plan maker also has the sentences of the engine, and the names of the groups of checks.
  const engine = slug === "house-plan-maker" ? require("../src/lib/vastu/te-sentences.ts").PLAN_SENTENCES_TE : {};
  const known = (text) => own[text] ?? RULES_TE[text] ?? UI_TE[text] ?? engine[text] ?? own[`group|${text}`];

  const file = path.join(SRC, `lessons/vastu/widgets/${slug}.tsx`);
  const { keys, loose, strings } = figureTexts(file);
  for (const [text, line] of keys) if (/[A-Za-z]{2}/.test(text) && known(text) === undefined) fail(`widgets/${slug}.tsx:${line}: no Telugu`, text);
  for (const [line, text] of loose) fail(`widgets/${slug}.tsx:${line}: not given to t()`, text);
  for (const [line, text, template] of strings) {
    if (template) look(`widgets/${slug}.tsx:${line}: a sentence built in code, is it shown?`, text);
    else if (known(text) === undefined) look(`widgets/${slug}.tsx:${line}: no Telugu, is it shown?`, text);
  }
  for (const [en, te] of Object.entries(own)) {
    if (!te.trim()) fail(`${slug}.words.ts: empty text`, en);
    // A short form on the drawing (ఈ, నై) has to be the start of the whole word (ఈశాన్యం, నైరుతి).
    if (en.startsWith("zone, short|")) {
      if (!words[en.replace(", short", "")]?.startsWith(te)) fail(`${slug}.words.ts: not the start of the whole word`, te, en);
    } else compare(`${slug}.words.ts`, en, te);
    if (RULES_TE[en] !== undefined && RULES_TE[en] === te) look(`${slug}.words.ts: already in te.ts, can go`, en);
  }

  const English = require(path.join(SRC, `lessons/vastu/${slug}.tsx`)).default;
  const a = blocksOf(renderToStaticMarkup(React.createElement(English)));
  const b = blocksOf(renderToStaticMarkup(React.createElement(TeluguVastu, { words }, React.createElement(lesson.default))));
  if (flags.has("--pairs")) for (let i = 0; i < Math.max(a.length, b.length); i++) console.log(`${i} <${a[i]?.tag}|${b[i]?.tag}>\n  ${a[i]?.text}\n  ${b[i]?.text}`);
  let stop = a.length !== b.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i].tag !== b[i].tag) {
      fail(`page block ${i}: the English has <${a[i].tag}>, the Telugu <${b[i].tag}>`, b[i].text, `English: ${cut(a[i].text, 200)}`);
      stop = false;
      break;
    }
    const en = a[i].text, te = b[i].text;
    if (en === te) {
      const latin = (en.match(/[A-Za-z]{2,}/g) ?? []).filter((w) => !LATIN_OK.test(w));
      if (latin.length) look(`page block ${i} <${a[i].tag}>: the same in both languages`, en);
    } else compare(`page block ${i} <${a[i].tag}>`, en, te, { strict: false });
  }
  if (stop) fail(`the pages have a different number of blocks`, `English ${a.length}, Telugu ${b.length}`);
  console.log(`${slug}: ${a.length} blocks, ${Object.keys(own).length} words of its own, ${fails - before[0]} to fix, ${looks - before[1]} to look at`);
}

/* ------------------------------------------------------------------ the plans drawn in "plans by facing" */
/** Draws every plan that lesson can show, small and large, and reads every sentence the plan engine writes about it. */
function checkPlans() {
  const { words } = require(path.join(TE, "plans-by-facing.words.ts"));
  const { PLOTS } = require("../src/lessons/vastu/widgets/plans-by-facing.tsx");
  const { PlanView, PlanLegend } = require("../src/components/vastu/plan-view.tsx");
  const { DEFAULT_INPUT, makePlan } = require("../src/lib/vastu/index.ts");
  const { planText } = require("../src/lib/vastu/plan-text.ts");
  const known = (text) => words[text] ?? RULES_TE[text] ?? UI_TE[text];
  const missing = new Map();
  const ask = (text, where) => planText((key) => (known(key) === undefined && /[A-Za-z]{2}/.test(key) && missing.set(key, where), key), text);
  const drawn = (el) => renderToStaticMarkup(React.createElement(TeluguVastu, { words }, el));
  let plans = 0, none = 0, notes = 0, again = 0;
  const latin = new Map();
  const read = (html, where) => {
    const texts = [...html.matchAll(/>([^<]+)</g)].map((m) => decode(m[1])).concat([...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => decode(m[1])));
    for (const text of texts) if ((text.match(/[A-Za-z]{2,}/g) ?? []).some((w) => !LATIN_OK.test(w))) latin.set(text, where);
  };
  read(drawn(React.createElement(PlanLegend)), "legend");
  for (const { frontage, depth } of PLOTS)
    for (const bhk of [1, 2, 3])
      for (const upper of [0, 1])
        for (const facing of ["N", "E", "S", "W"]) {
          const plan = makePlan({ ...DEFAULT_INPUT, frontage, depth, facing, bhk, upper, mode: "separate" });
          const where = `${frontage} × ${depth} ${facing}, ${bhk} BHK, G${upper ? "+1" : ""}`;
          plans++;
          if (!plan.ok) none++;
          if (plan.reason) ask(plan.reason, where);
          for (const note of plan.notes ?? []) { ask(note, where); notes++; }
          for (const c of plan.checks ?? []) if (c.level === "warn" || c.level === "bad") { ask(c.title, where); again++; }
          if (plan.ok) for (const width of [320, 520, 760]) read(drawn(React.createElement(PlanView, { plan, floor: plan.floors[0], width })), where);
        }
  for (const [text, where] of missing) fail(`plan ${where}: no Telugu`, text);
  for (const [text, where] of latin) fail(`plan ${where}: English on the drawing`, text);
  console.log(`plans of plans-by-facing: ${plans} drawn at 3 sizes${none ? `, ${none} of them "no plan fits"` : ""}, ${notes} notes, ${again} "Look again"`);
}

/* ------------------------------------------------------------------ the plan maker */
/** Plots and homes for the plan maker, always the same ones for the same seed. */
function* requests(seed) {
  let s = seed * 7919;
  const chance = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const pick = (list) => list[Math.floor(chance() * list.length)];
  const PLOTS = "20x30 20x40 22x40 25x40 25x50 30x30 30x40 30x45 30x50 30x60 33x50 35x50 40x30 40x40 40x50 40x60 45x60 50x30 50x50 50x80 60x40 60x60 60x90 18x45 24x36 27x55 36x54 15x40 80x100";
  const plots = PLOTS.split(" ").map((p) => p.split("x").map(Number));
  for (;;) {
    const [frontage, depth] = pick(plots);
    const upper = pick([0, 0, 1, 1, 1, 2, 2, 3]);
    const mode = upper === 0 ? "separate" : pick(["separate", "separate", "separate", "duplex"]);
    const input = { frontage, depth, facing: pick(["N", "E", "S", "W"]), bhk: pick([1, 2, 3]), upper, mode, parking: pick(["none", "bike", "car", "car"]), stilt: chance() < 0.18, terraceStair: chance() < 0.5, borewell: chance() < 0.75, septic: chance() < 0.75 };
    if (mode === "separate" && upper > 0 && chance() < 0.4) input.floorBhk = Array.from({ length: upper + 1 }, () => pick([1, 2, 3]));
    if (input.parking === "car" && chance() < 0.5) {
      input.carInside = true;
      if (chance() < 0.7) Object.assign(input, { facing: chance() < 0.7 ? "N" : input.facing, bayWidth: pick([9, 10, 11, 12, 13, 14]) });
    }
    if (chance() < 0.3) input.setbacks = { N: pick([0, 1, 2, 3, 3.5, 4, 5, 8]), E: pick([0, 1, 2, 3, 3.5, 4, 5]), S: pick([0, 1, 2, 3, 3.5, 4, 5, 8]), W: pick([0, 1, 2, 3, 3.5, 4, 5]) };
    yield input;
  }
}

/**
 * Draws plans the way the plan maker does and puts everything the engine writes into Telugu: the names in the drawing, the
 * notes, the reasons and every check. A sentence without Telugu, with other numbers or with other directions is a FAIL.
 */
function checkPlanMaker(count, seed) {
  const { words } = require(path.join(TE, "house-plan-maker.words.ts"));
  const { PLAN_SENTENCES_TE } = require("../src/lib/vastu/te-sentences.ts");
  const { planSpeaker } = require("../src/lib/vastu/plan-text.ts");
  const { PlanWords } = require("../src/components/vastu/plan-words.tsx");
  const { PlanView } = require("../src/components/vastu/plan-view.tsx");
  const { DEFAULT_INPUT, makePlan } = require("../src/lib/vastu/index.ts");
  const missing = new Map();
  let where = "";
  const say = planSpeaker([words, RULES_TE, UI_TE], PLAN_SENTENCES_TE, (text) => missing.has(text) || missing.set(text, where));
  // The same finder with a number in place of each Telugu sentence: it shows which sentences were needed.
  const keys = Object.keys(PLAN_SENTENCES_TE);
  const needed = new Set();
  const trace = planSpeaker([words, RULES_TE, UI_TE], Object.fromEntries(keys.map((key, i) => [key, `⟦${i}⟧${(PLAN_SENTENCES_TE[key].match(/\{\w+\}/g) ?? []).join(" ")}`])));
  const seen = new Set();
  const latin = new Map();
  const totals = { plans: 0, none: 0, drawings: 0, checks: 0 };
  const read = (text) => {
    if (!text || seen.has(text)) return;
    seen.add(text);
    const te = say(text);
    if (te !== text) compare(`plan maker ${where}`, text, te);
    if (flags.has("--unused")) for (const m of trace(text).matchAll(/⟦(\d+)⟧/g)) needed.add(Number(m[1]));
  };
  for (const request of requests(seed)) {
    if (totals.plans === count) break;
    where = JSON.stringify(request).replace(/"/g, "");
    const plan = makePlan({ ...DEFAULT_INPUT, ...request });
    totals.plans++;
    if (!plan.ok) totals.none++;
    read(plan.reason);
    plan.notes?.forEach(read);
    for (const c of plan.checks ?? []) {
      totals.checks++;
      [c.title, c.detail, c.basis, c.old].forEach(read);
      if (words[`group|${c.group}`] === undefined) missing.set(`group|${c.group}`, where);
    }
    for (const floor of plan.floors ?? []) {
      read(floor.label);
      floor.rooms.forEach((r) => read(r.name));
      for (const item of [...floor.items, ...(plan.site ?? [])]) [item.label, item.note].forEach(read);
      // Every tenth plan is also drawn, at the width of a phone and of a wide screen in turn.
      if (totals.plans % 10) continue;
      totals.drawings++;
      const picture = React.createElement(PlanView, { plan, floor, width: totals.drawings % 2 ? 330 : 700, zones: true });
      const html = renderToStaticMarkup(React.createElement(TeluguVastu, { words }, React.createElement(PlanWords, { say }, picture)));
      const texts = [...html.matchAll(/>([^<]+)</g), ...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => decode(m[1]));
      for (const text of texts) if ((text.match(/[A-Za-z]{2,}/g) ?? []).some((w) => !LATIN_OK.test(w))) latin.set(text, where);
    }
  }
  for (const [text, at] of missing) fail(`plan maker ${at}: no Telugu`, text);
  for (const [text, at] of latin) fail(`plan maker ${at}: English on the drawing`, text);
  if (flags.has("--unused")) keys.forEach((key, i) => needed.has(i) || console.log(`not needed: ${key}`));
  console.log(`plan maker, seed ${seed}: ${totals.plans} plans (${totals.none} "no plan fits"), ${totals.checks} checks, ${seen.size} different texts, ${totals.drawings} drawings`);
}

const written = fs.readdirSync(TE).filter((f) => f.endsWith(".tsx") && f !== "plan-maker.tsx").map((f) => f.slice(0, -4));
if (flags.has("--plans-only")) {
  checkPlanMaker(numberOf("plans", 200), numberOf("seed", 1));
  console.log(`\n${fails} to fix, ${looks} to look at`);
  process.exit(fails ? 1 : 0);
}
if (!wanted.length) {
  checkRules();
  const { teluguLessons } = require(path.join(TE, "index.ts"));
  for (const slug of written) if (!teluguLessons[slug]) fail("te/index.ts does not list this lesson", slug);
}
if (!flags.has("--rules")) {
  for (const slug of wanted.length ? wanted : written) {
    if (written.includes(slug)) checkLesson(slug);
    else fail("no Telugu lesson", slug);
    if (slug === "plans-by-facing") checkPlans();
    if (slug === "house-plan-maker") checkPlanMaker(numberOf("plans", 200), numberOf("seed", 1));
  }
}
console.log(`\n${fails} to fix, ${looks} to look at`);
process.exit(fails ? 1 : 0);
