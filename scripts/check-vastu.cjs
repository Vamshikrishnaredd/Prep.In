/* eslint-disable @typescript-eslint/no-require-imports */
// Checks the Vastu plan engine: src/lib/vastu
//   node scripts/check-vastu.cjs                      every preset plot, facing, size and floor arrangement: invariants + a summary
//   node scripts/check-vastu.cjs show 30 40 N 2 0     one plan in words: frontage depth facing bhk upper [separate|duplex] [stilt] [car|bike|none] [stair]
//   node scripts/check-vastu.cjs rules                the hand-checked values of the rule functions
//   node scripts/check-vastu.cjs floors               the plans with a different home on each floor, and with the car inside the ground floor
//   show also takes: inside (car bay inside the ground floor)  bay=11 (its clear width)  floors=1,2,2 (bedrooms floor by floor, ground first)
//                    open=5,2.75,3,2 (your own open spaces: north, east, south, west)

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

const V = require("../src/lib/vastu/index.ts");
const R = require("../src/lib/vastu/rules.ts");
const FR = require("../src/lib/vastu/front.ts");
const F = require("../src/lib/vastu/floor.ts");
const G = require("../src/lib/vastu/geom.ts");

const args = process.argv.slice(2);
const ft = R.ftIn;
const hit = (a, b, gap = 0.02) => a.x < b.x + b.w - gap && b.x < a.x + a.w - gap && a.y < b.y + b.h - gap && b.y < a.y + a.h - gap;
const inside = (a, box, tol = 1e-4) => a.x >= box.x - tol && a.y >= box.y - tol && a.x + a.w <= box.x + box.w + tol && a.y + a.h <= box.y + box.h + tol;

