/* eslint-disable @typescript-eslint/no-require-imports */
// Checks for the house-construction track: the calculators in src/lib/build/rules.ts against hand-worked values,
// and the sample house in src/lib/build/sample.ts against the plan maker's own output.
//   node scripts/check-build.cjs          run every check
//   node scripts/check-build.cjs dump     also print the plan maker's sample plan (rooms, doors, stair parts)
const Module = require("module");
const path = require("path");
const fs = require("fs");
const ts = require("typescript");

const root = path.join(__dirname, "..");
const compile = (module, filename) => {
  const src = fs.readFileSync(filename, "utf8");
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    fileName: filename,
  });
  module._compile(out.outputText, filename);
};
Module._extensions[".ts"] = compile;
Module._extensions[".tsx"] = compile;
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith("@/")) request = path.join(root, "src", request.slice(2));
  return resolve.call(this, request, ...rest);
};

const R = require("../src/lib/build/rules.ts");
const S = require("../src/lib/build/sample.ts");
const { makePlan } = require("../src/lib/vastu/build.ts");

let pass = 0;
let fail = 0;
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
function ok(name, cond, got) {
  if (cond) pass++;
  else {
    fail++;
    console.log(`FAIL  ${name}${got !== undefined ? `  got ${JSON.stringify(got)}` : ""}`);
  }
}

/* ---------------------------------------------------------------- calculators, against values worked by hand */

// Bar weight d²/162: 12 mm → 144/162 = 0.889 kg/m; 8 mm → 0.395; 16 mm → 1.580
ok("barWeight 12", near(R.barWeight(12), 0.8889, 1e-3), R.barWeight(12));
ok("barWeight 8", near(R.barWeight(8), 0.3951, 1e-3), R.barWeight(8));
ok("barWeight 16", near(R.barWeight(16), 1.5802, 1e-3), R.barWeight(16));
ok("barTolerance", R.barTolerance(8) === 7 && R.barTolerance(10) === 7 && R.barTolerance(12) === 5 && R.barTolerance(16) === 5 && R.barTolerance(20) === 3);

// Development length, ribbed bar in tension: 0.87 fy / (4 × 1.6 × τ). Fe 500, M20: 435 / 7.68 = 56.6. M25: 435 / 8.96 = 48.5
ok("Ld Fe500 M20", near(R.devLengthFactor(500, "M20"), 56.64, 0.01), R.devLengthFactor(500, "M20"));
ok("Ld Fe500 M25", near(R.devLengthFactor(500, "M25"), 48.55, 0.01), R.devLengthFactor(500, "M25"));
ok("Ld Fe415 M20", near(R.devLengthFactor(415, "M20"), 47.01, 0.01), R.devLengthFactor(415, "M20"));
ok("Ld Fe550 M20", near(R.devLengthFactor(550, "M20"), 62.3, 0.01), R.devLengthFactor(550, "M20"));
// Lap of a 12 mm Fe 500 bar in M20: 56.64 × 12 = 679.7 → 680 mm. In M25: 582.6 → 583 mm. Never under 30 d.
ok("lap 12 M20", R.lapLengthMm(12, 500, "M20") === 680, R.lapLengthMm(12, 500, "M20"));
ok("lap 12 M25", R.lapLengthMm(12, 500, "M25") === 583, R.lapLengthMm(12, 500, "M25"));
ok("lap floor 30d", R.lapLengthMm(10, 250, "M40") === 300, R.lapLengthMm(10, 250, "M40"));

// Concrete 1 : 1.5 : 3, 1 m³: dry 1.54 m³; cement 1.54/5.5 = 0.28 m³ × 1440 = 403.2 kg = 8.06 bags; sand 0.42; stone 0.84
const mix = R.concreteMaterials(1);
ok("M20 cement bags", near(mix.cementBags, 8.064, 0.001), mix.cementBags);
ok("M20 sand", near(mix.sandM3, 0.42, 0.001), mix.sandM3);
ok("M20 stone", near(mix.stoneM3, 0.84, 0.001), mix.stoneM3);
ok("M20 water cap", near(mix.waterMaxL, 241.92, 0.01), mix.waterMaxL);
// 1 : 2 : 4 (M15): 1.54/7 × 1440 / 50 = 6.336 bags
ok("M15 cement bags", near(R.concreteMaterials(1, 2, 4, 32).cementBags, 6.336, 0.001));

// Samples (IS 456 cl. 15.2.2)
ok("cube samples", [0, 1, 5, 6, 15, 16, 20, 30, 31, 50, 51, 100, 101].map(R.cubeSamples).join() === "0,1,1,2,2,3,3,3,4,4,5,5,6", [0, 1, 5, 6, 15, 16, 20, 30, 31, 50, 51, 100, 101].map(R.cubeSamples));

// Curing days
ok("curing", R.curingDays("OPC") === 7 && R.curingDays("OPC", true) === 10 && R.curingDays("PPC") === 10 && R.curingDays("PSC", true) === 10);

// Geometry
ok("diagonal 3-4-5", near(R.diagonal(3, 4), 5));
ok("squareError", near(R.squareError(6, 8, 10), 0) && R.squareError(6, 8, 10.1) > 0);
// Berm: a third of the depth. 5 ft pit → 1 ft 8 in
ok("berm", near(R.bermWidth(5), 5 / 3));
// Fall: 10 m at 1 in 100 = 100 mm; 36 ft at 1 in 57 = 36 × 304.8 / 57 = 192.5 mm
ok("fall 10 m", near(R.fallMm(10, 100), 100));
ok("fall 36 ft", near(R.fallMm(R.ftToM(36), 57), 192.5, 0.1), R.fallMm(R.ftToM(36), 57));
// Water: 8 people × 135 = 1080 L; 3 m head = 0.294 bar
ok("daily water", R.dailyWater(8) === 1080);
ok("head", near(R.headBar(3), 0.2941, 1e-3));
ok("tank weight", R.tankWeightKg(1000, 20) === 1020);

