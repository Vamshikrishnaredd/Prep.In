"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import {
  CFT_PER_M3,
  COVER,
  COVER_NOTE,
  COVER_TOLERANCE,
  CUBES_PER_SAMPLE,
  CURING,
  EXPOSURE,
  RCC_WATER_PER_BAG_L,
  STRIP_NOTE,
  STRIP_TIMES,
  concreteMaterials,
  cubeSamples,
  curingDays,
} from "@/lib/build/rules";
import { slabConcrete } from "@/lib/build/sample";

const r2 = (v: number) => Math.round(v * 100) / 100;

function Verdict({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="mt-3 rounded-lg border-l-4 px-3 py-2 text-sm"
      style={{ borderLeftColor: ok ? C.green : C.red }}
    >
      <strong style={{ color: ok ? C.green : C.red }}>{ok ? "Right. " : "Check again. "}</strong>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ 1. where does the steel go */

type Member = "span" | "support" | "balcony";
type Face = "top" | "bottom";

const MEMBERS: Record<Member, { answer: Face; ask: string; why: string; from: number; to: number }> = {
  span: {
    answer: "bottom",
    ask: "A beam rests on two supports. Where do the bars go in the middle?",
    why: "The middle sags. The bottom is stretched, so the bars sit near the bottom.",
    from: 0.14,
    to: 0.86,
  },
  support: {
    answer: "top",
    ask: "One long beam rests on three supports. Where do the bars go over the middle support?",
    why: "The beam bends over the middle support like a hump. The top is stretched there, so the bars sit near the top.",
    from: 0.32,
    to: 0.68,
  },
  balcony: {
    answer: "top",
    ask: "A balcony sticks out from the house. Where do its main bars go?",
    why: "The free end droops. The top is stretched, so the bars sit near the top.",
    from: 0,
    to: 0.92,
  },
};

/** Downward bend in drawing units at position t (0 to 1) along the member. */
function bend(member: Member, t: number): number {
  if (member === "span") return 30 * Math.sin(Math.PI * t);
  if (member === "balcony") return 40 * t * t;
  const u = t <= 0.5 ? t * 2 : (1 - t) * 2;
  return (22 * (u * (1 - 3 * u * u + 2 * u * u * u))) / 0.26;
}

function edge(member: Member, offset: number, from: number, to: number, bent: boolean): string {
  const x0 = member === "balcony" ? 80 : 30;
  const len = member === "balcony" ? 200 : 260;
  return Array.from({ length: 41 }, (_, i) => {
    const t = from + ((to - from) * i) / 40;
    const y = 50 + offset + (bent ? bend(member, t) : 0);
    return `${r2(x0 + len * t)},${r2(y)}`;
  }).join(" ");
}

export function SteelPlacer() {
  const [member, setMember] = useState<Member>("span");
  const [pick, setPick] = useState<Face | null>(null);
  const m = MEMBERS[member];
  const bent = pick !== null;
  const top = edge(member, 0, 0, 1, bent);
  const bottom = edge(member, 34, 0, 1, bent).split(" ").reverse().join(" ");
  const stretched = m.answer === "top" ? 0 : 34;
  const supports = member === "span" ? [30, 290] : member === "support" ? [30, 160, 290] : [];

  return (
    <Figure
      title="Where does the steel go?"
      caption="Choose a member, then tap top or bottom. The member bends (much more than a real one) and shows the stretched side."
      controls={
        <Segmented
          label="Member"
          value={member}
          onChange={(v: Member) => {
            setMember(v);
            setPick(null);
          }}
          options={[
            { value: "span", label: "Middle" },
            { value: "support", label: "Support" },
            { value: "balcony", label: "Balcony" },
          ]}
        />
      }
    >
      <p className="mb-2 text-sm font-medium">{m.ask}</p>
      <svg viewBox="0 0 320 150" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={m.ask}>
        {member === "balcony" && <rect x={48} y={20} width={32} height={120} fill={C.faint} />}
        {supports.map((x) => (
          <polygon key={x} points={`${x},84 ${x - 12},112 ${x + 12},112`} fill={C.muted} />
        ))}
        <polygon points={`${top} ${bottom}`} fill="#c5cbd3" stroke="#6b7280" strokeWidth={1} />
        {bent && <polyline points={edge(member, stretched, m.from, m.to, true)} fill="none" stroke={C.orange} strokeWidth={5} />}
        {pick !== null && (
          <polyline points={edge(member, pick === "top" ? 8 : 26, m.from, m.to, true)} fill="none" stroke={C.ink} strokeWidth={3} />
        )}
        <text x={160} y={14} textAnchor="middle" fontSize={12} fill={C.muted}>
          load pushes down ↓
        </text>
        <text x={160} y={142} textAnchor="middle" fontSize={12} fill={C.muted}>
          {bent ? "orange = stretched side, dark line = your bars" : "not bent yet"}
        </text>
      </svg>
      <div className="mt-2 flex justify-center gap-2">
        <Button variant={pick === "top" ? "primary" : "secondary"} onClick={() => setPick("top")}>
          Bars at the top
        </Button>
        <Button variant={pick === "bottom" ? "primary" : "secondary"} onClick={() => setPick("bottom")}>
          Bars at the bottom
        </Button>
      </div>
      {pick !== null && (
        <Verdict ok={pick === m.answer}>
          {pick === m.answer ? m.why : `${m.why} Your bars are on the other side, so the concrete takes the pull alone, and it is weak at that.`}
        </Verdict>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. mix for a pour */

export function MixForPour() {
  const slab = slabConcrete().m3;
  const [vol, setVol] = useState(Math.round(slab * 10) / 10);
  const [extra, setExtra] = useState(false);
  const water = RCC_WATER_PER_BAG_L.mild;
  const mix = concreteMaterials(vol, 1.5, 3, water);
  const samples = cubeSamples(vol);

  return (
    <Figure
      title="M20 mix for one pour"
      caption="Slide the volume of concrete. These are estimates for ordering (1 cement : 1.5 sand : 3 stone by volume), worked out with builders' thumb figures. They are not a mix design. The water limit is 0.55 of the cement by weight, for reinforced concrete in mild exposure (IS 456 Table 5). The nominal-mix table's own top figure for M20 is 30 litres a bag (Table 9)."
      controls={
        <div className="space-y-3">
          <Slider
            label="Concrete to pour"
            value={vol}
            onChange={setVol}
            min={0.5}
            max={20}
            step={0.1}
            format={(v) => `${fmt(v, 1)} m³ = ${fmt(v * CFT_PER_M3, 0)} cu ft`}
          />
          <Toggle label="Add two extra buckets of water" checked={extra} onChange={setExtra} />
        </div>
      }
    >
      <p className="mb-2 text-sm">
        For scale: one floor slab of the sample house, the slab alone, is about {fmt(slab, 1)} m³.
      </p>
      <Readouts cols={2}>
        <Readout label="Cement" value={`${fmt(mix.cementBags, 1)} bags`} sub="of 50 kg" />
        <Readout label="Most water" value={`${fmt(mix.waterMaxL ?? 0, 0)} L`} sub={`${water} L a bag`} color={extra ? C.red : C.blue} />
        <Readout label="Sand" value={`${fmt(mix.sandM3, 2)} m³`} sub={`${fmt(mix.sandM3 * CFT_PER_M3, 0)} cu ft`} />
        <Readout label="Stone chips" value={`${fmt(mix.stoneM3, 2)} m³`} sub={`${fmt(mix.stoneM3 * CFT_PER_M3, 0)} cu ft`} />
        <Readout label="Cube samples" value={samples} sub="least number" />
        <Readout label="Test cubes" value={samples * CUBES_PER_SAMPLE} sub={`${CUBES_PER_SAMPLE} a sample`} />
      </Readouts>
      <div className="mt-3 text-xs">Water in the mix (the dark line is the limit; not to scale)</div>
      <div className="relative mt-1 h-5 w-full rounded bg-zinc-500/15">
        <div className="h-5 rounded-l" style={{ width: "80%", backgroundColor: C.blue }} />
        {extra && <div className="absolute top-0 h-5 rounded-r" style={{ left: "80%", width: "14%", backgroundColor: C.red }} />}
        <div className="absolute -top-1 h-7" style={{ left: "80%", width: "2px", backgroundColor: C.ink }} />
      </div>
      <Verdict ok={!extra}>
        {extra
          ? "Over the limit: weaker concrete. The full water was already measured in, so two more buckets go past it."
          : "Water is measured and stays at or under the limit."}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. cover */

type Part = "footing" | "column" | "slab";
type Place = "inside" | "rain" | "soil";

const PLACES: Record<Part, Place[]> = { footing: ["soil"], column: ["inside", "rain", "soil"], slab: ["inside", "rain"] };
const PLACE_LABEL: Record<Place, string> = { inside: "Inside", rain: "In rain", soil: "In soil" };
const PART_LABEL: Record<Part, string> = { footing: "Footing", column: "Column", slab: "Slab/beam" };
const PLACE_FILL: Record<Place, string> = { inside: "#fdf6e3", rain: "#dbeafe", soil: "#e9dcc6" };

export function CoverPicker() {
  const [part, setPart] = useState<Part>("footing");
  const [chosen, setChosen] = useState<Place>("soil");
  const place = PLACES[part].includes(chosen) ? chosen : PLACES[part][0];
  const exp = EXPOSURE[place === "inside" ? 0 : 1];
  const row = COVER[part === "footing" ? 0 : part === "column" ? 1 : place === "inside" ? 2 : 3];
  const mm = Number(row.coverMm);
  const h = mm * 1.6;
  const face = 140;
  const linkY = face - h - 4;

  return (
    <Figure
      title="Cover for each member"
      caption="Pick a member and where it is. The outside face is drawn at the bottom. The orange line is the cover: from that face to the nearest steel."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Member"
            value={part}
            onChange={(v: Part) => setPart(v)}
            options={(["footing", "column", "slab"] as Part[]).map((p) => ({ value: p, label: PART_LABEL[p] }))}
          />
          <Segmented
            label="Where it is"
            value={place}
            onChange={(v: Place) => setChosen(v)}
            options={PLACES[part].map((p) => ({ value: p, label: PLACE_LABEL[p] }))}
          />
        </div>
      }
    >
      <svg
        viewBox="0 0 320 180"
        className="mx-auto block h-auto w-full max-w-sm"
        role="img"
        aria-label={`${PART_LABEL[part]} ${PLACE_LABEL[place]}: ${mm} millimetres of cover`}
      >
        <rect x={20} y={10} width={280} height={face - 10} fill="#c5cbd3" />
        <rect x={20} y={face} width={280} height={32} fill={PLACE_FILL[place]} />
        <rect x={20} y={linkY - 4} width={220} height={8} rx={4} fill="#374151" />
        {[60, 130, 200].map((x) => (
          <circle key={x} cx={x} cy={r2(linkY - 15)} r={11} fill="#4b5563" />
        ))}
        <rect x={84} y={r2(linkY + 4)} width={24} height={r2(h)} fill="#f4f4f5" stroke="#52525b" />
        <line x1={256} y1={r2(linkY + 4)} x2={256} y2={face} stroke={C.orange} strokeWidth={3} />
        <line x1={244} y1={r2(linkY + 4)} x2={268} y2={r2(linkY + 4)} stroke={C.orange} strokeWidth={2} />
        <line x1={244} y1={face} x2={268} y2={face} stroke={C.orange} strokeWidth={2} />
        <text x={264} y={r2(linkY + 4 + h / 2 + 4)} fontSize={13} fontWeight={700} fill="#1f2937">
          {mm} mm
        </text>
        <text x={116} y={r2(linkY + 4 + h / 2 + 4)} fontSize={11} fill="#1f2937">
          cover block
        </text>
        <text x={160} y={161} textAnchor="middle" fontSize={12} fill="#1f2937">
          {PLACE_LABEL[place].toLowerCase()}: {exp.exposure.toLowerCase()} exposure
        </text>
      </svg>
      <Readouts cols={2}>
        <Readout label="Cover for this member" value={`${mm} mm`} sub={`IS 456 ${row.cite}`} color={C.orange} />
        <Readout label="Least grade here" value={exp.minGrade} sub="IS 456 Table 5" />
      </Readouts>
      <p className="mt-2 text-sm">
        {row.rule} {COVER_TOLERANCE}
      </p>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{COVER_NOTE}</p>
      {mm > exp.coverMm && (
        <p className="mt-1 text-sm">
          {exp.exposure} exposure alone asks {exp.coverMm} mm. This member has its own, larger figure, so that one is used.
        </p>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. when can the supports go */

type Cement = "OPC" | "PPC" | "PSC";
type Span = "short" | "long";

export function StripDays() {
  const [day, setDay] = useState(3);
  const [cement, setCement] = useState<Cement>("OPC");
  const [hot, setHot] = useState(false);
  const [slabSpan, setSlabSpan] = useState<Span>("short");
  const [beamSpan, setBeamSpan] = useState<Span>("short");
  const keys = ["sides", "slab-soffit", "beam-soffit", `slab-props-${slabSpan}`, `beam-props-${beamSpan}`];
  const rows = STRIP_TIMES.filter((s) => keys.includes(s.key));
  const cure = curingDays(cement, hot);
  const left = Math.max(0, cure - day);
  const waiting = rows.filter((s) => day < s.days).length;
  const opc = cement === "OPC";

  return (
    <Figure
      title="When can the supports go?"
      caption="Slide the days since the pour. The times are for ordinary Portland cement (OPC), 15°C or warmer, cured properly."
      controls={
        <div className="space-y-3">
          <Slider label="Days since the pour" value={day} onChange={setDay} min={0} max={28} step={1} format={(v) => `day ${v}`} />
          <Segmented
            label="Cement"
            value={cement}
            onChange={(v: Cement) => setCement(v)}
            options={[
              { value: "OPC", label: "OPC" },
              { value: "PPC", label: "PPC" },
              { value: "PSC", label: "PSC" },
            ]}
          />
          <Segmented
            label="Slab span"
            value={slabSpan}
            onChange={(v: Span) => setSlabSpan(v)}
            options={[
              { value: "short", label: "Up to 4.5 m" },
              { value: "long", label: "Over 4.5 m" },
            ]}
          />
          <Segmented
            label="Beam span"
            value={beamSpan}
            onChange={(v: Span) => setBeamSpan(v)}
            options={[
              { value: "short", label: "Up to 6 m" },
              { value: "long", label: "Over 6 m" },
            ]}
          />
          <Toggle label="Hot, dry weather" checked={hot} onChange={setHot} />
        </div>
      }
    >
      <ul className="space-y-2">
        {rows.map((s) => {
          const done = day >= s.days;
          const color = !done ? C.red : opc ? C.green : C.orange;
          return (
            <li key={s.key} className="rounded-lg border-l-4 bg-zinc-500/10 px-3 py-2 text-sm" style={{ borderLeftColor: color }}>
              <div className="font-medium">{s.what}</div>
              <div>
                {s.time}
                {s.note ? `. ${s.note}` : ""}
              </div>
              <div className="font-semibold" style={{ color }}>
                {!done ? "Wait" : opc ? "May go" : "OPC time is over: ask the engineer"}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label={opc ? "Still waiting" : "Still inside the OPC time"} value={`${waiting} of ${rows.length}`} color={waiting ? C.red : opc ? C.green : C.orange} />
          <Readout
            label="Curing days left"
            value={left}
            sub={`at least ${cure} days`}
            color={left ? C.blue : C.green}
          />
        </Readouts>
      </div>
      <p className="mt-2 text-sm">
        {left ? "Keep it wet. " : "The least curing time is over. "}
        {opc ? "" : `${STRIP_NOTE} For blended cement ${CURING.recommendedBlendedDays} days of curing are recommended.`}
      </p>
    </Figure>
  );
}
