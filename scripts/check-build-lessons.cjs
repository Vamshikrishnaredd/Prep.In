/* eslint-disable @typescript-eslint/no-require-imports */
// Text checks on the "Building the house" lessons. No type checking, little memory.
//   node scripts/check-build-lessons.cjs            all lessons
//   node scripts/check-build-lessons.cjs <slug>...  some lessons
// It lists, for each lesson:
//   - verse numbers and Indian Standard numbers written in the lesson that are in neither the rule tables nor the
//     facts file (a wrong or invented reference);
//   - figures with a unit typed into the text that appear in neither (a number typed from memory);
//   - links to lessons that do not exist;
//   - missing parts every lesson must have.
// A figure listed here is not always wrong (a slider's range, a worked sum): it is a list to look at.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const dir = path.join(root, "src/lessons/house-construction");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const rules = read("src/lib/build/rules.ts");
const sample = read("src/lib/build/sample.ts");
const brief = read("docs/build-facts.md");
const vastuRules = read("src/lib/vastu/rules.ts");
const tracks = read("src/content/tracks.ts");
const known = (rules + "\n" + sample + "\n" + brief).replace(/\s+/g, " ");
const knownLoose = known.replace(/[,\s]/g, "").toLowerCase();

const slugs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(dir).filter((f) => f.endsWith(".tsx")).map((f) => f.replace(/\.tsx$/, ""));

// Text a reader sees: JSX text and string literals. Comments and import lines are dropped.
function visible(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, " ")
    .replace(/^import[\s\S]*?from\s+["'][^"']+["'];?$/gm, " ")
    // drawing coordinates, sizes, slider ranges and styles are not statements
    .replace(/\bstyle=\{\{[^}]*\}\}/g, " ")
    .replace(/\b(?:x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|dx|dy|width|height|fontSize|strokeWidth|strokeDasharray|points|d|viewBox|transform|className|min|max|step|upTo)=(?:\{[^{}]*\}|"[^"]*")/g, " ");
}

const topicSlugs = new Set([...tracks.matchAll(/slug:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]));
let total = 0;
for (const slug of slugs) {
  const files = [path.join(dir, slug + ".tsx"), path.join(dir, "widgets", slug + ".tsx")].filter((f) => fs.existsSync(f));
  if (!files.length) { console.log(`\n## ${slug}: no files`); continue; }
  const lesson = fs.readFileSync(files[0], "utf8");
  const text = files.map((f) => visible(fs.readFileSync(f, "utf8"))).join("\n");
  const out = [];

  // 1. verse numbers such as 53.98, 1.56.553, 256.10 and IS numbers
  const verses = new Set([...text.matchAll(/\b(?:\d\.)?\d{2,3}\.\d{1,3}(?:[–-]\d{1,3})?\b/g)].map((m) => m[0]));
  for (const v of verses) {
    const head = v.split(/[–-]/)[0];
    if (!/^(1\.56\.|5[3-9]\.|25[3-7]\.|21\.|10[0-9]\.|1\.46\.)/.test(head)) continue; // only chapters we cite
    if (!known.includes(head)) out.push(`verse not in the tables: ${v}`);
  }
  const standards = new Set([...text.matchAll(/\bIS\s?\d{3,5}(?:\s?\(part \d+\))?(?::\d{4})?/gi)].map((m) => m[0].replace(/\s+/g, " ")));
  for (const s of standards) {
    const num = s.match(/\d{3,5}/)[0];
    if (!new RegExp(`IS\\s?${num}\\b`).test(known)) out.push(`standard not in the tables: ${s}`);
    const yr = s.match(/:(\d{4})/);
    if (yr && !new RegExp(`IS\\s?${num}[^:]{0,12}:${yr[1]}`).test(known)) out.push(`edition not in the tables: ${s}`);
  }
  for (const m of text.matchAll(/\b(?:cl\.|clause|Table)\s?(\d+(?:\.\d+)*)/gi)) {
    if (!known.includes(m[0].replace(/\s+/g, " ")) && !known.includes(m[1])) out.push(`clause or table not in the tables: ${m[0]}`);
  }

  // 2. figures with a unit typed into the text
  const unit = "(?:mm|cm|m³|m3|m²|sq m|sq ft|sq yd|cu ft|kg|litres?|L|bags?|days?|hours?|weeks?|months?|years?|ft|in|inch(?:es)?|feet|m|%|bar|N/mm²|MPa|°|degrees?|tonnes?|amps?|A|V|sq mm|mm²|minutes?|storeys?)";
  const re = new RegExp(`(?<![\\w.$\\{])(\\d[\\d,]*(?:\\.\\d+)?)\\s?(${unit})(?![\\w])`, "g");
  const seen = new Set();
  for (const m of text.matchAll(re)) {
    const key = `${m[1]} ${m[2]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const n = m[1].replace(/,/g, "");
    if (["0", "1", "2"].includes(n)) continue;
    const loose = (n + m[2]).toLowerCase();
    const alt = [loose, n + m[2].replace(/s$/, "").toLowerCase()];
    if (m[2] === "%") alt.push(n + "percent", n + "%");
    if (alt.some((a) => knownLoose.includes(a))) continue;
    // the bare number next to any word in the tables is weaker evidence; say so
    const bare = new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?![\\d.])`).test(known);
    out.push(`figure not in the tables${bare ? " (the number is, with another unit)" : ""}: ${m[0].trim()}`);
  }

  // 3. links
  for (const m of text.matchAll(/["'`(]\/(house-construction|vastu)\/([a-z0-9-]+)/g)) {
    if (!topicSlugs.has(m[2])) out.push(`link to a lesson that does not exist: /${m[1]}/${m[2]}`);
  }

  // 4. parts every lesson has
  const need = [
    [/<VastuRules\b/, "no <VastuRules>"],
    [/<EngRules\b/, "no <EngRules>"],
    [/<BigIdea\b/, "no <BigIdea>"],
    [/<RecallCards\b/, "no <RecallCards>"],
    [/<Connections\b/, "no <Connections>"],
    [/<InterviewQuestions\b/, "no <InterviewQuestions>"],
    [/<QuickCheck\b/, "no <QuickCheck>"],
    [/<Trap\b/, "no <Trap>"],
    [/Where this comes from/, 'no "Where this comes from" note'],
    [/structural engineer/i, "the structural engineer is never named"],
    [/(no|not been|neither a) (practising )?(pandit|priest)[^.]{0,80}(engineer)|(pandit|priest)[^.]{0,60}(nor|or) (an? )?engineer[^.]{0,60}(reviewed|checked)|not been (reviewed|checked)/i, "the note does not say that no pandit or engineer reviewed it"],
  ];
  for (const [rx, msg] of need) if (!rx.test(lesson)) out.push(msg);
  if (/https?:\/\//.test(text)) out.push("a web address is written in the lesson");
  if (/₹|\bRs\.?\s?\d|rupees?/i.test(text)) out.push("a price in rupees");
  if (/—/.test(text)) out.push("an em dash in the text");
  const bad = text.match(/\b(delve|robust|leverage|utilize|crucial|seamless|holistic|myriad|plethora|game-changer)\b/gi);
  if (bad) out.push("words to avoid: " + [...new Set(bad.map((w) => w.toLowerCase()))].join(", "));

  total += out.length;
  console.log(`\n## ${slug}: ${out.length} to look at`);
  for (const o of out) console.log("  - " + o);
}
void vastuRules;
console.log(`\n${slugs.length} lessons, ${total} items to look at`);
