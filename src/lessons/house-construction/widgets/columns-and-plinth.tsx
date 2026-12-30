"use client";

import { useState, type ReactNode } from "react";
import { HousePlan, PlanKey } from "@/components/build/house-plan";
import { HouseSection, sectionY, type SectionPart } from "@/components/build/house-section";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { LAP_RULES, lapLengthMm, PLINTH_RULES, SEISMIC_NOTE_SHORT, SQFT_PER_M2, ANTI_TERMITE_FILLING, inToMm } from "@/lib/build/rules";
import {
  atimarmas,
  B_SETBACK,
  bodyOnMarma,
  brahmaClearance,
  CARELESS_COLUMNS,
  COLUMNS,
  columnVerdict,
  HOUSE,
  LEVELS,
  MAIN_DOOR,
  PADA,
  STRUCT,
  STRUCT_NOTE,
  VAMSHA_LINES,
  WALL_OUT,
  type SampleColumn,
} from "@/lib/build/sample";
import { FIT_COLOR, ftIn } from "@/lib/vastu/rules";

const r2 = (v: number) => Math.round(v * 100) / 100;
const GOOD = FIT_COLOR.best;
const BAD = FIT_COLOR.never;

function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border px-3 py-2 text-[13.5px] leading-snug text-zinc-800" style={{ borderColor: ok ? GOOD : BAD }}>
      <span className="shrink-0 font-bold" style={{ color: ok ? GOOD : BAD }}>
        {ok ? "✓" : "✗"}
      </span>
      <span>{children}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ 1. check the columns */

const CW = STRUCT.columnIn[0] / 12;
const NINE = atimarmas();
const MIDDLES = Array.from({ length: 81 }, (_, i) => ({ x: ((i % 9) + 0.5) * PADA.w, y: (Math.floor(i / 9) + 0.5) * PADA.d }));

const inDoorway = (c: SampleColumn) => c.y < 1 && c.x + CW / 2 > MAIN_DOOR.from && c.x - CW / 2 < MAIN_DOOR.to;
/** A short length in inches, to the nearest quarter: "2 in", "4¾ in". */
const inchText = (ft: number) => {
  const q = Math.round(Math.abs(ft) * 12 * 4) / 4;
  const whole = Math.floor(q);
  const frac = q - whole;
  return `${whole > 0 || frac === 0 ? whole : ""}${frac === 0.25 ? "¼" : frac === 0.5 ? "½" : frac === 0.75 ? "¾" : ""} in`;
};

