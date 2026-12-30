"use client";

import { useMemo, useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Legend, Plot } from "@/components/viz/plot";
import { APPLICANTS, FEATURE, FEATURES, chance, partialDependence, score, type Applicant, type FeatureKey } from "../loan-model";
import { mulberry32, randn } from "@/lib/rng";
import { clamp, mean } from "@/lib/stats";

const featureOptions = FEATURES.map((f) => ({ value: f.key, label: f.label }));

/** All the values a slider for this feature can take. */
const gridOf = (key: FeatureKey): number[] => {
  const f = FEATURE[key];
  return Array.from({ length: Math.round((f.max - f.min) / f.step) + 1 }, (_, i) => f.min + i * f.step);
};

const pad = (lo: number, hi: number): [number, number] => [lo - (hi - lo) * 0.04, hi + (hi - lo) * 0.04];

const pointString = (s: { x: (v: number) => number; y: (v: number) => number }, pts: [number, number][]) =>
  pts.map(([x, y]) => `${s.x(x)},${s.y(y)}`).join(" ");

/* ------------------------------------------------------------------ 1. Build the curve */

/** A comfortable reference applicant, used only to read the rule inside the model's score. */
const REFERENCE: Applicant = { income: 50, debt: 20, history: 10, late: 0 };

type Seen = Record<FeatureKey, number[]>;

export function BuildThePdp() {
  const [key, setKey] = useState<FeatureKey>("debt");
  const [values, setValues] = useState<Applicant>({ income: 40, debt: 20, history: 3, late: 1 });
  const [seen, setSeen] = useState<Seen>({ income: [40], debt: [20], history: [3], late: [1] });
  const [rule, setRule] = useState(false);

  const f = FEATURE[key];
  const value = values[key];
  const grid = useMemo(() => gridOf(key), [key]);
  const curve = useMemo(() => new Map(grid.map((v) => [v, partialDependence(key, v) * 100])), [key, grid]);
  const answers = useMemo(() => APPLICANTS.map((a) => chance({ ...a, [key]: value }) * 100), [key, value]);
  const rug = useMemo(() => Array.from(new Set(APPLICANTS.map((a) => a[key]))).map((v) => [v, APPLICANTS.filter((a) => a[key] === v).length]), [key]);
  const inside = useMemo(() => grid.map((v): [number, number] => [v, score({ ...REFERENCE, [key]: v }) - score({ ...REFERENCE, [key]: f.min })]), [key, grid, f.min]);

  const drawn = grid.filter((v) => seen[key].includes(v));
  const average = curve.get(value) ?? 0;
  const xDomain = pad(f.min, f.max);

  const move = (v: number) => {
    const from = values[key];
    const between = grid.filter((g) => g >= Math.min(from, v) && g <= Math.max(from, v));
    setValues({ ...values, [key]: v });
    setSeen({ ...seen, [key]: Array.from(new Set([...seen[key], ...between])) });
  };

  const note: Record<FeatureKey, string> = {
    income: "Income helps a lot at first, then the curve flattens. An extra ₹10k matters much more at ₹25k than at ₹90k.",
    debt: "The curve is almost level at low debt, falls off a cliff around 40%, then levels out again.",
    history: "Each extra year helps until year 8. After that the curve is almost flat.",
    late: "Each of the first few late payments costs a lot. From 4 onwards nothing more changes.",
  };

  return (
    <Figure
      title="Build the curve yourself"
      caption="Each small dot is one of the 240 made-up applicants. The big dot is the average of all 240. The short marks on the bottom show where real applicants are: taller mark, more people."
      controls={
        <ControlGrid cols={2}>
          <Segmented label="Which column do we move?" options={featureOptions} value={key} onChange={(v) => setKey(v as FeatureKey)} size="sm" />
          <Slider label={`Give everyone this ${f.label.toLowerCase()}`} value={value} onChange={move} min={f.min} max={f.max} step={f.step} format={f.format} hint="Sweep from one end to the other." />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => setSeen({ ...seen, [key]: grid })}>
              Draw the whole curve
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSeen({ ...seen, [key]: [value] })}>
              Clear
            </Button>
          </div>
          <Toggle label="Show the rule inside the model" checked={rule} onChange={setRule} />
        </ControlGrid>
      }
    >
      <Plot x={xDomain} y={[0, 100]} height={320} xLabel={f.label} yLabel="chance of repaying (%)" ariaLabel={`Answers for all applicants when ${f.label} is set to ${value}, and the average curve so far`}>
        {(s) => (
          <g>
            {rug.map(([v, n]) => (
              <line key={v} x1={s.x(v)} x2={s.x(v)} y1={s.bottom} y2={s.bottom - Math.min(18, 2 + n)} stroke={C.muted} strokeWidth={1.5} />
            ))}
            {answers.map((p, i) => (
              <circle key={i} cx={s.x(value) + ((i * 37) % 17) - 8} cy={s.y(p)} r={2} fill={f.color} opacity={0.3} />
            ))}
            {drawn.length > 1 && <polyline points={pointString(s, drawn.map((v) => [v, curve.get(v) ?? 0]))} fill="none" stroke={C.ink} strokeWidth={2.5} />}
            {drawn.map((v) => (
              <circle key={v} cx={s.x(v)} cy={s.y(curve.get(v) ?? 0)} r={2} fill={C.ink} />
            ))}
            <circle cx={s.x(value)} cy={s.y(average)} r={7} fill={C.ink} stroke="#ffffff" strokeWidth={2} />
          </g>
        )}
      </Plot>
      <Legend
        items={[
          { label: "one applicant's new answer", color: f.color },
          { label: "the average (the curve)", color: C.ink },
        ]}
      />
      {rule && (
        <>
          <p className="mt-3 text-sm">
            The rule inside the model, for this column only. The unit is the model&apos;s inner score (log-odds), not a percentage. Compare the shape, not the height.
          </p>
          <Plot x={xDomain} y={[Math.min(...inside.map((p) => p[1])) - 0.2, Math.max(...inside.map((p) => p[1])) + 0.2]} height={180} xLabel={f.label} yLabel="score change" ariaLabel={`The rule inside the model for ${f.label}`}>
            {(s) => <polyline points={pointString(s, inside)} fill="none" stroke={f.color} strokeWidth={2.5} />}
          </Plot>
        </>
      )}
      <Readouts cols={3}>
        <Readout label="Everyone gets" value={f.format(value)} color={f.color} />
        <Readout label="Average answer" value={`${average.toFixed(1)}%`} />
        <Readout label="Real applicants with this value" value={String(APPLICANTS.filter((a) => a[key] === value).length)} sub="out of 240" />
      </Readouts>
      <Narration>{note[key]}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. ICE lines */

