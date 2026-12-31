"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { Legend } from "@/components/viz/plot";
import { usePhone } from "@/components/viz/use-phone";
import { C } from "@/components/viz/colors";
import { fmtBits, fmtBytes } from "./_shared-a";
import { ArchCanvas, type ArchEdge, type ArchNode, type Packet } from "./_shared-b";

const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

// ------------------------------------------------------------------
// Figure A: be the player
// ------------------------------------------------------------------

const PIECE_SECONDS = 4;
const SMALL_MB = 2;
const LARGE_MB = 6;
const PIECES = 12;

type Pattern = "faster" | "steady" | "tunnel";
type Strategy = "adapt" | "small" | "large";
type Row = { speed: number; large: boolean; seconds: number; wait: number; stop: number; buffer: number };

/** Line speed (MB per second) for each of the 12 pieces. */
function speedsFor(pattern: Pattern, v: number): number[] {
  return Array.from({ length: PIECES }, (_, i) => {
    if (pattern === "faster") return i < 6 ? v / 2 : v;
    if (pattern === "tunnel") return i >= 4 && i <= 6 ? v / 4 : v;
    return v;
  });
}

/**
 * "adapt" judges by the speed of the previous piece, and starts small.
 * Check: pattern "faster", v = 2: adapt stops 0 s with 5 large pieces (average 7.3 Mbit/s);
 * always large waits 6 s at the start and stops 10 s. Pattern "tunnel", v = 2: adapt stops 5 s.
 */
function simulate(speeds: readonly number[], strategy: Strategy): Row[] {
  const rows: Row[] = [];
  let buffer = 0;
  let last: number | null = null;
  speeds.forEach((speed, i) => {
    const large: boolean = strategy === "large" || (strategy === "adapt" && last !== null && LARGE_MB / last < PIECE_SECONDS);
    const seconds: number = (large ? LARGE_MB : SMALL_MB) / speed;
    const wait = i === 0 ? seconds : 0;
    const stop = i === 0 ? 0 : Math.max(0, seconds - buffer);
    buffer = Math.max(0, buffer - seconds) + PIECE_SECONDS;
    last = speed;
    rows.push({ speed, large, seconds, wait, stop, buffer });
  });
  return rows;
}