export function ColumnChecker() {
  const [set, setSet] = useState<"sample" | "careless">("sample");
  const [lines, setLines] = useState(true);
  const [picked, setPicked] = useState<string | null>(null);
  const cols = set === "sample" ? COLUMNS : CARELESS_COLUMNS;
  const v = columnVerdict(cols);
  const door = cols.filter(inDoorway).map((c) => c.id);
  const col = cols.find((c) => c.id === picked);

  const mark: Record<string, string> = {};
  for (const c of cols) if (v.inBrahma.includes(c.id) || v.onMarma.includes(c.id) || inDoorway(c)) mark[c.id] = BAD;
  if (col) mark[col.id] = C.blue;

  return (
    <Figure
      title="Check the columns"
      caption={`Switch between the two sets, then tap a column. Red columns break a check. ${STRUCT_NOTE}`}
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Column set"
            value={set}
            onChange={(s) => {
              setSet(s as "sample" | "careless");
              setPicked(null);
            }}
            options={[
              { value: "sample", label: `Sample: ${COLUMNS.length}` },
              { value: "careless", label: `Careless: ${CARELESS_COLUMNS.length}` },
            ]}
          />
          <Toggle label="Vital lines and points" checked={lines} onChange={setLines} />
        </ControlGrid>
      }
    >
      <HousePlan width={330} columnSet={cols} mark={mark} onColumn={setPicked} brahma mandala rooms={false}>
        {lines && (
          <g pointerEvents="none">
            {VAMSHA_LINES.map((l) => (
              <line key={l.name} x1={r2(l.from[0] * PADA.w)} y1={r2(l.from[1] * PADA.d)} x2={r2(l.to[0] * PADA.w)} y2={r2(l.to[1] * PADA.d)} stroke={C.orange} strokeWidth={0.1} />
            ))}
            {MIDDLES.map((m, i) => (
              <circle key={i} cx={r2(m.x)} cy={r2(m.y)} r={0.16} fill={C.muted} />
            ))}
            {NINE.map((m, i) => (
              <circle key={i} cx={r2(m.x)} cy={r2(m.y)} r={0.42} fill="none" stroke={BAD} strokeWidth={0.16} />
            ))}
          </g>
        )}
      </HousePlan>
      <PlanKey items={["column", "brahma", "door"]} />
      <p className="mt-1 text-center text-xs text-zinc-500">Orange: the six named lines. Red rings: the nine most vital points. Grey dots: middles of squares.</p>

      <div className="mt-3 grid gap-2">
        <Verdict ok={v.even}>
          <strong>Count: {v.count}</strong>, {v.even ? "an even number," : "an odd number."} {v.even ? "as the old text asks" : "The old text asks for even"} (Narada Purana 1.56.592).
        </Verdict>
        <Verdict ok={v.inBrahma.length === 0}>
          <strong>Brahma&apos;s place:</strong> {v.inBrahma.length === 0 ? "no part of any column is inside it." : `${v.inBrahma.join(", ")} inside it.`} This rule is from present-day guides and a Telugu page; one of the guides allows a structural column there.
        </Verdict>
        <Verdict ok={v.onMarma.length === 0}>
          <strong>Vital points:</strong> {v.onMarma.length === 0 ? "no column stands over one." : `${v.onMarma.join(", ")} over one.`} The rule is from the Brihat Samhita (53.57–58).
        </Verdict>
        <Verdict ok={door.length === 0}>
          <strong>Main door:</strong> {door.length === 0 ? "no column stands in front of it." : `${door.join(", ")} stands in the doorway.`} The old text asks for no pillar in front of the main door (Matsya Purana 255.12).
        </Verdict>
      </div>

      <Narration>
        {col ? (
          <>
            <strong>Column {col.id}:</strong> centre {ftIn(col.x)} from the west face and {ftIn(col.y)} from the north face.{" "}
            {brahmaClearance(col) <= -STRUCT.columnIn[1] / 12
              ? "It stands inside Brahma's place. "
              : brahmaClearance(col) < 0
              ? `Its body reaches ${inchText(brahmaClearance(col))} into Brahma's place. `
              : brahmaClearance(col) < 1
                ? `Its body stands ${inchText(brahmaClearance(col))} clear of Brahma's place. `
                : "It stands well clear of Brahma's place. "}
            {bodyOnMarma(col) === "atimarma" ? "It stands over one of the nine most vital points. " : bodyOnMarma(col) === "middle" ? "It stands over the middle of a square. " : "It covers no vital point. "}
            {set === "sample" && (col.id === "B2" || col.id === "B3")
              ? `On its wall line its face would reach ${inchText(brahmaClearance({ x: col.x, y: col.y + (col.id === "B2" ? B_SETBACK : -B_SETBACK) }))} into Brahma's place, so it is set ${inchText(B_SETBACK)} off the line, away from the centre. `
              : ""}
            {set === "sample" && col.id === "C4" ? "The old text raises the first pillar at the south-east (Matsya Purana 256.11). Taking that as this column is our own reading." : ""}
          </>
        ) : (
          <>
            Tap a column to read where it stands. The checks test the <strong>whole body</strong> of each column, not only its middle.
            {set === "sample" ? ` B2 and B3 stand beside Brahma's place: each is set ${inchText(B_SETBACK)} off its wall line so that no part of it is inside.` : ""}
          </>
        )}
      </Narration>
      {col && (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => setPicked(null)}>
            Clear
          </Button>
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. links, bars and hooks */

export function LinkSpacing() {
  const [side, setSide] = useState("230");
  const [bar, setBar] = useState("12");
  const [count, setCount] = useState("4");
  const [hook, setHook] = useState("135");
  const [gap, setGap] = useState(150);

  const a = Number(side);
  const b = 300;
  const d = Number(bar);
  const n = Number(count);
  const parts = [
    { label: "smaller side of the column", mm: a },
    { label: "16 × bar size", mm: 16 * d },
    { label: "300 mm", mm: 300 },
  ];
  const limit = Math.min(...parts.map((p) => p.mm));
  const gapOk = gap <= limit;
  const barOk = d >= 12;
  const pct = ((n * Math.PI * d * d) / 4 / (a * b)) * 100;
  const pctOk = pct >= 0.8 && pct <= 6;
  const linkMin = Math.max(6, d / 4);
  const hookOk = hook === "135";

  // side view: 1200 mm of column at 0.22 px a mm
  const k = 0.22;
  const sw = r2(a * k);
  const links = Array.from({ length: Math.floor(1200 / gap) + 1 }, (_, i) => r2(12 + i * gap * k));
  // cross-section at 0.45 px a mm
  const q = 0.45;
  const x0 = 180;
  const y0 = 40;
  const w = r2(a * q);
  const h = r2(b * q);
  const c = 40 * q;
  const lx = r2(x0 + c);
  const ly = r2(y0 + c);
  const rx = r2(x0 + w - c);
  const by = r2(y0 + h - c);
  const inset = r2(Math.max(4, (d * q) / 2 + 1));
  const L = lx + inset;
  const R = r2(rx - inset);
  const T = ly + inset;
  const B = r2(by - inset);
  const mx = r2((L + R) / 2);
  const my = r2((T + B) / 2);
  const bars: [number, number][] = [
    [L, T],
    [R, T],
    [L, B],
    [R, B],
  ];
  if (n >= 6) bars.push([L, my], [R, my]);
  if (n >= 8) bars.push([mx, T], [mx, B]);
  const tail = 75 * q;

  return (
    <Figure
      title="How far apart may the links be?"
      caption="Pick the column and its bars, then slide the link spacing. The column here is 300 mm on its longer side. This checks only the rules shown; the column schedule on the drawing decides. The gap limit is the general rule of IS 456. Where the earthquake code applies (seismic zones III, IV and V), links are at most half the smaller side apart, and closer still near each beam joint. The 135° hook is that code's rule too (IS 13920:1993; a 2016 edition is in force)."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Smaller side (mm)" value={side} onChange={setSide} options={["200", "230", "300"].map((s) => ({ value: s, label: s }))} />
          <Segmented label="Main bar size (mm)" value={bar} onChange={setBar} options={["10", "12", "16", "20"].map((s) => ({ value: s, label: s }))} />
          <Segmented label="Number of main bars" value={count} onChange={setCount} options={["4", "6", "8"].map((s) => ({ value: s, label: s }))} />
          <Segmented
            label="Link hooks"
            value={hook}
            onChange={setHook}
            options={[
              { value: "135", label: "135°" },
              { value: "90", label: "90°" },
            ]}
          />
          <Slider label="Link spacing" value={gap} onChange={setGap} min={75} max={350} step={5} format={(v) => `${v} mm`} />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 330 300" width={330} height={300} role="img" aria-label={`Column side view with links ${gap} mm apart, and its cross-section`} className="mx-auto block h-auto max-w-full">
        <rect x={40} y={12} width={sw} height={264} fill="#e4e4e7" stroke="#71717a" />
        {links.map((y) => (
          <line key={y} x1={r2(40 + 40 * k)} x2={r2(40 + sw - 40 * k)} y1={y} y2={y} stroke={gapOk ? GOOD : BAD} strokeWidth={2} />
        ))}
        <line x1={r2(40 + 40 * k)} x2={r2(40 + 40 * k)} y1={12} y2={276} stroke="#18181b" strokeWidth={2} />
        <line x1={r2(40 + sw - 40 * k)} x2={r2(40 + sw - 40 * k)} y1={12} y2={276} stroke="#18181b" strokeWidth={2} />
        <text x={40} y={292} fontSize={11} fill={C.muted}>
          Side view
        </text>

        <rect x={x0} y={y0} width={w} height={h} fill="#e4e4e7" stroke="#71717a" />
        <rect x={lx} y={ly} width={r2(w - 2 * c)} height={r2(h - 2 * c)} rx={4} fill="none" stroke={C.violet} strokeWidth={3} />
        {bars.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={r2((d * q) / 2)} fill="#18181b" />
        ))}
        {hookOk ? (
          <g stroke={GOOD} strokeWidth={3} fill="none">
            <line x1={lx + 8} y1={ly} x2={r2(lx + 8 + tail * 0.7)} y2={r2(ly + tail * 0.7)} />
            <line x1={lx} y1={ly + 8} x2={r2(lx + tail * 0.7)} y2={r2(ly + 8 + tail * 0.7)} />
          </g>
        ) : (
          <g stroke={BAD} strokeWidth={3} fill="none">
            <line x1={lx + 6} y1={ly} x2={lx + 6} y2={r2(ly + tail)} />
            <line x1={lx} y1={ly + 6} x2={r2(lx + tail)} y2={ly + 6} />
          </g>
        )}
        <text x={x0} y={y0 - 10} fontSize={11} fill={C.muted}>
          Cut across the column
        </text>
        <text x={x0} y={r2(y0 + h + 18)} fontSize={11} fill={C.muted}>
          {`${a} × ${b} mm, 40 mm cover`}
        </text>
      </svg>

      <Readouts cols={3}>
        <Readout label="Widest gap allowed" value={`${limit} mm`} sub={`least of ${parts.map((p) => p.mm).join(", ")}`} />
        <Readout label="Steel in section" value={`${pct.toFixed(2)}%`} color={pctOk ? GOOD : BAD} sub="0.8% to 6%" />
        <Readout label="Thinnest link" value={`${linkMin} mm`} sub="quarter of the bar, never under 6" />
      </Readouts>
      <div className="mt-3 grid gap-2">
        <Verdict ok={gapOk}>
          Links {gap} mm apart: {gapOk ? "within the limit." : `too far. The limit here comes from the ${parts.find((p) => p.mm === limit)?.label}.`}
        </Verdict>
        <Verdict ok={barOk}>{barOk ? `${n} bars of ${d} mm: each bar is thick enough.` : "A 10 mm bar is too thin for a main bar. The least is 12 mm."}</Verdict>
        <Verdict ok={pctOk}>{pctOk ? "The amount of steel is inside the standard's range." : `${n} bars of ${d} mm give too little steel for this size (our arithmetic). Use more or thicker bars, as the drawing shows.`}</Verdict>
        <Verdict ok={hookOk}>{hookOk ? "Hooks bent 135°: the ends point into the core of the column." : "90° hooks: the ends lie near the face and are not locked into the core. The earthquake code asks for 135°."}</Verdict>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. from pit to floor */

const STAGE_INFO: Record<string, { parts: SectionPart[]; label: string; text: string }> = {
  "2": { parts: ["pcc", "footing"], label: "Footings", text: "Lean concrete bed and footing pads at the bottom of the pits. The column bars start here." },
  "3": { parts: ["stub", "plinthBeam"], label: "Plinth beam", text: "Short columns rise to floor level. The plinth beam links them. The damp-proof course goes on top, before the walls." },
  "4": { parts: ["fill", "floor"], label: "Filling", text: "Pits are filled back. The floor is filled in layers, and the top of the filling is treated against termites before the base of the floor is laid." },
};

export function PitToFloor() {
  const [stage, setStage] = useState("3");
  const [steps, setSteps] = useState(3);
  const info = STAGE_INFO[stage];
  const feet = (steps * 6) / 12;
  const mm = Math.round(inToMm(steps * 6));
  const least = 450;
  const highEnough = mm >= least;
  const odd = steps % 2 === 1;
  const area = ((HOUSE.w - 2 * WALL_OUT) * (HOUSE.d - 2 * WALL_OUT)) / SQFT_PER_M2;
  const litres = area * ANTI_TERMITE_FILLING.litresPerM2;

  return (
    <Figure
      title="From pit to floor"
      caption={`Step through three stages, then slide the floor height. The dashed line is your floor; the drawing itself keeps the sample's ${ftIn(LEVELS.floor)}. ${STRUCT_NOTE}`}
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Stage" value={stage} onChange={setStage} options={Object.entries(STAGE_INFO).map(([value, s]) => ({ value, label: s.label }))} />
          <Slider label="Floor height, in 6 in steps" value={steps} onChange={setSteps} min={1} max={6} step={1} format={(v) => `${v} step${v === 1 ? "" : "s"} = ${ftIn((v * 6) / 12)}`} />
        </ControlGrid>
      }
    >
      <HouseSection width={330} upTo={Number(stage)} highlight={info.parts} ghost>
        <line x1={0} x2={HOUSE.w} y1={sectionY(feet)} y2={sectionY(feet)} stroke={highEnough ? GOOD : BAD} strokeWidth={0.22} strokeDasharray="0.8 0.4" />
        <text x={HOUSE.w / 2} y={r2(sectionY(feet) - 0.5)} fontSize={1.2} textAnchor="middle" fill={highEnough ? GOOD : BAD} fontWeight={700}>
          {`your floor ${ftIn(feet)}`}
        </text>
      </HouseSection>
      <Narration>{info.text}</Narration>
      <Readouts cols={3}>
        <Readout label="Floor above ground" value={`${mm} mm`} sub={ftIn(feet)} />
        <Readout label="Filling layers" value={`at least ${Math.ceil(mm / 250)}`} sub="not more than 250 mm each (one guide), over this whole height" />
        <Readout label="Termite liquid on top" value={`≈ ${Math.round(litres)} L`} sub={`${ANTI_TERMITE_FILLING.litresPerM2} L per m² (IS 6313 part 2:2001 ${ANTI_TERMITE_FILLING.cite}), ${Math.round(area)} m²`} />
      </Readouts>
      <div className="mt-3 grid gap-2">
        <Verdict ok={highEnough}>
          {highEnough ? `${mm} mm is at least the ${least} mm that one guide quotes from the National Building Code.` : `${mm} mm is below the ${least} mm that one guide quotes from the National Building Code. Another guide gives 300 mm as the least.`}
        </Verdict>
        <Verdict ok={odd}>
          {steps} {steps === 1 ? "step" : "steps"}: {odd ? "an odd number. " : "an even number. "}The Mayamata&apos;s staircase rule, applied here to the entry steps, asks for an odd number.
        </Verdict>
      </div>
      <p className="mt-2 text-xs leading-5 text-zinc-500">
        {PLINTH_RULES[3].rule} That is from one guide. The layer count is our arithmetic. The floor bed and finish take a little of the height, so the earth is a bit less.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. where may the bars be lapped */

const CLEAR_FT = LEVELS.firstFloor - STRUCT.beamIn / 12 - LEVELS.floor;
const CLEAR = Math.round(inToMm(CLEAR_FT * 12));
const LAP = lapLengthMm(12, 500, "M20");

export function LapPlacer() {
  const [from, setFrom] = useState(0);
  const [share, setShare] = useState("all");
  const top = from + LAP;
  const lo = CLEAR / 4;
  const hi = (CLEAR * 3) / 4;
  const inside = from >= lo && top <= hi;
  const half = share === "half";

  const Y0 = 320;
  const k = 280 / CLEAR;
  const y = (mm: number) => r2(Y0 - mm * k);
  const links = Array.from({ length: Math.floor(LAP / 150) + 1 }, (_, i) => from + i * 150);

  return (
    <Figure
      title="Where may the bars be lapped?"
      caption={`A lap is where one bar ends and the next one starts, with the two tied side by side. Drag the slider to move the lap. The lap drawn is ${LAP} mm (12 mm bar, Fe 500, M20, the basic tension length of IS 456). Your drawing gives the real length.`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="Bottom of the lap, above the floor" value={from} onChange={setFrom} min={0} max={Math.floor((CLEAR - LAP) / 50) * 50} step={50} format={(v) => `${v} mm`} />
          <Segmented
            label="Bars lapped at this level"
            value={share}
            onChange={setShare}
            options={[
              { value: "all", label: "All" },
              { value: "half", label: "Half" },
            ]}
          />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 330 350" width={330} height={350} role="img" aria-label={`A column ${CLEAR} mm from floor to beam, with a lap starting ${from} mm above the floor`} className="mx-auto block h-auto max-w-full">
        <rect x={90} y={y(CLEAR)} width={110} height={r2(CLEAR * k)} fill="#e4e4e7" />
        <rect x={90} y={y(hi)} width={110} height={r2((hi - lo) * k)} fill={GOOD} fillOpacity={0.15} />
        <rect x={60} y={y(CLEAR) - 24} width={170} height={24} fill="#8b95a1" />
        <rect x={60} y={Y0} width={170} height={16} fill="#8b95a1" />
        <text x={145} y={r2(y(CLEAR) - 8)} fontSize={11} textAnchor="middle" fill="#ffffff">
          Beam
        </text>
        <text x={145} y={Y0 + 12} fontSize={11} textAnchor="middle" fill="#ffffff">
          Floor
        </text>
        {/* left bar: lapped when all or half */}
        <line x1={112} x2={112} y1={Y0} y2={y(top)} stroke="#18181b" strokeWidth={3} />
        <line x1={120} x2={120} y1={y(from)} y2={y(CLEAR)} stroke={inside ? GOOD : BAD} strokeWidth={3} />
        {/* right bar: runs through when only half are lapped here */}
        {half ? (
          <line x1={178} x2={178} y1={Y0} y2={y(CLEAR)} stroke="#18181b" strokeWidth={3} />
        ) : (
          <>
            <line x1={178} x2={178} y1={Y0} y2={y(top)} stroke="#18181b" strokeWidth={3} />
            <line x1={170} x2={170} y1={y(from)} y2={y(CLEAR)} stroke={inside ? GOOD : BAD} strokeWidth={3} />
          </>
        )}
        {links.map((l) => (
          <line key={l} x1={104} x2={186} y1={y(l)} y2={y(l)} stroke={C.violet} strokeWidth={1.5} />
        ))}
        <g fontSize={11} fill={C.muted}>
          <text x={206} y={r2(y(hi) + 4)}>{`¾ height: ${Math.round(hi)}`}</text>
          <text x={206} y={r2(y(lo) + 4)}>{`¼ height: ${Math.round(lo)}`}</text>
          <text x={206} y={r2(y((lo + hi) / 2) + 4)} fill={GOOD}>
            middle half
          </text>
          <text x={8} y={r2(y((from + top) / 2) + 4)} fill={C.ink}>
            lap
          </text>
          <text x={8} y={r2(y((from + top) / 2) + 18)}>{`${from}–${top}`}</text>
        </g>
        <text x={145} y={346} fontSize={11} textAnchor="middle" fill={C.muted}>
          {`Clear height ${CLEAR} mm (${ftIn(CLEAR_FT)}), sample house`}
        </text>
      </svg>
      <div className="mt-2 grid gap-2">
        <Verdict ok={inside}>{inside ? "The whole lap is inside the middle half of the height." : from < lo ? "The lap starts too low. It is outside the middle half." : "The lap ends too high. It is outside the middle half."}</Verdict>
        <Verdict ok={half}>{half ? "Not more than half the bars are lapped at one level." : "All bars are lapped at one level. Not more than half may be."}</Verdict>
      </div>
      <p className="mt-2 text-xs leading-5 text-zinc-500">
        {LAP_RULES[3].rule} ({LAP_RULES[3].cite}; a 2016 edition is in force). {SEISMIC_NOTE_SHORT} The violet lines are links, 150 mm apart along the lap. We measure the height from the floor to the underside of the beam.
      </p>
    </Figure>
  );
}