type Line = { group: number; ys: [number, number][] };

/** 12 applicants with a short history (0–3 years), 12 in the middle, 12 with a long one (10+ years). */
const historyGroup = (a: Applicant) => (a.history <= 3 ? 0 : a.history >= 10 ? 2 : 1);
const lateGroup = (a: Applicant) => (a.late === 0 ? 2 : a.late === 1 ? 1 : 0);

function sample(groupOf: (a: Applicant) => number): { a: Applicant; group: number }[] {
  return [0, 1, 2].flatMap((g) =>
    APPLICANTS.filter((a) => groupOf(a) === g)
      .slice(0, 12)
      .map((a) => ({ a, group: g })),
  );
}

/** Toy data: chance of buying (%) against messages a week. 15 new and 15 old customers. */
const TWO_GROUPS: Line[] = [0, 2].flatMap((group) =>
  Array.from({ length: 15 }, (_, i) => ({
    group,
    ys: Array.from({ length: 11 }, (_, m): [number, number] => [m, (group === 0 ? 10 + 8 * m : 90 - 8 * m) + (i - 7)]),
  })),
);

const PROBES: Record<FeatureKey, [number, number]> = { income: [30, 90], debt: [20, 60], history: [0, 8], late: [0, 2] };
const GROUP_COLORS = [C.orange, C.muted, C.blue];

const averageLine = (lines: Line[]): [number, number][] => lines[0].ys.map(([x], j) => [x, mean(lines.map((l) => l.ys[j][1]))]);

