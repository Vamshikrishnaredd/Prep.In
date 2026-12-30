"use client";

import { useState } from "react";
import { HousePlan, PlanKey } from "@/components/build/house-plan";
import { C } from "@/components/viz/colors";
import { ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { bermWidth, concreteMaterials, cubeSamples, CUBES_PER_SAMPLE, EXCAVATION, FOOTING_RULES, ftToM, mToFt, MM_PER_FT } from "@/lib/build/rules";
import { COLUMNS, footingConcrete, HOUSE, pitVolume, PLOT, STRUCT, STRUCT_NOTE, toPlot, type SampleColumn } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";

const r = (v: number) => Math.round(v * 1000) / 1000;
const COVER_MM = 50;
const BED_FT = STRUCT.pccIn / 12;

/* ------------------------------------------------------------------ 1. a pit, cut open */

export function PitCutFigure() {
  const [depth, setDepth] = useState<number>(STRUCT.pitDepthFt);
  const side = STRUCT.footingFt;
  const berm = bermWidth(depth);
  const metres = ftToM(depth);
  const deepEnough = metres >= EXCAVATION.minDepthM.value;
  const needsSupport = metres > EXCAVATION.deep.overM;
  const inTypical = metres >= EXCAVATION.typicalDepthM.low && metres <= EXCAVATION.typicalDepthM.high;

  const bedTop = depth - BED_FT;
  const padTop = bedTop - STRUCT.footingThickFt;
  const mesh = bedTop - COVER_MM / MM_PER_FT;
  const heapX = side + berm;
  const heapH = 0.8 + depth * 0.2;
  const colW = STRUCT.columnIn[0] / 12;
  const colL = side / 2 - colW / 2;

  return (
    <Figure
      title="A pit, cut open"
      caption={`Slide the depth. Watch the heap move back and the two verdicts change. The sample pit is ${ftIn(side)} wide and ${ftIn(STRUCT.pitDepthFt)} deep. ${STRUCT_NOTE}`}
      controls={<Slider label="Depth of the pit" value={depth} onChange={setDepth} min={1.5} max={6.5} step={0.5} format={(v) => `${ftIn(v)} (${ftToM(v).toFixed(2)} m)`} />}
    >
      <svg viewBox="-1.8 -3 12.6 10.8" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={`Cut through a pit ${ftIn(depth)} deep, with the dug soil kept ${ftIn(berm)} back`}>
        <rect x={-1.8} y={0} width={12.6} height={7.8} fill="#e9dcc3" />
        <rect x={0} y={0} width={side} height={r(depth)} fill="#fbf7f0" stroke="#8a7a5c" strokeWidth={0.05} />
        <polygon points={`${r(heapX)},0 ${r(heapX + 1.6)},${r(-heapH)} ${r(heapX + 3.2)},0`} fill="#c9a36b" />
        <text x={r(heapX + 1.6)} y={-0.25} fontSize={0.4} textAnchor="middle" fill={C.ink}>
          Dug soil
        </text>
        {/* lean bed, pad */}
        <rect x={0} y={r(bedTop)} width={side} height={r(BED_FT)} fill="#cfc8bb" />
        <rect x={0} y={r(padTop)} width={side} height={STRUCT.footingThickFt} fill="#9ca3af" fillOpacity={0.55} stroke="#6b7280" strokeWidth={0.04} />
        {/* cover blocks, mesh, starter bars */}
        {[0.4, 1.3, 2.5, 3.4].map((x) => (
          <rect key={x} x={x} y={r(mesh)} width={0.2} height={r(bedTop - mesh)} fill="#52525b" />
        ))}
        <line x1={0.17} y1={r(mesh)} x2={r(side - 0.17)} y2={r(mesh)} stroke={C.red} strokeWidth={0.08} />
        {[0.3, 0.9, 1.5, 2.1, 2.7, 3.3, 3.7].map((x) => (
          <circle key={x} cx={x} cy={r(mesh - 0.08)} r={0.07} fill={C.red} />
        ))}
        <polyline points={`${r(colL - 0.45)},${r(mesh - 0.12)} ${r(colL + 0.12)},${r(mesh - 0.12)} ${r(colL + 0.12)},-0.9`} fill="none" stroke={C.red} strokeWidth={0.08} />
        <polyline points={`${r(colL + colW + 0.45)},${r(mesh - 0.12)} ${r(colL + colW - 0.12)},${r(mesh - 0.12)} ${r(colL + colW - 0.12)},-0.9`} fill="none" stroke={C.red} strokeWidth={0.08} />
        <text x={r(side / 2)} y={-1.15} fontSize={0.4} textAnchor="middle" fill={C.red}>
          Starter bars
        </text>
        {/* berm dimension */}
        <line x1={side} y1={-0.9} x2={r(heapX)} y2={-0.9} stroke={C.blue} strokeWidth={0.07} />
        <line x1={side} y1={-1.1} x2={side} y2={0} stroke={C.blue} strokeWidth={0.05} />
        <line x1={r(heapX)} y1={-1.1} x2={r(heapX)} y2={0} stroke={C.blue} strokeWidth={0.05} />
        <text x={r(side + 0.1)} y={-2.3} fontSize={0.45} fontWeight={700} fill={C.blue}>
          {`Keep back ${ftIn(berm)}`}
        </text>
        {/* depth dimension */}
        <line x1={-0.45} y1={0} x2={-0.45} y2={r(depth)} stroke={C.ink} strokeWidth={0.05} />
        <line x1={-0.65} y1={0} x2={-0.25} y2={0} stroke={C.ink} strokeWidth={0.05} />
        <line x1={-0.65} y1={r(depth)} x2={-0.25} y2={r(depth)} stroke={C.ink} strokeWidth={0.05} />
        <text transform={`translate(-0.8 ${r(depth / 2)}) rotate(-90)`} fontSize={0.45} textAnchor="middle" fill={C.ink}>
          {ftIn(depth)}
        </text>
        {/* labels at the right of the pit */}
        <g fontSize={0.38} fill={C.ink}>
          <text x={r(side + 0.2)} y={r(Math.max(0.55, mesh - 0.75))}>{`Footing pad, ${ftIn(STRUCT.footingThickFt)} thick`}</text>
          <text x={r(side + 0.2)} y={r(Math.max(1.05, mesh - 0.2))} fill={C.red}>{`Mesh, ${COVER_MM} mm cover on blocks`}</text>
          <text x={r(side + 0.2)} y={r(Math.max(1.55, mesh + 0.35))}>{`Lean concrete bed, ${STRUCT.pccIn} in`}</text>
        </g>
      </svg>
      <Readouts cols={3}>
        <Readout label="Soil kept back, at least" value={ftIn(berm)} sub="one third of the depth" />
        <Readout
          label={`Least depth, ${EXCAVATION.minDepthM.value * 100} cm`}
          value={deepEnough ? "Passes" : "Too shallow"}
          color={deepEnough ? C.green : C.red}
          sub="IS 1904:1986 cl. 7.2"
        />
        <Readout label={`Sides, over ${EXCAVATION.deep.overM} m deep`} value={needsSupport ? "Shore or slope" : `${EXCAVATION.deep.overM} m or less`} color={needsSupport ? C.orange : C.green} sub="IS 3764:1992 cl. 5.1.1" />
      </Readouts>
      <Narration>
        {inTypical
          ? `One guide gives ${EXCAVATION.typicalDepthM.low} to ${EXCAVATION.typicalDepthM.high} m (${ftIn(mToFt(EXCAVATION.typicalDepthM.low))} to ${ftIn(mToFt(EXCAVATION.typicalDepthM.high))}) for a two-storey house on firm soil. This depth is inside that range. Your engineer fixes the real figure.`
          : `One guide gives ${EXCAVATION.typicalDepthM.low} to ${EXCAVATION.typicalDepthM.high} m for a two-storey house on firm soil. This depth is outside that range. Ask the engineer why before anyone digs.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. which pit first */

type OrderKey = "dig" | "build" | "old";

/** A sweep from the north-east corner: small numbers are near the north-east. */
const fromNE = (c: SampleColumn) => HOUSE.w - c.x + c.y;
const DIG = [...COLUMNS].sort((a, b) => fromNE(a) - fromNE(b)).map((c) => c.id);
const ORDERS: Record<OrderKey, { ids: string[]; source: string; verb: string }> = {
  dig: { ids: DIG, source: "Direction from most present-day guides and a Telugu column: dig from the north-east towards the south-west. The exact path between is our own.", verb: "Dig" },
  build: { ids: [...DIG].reverse(), source: "Direction from most present-day guides and a Telugu column: fill and build from the south-west towards the north-east. The exact path between is our own.", verb: "Concrete" },
  old: {
    ids: ["C4", "B4", "A4", "A3", "A2", "A1", "B1", "C1", "C2", "C3", "B3", "B2"],
    source: "Old text: the first stone at the south-east after worship, the rest clockwise (Brihat Samhita 53.112). Pillars too are set clockwise (Matsya Purana 256.25–26). B3 and B2 are inside the house; we leave them for last, as our own choice.",
    verb: "Stone in",
  },
};

export function PitOrderFigure() {
  const [order, setOrder] = useState<OrderKey>("dig");
  const st = useStepper(COLUMNS.length, { interval: 900 });
  const cur = ORDERS[order];
  const now = COLUMNS.find((c) => c.id === cur.ids[st.i]) ?? COLUMNS[0];
  const half = STRUCT.footingFt / 2;
  const ns = now.y < HOUSE.d / 3 ? "north" : now.y > (2 * HOUSE.d) / 3 ? "south" : "middle";
  const ew = now.x < HOUSE.w / 3 ? "west" : now.x > (2 * HOUSE.w) / 3 ? "east" : "middle";
  const where = ns === "middle" ? (ew === "middle" ? "middle" : `${ew} side`) : ew === "middle" ? `${ns} side` : `${ns}-${ew}`;

  return (
    <Figure
      title="Which pit first?"
      caption={`Pick an order, then step or play. North is at the top. The pit-by-pit path is only our way to draw each rule. It is not part of the rule. On the first stone, today's practice differs from the old text: ask your family priest. ${STRUCT_NOTE}`}
      controls={
        <>
          <Segmented<OrderKey>
            value={order}
            onChange={(v) => {
              setOrder(v);
              st.reset();
            }}
            options={[
              { value: "dig", label: "Digging" },
              { value: "build", label: "Concreting" },
              { value: "old", label: "Old text" },
            ]}
          />
          <StepControls stepper={st} />
        </>
      }
    >
      <HousePlan width={300} columns footings rooms={false} ariaLabel={`Plan of the twelve pits. Step ${st.i + 1}: pit ${now.id}, ${where}.`}>
        {cur.ids.slice(0, st.i + 1).map((id, i) => {
          const c = COLUMNS.find((q) => q.id === id) ?? COLUMNS[0];
          const hot = i === st.i;
          return (
            <g key={id}>
              <rect x={r(c.x - half)} y={r(c.y - half)} width={STRUCT.footingFt} height={STRUCT.footingFt} fill={hot ? C.orange : C.aqua} fillOpacity={hot ? 0.9 : 0.45} />
              <text x={r(c.x)} y={r(c.y + 0.55)} textAnchor="middle" fontSize={1.6} fontWeight={700} fill={C.ink}>
                {i + 1}
              </text>
            </g>
          );
        })}
      </HousePlan>
      <PlanKey items={["column", "footing"]} />
      <Narration>
        <strong>{`Step ${st.i + 1} of ${COLUMNS.length}: ${cur.verb.toLowerCase()} pit ${now.id} (${where}).`}</strong> {cur.source}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. soil out, concrete in */

export function QuantityFigure() {
  const [side, setSide] = useState<number>(STRUCT.footingFt);
  const [depth, setDepth] = useState<number>(STRUCT.pitDepthFt);
  const n = COLUMNS.length;
  const soil = pitVolume(n, side, depth);
  const con = footingConcrete(n, side);
  const mix = concreteMaterials(con.padM3);
  const samples = cubeSamples(con.padM3);
  const sampleSoil = pitVolume();
  const clear = Math.min(
    ...COLUMNS.map((c) => {
      const [px, py] = toPlot(c.x, c.y);
      return Math.min(px, PLOT.w - px, py, PLOT.d - py) - side / 2;
    }),
  );

  return (
    <Figure
      title="Soil out, concrete in"
      caption={`${n} pits, each counted the same size as its pad. Pad thickness ${ftIn(STRUCT.footingThickFt)} and bed ${STRUCT.pccIn} in stay fixed. ${STRUCT_NOTE}`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="Side of each square pad" value={side} onChange={setSide} min={3} max={6} step={0.5} format={(v) => ftIn(v)} hint={`Sample: ${ftIn(STRUCT.footingFt)}`} />
          <Slider label="Depth of each pit" value={depth} onChange={setDepth} min={3} max={6} step={0.5} format={(v) => ftIn(v)} hint={`Sample: ${ftIn(STRUCT.pitDepthFt)}`} />
        </ControlGrid>
      }
    >
      <Readouts cols={3}>
        <Readout label="Soil dug" value={`${soil.m3.toFixed(1)} m³`} sub={`${Math.round(soil.cft)} cu ft (sample ${Math.round(sampleSoil.cft)})`} color={C.orange} />
        <Readout label="Lean concrete bed" value={`${con.bedM3.toFixed(2)} m³`} sub={`${Math.round(con.bedCft)} cu ft`} />
        <Readout label="Footing pads" value={`${con.padM3.toFixed(2)} m³`} sub={`${Math.round(con.padCft)} cu ft`} color={C.blue} />
        <Readout label="Bags at M20 mix" value={`${Math.ceil(mix.cementBags)} bags`} sub="rough, pads, 50 kg: not M25" />
        <Readout label="Test cubes for pads" value={samples * CUBES_PER_SAMPLE} sub={`${samples} sample(s) of ${CUBES_PER_SAMPLE}`} />
        <Readout label="Pad edge to boundary" value={clear >= 0 ? ftIn(clear) : "Outside"} sub={clear >= 0 ? "nearest one: inside the plot" : "a pad crosses the line"} color={clear >= 0 ? C.green : C.red} />
      </Readouts>
      <Narration>
        The bag count is a rough figure from the M20 site mix (1 : 1.5 : 3), not a count for M25. Buried reinforced concrete needs at least M25, a designed mix. The engineer or the ready-mix plant gives the cement for M25.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. filling back */

const LIMIT_MM = 250;

export function BackfillFigure() {
  const [layer, setLayer] = useState<number>(LIMIT_MM);
  const depthMm = Math.round(STRUCT.pitDepthFt * MM_PER_FT);
  const layers = Math.ceil(depthMm / layer);
  const ok = layer <= LIMIT_MM;
  const H = 260;

  return (
    <Figure
      title="Filling back, layer by layer"
      caption={`A pit ${ftIn(STRUCT.pitDepthFt)} (${depthMm} mm) deep, filled from the bottom to the ground. The footing and column inside it are left out of the picture.`}
      controls={<Slider label="Thickness of each loose layer" value={layer} onChange={setLayer} min={100} max={600} step={25} format={(v) => `${v} mm`} />}
    >
      <svg viewBox={`0 0 200 ${H + 20}`} className="mx-auto block h-auto w-full max-w-[220px]" role="img" aria-label={`The pit filled in ${layers} layers`}>
        {Array.from({ length: layers }, (_, i) => {
          const lo = i * layer;
          const hi = Math.min(depthMm, lo + layer);
          const y = r(10 + H - (hi / depthMm) * H);
          const h = r(((hi - lo) / depthMm) * H);
          return (
            <g key={i}>
              <rect x={40} y={y} width={120} height={h} fill={i % 2 === 0 ? "#c9a36b" : "#ddc08f"} stroke={ok ? "#8a7a5c" : C.red} strokeWidth={1} />
              <text x={100} y={r(y + h / 2 + 3.5)} fontSize={10} textAnchor="middle" fill={C.ink}>
                {i + 1}
              </text>
            </g>
          );
        })}
        <line x1={10} y1={10} x2={190} y2={10} stroke="#8a7a5c" strokeWidth={2} />
        <text x={188} y={8} fontSize={9} textAnchor="end" fill={C.muted}>
          Ground
        </text>
      </svg>
      <Readouts cols={2}>
        <Readout label="Layers, each watered and rammed" value={layers} />
        <Readout label={`Rule: at most ${LIMIT_MM} mm`} value={ok ? "Within the rule" : "Too thick"} color={ok ? C.green : C.red} sub="one guide" />
      </Readouts>
      <Narration>
        {ok ? "Each thin layer can be watered and rammed before the next one goes on. " : "Ask the mason (mestri) to use thinner layers. "}
        {FOOTING_RULES[FOOTING_RULES.length - 1].rule}
      </Narration>
    </Figure>
  );
}