// Bricks: 230 × 75 brick with 10 mm joints: 1e6 / (240 × 85) = 49.02 per m² per layer = 4.554 per sq ft; 9 in wall 9.108
const b1 = R.brickCount(100, 1);
const b2 = R.brickCount(100, 2);
// The traditional 230 x 110 x 70 mm brick of IS 1077 with 10 mm joints: 1e6 / (240 x 80) = 52.08 a square metre for each leaf
ok("bricks half wall", near(b1.perSqFt, 4.8387, 0.002), b1.perSqFt);
ok("bricks 9 in wall", near(b2.perSqFt, 9.6774, 0.004) && near(b2.withWaste, b2.bricks * 1.05), b2.perSqFt);

// Plaster: 100 sq ft at 12 mm, 1 : 4. Wet 9.2903 m² × 0.012 = 0.11148 m³; dry × 1.33 = 0.14827; cement 0.029654 m³ × 1440 / 50 = 0.854 bags; sand 0.11862 m³
const pl = R.plasterMaterials(100, 12, 4);
ok("plaster cement", near(pl.cementBags, 0.854, 0.002), pl.cementBags);
ok("plaster sand", near(pl.sandM3, 0.1186, 0.0005), pl.sandM3);

// Tiles: 100 sq ft of 600 × 600 mm tiles (3.875 sq ft each) = 25.8 → with 8% waste 27.87 → 28
ok("tiles", R.tileCount(100, 600, 600) === 28, R.tileCount(100, 600, 600));

// Old-text measures on the sample house: wall = breadth / 16 = 23 ft × 12 / 16 = 17.25 in; storey = 23/16 + 6 ft = 7.4375 ft;
// door post for a 7 ft door = 7 × 12 / 18 hastas = 4.667 angulas × 0.75 in = 3.5 in
ok("old wall", near(R.oldWallThicknessIn(23), 17.25));
ok("old storey", near(R.oldStoreyHeightFt(23), 7.4375));
ok("old door post", near(R.oldDoorPostIn(7), 3.5));

// Stair steps for the sample: 10 ft 6 in at 6 in = 21 risers
const st = R.stairSteps(10.5);
ok("stair 21", st.risers === 21 && near(st.riserIn, 6), st);

// Tables that lessons rely on
ok("15 lessons", R.LESSONS.length === 15 && new Set(R.LESSONS).size === 15);
ok("every lesson has Vastu rules and a title", R.LESSONS.every((l) => R.VASTU_AT_STAGE[l].length >= 2 && R.LESSON_TITLE[l]));
ok("every stage names a real lesson", R.STAGES.every((s) => R.LESSONS.includes(s.lesson)));
ok("five rites", R.RITES.length === 5 && R.RITES.every((r) => R.LESSONS.includes(r.lesson)));
ok("exposure table", R.EXPOSURE.map((e) => e.coverMm).join() === "20,30,45,50,75" && R.EXPOSURE.map((e) => e.minGrade).join() === "M20,M25,M30,M35,M40");
ok("nominal mix M20", R.NOMINAL_MIX.find((m) => m.grade === "M20").aggregateKg === 250 && R.NOMINAL_MIX.find((m) => m.grade === "M20").waterL === 30);
ok("strip times", R.STRIP_TIMES.map((s) => s.days).join() === "1,3,7,7,14,14,21");
ok("cost shares sum to about 100", (() => { const lo = R.COST_SHARE.reduce((s, c) => s + c.low, 0); const hi = R.COST_SHARE.reduce((s, c) => s + c.high, 0); return lo <= 100 && hi >= 100; })());
const [w0, w1] = R.stageWeeks();
// 4+1+2+3+2+5+5+5+2+3+10+1 = 43 and 8+1+3+4+3+6+6+7+3+4+14+2 = 61
ok("stage weeks", w0 === 43 && w1 === 61, [w0, w1]);
ok("source marks are known", Object.values(R.VASTU_AT_STAGE).flat().every((r) => R.VSRC_LABEL[r.src] && r.cite.length > 3));

/* ---------------------------------------------------------------- the sample house against the plan maker */