/** Everything that must hold for any plan the engine returns. Returns a list of problems. */
function audit(plan) {
  const bad = [];
  const say = (m) => bad.push(m);
  const { house, plot } = plan;
  if (!inside(house, plot)) say("house outside the plot");
  const homes = plan.floors.filter((f) => f.kind !== "terrace" && f.kind !== "stilt");
  const seen = new Set();
  for (const f of homes) {
    if (seen.has(f.rooms)) continue;
    seen.add(f.rooms);
    const at = `[${f.label}] `;
    // Rooms tile the house.
    let area = 0;
    for (const r of f.rooms) {
      if (!inside(r, house)) say(at + `room ${r.id} outside the house`);
      area += r.w * r.h - (r.notch ? r.notch.w * r.notch.h : 0);
      // A strip of the open hall may be shallow: it is floor of the hall, not a room of its own.
      const least = r.group === "hall" && r.type === "passage" ? 1.5 : 2.4;
      if (r.clearW < least || r.clearH < least) say(at + `room ${r.id} is a sliver: ${ft(r.clearW)} x ${ft(r.clearH)}`);
    }
    if (Math.abs(area - house.w * house.h) > 0.05) say(at + `rooms cover ${area.toFixed(2)} of ${(house.w * house.h).toFixed(2)} sq ft`);
    for (let i = 0; i < f.rooms.length; i++) {
      for (let j = i + 1; j < f.rooms.length; j++) {
        const [a, b] = [f.rooms[i], f.rooms[j]];
        if (!hit(a, b)) continue;
        const cell = a.notch && b.id === "pooja" ? a.notch : b.notch && a.id === "pooja" ? b.notch : null;
        if (!cell) say(at + `rooms ${a.id} and ${b.id} overlap`);
      }
    }
    const byId = new Map(f.rooms.map((r) => [r.id, r]));
    // Doors.
    const main = f.doors.filter((d) => d.kind === "main");
    if (f.kind !== "duplex-upper" && main.length !== 1) say(at + `${main.length} main doors`);
    for (const d of f.doors) {
      const w = d.to - d.from;
      if (w < 2.4) say(at + `door ${d.a}-${d.b} only ${ft(w)} wide`);
      for (const id of [d.a, d.b]) {
        if (id === "out") continue;
        const r = byId.get(id);
        if (!r) { say(at + `door to unknown room ${id}`); continue; }
        const c = F.inset(r, house);
        const lo = d.vertical ? c.y : c.x;
        const hi = d.vertical ? c.y + c.h : c.x + c.w;
        if (d.from < lo - 1e-3 || d.to > hi + 1e-3) say(at + `door ${d.a}-${d.b} runs past the wall of ${id}: ${d.from.toFixed(2)}-${d.to.toFixed(2)} vs ${lo.toFixed(2)}-${hi.toFixed(2)}`);
        const onWall = d.vertical ? Math.abs(d.at - r.x) < 1e-3 || Math.abs(d.at - r.x - r.w) < 1e-3 || (r.notch && Math.abs(d.at - r.notch.x) < 1e-3) : Math.abs(d.at - r.y) < 1e-3 || Math.abs(d.at - r.y - r.h) < 1e-3 || (r.notch && Math.abs(d.at - r.notch.y - r.notch.h) < 1e-3);
        if (!onWall) say(at + `door ${d.a}-${d.b} is not on a wall of ${id}`);
      }
    }
    for (let i = 0; i < f.doors.length; i++) {
      for (let j = i + 1; j < f.doors.length; j++) {
        const [a, b] = [f.doors[i], f.doors[j]];
        if (a.vertical === b.vertical && Math.abs(a.at - b.at) < 1e-3 && Math.min(a.to, b.to) - Math.max(a.from, b.from) > 0.01) say(at + `doors ${a.a}-${a.b} and ${b.a}-${b.b} overlap`);
      }
    }
    for (const r of f.rooms) if (r.group !== "hall" && r.type !== "terrace" && !f.doors.some((d) => d.a === r.id || d.b === r.id)) say(at + `room ${r.id} has no door`);
    for (const r of f.rooms) if (r.type === "terrace" && f.kind === "duplex-upper" && !f.doors.some((d) => d.a === r.id || d.b === r.id)) say(at + `terrace has no door`);
    // The main door: in the band, inside its room, clear of the pooja cell.
    if (f.entry && main[0]) {
      const e = f.entry;
      const c = (e.from + e.to) / 2 / e.wallLength;
      const [a, b] = R.DOOR_CENTRE[e.side];
      if (c < a - 1e-6 || c > b + 1e-6) say(at + `main door centre at ${(c * 100).toFixed(1)}% is outside the band ${a}-${b}`);
      if (!e.uccha) say(at + "main door outside the exalted half");
      const pooja = byId.get("pooja");
      if (pooja) {
        const d = main[0];
        const span = d.vertical ? { x: d.at - 0.5, y: d.from, w: 1, h: d.to - d.from } : { x: d.from, y: d.at - 0.5, w: d.to - d.from, h: 1 };
        if (hit(span, pooja, 0)) say(at + "main door opens into the pooja cell");
      }
    }
    // Windows.
    for (const w of f.windows) {
      for (const d of f.doors) if (w.vertical === d.vertical && Math.abs(w.at - d.at) < 1e-3 && Math.min(w.to, d.to) - Math.max(w.from, d.from) > 0.01) say(at + `window of ${w.room} overlaps door ${d.a}-${d.b}`);
      const r = byId.get(w.room);
      if (r) {
        const c = F.inset(r, house);
        const lo = w.vertical ? c.y : c.x;
        const hi = w.vertical ? c.y + c.h : c.x + c.w;
        if (w.from < lo - 1e-3 || w.to > hi + 1e-3) say(at + `window of ${w.room} runs past its wall`);
      }
    }
    for (const r of f.rooms) {
      if (["living", "dining", "kitchen", "master", "bed", "study", "lounge"].includes(r.type) && !f.windows.some((w) => w.room === r.id)) {
        // The dining part of an open hall may borrow light from the living room.
        if (r.type === "dining" || r.type === "lounge") continue;
        say(at + `room ${r.id} (${r.type}) has no window`);
      }
      if (r.type === "toilet" && !f.windows.some((w) => w.room === r.id)) say(at + `toilet ${r.id} has no ventilator`);
    }
    // Furniture.
    const need = { master: ["bed"], bed: ["bed"], kitchen: ["stove", "sink", "counter"], toilet: ["wc"], living: ["sofa"], stair: ["steps", "landing"], parking: ["car"] };
    for (const r of f.rooms) {
      const mine = f.fixtures.filter((x) => x.room === r.id);
      for (const t of need[r.type] ?? []) if (!mine.some((x) => x.type === t)) say(at + `${r.id} (${r.type}) has no ${t}`);
      const box = F.inset(r, house);
      // The car drives in through the mouth of its bay, so that opening is not a door it can block.
      const zones = f.doors.filter((d) => (d.a === r.id || d.b === r.id) && !(r.type === "parking" && d.a === "out")).map((d) => F.doorZone(d, r));
      for (const x of mine) {
        if (!inside(x, r.type === "stair" ? r : box, 2e-3)) say(at + `${x.type} sticks out of ${r.id}`);
        if (r.notch && hit(x, r.notch)) say(at + `${x.type} in ${r.id} stands in the pooja cell`);
        if (x.type === "bed" && x.faces === "N") say(at + `bed in ${r.id} has its head to the north`);
        if (["landing", "steps"].includes(x.type)) continue;
        for (const z of zones) if (hit(x, z) && !["counter", "stove", "sink"].includes(x.type)) say(at + `${x.type} in ${r.id} blocks a door`);
      }
      for (let i = 0; i < mine.length; i++) {
        for (let j = i + 1; j < mine.length; j++) {
          const [a, b] = [mine[i], mine[j]];
          const pair = [a.type, b.type].sort().join("+");
          if (["counter+sink", "counter+stove"].includes(pair)) continue;
          if (hit(a, b)) say(at + `${a.type} and ${b.type} overlap in ${r.id}`);
        }
      }
    }
    // Zones a consultant would not accept.
    for (const r of f.rooms) {
      const kind = G.KIND[r.type];
      if (!kind) continue;
      const fit = R.ROOM_RULE[kind].fit[r.zone];
      if (fit === "never") say(at + `${r.name} in ${r.zone}: never`);
    }
    for (const s of G.centreShares(f.rooms, house)) if (["toilet", "stair"].includes(s.type) && s.share > 0.002) say(at + `${s.name} reaches the centre`);
  }
  // Things on the ground.
  const ground = plan.site;
  for (const it of ground) {
    if (!inside(it, plot, 1e-3)) say(`${it.type} outside the plot`);
    if (!plan.stilt && it.type !== "gate" && hit(it, house, 0.01)) say(`${it.type} overlaps the house`);
  }
  for (let i = 0; i < ground.length; i++) {
    for (let j = i + 1; j < ground.length; j++) {
      const [a, b] = [ground[i], ground[j]];
      if (a.type === "gate" || b.type === "gate") continue;
      if (hit(a, b, 0.01)) say(`${a.type} and ${b.type} overlap on the plot`);
    }
  }
  const stair = ground.find((i) => i.type === "stair");
  const first = homes[0];
  const door = first && first.doors.find((d) => d.kind === "main");
  if (stair && door) {
    const span = door.vertical ? { x: door.at - 0.5, y: door.from, w: 1, h: door.to - door.from } : { x: door.from, y: door.at - 0.5, w: door.to - door.from, h: 1 };
    if (hit(span, stair, 0)) say("the outside staircase covers the main door");
    if (stair.zone === "NE") say("outside staircase in the north-east");
  }
  if (plan.gate && !plan.gate.uccha) say("gate outside the exalted half");
  for (const it of ground) {
    if (it.type === "sump" || it.type === "borewell") if (!["NE", "N", "E"].includes(it.zone)) say(`${it.type} in ${it.zone}`);
    if (it.type === "septic") if (["NE", "SW", "S", "SE", "C"].includes(it.zone)) say(`septic in ${it.zone}`);
    if ((it.type === "parking" || it.type === "bike") && it.zone === "NE") say(`${it.type} in NE`);
  }
  // Floors that differ: the bedrooms asked for, no toilet over a kitchen or pooja, one door line, one staircase.
  const own = plan.floors.filter((f) => f.kind === "home");
  if (plan.mode === "separate") {
    if (plan.floorBhk.length !== own.length) say(`floorBhk lists ${plan.floorBhk.length} homes, ${own.length} drawn`);
    own.forEach((f, i) => {
      const beds = f.rooms.filter((r) => r.type === "master" || r.type === "bed").length;
      if (beds !== plan.floorBhk[i]) say(`[${f.label}] ${beds} bedrooms drawn, ${plan.floorBhk[i]} listed`);
    });
    for (let i = 0; i + 1 < own.length; i++) {
      const [a, b] = [own[i], own[i + 1]];
      if (a.rooms === b.rooms) continue;
      for (const [wet, other] of [[a, b], [b, a]]) {
        for (const t of wet.rooms.filter((r) => r.type === "toilet")) {
          for (const k of other.rooms.filter((r) => r.type === "kitchen" || r.type === "pooja")) if (G.overlap(t, k) > 1) say(`[${wet.label}] toilet ${t.id} stands over or under ${k.id} of the ${other.label.toLowerCase()}`);
        }
      }
      if (!plan.bay && a.entry && b.entry && Math.abs(a.entry.from - b.entry.from) > 0.02) say(`[${b.label}] main door is not over the door of the floor below`);
      const [sa, sb] = [a, b].map((f) => f.rooms.find((r) => r.type === "stair"));
      if (sa && sb && (Math.abs(sa.x - sb.x) > 1e-3 || Math.abs(sa.y - sb.y) > 1e-3 || Math.abs(sa.w - sb.w) > 1e-3 || Math.abs(sa.h - sb.h) > 1e-3)) say(`[${b.label}] the staircase moves between floors`);
    }
  }
  // The car bay inside the ground floor.
  if (plan.bay) {
    const g = own[0];
    const bay = g && g.rooms.find((r) => r.type === "parking");
    const car = g && g.fixtures.find((x) => x.type === "car");
    if (!bay || !car) say("bay plan without a bay or a car");
    else {
      if (["NE", "C"].includes(bay.zone)) say(`car bay in ${bay.zone}`);
      if (plan.bay.width < 9 - 1e-6) say(`car bay only ${ft(plan.bay.width)} wide`);
      const c = G.centreRect(house);
      if (G.overlap(car, c) > 0.01) say("the car stands on the central ninth");
      if (!g.doors.some((d) => d.a === "out" && d.b === bay.id && d.kind === "opening")) say("car bay has no opening to the road");
      const up = g.doors.find((d) => (d.a === "stair" || d.b === "stair") && (d.a === bay.id || d.b === bay.id));
      if (!up) say("no way from the car bay to the staircase");
      else {
        const gap = up.vertical ? Math.min(Math.abs(car.x - up.at), Math.abs(car.x + car.w - up.at)) : Math.min(Math.abs(car.y - up.at), Math.abs(car.y + car.h - up.at));
        if (gap < 2.9) say(`only ${ft(gap)} behind the car to the staircase`);
      }
      if (car.h < 13.2 && car.w < 13.2) say(`the bay takes a car only ${ft(Math.max(car.w, car.h))} long`);
    }
    for (const f of own.slice(1)) {
      const d = f.doors.find((x) => x.kind === "main");
      if (!d || d.a === "out") say(`[${f.label}] upper home is not entered from the stair lobby`);
      if (!f.rooms.some((r) => r.type === "stair")) say(`[${f.label}] no staircase`);
    }
    const gates = ground.filter((i) => i.type === "gate");
    if (gates.length !== 2) say(`${gates.length} gates on a plan with the car inside`);
    else {
      const flat = plan.input.facing === "N" || plan.input.facing === "S";
      const span = (i) => (flat ? [i.x, i.x + i.w] : [i.y, i.y + i.h]);
      const [p1, p2] = gates.map(span);
      if (Math.min(p1[1], p2[1]) - Math.max(p1[0], p2[0]) > -0.7) say("the two gates touch or overlap");
      if (!plan.carGate) say("no car gate recorded");
    }
  }
  const terrace = plan.floors.find((f) => f.kind === "terrace");
  const tank = terrace && terrace.items.find((i) => i.type === "tank");
  if (!tank) say("no overhead tank");
  else if (!["SW", "W", "S"].includes(tank.zone)) say(`overhead tank in ${tank.zone}`);
  return bad;
}