export function IceLines() {
  const [data, setData] = useState<"loan" | "toy">("loan");
  const [key, setKey] = useState<FeatureKey>("late");
  const [centred, setCentred] = useState(false);
  const [coloured, setColoured] = useState(false);

  const loan = data === "loan";
  const byLate = key === "history";

  const raw: Line[] = useMemo(() => {
    if (!loan) return TWO_GROUPS;
    const grid = gridOf(key);
    return sample(key === "history" ? lateGroup : historyGroup).map(({ a, group }) => ({
      group,
      ys: grid.map((v): [number, number] => [v, chance({ ...a, [key]: v }) * 100]),
    }));
  }, [loan, key]);

  const lines = centred ? raw.map((l) => ({ group: l.group, ys: l.ys.map(([x, y]): [number, number] => [x, y - l.ys[0][1]]) })) : raw;
  const pdp = averageLine(lines);
  const all = lines.flatMap((l) => l.ys.map((p) => p[1]));
  const yDomain: [number, number] = centred ? [Math.min(0, ...all) - 5, Math.max(0, ...all) + 5] : [0, 100];
  const xs = raw[0].ys.map((p) => p[0]);
  const xDomain = pad(xs[0], xs[xs.length - 1]);

  const names = !loan ? ["new customers", "", "old customers"] : byLate ? ["2+ late payments", "1 late payment", "no late payment"] : ["short history (0–3 years)", "middle (4–9 years)", "long history (10+ years)"];
  const groups = loan ? [0, 1, 2] : [0, 2];

  const [from, to] = PROBES[key];
  const changes = loan
    ? groups.map((g) => {
        const rows = APPLICANTS.filter((a) => (byLate ? lateGroup(a) : historyGroup(a)) === g);
        return { g, n: rows.length, change: (partialDependence(key, to, rows) - partialDependence(key, from, rows)) * 100 };
      })
    : [];

  const story = !loan
    ? "Every line is steep, but half go up and half go down. The average of the two halves is a flat line at 50%. The flat line hides everything."
    : key === "late"
      ? "Colour the lines. The orange people (short history) lose far more for the same late payments. That is an interaction: the effect of one column depends on another."
      : "Each line is one person. They share a general shape but sit at different heights and drop or rise by different amounts.";

  return (
    <Figure
      title="One line per person"
      caption={loan ? "36 of the made-up applicants, 12 from each group. The thick black line is the average of the lines you see: the partial dependence curve." : "A second toy model, also made up: chance of buying against marketing messages a week, for 15 new and 15 old customers."}
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Model"
            options={[
              { value: "loan", label: "Loan model" },
              { value: "toy", label: "Two opposite groups" },
            ]}
            value={data}
            onChange={(v) => setData(v as "loan" | "toy")}
            size="sm"
          />
          {loan ? <Segmented label="Column we move" options={featureOptions} value={key} onChange={(v) => setKey(v as FeatureKey)} size="sm" /> : <div className="text-sm">Column we move: messages a week.</div>}
          <Toggle label="Start all lines at 0 (centred)" checked={centred} onChange={setCentred} />
          <Toggle label={!loan ? "Colour by customer type" : byLate ? "Colour by late payments" : "Colour by credit history"} checked={coloured} onChange={setColoured} />
        </ControlGrid>
      }
    >
      <Plot x={xDomain} y={yDomain} height={320} xLabel={loan ? FEATURE[key].label : "messages a week"} yLabel={centred ? "change from the left end" : loan ? "chance of repaying (%)" : "chance of buying (%)"} ariaLabel="One thin line per person and a thick average line">
        {(s) => (
          <g>
            {centred && <line x1={s.left} x2={s.right} y1={s.y(0)} y2={s.y(0)} stroke={C.faint} />}
            {lines.map((l, i) => (
              <polyline key={i} points={pointString(s, l.ys)} fill="none" stroke={coloured ? GROUP_COLORS[l.group] : C.faint} strokeWidth={1.2} opacity={0.6} />
            ))}
            {coloured &&
              groups.map((g) => (
                <polyline key={g} points={pointString(s, averageLine(lines.filter((l) => l.group === g)))} fill="none" stroke={GROUP_COLORS[g]} strokeWidth={3} strokeDasharray="6 4" />
              ))}
            <polyline points={pointString(s, pdp)} fill="none" stroke={C.ink} strokeWidth={4} />
          </g>
        )}
      </Plot>
      <Legend
        items={[
          { label: "average of all lines (PDP)", color: C.ink },
          ...(coloured ? groups.map((g) => ({ label: names[g], color: GROUP_COLORS[g] })) : [{ label: "one person (ICE)", color: C.faint }]),
        ]}
      />
      {loan && (
        <Readouts cols={3}>
          {changes.map((c) => (
            <Readout key={c.g} label={names[c.g]} value={`${c.change > 0 ? "+" : "−"}${Math.abs(c.change).toFixed(1)}`} color={GROUP_COLORS[c.g]} sub={`points, ${FEATURE[key].label.toLowerCase()} ${from} → ${to}, all ${c.n}`} />
          ))}
        </Readouts>
      )}
      <Narration>{story}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. Impossible flats */

const N_FLATS = 140;
const EDGES = Array.from({ length: 9 }, (_, i) => 20 + 12.5 * i);
/** The usual number of rooms for a flat of this size. */
const usualRooms = (size: number) => 1 + (4 * (size - 20)) / 100;

const SEEDS = (() => {
  const rng = mulberry32(1234);
  return Array.from({ length: N_FLATS }, () => ({ size: 20 + 100 * rng(), free: 1 + 4 * rng(), noise: randn(rng) }));
})();

type Flat = { size: number; rooms: number };

const makeFlats = (link: number): Flat[] =>
  SEEDS.map(({ size, free, noise }) => ({
    size,
    rooms: clamp(usualRooms(size) + (1 - link) * (free - usualRooms(size)) + 0.2 * link * noise, 1, 5),
  }));

const gap = (size: number, rooms: number) => rooms - usualRooms(size);

/**
 * The toy price model (₹ lakh). Near the flats it learned from it follows 10 + 0.8 × size + 2 × rooms.
 * Far from all of them it guesses badly: too high for small flats with many rooms, too low for big flats with few.
 */
function priceModel(size: number, rooms: number, limit: number): number {
  const g = gap(size, rooms);
  return 10 + 0.8 * size + 2 * rooms + Math.sign(g) * 15 * Math.max(0, Math.abs(g) - limit);
}

function correlation(flats: Flat[]): number {
  const ms = mean(flats.map((f) => f.size));
  const mr = mean(flats.map((f) => f.rooms));
  let top = 0;
  let a = 0;
  let b = 0;
  for (const f of flats) {
    top += (f.size - ms) * (f.rooms - mr);
    a += (f.size - ms) ** 2;
    b += (f.rooms - mr) ** 2;
  }
  return top / Math.sqrt(a * b);
}

const bandOf = (size: number) => clamp(Math.floor((size - 20) / 12.5), 0, 7);

/** Straight-line reading between the band edges. */
const along = (values: number[], size: number) => {
  const k = bandOf(size);
  const t = (size - EDGES[k]) / 12.5;
  return values[k] + t * (values[k + 1] - values[k]);
};

function study(link: number) {
  const flats = makeFlats(link);
  const limit = Math.max(...flats.map((f) => Math.abs(gap(f.size, f.rooms)))) + 0.6;
  const model = (size: number, rooms: number) => priceModel(size, rooms, limit);
  const sizes = Array.from({ length: 41 }, (_, i) => 20 + 2.5 * i);
  const pdpAt = (v: number) => mean(flats.map((f) => model(v, f.rooms)));
  const meanRooms = mean(flats.map((f) => f.rooms));

  // ALE: average the small moves inside each band, add them up, then centre on the average prediction.
  const summed = [0];
  for (let k = 0; k < 8; k++) {
    const inBand = flats.filter((f) => bandOf(f.size) === k);
    const step = inBand.length ? mean(inBand.map((f) => model(EDGES[k + 1], f.rooms) - model(EDGES[k], f.rooms))) : 0;
    summed.push(summed[k] + step);
  }
  const shift = mean(flats.map((f) => model(f.size, f.rooms))) - mean(flats.map((f) => along(summed, f.size)));
  const ale = summed.map((v) => v + shift);

  return {
    flats,
    limit,
    pdpAt,
    ale,
    pdp: sizes.map((v): [number, number] => [v, pdpAt(v)]),
    truth: sizes.map((v): [number, number] => [v, 10 + 0.8 * v + 2 * meanRooms]),
    meanRooms,
  };
}

export function ImpossiblePeople() {
  const [link, setLink] = useState(0.9);
  const [size, setSize] = useState(25);
  const [method, setMethod] = useState<"pdp" | "ale">("pdp");

  const { flats, limit, pdpAt, ale, pdp, truth, meanRooms } = useMemo(() => study(link), [link]);
  const k = bandOf(size);
  const far = flats.filter((f) => Math.abs(gap(size, f.rooms)) > limit).length;
  const inBand = flats.filter((f) => bandOf(f.size) === k);
  const pdpNow = pdpAt(size);
  const aleNow = along(ale, size);
  const truthNow = 10 + 0.8 * size + 2 * meanRooms;
  const isPdp = method === "pdp";

  return (
    <Figure
      title="The flats that cannot exist"
      caption="140 made-up flats. The top chart shows which flats each method asks the price model about. The bottom chart shows the curve each method draws for flat size."
      controls={
        <ControlGrid cols={2}>
          <Slider label="How strongly size and rooms are linked" value={link} onChange={setLink} min={0} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} hint="0%: any size can have any number of rooms." />
          <Slider label="Value on the size axis" value={size} onChange={setSize} min={20} max={120} step={2.5} format={(v) => `${v} m²`} />
          <Segmented
            label="Show the questions asked by"
            options={[
              { value: "pdp", label: "PDP" },
              { value: "ale", label: "ALE" },
            ]}
            value={method}
            onChange={(v) => setMethod(v as "pdp" | "ale")}
          />
        </ControlGrid>
      }
    >
      <Plot x={[15, 125]} y={[0, 6]} height={300} xLabel="size (m²)" yLabel="rooms" ariaLabel="Scatter plot of flat size and rooms, with the made-up questions of the chosen method">
        {(s) => (
          <g>
            {!isPdp && <rect x={s.x(EDGES[k])} y={s.top} width={s.x(EDGES[k + 1]) - s.x(EDGES[k])} height={s.bottom - s.top} fill={C.orange} opacity={0.12} />}
            {flats.map((f, i) => (
              <circle key={i} cx={s.x(f.size)} cy={s.y(f.rooms)} r={3} fill={C.muted} opacity={0.55} />
            ))}
            {isPdp
              ? flats.map((f, i) => {
                  const bad = Math.abs(gap(size, f.rooms)) > limit;
                  return <circle key={i} cx={s.x(size)} cy={s.y(f.rooms)} r={bad ? 4 : 3} fill={bad ? C.red : C.blue} opacity={0.8} />;
                })
              : inBand.map((f, i) => (
                  <g key={i}>
                    <line x1={s.x(EDGES[k])} x2={s.x(EDGES[k + 1])} y1={s.y(f.rooms)} y2={s.y(f.rooms)} stroke={C.orange} strokeWidth={1.5} />
                    <circle cx={s.x(f.size)} cy={s.y(f.rooms)} r={3.5} fill={C.orange} />
                  </g>
                ))}
          </g>
        )}
      </Plot>
      <Legend
        items={
          isPdp
            ? [
                { label: "real flat", color: C.muted },
                { label: "PDP question near real flats", color: C.blue },
                { label: "far from every real flat", color: C.red },
              ]
            : [
                { label: "real flat", color: C.muted },
                { label: "flats in the band, moved edge to edge", color: C.orange },
              ]
        }
      />
      <Plot x={[15, 125]} y={[0, 140]} height={260} xLabel="size (m²)" yLabel="price (₹ lakh)" ariaLabel="Price curves by size: the honest rule, the PDP and ALE">
        {(s) => (
          <g>
            <line x1={s.x(size)} x2={s.x(size)} y1={s.top} y2={s.bottom} stroke={C.faint} strokeDasharray="3 3" />
            <polyline points={pointString(s, pdp)} fill="none" stroke={C.blue} strokeWidth={3} />
            <polyline points={pointString(s, EDGES.map((z, i) => [z, ale[i]]))} fill="none" stroke={C.orange} strokeWidth={5} />
            <polyline points={pointString(s, truth)} fill="none" stroke={C.ink} strokeWidth={1.5} strokeDasharray="6 4" />
            <circle cx={s.x(size)} cy={s.y(pdpNow)} r={5} fill={C.blue} />
            <circle cx={s.x(size)} cy={s.y(aleNow)} r={5} fill={C.orange} />
          </g>
        )}
      </Plot>
      <Legend
        items={[
          { label: "PDP", color: C.blue },
          { label: "ALE (plus the average price)", color: C.orange },
          { label: "the rule real flats follow", color: C.ink, dash: true },
        ]}
      />
      <Readouts cols={4}>
        <Readout label="Correlation" value={correlation(flats).toFixed(2)} sub="size with rooms" />
        <Readout label="Impossible flats" value={`${isPdp ? far : 0}`} sub={isPdp ? `of ${N_FLATS} PDP questions` : `${inBand.length} real flats used`} color={C.red} />
        <Readout label="PDP here" value={`₹${pdpNow.toFixed(1)}L`} color={C.blue} sub={`rule: ₹${truthNow.toFixed(1)}L`} />
        <Readout label="ALE here" value={`₹${aleNow.toFixed(1)}L`} color={C.orange} />
      </Readouts>
      <Narration>
        {link < 0.3
          ? "The columns are almost unrelated. Every PDP question looks like a real flat, so PDP and ALE agree with the rule."
          : link < 0.6
            ? "The columns are starting to move together. Move the size to either end and watch the corners of the top chart empty out."
            : "Strong link. At small sizes the PDP asks about tiny flats with many rooms, gets wild guesses, and draws the price too high. At large sizes it draws it too low. ALE stays on the rule."}
      </Narration>
    </Figure>
  );
}