export function BeThePlayer() {
  const [pattern, setPattern] = useState<Pattern>("faster");
  const [speed, setSpeed] = useState(2);
  const [strategy, setStrategy] = useState<Strategy>("adapt");
  const st = useStepper(PIECES + 1, { interval: 800 });
  const phone = usePhone();

  const speeds = speedsFor(pattern, speed);
  const rows = simulate(speeds, strategy);
  const n = st.i;
  const done = rows.slice(0, n);
  const stopped = done.reduce((s, r) => s + r.stop, 0);
  const larges = done.filter((r) => r.large).length;
  const average = n > 0 ? (larges * 12 + (n - larges) * 4) / n : 0;
  const now = n > 0 ? done[n - 1] : null;

  const width = phone ? 340 : 560;
  const col = (width - 4) / PIECES;
  const topBuffer = Math.max(20, ...rows.map((r) => r.buffer));

  const change = (fn: () => void) => {
    fn();
    st.reset();
  };

  return (
    <Figure
      title="Be the player"
      caption="Choose a line and a way of picking. Then press play, or step piece by piece."
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="The line"
            value={pattern}
            onChange={(v: Pattern) => change(() => setPattern(v))}
            options={[
              { value: "faster", label: "Slow, then fast" },
              { value: "steady", label: "Steady" },
              { value: "tunnel", label: "Train tunnel" },
            ]}
          />
          <Slider label="Best speed of the line" value={speed} onChange={(v) => change(() => setSpeed(v))} min={1} max={4} step={0.5} format={(v) => `${v} MB/s`} />
          <Segmented
            label="The player picks"
            value={strategy}
            onChange={(v: Strategy) => change(() => setStrategy(v))}
            options={[
              { value: "adapt", label: "Adapt" },
              { value: "small", label: "Always small" },
              { value: "large", label: "Always large" },
            ]}
          />
          <StepControls stepper={st} />
        </ControlGrid>
      }
    >
      <svg viewBox={`0 0 ${width} 232`} role="img" aria-label="For each of 12 pieces: the line speed, the size picked, and the seconds of film waiting in the buffer." className="h-auto w-full">
        <g fontSize={11} fill={C.text}>
          <text x={2} y={12}>Line speed (MB/s)</text>
          <text x={2} y={90}>Size picked: L large, S small</text>
          <text x={2} y={150}>Buffer after the piece (seconds of film)</text>
          <text x={2} y={228}>Red number: seconds the picture stopped</text>
        </g>
        {rows.map((r, i) => {
          const x = r1(2 + i * col);
          const w = r1(col - 3);
          const mid = r1(2 + i * col + (col - 3) / 2);
          const sh = r1((r.speed / 4) * 40);
          const bh = r1((r.buffer / topBuffer) * 36);
          const shown = i < n;
          return (
            <g key={i} fontSize={10} textAnchor="middle">
              <rect x={x} y={r1(62 - sh)} width={w} height={sh} fill={C.aqua} opacity={shown ? 1 : 0.4} />
              <text x={mid} y={74} fill={C.muted}>{r2(r.speed)}</text>
              <rect x={x} y={shown && r.large ? 98 : 116} width={w} height={shown && r.large ? 36 : 18} fill={shown ? (r.large ? C.violet : C.yellow) : "#f4f4f5"} />
              {shown && (
                <>
                  <text x={mid} y={129} fill={r.large ? "#fff" : C.ink} fontWeight={700}>{r.large ? "L" : "S"}</text>
                  <rect x={x} y={r1(192 - bh)} width={w} height={bh} fill={C.blue} />
                  <text x={mid} y={203} fill={C.muted}>{Math.round(r.buffer)}</text>
                  {r.stop > 0 && (
                    <text x={mid} y={216} fill={C.red} fontWeight={700}>{r1(r.stop)}</text>
                  )}
                </>
              )}
            </g>
          );
        })}
      </svg>
      <Legend items={[{ label: "line speed", color: C.aqua }, { label: "large piece (L)", color: C.violet }, { label: "small piece (S)", color: C.yellow }, { label: "buffer", color: C.blue }]} />
      <Readouts cols={4}>
        <Readout label="Pieces fetched" value={`${n} of ${PIECES}`} />
        <Readout label="Wait before start" value={n > 0 ? `${r1(rows[0].wait)} s` : "—"} />
        <Readout label="Stopped" value={`${r1(stopped)} s`} color={stopped > 0 ? C.red : undefined} />
        <Readout label="Average quality" value={n > 0 ? `${r1(average)} Mbit/s` : "—"} />
      </Readouts>
      <Narration>
        {now === null
          ? "Nothing is fetched yet. Press play or step forward."
          : `Piece ${n}: the line brings ${r2(now.speed)} MB per second. The ${now.large ? "large" : "small"} piece took ${r1(now.seconds)} s to arrive. ${
              n === 1 ? "The film starts when it lands." : now.stop > 0 ? `The buffer ran dry, so the picture stopped for ${r1(now.stop)} s.` : "The buffer covered the wait, so there was no stop."
            }`}
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure B: many hands
// ------------------------------------------------------------------

const JOB_MINUTES = 2;

/** Check: 60 jobs, 1 worker: 120 min. 10 workers: 12 min. 11 workers: still 12 min. */
function convertMinutes(jobs: number, workers: number): number {
  return Math.ceil(jobs / workers) * JOB_MINUTES;
}

export function ManyHands() {
  const [pieces, setPieces] = useState(60);
  const [versions, setVersions] = useState(1);
  const [workers, setWorkers] = useState(10);

  const jobs = pieces * versions;
  const total = convertMinutes(jobs, workers);
  const rounds = Math.ceil(jobs / workers);
  const saved = total - convertMinutes(jobs, workers + 1);
  const rowH = Math.max(4, Math.min(16, Math.floor(240 / workers)));
  const height = workers * rowH;
  const unit = 340 / rounds;
  const idle = workers * rounds - jobs;

  return (
    <Figure
      title="Many hands"
      caption="Move the sliders. Each row is one worker, and each block is one job of 2 minutes."
      controls={
        <ControlGrid cols={1}>
          <Slider label="Workers" value={workers} onChange={setWorkers} min={1} max={60} step={1} />
          <Slider label="Pieces in the film" value={pieces} onChange={setPieces} min={20} max={120} step={10} />
          <Slider label="Quality levels" value={versions} onChange={setVersions} min={1} max={4} step={1} />
        </ControlGrid>
      }
    >
      <svg viewBox={`0 0 340 ${height + 18}`} role="img" aria-label={`${jobs} jobs shared by ${workers} workers take ${total} minutes.`} className="h-auto w-full">
        {Array.from({ length: workers }, (_, w) => {
          const count = Math.floor(jobs / workers) + (w < jobs % workers ? 1 : 0);
          return (
            <g key={w}>
              {Array.from({ length: count }, (_, k) => (
                <rect key={k} x={r1(k * unit)} y={w * rowH} width={r1(Math.max(1, unit - 1))} height={rowH - 1} fill={k % 2 === 0 ? C.blue : C.aqua} />
              ))}
            </g>
          );
        })}
        <g fontSize={11} fill={C.muted}>
          <text x={0} y={height + 14}>0 min</text>
          <text x={340} y={height + 14} textAnchor="end">{`${total} min`}</text>
        </g>
      </svg>
      <Readouts cols={3}>
        <Readout label="Jobs" value={`${jobs}`} sub={`${pieces} pieces × ${versions}`} />
        <Readout label="Time until ready" value={`${total} min`} sub={`${rounds} ${rounds === 1 ? "round" : "rounds"} × 2 min`} />
        <Readout label="One more worker saves" value={`${saved} min`} />
      </Readouts>
      <Narration>
        {jobs < workers
          ? `There are only ${jobs} jobs, so ${workers - jobs} ${workers - jobs === 1 ? "worker has" : "workers have"} nothing to do. The film cannot be ready in less than ${JOB_MINUTES} minutes.`
          : `The busiest worker does ${rounds} ${rounds === 1 ? "job" : "jobs"}, so the film is ready after ${total} minutes. ${
              idle === 0 ? "Every worker is busy until the end." : `In the last round, ${idle} ${idle === 1 ? "worker waits" : "workers wait"}.`
            } ${saved === 0 ? "One more worker would change nothing here." : `One more worker would save ${saved} minutes.`}`}
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure C: where does the film come from?
// ------------------------------------------------------------------

const FILMS = 1000;

/**
 * Share of views that go to the `kept` most watched films, if film number r gets views in proportion to 1/r.
 * Check: kept 0 gives 0, kept 10 gives 0.391, kept 100 gives 0.693, kept 1000 gives 1.
 */
function hitShare(kept: number): number {
  let top = 0;
  let all = 0;
  for (let r = 1; r <= FILMS; r++) {
    all += 1 / r;
    if (r <= kept) top += 1 / r;
  }
  return top / all;
}

type Hop = { from: string; to: string; color: string };
type Flight = { hops: Hop[]; i: number; t: number } | null;

function hopsFor(hit: boolean): Hop[] {
  const out: Hop[] = [{ from: "viewers", to: "cdn", color: C.blue }];
  if (!hit) out.push({ from: "cdn", to: "origin", color: C.orange }, { from: "origin", to: "cdn", color: C.orange });
  out.push({ from: "cdn", to: "viewers", color: C.green });
  return out;
}

function stepFlight(f: Flight, dt: number): Flight {
  if (!f) return f;
  const t = f.t + dt / 0.7;
  if (t < 1) return { ...f, t };
  return f.i + 1 >= f.hops.length ? null : { ...f, i: f.i + 1, t: 0 };
}

export function CdnShelf() {
  const [kept, setKept] = useState(100);
  const [tbps, setTbps] = useState(1.25);
  const [film, setFilm] = useState<"3" | "300" | "900">("300");
  const [asked, setAsked] = useState(false);
  const [flight, setFlight] = useState<Flight>(null);
  const phone = usePhone();

  useAnimationFrame(flight !== null, (dt) => setFlight((f) => stepFlight(f, dt)));

  const share = hitShare(kept);
  const total = tbps * 1e12;
  const origin = total * (1 - share);
  const percent = Math.round(share * 100);
  const hit = Number(film) <= kept;

  const clear = () => {
    setAsked(false);
    setFlight(null);
  };

  const w = phone ? 220 : 160;
  const at = (i: number) => (phone ? { x: 170, y: 45 + i * 120 } : { x: 90 + i * 230, y: 60 });
  const nodes: ArchNode[] = [
    { id: "viewers", ...at(0), w, h: 58, label: "Viewers", sub: `want ${fmtBits(total)}`, kind: "client", color: C.blue },
    { id: "cdn", ...at(1), w, h: 58, label: "CDN nearby", sub: `keeps ${kept} films`, kind: "cache", color: C.aqua },
    { id: "origin", ...at(2), w, h: 58, label: "Origin", sub: `sends ${fmtBits(origin)}`, kind: "store", color: C.orange },
  ];
  const edges: ArchEdge[] = [
    { from: "viewers", to: "cdn", both: true },
    { from: "cdn", to: "origin", both: true, label: `${100 - percent}% go on` },
  ];
  const packets: Packet[] = flight ? [{ id: "p", from: flight.hops[flight.i].from, to: flight.hops[flight.i].to, t: Math.min(1, flight.t), color: flight.hops[flight.i].color, r: 7 }] : [];

  return (
    <Figure
      title="Where does the film come from?"
      caption="Choose how many of 1,000 films the nearby servers keep. Then send one viewer."
      controls={
        <ControlGrid cols={1}>
          <Slider
            label="Films kept nearby"
            value={kept}
            onChange={(v) => {
              setKept(v);
              clear();
            }}
            min={0}
            max={FILMS}
            step={10}
          />
          <Slider
            label="Traffic all viewers want"
            value={tbps}
            onChange={(v) => {
              setTbps(v);
              clear();
            }}
            min={0.25}
            max={5}
            step={0.25}
            format={(v) => `${v} Tbps`}
          />
          <Segmented
            label="The viewer asks for film number (1 = most watched)"
            value={film}
            onChange={(v: "3" | "300" | "900") => {
              setFilm(v);
              clear();
            }}
            options={[
              { value: "3", label: "3" },
              { value: "300", label: "300" },
              { value: "900", label: "900" },
            ]}
          />
          <Button
            disabled={flight !== null}
            onClick={() => {
              setAsked(true);
              setFlight({ hops: hopsFor(hit), i: 0, t: 0 });
            }}
          >
            Send one viewer
          </Button>
        </ControlGrid>
      }
    >
      <ArchCanvas width={phone ? 340 : 640} height={phone ? 330 : 120} nodes={nodes} edges={edges} packets={packets} ariaLabel={`Viewers ask a nearby CDN. It answers ${percent} percent of views. The origin store sends ${fmtBits(origin)}.`} />
      <Readouts cols={3}>
        <Readout label="Views answered nearby" value={`${percent}%`} color={C.aqua} />
        <Readout label="Sent by the CDN" value={fmtBits(total - origin)} />
        <Readout label="Sent by the origin" value={fmtBits(origin)} color={C.orange} />
      </Readouts>
      <Narration>
        {!asked
          ? `Keeping ${kept} of 1,000 films answers ${percent}% of views nearby. Press “Send one viewer” to follow one request.`
          : hit
            ? `Film ${film} is kept nearby. The CDN answers at once, and the origin does nothing.`
            : `Film ${film} is not kept nearby. The CDN fetches it from the far origin, then passes it on. This viewer waits longer.`}
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure D: rough sums
// ------------------------------------------------------------------

/**
 * Check with the start values (100 thousand uploads, 5 min, 10 million hours, 3 Mbit/s):
 * originals 37.5 TB a day, outgoing 13.5 PB a day, average 1.25 Tbps, watched / uploaded = 1,200.
 */
function sums(uploads: number, minutes: number, hours: number, mbps: number, extras: boolean) {
  const originals = (uploads * minutes * 60 * 10e6) / 8;
  const perDay = originals * (extras ? 2 : 1); // versions at 1 + 3 + 6 = 10 Mbit/s weigh as much as the original
  const out = (hours * 3600 * mbps * 1e6) / 8;
  const rate = (out * 8) / 86400;
  const ratio = hours / ((uploads * minutes) / 60);
  return { originals, perDay, out, rate, ratio };
}

export function VideoSums() {
  const [thousands, setThousands] = useState(100);
  const [minutes, setMinutes] = useState(5);
  const [millions, setMillions] = useState(10);
  const [mbps, setMbps] = useState(3);
  const [extras, setExtras] = useState(false);

  const s = sums(thousands * 1000, minutes, millions * 1e6, mbps, extras);

  return (
    <Figure
      title="Rough sums"
      caption="Move the sliders and watch what grows. All inputs are assumptions."
      controls={
        <ControlGrid cols={1}>
          <Slider label="Uploads a day" value={thousands} onChange={setThousands} min={10} max={500} step={10} format={(v) => `${v},000`} />
          <Slider label="Minutes in each upload" value={minutes} onChange={setMinutes} min={1} max={30} step={1} />
          <Slider label="Hours watched a day" value={millions} onChange={setMillions} min={1} max={50} step={1} format={(v) => `${v} million`} />
          <Slider label="Average viewing bitrate" value={mbps} onChange={setMbps} min={1} max={8} step={0.5} format={(v) => `${v} Mbit/s`} />
          <Toggle label="Also keep 1, 3 and 6 Mbit/s versions" checked={extras} onChange={setExtras} />
        </ControlGrid>
      }
    >
      <Readouts cols={2}>
        <Readout label="New storage a day" value={fmtBytes(s.perDay)} sub={extras ? "originals + 3 versions" : "originals only"} />
        <Readout label="New storage a year" value={fmtBytes(s.perDay * 365)} sub="one copy of each file" />
        <Readout label="Sent to viewers a day" value={fmtBytes(s.out)} color={C.orange} />
        <Readout label="Average outgoing rate" value={fmtBits(s.rate)} color={C.orange} />
      </Readouts>
      <Narration>
        {`For each hour uploaded, about ${Math.round(s.ratio).toLocaleString("en-US")} hours are watched. A day sends out about ${(s.out / s.originals).toLocaleString("en-US", { maximumFractionDigits: s.out / s.originals < 10 ? 1 : 0 })} times as many bytes as the originals that came in.`}
      </Narration>
    </Figure>
  );
}