function parse(list) {
  const [frontage, depth, facing = "N", bhk = 2, upper = 0, ...rest] = list;
  return {
    frontage: Number(frontage), depth: Number(depth), facing, bhk: Number(bhk), upper: Number(upper),
    mode: rest.includes("duplex") ? "duplex" : "separate", stilt: rest.includes("stilt"),
    parking: rest.includes("car") ? "car" : rest.includes("none") ? "none" : "bike",
    septic: !rest.includes("nosep"), borewell: !rest.includes("nobore"), terraceStair: rest.includes("stair"),
    // "inside": the car in a bay inside the ground floor; "bay=11": its clear width; "floors=1,2,2": bedrooms floor by floor.
    carInside: rest.includes("inside"),
    bayWidth: Number((rest.find((r) => String(r).startsWith("bay=")) || "bay=11").slice(4)),
    floorBhk: (rest.find((r) => String(r).startsWith("floors=")) || "").slice(7).split(",").filter(Boolean).map(Number),
    // "open=5,2.75,3,2": your own open spaces, north east south west.
    ...(rest.some((r) => String(r).startsWith("open="))
      ? { setbacks: Object.fromEntries(rest.find((r) => String(r).startsWith("open=")).slice(5).split(",").map((v, i) => [["N", "E", "S", "W"][i], Number(v)])) }
      : {}),
  };
}