const plan = makePlan(S.SAMPLE_INPUT);
ok("plan ok", plan.ok === true, plan.reason);
ok("house rect", near(plan.house.x, S.HOUSE.x) && near(plan.house.y, S.HOUSE.y) && near(plan.house.w, S.HOUSE.w) && near(plan.house.h, S.HOUSE.d), plan.house);
ok("open spaces", ["N", "E", "S", "W"].every((k) => near(plan.setbacks[k], S.OPEN_SPACE[k])), plan.setbacks);
const g = plan.floors[0];
const byId = Object.fromEntries(g.rooms.map((r) => [r.id, r]));
for (const r of S.ROOMS) {
  const p = byId[r.id];
  // The plan maker gives rooms in plot coordinates; the sample file keeps them in house coordinates.
  ok(`room ${r.id}`, !!p && near(p.x - plan.house.x, r.x, 0.006) && near(p.y - plan.house.y, r.y, 0.006) && near(p.w, r.w, 0.006) && near(p.h, r.d, 0.006) && p.zone === r.zone && p.name === r.name, p && { x: p.x, y: p.y, w: p.w, h: p.h, zone: p.zone, name: p.name });
}
ok("room count", g.rooms.length === S.ROOMS.length, g.rooms.map((r) => r.id));
for (const r of S.ROOMS) {
  const p = byId[r.id];
  const c = S.clearSize(r);
  const notch = p && p.notch ? p.notch.w * p.notch.h : 0;
  ok(`clear size ${r.id}`, !!p && near(c.w, p.clearW, 0.006) && near(c.d, p.clearH, 0.006) && near(c.sqFt, p.clearW * p.clearH - notch, 0.5), p && [c.w, c.d, c.sqFt, p.clearW, p.clearH, notch]);
}
// Open hall: the rooms marked open share one group in the plan
const openIds = S.ROOMS.filter((r) => r.open).map((r) => r.id).sort();
const groups = {};
for (const r of g.rooms) if (r.group) (groups[r.group] ||= []).push(r.id);
ok("open hall", Object.values(groups).some((ids) => ids.slice().sort().join() === openIds.join()), groups);
for (const d of S.DOORS) {
  const [oa, ob] = d.vertical ? [plan.house.x, plan.house.y] : [plan.house.y, plan.house.x];
  const p = g.doors.find((q) => q.vertical === d.vertical && near(q.at - oa, d.at, 0.006) && near(q.from - ob, d.from, 0.006) && near(q.to - ob, d.to, 0.006) && q.kind === d.kind);
  ok(`door ${d.id}`, !!p);
}
ok("door count", g.doors.length === S.DOORS.length, g.doors.length);
ok("door tally", g.doors.filter((d) => d.kind === "door").length === S.DOOR_COUNT.inner && g.doors.filter((d) => d.kind === "opening").length === S.DOOR_COUNT.openings);
ok("window tally", g.windows.filter((w) => !w.ventilator).length === S.WINDOW_COUNT.windows && g.windows.filter((w) => w.ventilator).length === S.WINDOW_COUNT.ventilators, [g.windows.filter((w) => !w.ventilator).length, g.windows.filter((w) => w.ventilator).length]);
ok("main door", !!g.entry && near(g.entry.from, S.MAIN_DOOR.from, 0.006) && near(g.entry.to, S.MAIN_DOOR.to, 0.006) && g.entry.uccha === true, g.entry);
for (const t of S.SITE) {
  const p = plan.site.find((q) => q.type === t.key);
  ok(`site ${t.key}`, !!p && near(p.x, t.x, 0.006) && near(p.y, t.y, 0.006) && near(p.w, t.w, 0.006) && near(p.h, t.d, 0.006) && p.zone === t.zone, p && { x: p.x, y: p.y, w: p.w, h: p.h, zone: p.zone });
}
const roof = plan.floors[plan.floors.length - 1];
const tank = roof.items.find((q) => q.type === "tank");
ok("tank", !!tank && near(tank.x, S.TANK.x, 0.006) && near(tank.y, S.TANK.y, 0.006) && near(tank.w, S.TANK.w, 0.006) && near(tank.h, S.TANK.d, 0.006) && tank.zone === S.TANK.zone && tank.litres === S.TANK.litres, tank);
// Furniture used in the beam figure, and the outside staircase
for (const f of S.FURNITURE) {
  const p = g.fixtures.find((q) => q.room === f.room && q.type === f.type);
  ok(`furniture ${f.room}:${f.type}`, !!p && near(p.x - plan.house.x, f.x, 0.01) && near(p.y - plan.house.y, f.y, 0.01) && near(p.w, f.w, 0.01) && near(p.h, f.d, 0.01), p && { x: p.x - plan.house.x, y: p.y - plan.house.y, w: p.w, h: p.h });
}
const stairItem = plan.site.find((q) => q.type === "stair");
ok("stair parts", !!stairItem && stairItem.parts.length === S.STAIR_PARTS.length && S.STAIR_PARTS.every((sp) => stairItem.parts.some((q) => q.kind === sp.kind && (q.order || 0) === (sp.order || 0) && near(q.x, sp.x, 0.006) && near(q.y, sp.y, 0.006) && near(q.w, sp.w, 0.006) && near(q.h, sp.d, 0.006) && (q.climbs || "") === (sp.climbs || ""))), stairItem && stairItem.parts);
// No bed, sofa, table or stove of the sample stands under a beam (beams are 9 in wide)
const under = (f) => S.BEAMS.some((b) => (b.x1 === b.x2 ? b.x1 + 0.375 > f.x && b.x1 - 0.375 < f.x + f.w && Math.max(b.y1, b.y2) > f.y && Math.min(b.y1, b.y2) < f.y + f.d : b.y1 + 0.375 > f.y && b.y1 - 0.375 < f.y + f.d && Math.max(b.x1, b.x2) > f.x && Math.min(b.x1, b.x2) < f.x + f.w));
ok("nothing under a beam", S.FURNITURE.every((f) => !under(f)), S.FURNITURE.filter(under).map((f) => `${f.room}:${f.type}`));
const sump = plan.site.find((q) => q.type === "sump");
ok("sump litres", !!sump && sump.litres === S.SUMP_LITRES, sump && sump.litres);
ok("no hard rule broken", plan.checks.every((c) => c.level !== "bad"), plan.checks.filter((c) => c.level === "bad").map((c) => c.title));

/* ---------------------------------------------------------------- the illustrative structure */