function show(input) {
  const t0 = process.hrtime.bigint();
  const plan = V.makePlan(input);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  if (!plan.ok) return console.log("NO PLAN:", plan.reason, "\nnotes:", plan.notes);
  const h = plan.house;
  console.log(`plot ${plan.plot.w} x ${plan.plot.h} (EW x NS)  house ${ft(h.w)} x ${ft(h.h)} at (${h.x}, ${h.y})  open N ${plan.setbacks.N} E ${plan.setbacks.E} S ${plan.setbacks.S} W ${plan.setbacks.W}`);
  console.log(`floors=[${plan.floorBhk.join(",")}]${plan.bay ? `  bay ${ft(plan.bay.width)} x ${ft(plan.bay.depth)} clear (asked ${ft(plan.bay.asked)}), zone ${plan.bay.zone}` : ""}`);
  console.log(`${plan.bhk}BHK  ${plan.mode}  stilt=${plan.stilt}  parking=${plan.parking}  template="${plan.template}"  homes=${plan.homes}  setbacks=${plan.setbackMode}  relaxed=${plan.relaxed}  ${ms.toFixed(1)} ms`);
  for (const n of plan.notes) console.log("  NOTE:", n);
  const seen = new Set();
  for (const f of plan.floors) {
    console.log(`\n== ${f.label} (${f.kind})${seen.has(f.rooms) ? "  same as above" : ""}`);
    if (!seen.has(f.rooms)) {
      seen.add(f.rooms);
      for (const r of f.rooms) console.log(`  ${r.id.padEnd(8)} ${r.name.padEnd(24)} ${r.zone.padEnd(3)} x ${(r.x - h.x).toFixed(2).padStart(6)} y ${(r.y - h.y).toFixed(2).padStart(6)}  ${ft(r.w).padStart(7)} x ${ft(r.h).padEnd(7)} clear ${ft(r.clearW)} x ${ft(r.clearH)} = ${Math.round(F.clearArea(r))} sq ft`);
      for (const d of f.doors) console.log(`  door ${d.kind.padEnd(7)} ${d.a}-${d.b}  ${d.vertical ? "x" : "y"}=${(d.at - (d.vertical ? h.x : h.y)).toFixed(2)}  ${(d.from - (d.vertical ? h.y : h.x)).toFixed(2)}..${(d.to - (d.vertical ? h.y : h.x)).toFixed(2)}`);
      console.log(`  windows: ${f.windows.map((w) => `${w.room}:${w.side}${w.ventilator ? "v" : ""}`).join(" ")}`);
      console.log(`  fixtures: ${f.fixtures.map((x) => `${x.room}:${x.type}${x.faces ? "/" + x.faces : ""}${x.climbs ? "^" + x.climbs : ""}`).join(" ")}`);
      if (f.entry) console.log(`  entry ${f.entry.side} ${f.entry.from.toFixed(2)}..${f.entry.to.toFixed(2)} of ${f.entry.wallLength}  padas ${f.entry.padas.map((p) => `${p.n}:${Math.round(p.share * 100)}%`).join(" ")} uccha=${f.entry.uccha}`);
    }
    for (const i of f.items) if (i.type !== "column") console.log(`  item ${i.type.padEnd(9)} ${i.zone.padEnd(3)} (${i.x}, ${i.y}) ${i.w} x ${i.h} ${i.note ?? ""}`);
    const cols = f.items.filter((i) => i.type === "column").length;
    if (cols) console.log(`  ${cols} columns`);
  }
  console.log("\n== site");
  for (const i of plan.site) console.log(`  ${i.type.padEnd(9)} ${i.zone.padEnd(3)} (${i.x}, ${i.y}) ${i.w} x ${i.h} ${i.litres ? i.litres + " L " : ""}${i.note ?? ""}`);
  if (plan.gate) console.log(`  gate ${plan.gate.from}..${plan.gate.to} of ${plan.gate.wallLength} padas ${plan.gate.padas.map((p) => `${p.n}:${Math.round(p.share * 100)}%`).join(" ")} uccha=${plan.gate.uccha}`);
  console.log("\n== checks");
  for (const c of plan.checks) if (c.level !== "ok" || args.includes("--all")) console.log(`  [${c.level.padEnd(4)}] ${c.group}: ${c.title}${args.includes("--detail") ? "\n         " + c.detail : ""}`);
  const count = (l) => plan.checks.filter((c) => c.level === l).length;
  console.log(`  ok ${count("ok")}  info ${count("info")}  warn ${count("warn")}  bad ${count("bad")}`);
  const problems = audit(plan);
  console.log(problems.length ? "\nAUDIT:\n  " + problems.join("\n  ") : "\naudit clean");
}

function rules() {
  const eq = (name, got, want) => console.log(`${JSON.stringify(got) === JSON.stringify(want) ? "ok  " : "FAIL"} ${name}: ${JSON.stringify(got)}${JSON.stringify(got) === JSON.stringify(want) ? "" : " (want " + JSON.stringify(want) + ")"}`);
  const a = R.areaAyadiOf(375);
  eq("areaAyadiOf(375)", [a.dhana, a.rina, a.aya, a.nakshatra, a.vara, a.amsha], [12, 5, 7, 3, 1, 9]);
  eq("areaYoni(33, 27, gaja)", R.areaYoni(33, 27, R.GAJA_IN).name.split(" ")[0], "Simha");
  eq("areaAyadi(14, 11, 12).yoni", R.areaAyadi(14, 11, 12).yoni.name.split(" ")[0], "Dhuma");
  // Checked against the old texts (docs/vastu-facts.md, section 14).
  {
    // The worked example printed with the verse of Vishvakarma (Vachaspatyam, under "griha"): an area of 203 square hastas.
    const v = R.areaAyadiOf(203);
    const m = R.areaAyadiMoreOf(203);
    eq("Vishvakarma verse, printed example on 203", [v.aya, v.vara, v.amsha, v.dhana, v.rina, v.nakshatra, m.tithi, m.yoga, m.ayus], [3, 7, 3, 4, 1, 4, 4, 2, 64]);
    eq("printed example: vara 7 is Saturday", R.WEEKDAYS[v.vara - 1], "Saturday");
    // Manasara 9.63-93: aya and star from the length, vyaya and yoni from the breadth, vara and tithi from the perimeter.
    eq("six formulas: what each sum uses", R.AYADI.map((f) => f.of), ["length", "breadth", "length", "breadth", "perimeter", "perimeter"]);
    const six = R.ayadi(30, 22.5);
    eq("ayadi(30, 22.5) in hastas", [six.hastas.length, six.hastas.breadth, six.hastas.perimeter], [20, 15, 70]);
    eq("ayadi(30, 22.5) six sums", [six.aya, six.vyaya, six.nakshatra, six.yoni.n, six.vara, six.tithi], [4, 5, 25, 5, 7, 30]);
    // The plan maker's door positions against the five old door lists.
    eq(
      "door choice: old texts that count each position good",
      ["N", "E", "S", "W"].map((s) => R.DOOR_CHOICE[s].both.map((n) => R.DOOR_TEXTS.filter((t) => t.good[s].includes(n)).length)),
      [[3], [3, 5], [4], [3]],
    );
    eq("every room and site rule carries its old-text note", [...R.ROOM_RULES, ...R.SITE_RULES].filter((r) => !r.old || r.old.length < 20).map((r) => r.kind), []);
  }
  eq("stairSteps(10.5).risers", R.stairSteps(10.5).risers, 21);
  eq("stairSteps(10.5).riserIn", R.stairSteps(10.5).riserIn, 6);
  eq("stairSteps(9.5).risers", R.stairSteps(9.5).risers, 19);
  eq("stairSteps(11.5)", [R.stairSteps(11.5).risers, R.stairSteps(11.5).strict], [23, true]);
  eq("stairSteps(10).risers", R.stairSteps(10).risers, 21);
  eq("stairSteps(11).risers", R.stairSteps(11).risers, 23);
  eq("stairSteps(9).risers", R.stairSteps(9).risers, 17);
  eq("padaAt N 0.53", R.padaAt("N", 0.53), 5);
  eq("padaAt E 0.35", R.padaAt("E", 0.35), 3);
  eq("padaAt S 0.59", R.padaAt("S", 0.59), 4);
  eq("padaAt W 0.47", R.padaAt("W", 0.47), 5);
  eq("isUccha N .53 / E .35 / S .59 / W .47", [R.isUccha("N", 0.53), R.isUccha("E", 0.35), R.isUccha("S", 0.59), R.isUccha("W", 0.47)], [true, true, true, true]);
  eq("doorSpan N 23 3.5", R.doorSpan("N", 23, 3.5).map((v) => +v.toFixed(2)), [10.5, 14]);
  eq("doorCentreRange S 20.75 3.5 (narrowest south wall)", R.doorCentreRange("S", 20.75, 3.5)?.map((v) => +v.toFixed(2)), [12.13, 12.87]);
  eq("doorCentreRange N 12 3.5 (too short)", R.doorCentreRange("N", 12, 3.5), null);
  eq("doorSpan with a wall that starts too late", R.doorSpan("N", 23, 3.5, 12, 23), null);
  // The front wall: the door beside an outside staircase (quoted in the plans-by-facing lesson).
  const sides = ["N", "E", "S", "W"];
  eq("shortestFront, door alone", sides.map((s) => FR.shortestFront(s, false)), [15.25, 14, 14.75, 15.25]);
  eq("shortestFront, door and staircase", sides.map((s) => FR.shortestFront(s, true)), [25.5, 21.25, 22.75, 25.5]);
  eq("shortestFront, staircase slid 3'3\"", sides.map((s) => FR.shortestFront(s, true, 3.25)), [20.25, 17, 17.5, 20.25]);
  eq("doorBesideStair on a 23 ft wall", sides.map((s) => Boolean(FR.doorBesideStair(s, 23, true))), [false, true, true, false]);

  // The old text's own share of the 81 squares (Brihat Samhita 53.46-50).
  {
    const idx = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const cells = idx.flatMap((r) => idx.map((c) => ({ r, c, t: R.mandalaTextCell(r, c) })));
    const held = new Map();
    for (const { t } of cells) {
      const key = `${t.pada ? "edge" : "inner"}:${t.name}`;
      held.set(key, { n: (held.get(key)?.n ?? 0) + 1, t });
    }
    eq("old text: 45 deities share 81 squares", [held.size, cells.length], [45, 81]);
    eq("old text: every deity holds the number of squares it is given", [...held.values()].filter((h) => h.n !== h.t.squares).map((h) => h.t.name), []);
    const byHold = (hold) => [...held.values()].filter((h) => h.t.hold === hold).length;
    eq("old text: one Brahma, four of three squares, twenty of two, twenty of one", ["brahma", "three", "two", "one"].map(byHold), [1, 4, 20, 20]);
    // The translation numbers the squares 1 to 81: down the east column from the north-east corner, then column by column westwards.
    const at = (sq) => R.mandalaTextCell((sq - 1) % 9, 8 - Math.floor((sq - 1) / 9)).name;
    eq(
      "old text: the square numbers the translation gives",
      [23, 25, 43, 61, 59, 57, 39, 21, 11, 17, 71, 65, 41, 1, 9, 81, 73].map(at),
      ["Aryaman", "Savita", "Vivasvan", "Indra", "Mitra", "Rajayakshma", "Prithvidhara", "Apavatsa", "Apa", "Savitra", "Jaya", "Rudra", "Brahma", "Shikhi", "Anila", "Pitri", "Roga"],
    );
    eq("old text: the five one-square deities of the north-east corner", [1, 2, 10, 11, 21].map(at), ["Shikhi", "Parjanya", "Diti", "Apa", "Apavatsa"]);
    eq("north 1 follows the Sanskrit", [R.PADAS.N[0].result, R.PADAS.N[0].bs, Boolean(R.PADAS.N[0].note)], ["Death or imprisonment", "bad", true]);
  }
}