const headRoom = roof.items.find((i) => i.type === "headroom");
ok("the staircase reaches the terrace: the plan maker puts a stair-head room over it", !!headRoom && near(headRoom.x, S.STAIR_HEAD.x, 0.006) && near(headRoom.y, S.STAIR_HEAD.y, 0.006) && near(headRoom.w, S.STAIR_HEAD.w, 0.006) && near(headRoom.h, S.STAIR_HEAD.d, 0.006) && headRoom.zone === S.STAIR_HEAD.zone, headRoom && JSON.stringify(headRoom));
ok("two equal runs of stairs: ground to first floor, first floor to roof", S.STAIR_RUNS === 2 && near(S.LEVELS.roof - S.LEVELS.firstFloor, S.FLOOR_TO_FLOOR) && near(S.LEVELS.firstFloor - S.LEVELS.floor, S.FLOOR_TO_FLOOR) && S.STAIR.risers * S.STAIR.riserIn === S.FLOOR_TO_FLOOR * 12);
ok("the rule the yard figure looks up by its words exists", R.STEEL_RULES.filter((r) => /4\.13\.2/.test(r.cite || "")).length === 1 && /150 mm above the ground/.test(R.STEEL_RULES.find((r) => /4\.13\.2/.test(r.cite || "")).rule));
ok("the footing list still has the rows the lessons pick by position", /^A bed of lean concrete/.test(R.FOOTING_RULES[0].rule) && /at least 50 mm/.test(R.FOOTING_RULES[2].rule) && /starter bars/.test(R.FOOTING_RULES[5].rule) && /filled back in layers/.test(R.FOOTING_RULES[R.FOOTING_RULES.length - 1].rule));
// Rows and words that lessons pick out of the tables
// Plumbing and electrical rules are picked by group, and a few by their first words
const groupsOf = (rows) => rows.reduce((m, r) => ({ ...m, [r.group]: (m[r.group] || 0) + 1 }), {});
const sameCounts = (a, b) => Object.keys(b).every((k) => a[k] === b[k]) && Object.keys(a).length === Object.keys(b).length;
const has = (rows, start) => rows.filter((r) => r.rule.startsWith(start)).length === 1;
ok("plumbing rules by group", sameCounts(groupsOf(R.PLUMBING_RULES), { inside: 5, drain: 5, rain: 2, supply: 4, "supply-test": 2, "drain-test": 3, toilet: 2 }), JSON.stringify(groupsOf(R.PLUMBING_RULES)));
ok("electrical rules by group", sameCounts(groupsOf(R.ELECTRICAL_RULES), { order: 4, conduit: 3, circuits: 3, board: 4, guards: 4, bath: 3, earth: 3, points: 4, test: 4 }), JSON.stringify(groupsOf(R.ELECTRICAL_RULES)));
ok("rows that the last two lessons pick by their first words", has(R.plumbingRules("supply-test"), "Water lines") && has(R.plumbingRules("toilet"), "Each toilet floor") && has(R.plumbingRules("drain-test"), "Nothing is covered") && has(R.electricalRules("guards"), "An MCB") && has(R.electricalRules("test"), "The finished wiring") && has(R.electricalRules("test"), "The contractor") && R.ELECTRICAL_RULES.filter((r) => (r.cite || "").startsWith("IS 3043:1987")).length === 1);
ok("every rule read in a standard names its clause, and no guide's rule does", [...R.PLUMBING_RULES, ...R.ELECTRICAL_RULES, ...R.SEPTIC_USE].every((r) => (r.src === "IS" ? /^IS \d+/.test(r.cite || "") && /cl\.|[A-E]-\d|Table/.test(r.cite) : r.src === "IS2" ? !!r.cite : !r.cite)));
// Figures as printed in the standards
const rowText = (rows, start) => (rows.find((r) => r.rule.startsWith(start)) || { rule: "" }).rule;
ok("drain slopes: IS 1742:1983 cl. 4.6.1.2 and 4.6.1.4", R.DRAIN_SLOPE.map((d) => d.oneIn).join() === "57,100" && R.DRAIN_SLOPE.map((d) => d.steepOneIn).join() === "5.6,9.7" && R.DRAIN_SLOPE.every((d) => d.src === "IS") && R.DRAIN_SPEED.keepsClean === 0.75 && R.DRAIN_SPEED.least === 0.61 && R.DRAIN_SPEED.tooFast === 2.4);
ok("the standard's own two slopes for each pipe fit the square-root rule the figure uses", R.DRAIN_SLOPE.every((d) => near(R.DRAIN_SPEED.keepsClean * Math.sqrt(d.oneIn / d.steepOneIn), R.DRAIN_SPEED.tooFast, 0.03)));
ok("flattest slopes at 0.61 m/s", R.flattestOneIn(57) === 86 && R.flattestOneIn(100) === 151);
ok("trap seals: IS 5329:1983 Table 2", /at least 50 mm deep/.test(rowText(R.PLUMBING_RULES, "Every basin")) && /at least 40 mm, or 75 mm/.test(rowText(R.PLUMBING_RULES, "Every basin")));
ok("vent, chamber and joint figures", /at least 1\.5 m above/.test(rowText(R.PLUMBING_RULES, "The vent pipe")) && /within 3 m/.test(rowText(R.PLUMBING_RULES, "The vent pipe")) && /0\.8 m by 0\.8 m/.test(rowText(R.PLUMBING_RULES, "A chamber")) && /1\.2 m by 0\.9 m/.test(rowText(R.PLUMBING_RULES, "A chamber")) && /not more than 60°/.test(rowText(R.PLUMBING_RULES, "An inspection chamber")));
ok("drain tests: 1.5 m of water for ten minutes, smoke at 25 mm for 15 minutes", /at least 1\.5 m above.*ten minutes/.test(rowText(R.PLUMBING_RULES, "Water test")) && /25 mm of water for 15 minutes/.test(rowText(R.PLUMBING_RULES, "Smoke test")));
ok("rainwater pipes: IS 1742:1983 Table 5", R.RAIN_PIPES.mmAnHour.join() === "50,75,100,125,150,200" && R.RAIN_PIPES.roofM2[75].join() === "40.8,27,20.4,16.3,13.6,10.2" && R.RAIN_PIPES.roofM2[100].join() === "85.4,57,42.7,34.2,28.5,21.3");
ok("rainwater pipes for the 80 sq m roof", R.rainPipesFor(80, 75, 100) === 4 && R.rainPipesFor(80, 100, 100) === 2 && R.rainPipesFor(80, 100, 50) === 1);
ok("roof tank: half a day where supply is irregular", R.WATER_DEMAND.tank.days === 0.5 && /11\.11/.test(R.WATER_DEMAND.tank.cite) && S.TANK.litres >= R.dailyWater(S.USERS) * R.WATER_DEMAND.tank.days);
ok("heights in IS 732:1989 appendix C", R.POINT_LIMITS.socketAbove === 200 && R.POINT_LIMITS.fanLowest === 2400 && R.POINT_LIMITS.fanBelowCeiling === 300 && R.POINT_LIMITS.lampLowest === 2500 && /more than 200 mm/.test(rowText(R.ELECTRICAL_RULES, "An ordinary socket")) && /at least 2\.4 m/.test(rowText(R.ELECTRICAL_RULES, "The lowest part of a ceiling fan")) && /at least 300 mm/.test(rowText(R.ELECTRICAL_RULES, "The lowest part of a ceiling fan")) && /at least 2\.5 m/.test(rowText(R.ELECTRICAL_RULES, "A lamp hangs")));
ok("the guide's socket band is above the standard's lowest height", R.POINT_HEIGHTS[1].mm[0] > R.POINT_LIMITS.socketAbove && R.POINT_HEIGHTS[2].mm[0] > R.POINT_LIMITS.socketAbove);
ok("30 mA: the law second-hand, the 1989 standard with its condition", (() => { const law = R.ELECTRICAL_RULES.find((r) => r.rule.startsWith("The law asks")); const is = R.ELECTRICAL_RULES.find((r) => r.rule.startsWith("The older wiring standard asks")); return law.src === "IS2" && /not more than 30 mA/.test(law.rule) && /was not read/.test(law.rule) && is.src === "IS" && /30 mA or less/.test(is.rule) && /earthing is not effective/.test(is.rule); })());
ok("wire colours: neutral is black in the older set and blue in the newer", R.WIRE_COLOURS[1].old === "Black" && R.WIRE_COLOURS[1].colour === "Blue" && /^Red/.test(R.WIRE_COLOURS[0].old) && /^Brown/.test(R.WIRE_COLOURS[0].colour) && /IS 11353:1985/.test(R.WIRE_COLOURS_NOTE));
ok("insulation at least 1 megohm", /at least 1 megohm/.test(rowText(R.ELECTRICAL_RULES, "The insulation measures")));
ok("slab rows by position", R.SLAB_RULES.length === 7 && R.SLAB_RULES.slice(1, 5).every((r) => r.src === "IS") && R.SLAB_RULES.filter((r) => r.rule.includes("sleeves")).length === 1);
ok("finish rules the lesson filters by word", R.FINISH_RULES.filter((r) => /floor|tiles/i.test(r.rule)).length === 2 && R.FINISH_RULES.filter((r) => /plaster|Putty/.test(r.rule)).length === 3);
ok("finishing order: keys unique, links real, no loop", (() => {
  const keys = R.FINISH_ORDER.map((s) => s.key);
  if (new Set(keys).size !== keys.length) return false;
  if (!R.FINISH_ORDER.every((s) => s.after.every((k) => keys.includes(k) && k !== s.key))) return false;
  const done = new Set();
  for (let n = 0; n < keys.length; n++) for (const s of R.FINISH_ORDER) if (!done.has(s.key) && s.after.every((k) => done.has(k))) done.add(s.key);
  return done.size === keys.length;
})());
ok("ready checks", R.READY_CHECKS.every((c) => R.READY_KIND_LABEL[c.kind]) && R.READY_CHECKS.filter((c) => c.kind === "old").length === 2);
ok("house-warming rows found by their first words", R.VASTU_AT_STAGE["griha-pravesha"].some((r) => r.rule.startsWith("Good months: ")) && R.VASTU_AT_STAGE["griha-pravesha"].some((r) => r.rule.startsWith("Three kinds")));
ok("every engineering source mark has a label", [R.CEMENT_TYPES, R.CEMENT_CHECKS, R.STEEL_RULES, R.BLOCKS, R.SAND_RULES, R.AGGREGATE_RULES, R.SETTING_OUT, R.FOOTING_RULES, R.COLUMN_RULES, R.PLINTH_RULES, R.WALL_PRACTICE, R.SLAB_RULES, R.PRE_POUR_CHECKS, R.STAIR_BUILD, R.PLUMBING_RULES, R.ELECTRICAL_RULES, R.PLASTER.rules, R.FINISH_ORDER, R.FINISH_RULES, R.WATER_LIMITS.limits, R.BRICK.siteChecks, R.BRICK.sizesMm, Object.values(R.TERRACE), R.DRAIN_SLOPE].flat().every((r) => R.SRC_LABEL[r.src]));
ok("cement checks and wet floors", R.CEMENT_CHECKS.length === 5 && R.CEMENT_CHECKS[0].src === "IS" && R.WET_FLOOR_FALL.low === 100 && R.WET_FLOOR_FALL.high === 80 && R.PLASTER.makerOneCoatMaxMm === 15);
ok("terrace figures", R.TERRACE.fall.low === 100 && R.TERRACE.fall.high === 60 && R.TERRACE.ponding.hours.join() === "24,48");
ok("other rows picked by position", /shed/.test(R.CEMENT_STORE.rules[0]) && /filled with earth in layers/.test(R.PLINTH_RULES[3].rule) && R.NOMINAL_MIX[4].grade === "M20" && R.COVER[0].part === "Footing" && R.STRIP_TIMES[0].key === "sides" && R.RITES[0].key === "cord" && R.RITES[3].key === "entry" && R.RITES[4].key === "calm" && /seven days/.test(R.BRICKWORK[7].rule) && /40 mm/.test(R.COLUMN_RULES[4].rule) && /1\.5 m/.test(R.POUR_RULES[2].rule));
// Termite rows follow IS 6313 (part 2):2001 cl. 7.2 to 7.5: masonry and reinforced concrete foundations are treated differently
ok("termite rows by clause", R.ANTI_TERMITE.length === 5 && R.ANTI_TERMITE.map((t) => t.cite).join() === "cl. 7.2.1,cl. 7.2.2,cl. 7.3.1,cl. 7.4,cl. 7.5" && R.ANTI_TERMITE.map((t) => t.litresPerM2).join() === "5,7.5,7.5,5,7.5");
ok("concrete foundations start 500 mm below ground", /Reinforced concrete/.test(R.ANTI_TERMITE[2].where) && /500 mm below ground level/.test(R.ANTI_TERMITE[2].where) && /need not start at the bottom/.test(R.ANTI_TERMITE[2].where));
ok("the plinth filling row is cl. 7.4", R.ANTI_TERMITE_FILLING.cite === "cl. 7.4" && R.ANTI_TERMITE_FILLING.litresPerM2 === 5 && /plinth/.test(R.ANTI_TERMITE_FILLING.where) && /cl\. 7\.4/.test(R.PLINTH_RULES[4].cite));
ok("the footing stage no longer treats pit bottoms", !/termite treatment, a concrete bed/.test(R.STAGES.find((s) => s.id === "found").work));
// Second-hand rows carry their own mark and say where they come from
ok("second-hand rows are marked", R.SOIL_TEST.src === "IS2" && R.BLACK_COTTON.src === "one" && R.SEPTIC_LOCATION.length === 3 && R.SEPTIC_LOCATION[0].src === "IS" && R.SEPTIC_LOCATION[1].src === "IS" && R.SEPTIC_LOCATION[2].src === "one" && R.SOAK_PIT_DISTANCE.waterM === 18 && R.SOAK_PIT_DISTANCE.buildingM === 6 && R.RECHARGE_PIT.src === "one" && R.RAINWATER.length === 2 && R.RAINWATER.every((r) => r.cite.length > 5));
ok("occupancy row", R.OCCUPANCY.plotM2 === 200 && R.OCCUPANCY.heightM === 7 && /BuildNow/.test(R.OCCUPANCY.what));
// The sample plot is under the 200 sq m; its roof is under 7 m and its parapet top is over it, so the lesson must not say either way
ok("sample plot and heights against the occupancy line", (() => {
  const plotM2 = (S.PLOT.w * S.PLOT.d) / R.SQFT_PER_M2;
  return plotM2 < R.OCCUPANCY.plotM2 && R.ftToM(S.LEVELS.roof) < R.OCCUPANCY.heightM && R.ftToM(S.LEVELS.parapetTop) > R.OCCUPANCY.heightM;
})());
ok("the house-warming row gives 32 outside and 13 inside", R.VASTU_AT_STAGE["griha-pravesha"].some((r) => /45 deities/.test(r.rule) && /32 on the outside and 13 inside/.test(r.rule) && /1\.56\.600/.test(r.cite)) && 32 + 13 === 45);
ok("the prayer is verse 615", R.VASTU_PRAYER.cite === "Narada Purana 1.56.615" && /bhūśayyānirata/.test(R.VASTU_PRAYER.sanskrit) && /bed of the earth/.test(R.VASTU_PRAYER.english));
ok("labels", R.VSRC_LABEL.none === "Nothing found" && /second-hand/.test(R.SRC_LABEL.IS2) && R.READY_KIND_LABEL.guides === "Present-day sources" && typeof R.TERRACE.parapet.text === "string" && R.TERRACE.parapetMinM === undefined);
// round 3: conditions the standards attach to their own rules
ok("earthquake code: where it applies", /zones III, IV and V/.test(R.SEISMIC_NOTE) && /zones III, IV and V/.test(R.SEISMIC_NOTE_SHORT) && R.COLUMN_NOTE.startsWith(R.SEISMIC_NOTE_SHORT));
ok("earthquake code: towns as IS 1893:2002 lists them", R.SEISMIC_TOWNS.zone2.join() === "Hyderabad,Kurnool,Visakhapatnam" && R.SEISMIC_TOWNS.zone3.join() === "Vijayawada,Nellore" && R.SEISMIC_TOWNS.zone2.concat(R.SEISMIC_TOWNS.zone3).every((t) => R.SEISMIC_NOTE.includes(t)));
ok("earthquake rows say so", R.COLUMN_RULES.filter((r) => /13920/.test(r.cite)).every((r) => /earthquake code/.test(r.rule)) && R.LAP_RULES.filter((r) => /13920/.test(r.cite)).every((r) => /earthquake code/.test(r.rule)) && R.SLAB_RULES.filter((r) => /13920/.test(r.cite || "")).every((r) => /earthquake code/.test(r.rule)));
ok("earthquake link spacing row", /7\.3\.3, 7\.4\.1, 7\.4\.6/.test(R.COLUMN_RULES[R.COLUMN_RULES.length - 1].cite) && /100 mm/.test(R.COLUMN_RULES[R.COLUMN_RULES.length - 1].rule) && /75 mm/.test(R.COLUMN_RULES[R.COLUMN_RULES.length - 1].rule));
ok("column lap row stays fourth", /13920:1993 cl\. 7\.2\.1/.test(R.LAP_RULES[3].cite) && /middle half/.test(R.LAP_RULES[3].rule));
ok("tension lap: the 1.4 and 2 times cases", /1\.4 times/.test(R.LAP_RULES[0].rule) && /twice as long/.test(R.LAP_RULES[0].rule) && /26\.2\.5\.1 \(c\)/.test(R.LAP_RULES[0].cite));
ok("water for reinforced concrete from Table 5", R.RCC_WATER_PER_BAG_L.mild === 27.5 && R.RCC_WATER_PER_BAG_L.moderate === 25 && /27\.5 litres/.test(R.NOMINAL_MIX_NOTE) && R.NOMINAL_MIX[4].waterL === 30);
ok("slump table: piling removed by amendment", !R.SLUMP.some((r) => /pile/i.test(r.work)));
ok("brick curing: hot, dry weather", /hot, dry weather/.test(R.BRICKWORK.find((r) => r.cite === "cl. 11.10").rule) && /hot, dry weather/.test(R.CURING.other.find((r) => /2212/.test(r.cite)).what));
ok("half-brick steel only where reinforced", /Where a half-brick/.test(R.BRICKWORK.find((r) => r.cite === "cl. 11.8").rule));
ok("digging safety clauses", R.EXCAVATION.deep.overM === 1.5 && /5\.1\.1/.test(R.EXCAVATION.deep.cite) && /7\.1/.test(R.EXCAVATION.berm.cite) && /rock/.test(R.EXCAVATION.minDepthM.text));
ok("cement bag and storage clauses", /25 kg/.test(R.CEMENT_CHECKS[0].check) && /10\.2\.1/.test(R.CEMENT_CHECKS[0].cite) && /8%, 6% and 4%/.test(R.STEEL_RULES.find((r) => /Table 2/.test(r.cite || "")).rule));
ok("cover and stripping conditions", /not more than 10 mm over/.test(R.COVER_TOLERANCE) && /twice as strong/.test(R.STRIP_NOTE) && /15 °C/.test(R.STRIP_NOTE) && /every work shift/.test(R.CUBE_NOTE));
ok("pour rows are guides where the standard says so", /general guide/.test(R.POUR_RULES[2].rule) && /As a guide/.test(R.POUR_RULES[0].rule));
ok("12 columns", S.COLUMNS.length === 12);
// No part of any column lies in Brahma's place; B2 and B3 stand 2 in clear of it, and would reach 4 in into it on the wall line
ok("no column body in Brahma's place", S.COLUMNS.every((c) => !S.bodyInBrahma(c)), S.COLUMNS.filter((c) => S.bodyInBrahma(c)).map((c) => c.id));
ok("B2 and B3 clear by 2 in", near(S.brahmaClearance(S.COLUMNS.find((c) => c.id === "B2")), 2 / 12) && near(S.brahmaClearance(S.COLUMNS.find((c) => c.id === "B3")), 2 / 12), [S.brahmaClearance(S.COLUMNS.find((c) => c.id === "B2")), S.brahmaClearance(S.COLUMNS.find((c) => c.id === "B3"))]);
ok("on the wall line B2 would reach 4 in inside", near(S.brahmaClearance({ x: S.LINE_X.B, y: S.LINE_Y["2"] }), -4 / 12) && near(S.brahmaClearance({ x: S.LINE_X.B, y: S.LINE_Y["3"] }), -4 / 12), S.brahmaClearance({ x: S.LINE_X.B, y: S.LINE_Y["2"] }));
ok("no column body covers a vital point", S.COLUMNS.every((c) => S.bodyOnMarma(c) === null), S.COLUMNS.filter((c) => S.bodyOnMarma(c)).map((c) => c.id));
// Beams: none over the exact centre; B and 2e run across Brahma's place, 2 and 3 only along its edge
ok("no beam over the exact centre", S.beamsOver(S.HOUSE.w / 2, S.HOUSE.d / 2).length === 0, S.beamsOver(S.HOUSE.w / 2, S.HOUSE.d / 2));
const bib = S.beamsInBrahma();
ok("beams over Brahma's place", bib.map((b) => b.id + (b.across ? "!" : "")).sort().join(" ") === "2 2e! 3 B!", bib);
ok("beam B is 10.5 in west of the centre, beam 2e 1 ft 9 in north of it", near(S.HOUSE.w / 2 - (S.LINE_X.B + S.BEAM_HALF), 10.5 / 12) && near(S.HOUSE.d / 2 - (S.LINE_Y["2e"] + S.BEAM_HALF), 1.75), [S.HOUSE.w / 2 - (S.LINE_X.B + S.BEAM_HALF), S.HOUSE.d / 2 - (S.LINE_Y["2e"] + S.BEAM_HALF)]);
ok("beams 2 and 3 overlap the edge by 4.75 in", bib.filter((b) => !b.across).every((b) => near(b.d, 4.75 / 12)), bib.filter((b) => !b.across));
const v = S.columnVerdict(S.COLUMNS);
ok("sample columns pass", v.ok && v.even && v.inBrahma.length === 0 && v.onMarma.length === 0, v);
const cv = S.columnVerdict(S.CARELESS_COLUMNS);
ok("careless grid fails all three", cv.count === 15 && !cv.even && cv.inBrahma.join() === "B3" && cv.onMarma.join() === "B3", cv);
// Columns sit inside the house and the outer ones are 4½ in from the outer face
ok("columns inside house", S.COLUMNS.every((c) => c.x > 0 && c.x < S.HOUSE.w && c.y > 0 && c.y < S.HOUSE.d));
// Every inner column sits on a wall line or at the end of one
const onWall = (c) => S.INNER_WALLS.some((w) => (w.x1 === w.x2 ? Math.abs(c.x - w.x1) <= 0.26 && c.y >= Math.min(w.y1, w.y2) - 0.01 && c.y <= Math.max(w.y1, w.y2) + 0.01 : Math.abs(c.y - w.y1) <= 0.26 && c.x >= Math.min(w.x1, w.x2) - 0.4 && c.x <= Math.max(w.x1, w.x2) + 0.4));
ok("inner columns on wall lines", S.COLUMNS.filter((c) => c.line === "B").every(onWall) && onWall(S.COLUMNS.find((c) => c.id === "C3")), S.COLUMNS.filter((c) => c.line === "B" && !onWall(c)).map((c) => c.id));
// The B column beside the main door clears the door frame: its east face (9 in column) is west of the door's west jamb
ok("B1 clears the main door", S.LINE_X.B + 0.375 < S.MAIN_DOOR.from, S.LINE_X.B + 0.375);
// No footing leaves the plot (4 ft pads centred on the columns)
ok("footings inside the plot", S.COLUMNS.every((c) => { const [px, py] = S.toPlot(c.x, c.y); const h = S.STRUCT.footingFt / 2; return px - h >= 0 && px + h <= S.PLOT.w && py - h >= 0 && py + h <= S.PLOT.d; }));
// Atimarmas: nine points, the centre of the house among them
const am = S.atimarmas();
ok("nine atimarmas", am.length === 9 && am.some((m) => near(m.x, S.HOUSE.w / 2) && near(m.y, S.HOUSE.d / 2)), am.length);
ok("atimarma set", am.map((m) => `${m.px},${m.py}`).sort().join(" ") === ["2.5,4.5", "3.5,3.5", "3.5,5.5", "4.5,2.5", "4.5,4.5", "4.5,6.5", "5.5,3.5", "5.5,5.5", "6.5,4.5"].sort().join(" "), am.map((m) => `${m.px},${m.py}`));
// Each meeting point lies on one line of each family
ok("meeting points on the lines", am.every((m) => [-2, 0, 2].includes(m.py - m.px) && [7, 9, 11].includes(m.px + m.py)));
ok("lines match", S.VAMSHA_LINES.every((l) => { const k = l.from[1] - l.from[0]; const s = l.from[0] + l.from[1]; return (l.to[1] - l.to[0] === k && [-2, 0, 2].includes(k)) || (l.to[0] + l.to[1] === s && [7, 9, 11].includes(s)); }));
// Middle-line rectangle 22 ft 3 in × 36 ft 6 in, diagonal 42.747 ft (42 ft 9 in)
ok("grid size", near(S.GRID_SIZE.w, 22.25) && near(S.GRID_SIZE.d, 36.5) && near(R.diagonal(S.GRID_SIZE.w, S.GRID_SIZE.d), 42.747, 0.001), R.diagonal(S.GRID_SIZE.w, S.GRID_SIZE.d));
// Levels: floor 1 ft 6 in = three 6 in steps; floor to floor 10 ft 6 in; roof at 22 ft 6 in
ok("levels", S.LEVELS.floor === 1.5 && S.PLINTH_STEPS * 0.5 === S.LEVELS.floor && near(S.LEVELS.firstFloor - S.LEVELS.floor, 10.5) && near(S.LEVELS.roof - S.LEVELS.firstFloor, 10.5) && near(S.LEVELS.footingTop, -3.6667, 1e-3));
ok("stair", S.STAIR.flights[0] + S.STAIR.flights[1] === S.STAIR.risers && S.STAIR.risers === st.risers);
// Quantities: 12 pits 4 × 4 × 5 ft = 960 cu ft = 27.18 m³; pads 192 cu ft = 5.44 m³; bed 64 cu ft = 1.81 m³; slab 856.75 sq ft × 5 in = 356.98 cu ft = 10.11 m³
ok("pit volume", near(S.pitVolume().cft, 960) && near(S.pitVolume().m3, 27.18, 0.01), S.pitVolume());
ok("footing concrete", near(S.footingConcrete().padCft, 192) && near(S.footingConcrete().padM3, 5.437, 0.002) && near(S.footingConcrete().bedM3, 1.812, 0.002), S.footingConcrete());
ok("slab concrete", near(S.slabConcrete().cft, 356.98, 0.01) && near(S.slabConcrete().m3, 10.108, 0.002), S.slabConcrete());
ok("wall lengths", near(S.OUTER_WALL_FT, 120.5) && near(S.INNER_WALL_FT, 12.25 + 10.5 + 12.75 + 6.75 + 10.5 + 12.25 + 12.5 + 10.25 + 4.5 + 4.5), S.INNER_WALL_FT);
ok("users and water", S.USERS === 8 && R.dailyWater(S.USERS) === 1080 && S.SUMP_LITRES / R.dailyWater(S.USERS) > 2);

if (process.argv[2] === "dump") {
  console.log("rooms", g.rooms.map((r) => `${r.id}:${r.type}:${r.group || "-"}`).join("  "));
  const stair = plan.site.find((q) => q.type === "stair");
  console.log("stair", JSON.stringify(stair));
  console.log("roof items", JSON.stringify(roof.items));
  console.log("fixtures", g.fixtures.map((f) => `${f.room}:${f.type}@${f.x.toFixed(2)},${f.y.toFixed(2)} ${f.w.toFixed(2)}x${f.h.toFixed(2)}${f.faces ? "/" + f.faces : ""}`).join("  "));
  console.log("windows", g.windows.map((w) => `${w.room}:${w.side}${w.ventilator ? "v" : ""}@${w.at.toFixed(2)} ${w.from.toFixed(2)}..${w.to.toFixed(2)}`).join("  "));
}

console.log(`${pass} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);