function sweep() {
  const variants = [
    ["G", { upper: 0 }],
    ["G+stair", { upper: 0, terraceStair: true }],
    ["G+1", { upper: 1 }],
    ["G+2", { upper: 2 }],
    ["duplex", { upper: 1, mode: "duplex" }],
    ["stilt+1", { upper: 1, stilt: true }],
    ["stilt+2", { upper: 2, stilt: true }],
    ["stilt+dup", { upper: 2, stilt: true, mode: "duplex" }],
  ];
  const problems = new Map();
  const checkTitles = new Map();
  let n = 0, fails = 0, worst = 0, total = 0;
  const rows = [];
  for (const p of V.PLOT_PRESETS) {
    for (const facing of ["N", "E", "S", "W"]) {
      for (const [name, extra] of variants) {
        const cells = [];
        for (const parking of ["bike", "car"]) {
          for (const bhk of [1, 2, 3]) {
            const input = { ...V.DEFAULT_INPUT, frontage: p.frontage, depth: p.depth, facing, bhk, parking, ...extra };
            const t0 = process.hrtime.bigint();
            let plan;
            try { plan = V.makePlan(input); } catch (e) {
              const key = "THROWS: " + String(e.message).slice(0, 90);
              problems.set(key, [...(problems.get(key) ?? []), `${p.label} ${facing} ${bhk} ${name} ${parking}`]);
              cells.push("ERR");
              continue;
            }
            const ms = Number(process.hrtime.bigint() - t0) / 1e6;
            worst = Math.max(worst, ms); total += ms; n++;
            if (!plan.ok) { fails++; cells.push("--"); continue; }
            const id = `${p.label} ${facing} ${bhk}BHK ${name} ${parking}`;
            for (const m of audit(plan)) {
              const key = m.replace(/[0-9.]+/g, "#");
              problems.set(key, [...(problems.get(key) ?? []), id + " :: " + m]);
            }
            for (const c of plan.checks) {
              if (c.level !== "warn" && c.level !== "bad") continue;
              const key = `[${c.level}] ${c.group}: ${c.title.replace(/[0-9.'"]+/g, "#")}`;
              checkTitles.set(key, [...(checkTitles.get(key) ?? []), id]);
            }
            const toilets = plan.floors.find((f) => f.kind === "home" || f.kind === "duplex-ground").rooms.filter((r) => r.type === "toilet").length;
            const want = { bhk, mode: extra.mode ?? "separate", stilt: Boolean(extra.stilt), upper: extra.upper };
            let code = `${plan.bhk}b${toilets}t`;
            if (plan.bhk !== bhk) code += "!";
            if (plan.mode !== want.mode) code += "m";
            if (plan.stilt !== want.stilt || plan.homes !== (want.mode === "duplex" ? 1 : want.upper + (want.stilt ? 0 : 1))) code += "F";
            if (plan.parking !== parking) code += "p";
            if (plan.relaxed) code += "r";
            if (plan.setbackMode === "legal") code += "L";
            if (plan.setbackMode === "north") code += "N";
            if (plan.setbackMode === "east") code += "E";
            if (plan.poojaShelf) code += "s";
            cells.push(code);
          }
        }
        rows.push(`${p.label.padEnd(8)} ${facing} ${name.padEnd(10)} bike: ${cells.slice(0, 3).map((c) => c.padEnd(9)).join("")} car: ${cells.slice(3).map((c) => c.padEnd(9)).join("")}`);
      }
    }
  }
  console.log("code: <bedrooms>b<toilets>t  ! fewer bedrooms than asked  m mode changed  F floors changed  p parking changed  r centre rule relaxed  L legal open spaces  N only the north kept more open  E only the east kept more open  s pooja shelf  -- no plan\n");
  console.log(rows.join("\n"));
  console.log(`\n${n} plans, ${fails} with no plan, average ${(total / n).toFixed(1)} ms, slowest ${worst.toFixed(1)} ms`);
  console.log(`\n=== invariant problems: ${problems.size} kinds`);
  for (const [k, v] of [...problems.entries()].sort((a, b) => b[1].length - a[1].length)) console.log(`${String(v.length).padStart(5)}  ${k}\n         e.g. ${v[0]}`);
  console.log(`\n=== warn/bad checks: ${checkTitles.size} kinds`);
  for (const [k, v] of [...checkTitles.entries()].sort((a, b) => b[1].length - a[1].length)) console.log(`${String(v.length).padStart(5)}  ${k}\n         e.g. ${v[0]}`);
  process.exitCode = problems.size ? 1 : 0;
}

/** The plans with a different home on each floor, and with the car in a bay inside the ground floor. */
function floorsSweep() {
  const mixes = [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 2, 2], [2, 1, 2], [2, 3, 3], [3, 2, 1], [1, 1, 2, 2]];
  const cases = [];
  for (const list of mixes) for (const parking of ["bike", "car"]) cases.push([`mix ${list.join("")} ${parking}`, { bhk: list[0], upper: list.length - 1, floorBhk: list, parking }]);
  for (const list of [[1], [1, 1], [1, 2], [2, 2], [1, 2, 2], [2, 3, 3], [1, 2, 2, 2]]) for (const bayWidth of [9, 11, 13]) cases.push([`bay ${list.join("")} w${bayWidth}`, { bhk: 2, upper: list.length - 1, floorBhk: list, parking: "car", carInside: true, bayWidth }]);
  const problems = new Map();
  const checkTitles = new Map();
  const tally = new Map();
  let n = 0, fails = 0, worst = 0, total = 0;
  for (const p of V.PLOT_PRESETS) {
    for (const facing of ["N", "E", "S", "W"]) {
      for (const [name, extra] of cases) {
        const input = { ...V.DEFAULT_INPUT, frontage: p.frontage, depth: p.depth, facing, ...extra };
        const id = `${p.label} ${facing} ${name}`;
        const t0 = process.hrtime.bigint();
        let plan;
        try { plan = V.makePlan(input); } catch (e) {
          const key = "THROWS: " + String(e.message).slice(0, 90);
          problems.set(key, [...(problems.get(key) ?? []), id]);
          continue;
        }
        const ms = Number(process.hrtime.bigint() - t0) / 1e6;
        worst = Math.max(worst, ms); total += ms; n++;
        const kind = name.split(" ")[0];
        const bump = (k) => tally.set(`${kind} ${facing}: ${k}`, (tally.get(`${kind} ${facing}: ${k}`) ?? 0) + 1);
        if (!plan.ok) { fails++; bump("no plan"); continue; }
        if (kind === "bay") bump(plan.bay ? (plan.bay.width >= extra.bayWidth - 0.01 ? "bay at the width asked" : "bay, narrower than asked") : "car outside or bikes");
        else bump(plan.floorBhk.join() === extra.floorBhk.join() ? "as asked" : plan.floorBhk.length === extra.floorBhk.length ? "fewer bedrooms on some floor" : "fewer floors");
        for (const m of audit(plan)) {
          const key = m.replace(/[0-9.]+/g, "#");
          problems.set(key, [...(problems.get(key) ?? []), id + " :: " + m]);
        }
        for (const c of plan.checks) {
          if (c.level !== "warn" && c.level !== "bad") continue;
          const key = `[${c.level}] ${c.group}: ${c.title.replace(/[0-9.'"]+/g, "#")}`;
          checkTitles.set(key, [...(checkTitles.get(key) ?? []), id]);
        }
      }
    }
  }
  console.log(`${n} plans, ${fails} with no plan, average ${(total / n).toFixed(1)} ms, slowest ${worst.toFixed(1)} ms\n`);
  for (const [k, v] of [...tally.entries()].sort()) console.log(`${String(v).padStart(5)}  ${k}`);
  console.log(`\n=== invariant problems: ${problems.size} kinds`);
  for (const [k, v] of [...problems.entries()].sort((a, b) => b[1].length - a[1].length)) console.log(`${String(v.length).padStart(5)}  ${k}\n         e.g. ${v[0]}`);
  console.log(`\n=== warn/bad checks: ${checkTitles.size} kinds`);
  for (const [k, v] of [...checkTitles.entries()].sort((a, b) => b[1].length - a[1].length)) console.log(`${String(v.length).padStart(5)}  ${k}\n         e.g. ${v[0]}`);
  process.exitCode = problems.size ? 1 : 0;
}

if (args[0] === "show") show(parse(args.slice(1).filter((a) => !a.startsWith("--"))));
else if (args[0] === "rules") rules();
else if (args[0] === "floors") floorsSweep();
else sweep();
