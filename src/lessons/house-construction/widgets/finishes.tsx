"use client";

import { useState, type ReactNode } from "react";
import { SrcChip } from "@/components/build/sources";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { FINISH_ORDER, FINISH_ORDER_NOTE, MM_PER_FT, PLASTER, WET_FLOOR_FALL, fallMm, ftToM, plasterMaterials, tileCount } from "@/lib/build/rules";
import { FLOOR_TO_FLOOR, OUTER_WALL_FT, ROOMS, STRUCT, clearSize } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";

type Tone = "good" | "warn" | "bad";

const TONE: Record<Tone, string> = { good: C.green, warn: C.orange, bad: C.red };

function Verdict({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <div role="status" className="mt-3 rounded-lg border-l-4 bg-zinc-500/10 px-3 py-2 text-sm leading-relaxed" style={{ borderColor: TONE[tone] }}>
      {children}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button size="sm" variant={on ? "primary" : "secondary"} onClick={onClick}>
      {children}
    </Button>
  );
}

/* ------------------------------------------------------------------ 1. order of the trades */

/** A fixed shuffle, so the server and the browser draw the same thing. */
const SHUFFLED = [4, 1, 6, 0, 5, 2, 3];

export function TradeOrder() {
  const [placed, setPlaced] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const done = placed.length === FINISH_ORDER.length;
  const byKey = (key: string) => FINISH_ORDER.find((s) => s.key === key) ?? FINISH_ORDER[0];
  /** The jobs that `key` waits for and that are not placed yet. */
  const waitsFor = (key: string) => byKey(key).after.filter((k) => !placed.includes(k));

  const tap = (key: string) => {
    if (waitsFor(key).length === 0) {
      setPlaced([...placed, key]);
      setWrong(null);
    } else {
      setWrong(key);
      setMisses(misses + 1);
    }
  };

  return (
    <Figure title="Put the trades in order" caption="Tap a job that can be done now. More than one order is right: a job is held back only where a guide says another job comes first. A wrong tap costs nothing here. On a real site it can cost broken tiles.">
      <ol className="space-y-1.5">
        {placed.map((key, i) => {
          const s = byKey(key);
          return (
            <li key={key} className="rounded-lg border border-zinc-500/30 px-3 py-2 text-sm">
              <span className="font-semibold">
                {i + 1}. {s.step}
              </span>{" "}
              <SrcChip src={s.src} />
              <span className="block text-xs opacity-75">{s.why}</span>
            </li>
          );
        })}
      </ol>
      {!done && (
        <div className="mt-3 flex flex-col gap-1.5">
          {SHUFFLED.map((k) => FINISH_ORDER[k])
            .filter((s) => !placed.includes(s.key))
            .map((s) => (
              <Button key={s.key} size="sm" variant="secondary" onClick={() => tap(s.key)}>
                {s.step}
              </Button>
            ))}
        </div>
      )}
      {done ? (
        <Verdict tone="good">
          All {FINISH_ORDER.length} jobs are placed, with {misses} wrong {misses === 1 ? "tap" : "taps"}. What gets hidden was tested before it was covered, the tiles waited for the flood test, and the paint came after the tiles.
        </Verdict>
      ) : wrong !== null ? (
        <Verdict tone="bad">
          Not yet. <strong>{byKey(wrong).step}</strong> waits for:
          <ul className="ml-5 list-disc">
            {waitsFor(wrong).map((k) => (
              <li key={k}>{byKey(k).step}</li>
            ))}
          </ul>
        </Verdict>
      ) : (
        <Verdict tone="warn">
          Placed {placed.length} of {FINISH_ORDER.length}. Ask yourself: which job would hide or damage another one?
        </Verdict>
      )}
      <p className="mt-2 text-xs opacity-75">{FINISH_ORDER_NOTE}</p>
      <div className="mt-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setPlaced([]);
            setWrong(null);
            setMisses(0);
          }}
        >
          Start again
        </Button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. plaster for a wall */

/** Height of a wall under the beams of the sample house, feet. */
const WALL_H = FLOOR_TO_FLOOR - STRUCT.beamIn / 12;
/** Where the thickness slider starts. A starting value, not a rule. */
const START_MM = 12;

type Surface = "inside" | "ceiling" | "outside";

const PLASTER_ROOMS = ["nw", "master", "kitchen"];

export function PlasterCalc() {
  const [surface, setSurface] = useState<Surface>("inside");
  const [roomId, setRoomId] = useState("nw");
  const [coats, setCoats] = useState<"1" | "2" | "3">("1");
  const [mm, setMm] = useState(START_MM);
  const [sand, setSand] = useState<"3" | "4" | "6">("6");

  const room = ROOMS.find((r) => r.id === roomId) ?? ROOMS[0];
  const size = clearSize(room);
  const area = surface === "outside" ? OUTER_WALL_FT * WALL_H : surface === "ceiling" ? size.sqFt : 2 * (size.w + size.d) * WALL_H;
  const limit = surface === "ceiling" ? PLASTER.soffitMaxMm : coats === "3" ? PLASTER.threeCoatMaxMm : PLASTER.twoCoatMaxMm;
  const est = plasterMaterials(area, mm, Number(sand));

  let tone: Tone = "good";
  let text = coats === "1" && surface !== "ceiling" ? `${mm} mm is not more than the ${limit} mm that two coats may reach (${PLASTER.cite}).` : `${mm} mm is within the ${limit} mm limit for this job (${PLASTER.cite}).`;
  if (mm > limit) {
    tone = "bad";
    text =
      surface === "ceiling"
        ? `Too thick. On a concrete ceiling the limit is ${limit} mm (${PLASTER.cite}).`
        : `Too thick. ${coats === "3" ? "Three coats" : "Even two coats"} should not be more than ${limit} mm (${PLASTER.cite}). If the mason needs this much, check whether the wall is crooked.`;
  } else if (surface === "outside" && coats === "1") {
    tone = "warn";
    text = "Two builders' guides put outside plaster on in two coats: the first is scratched, and the second follows two to five days later.";
  } else if (coats === "1" && mm > PLASTER.makerOneCoatMaxMm) {
    tone = "warn";
    text = `More than the ${PLASTER.makerOneCoatMaxMm} mm that one maker's checklist allows in a single coat. Ask why. One guide counts thick coats, put on to hide an uneven wall, among the causes of cracks.`;
  }

  return (
    <Figure title="Plaster for one job" caption="Choose the surface, then slide the thickness. Cement and sand are estimates by arithmetic. Door and window openings are not taken out.">
      <div className="flex flex-col gap-3">
        <Segmented
          label="Surface"
          value={surface}
          onChange={(v) => setSurface(v as Surface)}
          options={[
            { value: "inside", label: "Room walls" },
            { value: "ceiling", label: "Ceiling" },
            { value: "outside", label: "Outside" },
          ]}
        />
        {surface !== "outside" && (
          <div className="flex flex-wrap gap-1.5">
            {PLASTER_ROOMS.map((id) => (
              <Chip key={id} on={id === roomId} onClick={() => setRoomId(id)}>
                {ROOMS.find((r) => r.id === id)?.name}
              </Chip>
            ))}
          </div>
        )}
        <Segmented
          label="Coats"
          value={coats}
          onChange={(v) => setCoats(v as "1" | "2" | "3")}
          options={[
            { value: "1", label: "One" },
            { value: "2", label: "Two" },
            { value: "3", label: "Three" },
          ]}
        />
        <Slider label="Total thickness" value={mm} onChange={setMm} min={6} max={30} step={1} format={(v) => `${v} mm`} />
        <Segmented
          label="Mix (cement : sand)"
          value={sand}
          onChange={(v) => setSand(v as "3" | "4" | "6")}
          options={[
            { value: "3", label: "1 : 3" },
            { value: "4", label: "1 : 4" },
            { value: "6", label: "1 : 6" },
          ]}
        />
      </div>
      <Readouts cols={3}>
        <Readout label="Area" value={`${Math.round(area)} sq ft`} />
        <Readout label="Cement" value={`${est.cementBags.toFixed(1)} bags`} sub="50 kg each" />
        <Readout label="Sand" value={`${est.sandM3.toFixed(2)} m³`} sub={`${est.sandCft.toFixed(0)} cu ft`} />
      </Readouts>
      <Verdict tone={tone}>{text}</Verdict>
      <p className="mt-2 text-xs opacity-75">
        {surface === "outside" ? `All outer walls of one floor, ${ftIn(OUTER_WALL_FT)} long and ${ftIn(WALL_H)} high.` : `${room.name}: ${ftIn(size.w)} × ${ftIn(size.d)} inside; walls taken ${ftIn(WALL_H)} high.`}{surface !== "ceiling" ? " That height, up to under the beams of the sample house, is this figure's own choice." : ""}{" "}
        One maker&apos;s guide gives 1 part cement to 6 parts sand on inside walls, 1 : 4 on outside walls and 1 : 3 on ceilings.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. tiles for a room */

const TILE_SIZES: { key: string; a: number; b: number }[] = [
  { key: "300×300", a: 300, b: 300 },
  { key: "600×600", a: 600, b: 600 },
  { key: "800×800", a: 800, b: 800 },
  { key: "600×1200", a: 600, b: 1200 },
];
const TILE_ROOMS = ["nw", "master", "living", "kitchen", "tc"];
const POOJA = ROOMS.find((r) => r.id === "pooja");

export function TileCalc() {
  const [roomId, setRoomId] = useState("nw");
  const [ownW, setOwnW] = useState(10);
  const [ownD, setOwnD] = useState(12);
  const [tileKey, setTileKey] = useState("600×600");
  const [waste, setWaste] = useState(8);

  const room = ROOMS.find((r) => r.id === roomId);
  const size = room ? clearSize(room) : { w: ownW, d: ownD, sqFt: ownW * ownD };
  const tile = TILE_SIZES.find((t) => t.key === tileKey) ?? TILE_SIZES[1];
  const a = tile.a / MM_PER_FT;
  const b = tile.b / MM_PER_FT;
  const notch = room?.id === "living" && POOJA ? { x: size.w - POOJA.w, d: POOJA.d } : null;

  const cells: { x: number; y: number; w: number; d: number; full: boolean }[] = [];
  for (let j = 0; j * b < size.d - 1e-6; j++) {
    for (let i = 0; i * a < size.w - 1e-6; i++) {
      const x = i * a;
      const y = j * b;
      const w = Math.min(a, size.w - x);
      const d = Math.min(b, size.d - y);
      if (notch && x >= notch.x && y + d <= notch.d) continue;
      const touched = notch !== null && x + w > notch.x && y < notch.d;
      cells.push({ x, y, w, d, full: !touched && w > a - 1e-6 && d > b - 1e-6 });
    }
  }
  const full = cells.filter((c) => c.full).length;
  const exact = tileCount(size.sqFt, tile.a, tile.b, 0);
  const order = tileCount(size.sqFt, tile.a, tile.b, waste / 100);
  const toilet = room?.id === "tc";
  const runM = ftToM(Math.max(size.w, size.d));

  const scale = Math.min(300 / size.w, 300 / size.d);
  const r = (v: number) => Math.round(v * scale * 100) / 100;

  return (
    <Figure title="Tiles for a room" caption="Pick a room and a tile (sides in mm). White squares are whole tiles. Orange ones must be cut.">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TILE_ROOMS.map((id) => (
            <Chip key={id} on={id === roomId} onClick={() => setRoomId(id)}>
              {ROOMS.find((q) => q.id === id)?.name}
            </Chip>
          ))}
          <Chip on={roomId === "own"} onClick={() => setRoomId("own")}>
            My size
          </Chip>
        </div>
        {roomId === "own" && (
          <>
            <Slider label="Width" value={ownW} onChange={setOwnW} min={4} max={20} step={0.5} format={(v) => ftIn(v)} />
            <Slider label="Length" value={ownD} onChange={setOwnD} min={4} max={20} step={0.5} format={(v) => ftIn(v)} />
          </>
        )}
        <div className="flex flex-wrap gap-1.5">
          {TILE_SIZES.map((t) => (
            <Chip key={t.key} on={t.key === tileKey} onClick={() => setTileKey(t.key)}>
              {t.key}
            </Chip>
          ))}
        </div>
        <Slider label="Spare for cutting and breakage" value={waste} onChange={setWaste} min={0} max={15} step={1} format={(v) => `${v}%`} />
        <p className="text-xs opacity-75">The spare starts at 8%. No source gives this figure: it is this calculator&apos;s own allowance, and you can change it.</p>
      </div>
      <svg viewBox={`-2 -2 ${r(size.w) + 4} ${r(size.d) + 4}`} width={r(size.w) + 4} className="mx-auto mt-3 h-auto max-w-full" role="img" aria-label={`Floor of ${ftIn(size.w)} by ${ftIn(size.d)} laid with ${tileKey} mm tiles from the north-west corner`}>
        {cells.map((c) => (
          <rect key={`${c.x}-${c.y}`} x={r(c.x)} y={r(c.y)} width={r(c.w)} height={r(c.d)} fill={c.full ? "#ffffff" : "#f8c38a"} stroke="#71717a" strokeWidth={1} />
        ))}
        {notch && <rect x={r(notch.x)} y={0} width={r(size.w - notch.x)} height={r(notch.d)} fill="#d4d4d8" stroke="#3f3f46" strokeWidth={1.5} />}
      </svg>
      <p className="mt-1 text-center text-xs opacity-75">
        North is up. {ftIn(size.w)} wide × {ftIn(size.d)} long{notch ? "; the grey corner is the pooja" : ""}. Laid from the north-west corner.
      </p>
      <Readouts cols={3}>
        <Readout label="Floor area" value={`${size.sqFt.toFixed(0)} sq ft`} />
        <Readout label="Tiles to order" value={order} sub={`${exact} with no spare`} />
        <Readout label="In the drawing" value={`${full} whole`} sub={`${cells.length - full} cut places`} />
      </Readouts>
      {order >= cells.length ? (
        <Verdict tone="good">
          {order} tiles is enough even if every one of the {cells.length} places takes a new tile.
        </Verdict>
      ) : (
        <Verdict tone="warn">
          The drawing has {cells.length} places but the order is {order} tiles. It works only if cut-off pieces fill other places. Ask the tiler to show the layout first.
        </Verdict>
      )}
      {toilet && (
        <p className="mt-2 text-sm">
          Toilet floor: this figure takes the fall along the longer side ({ftIn(Math.max(size.w, size.d))}), with the floor trap at one end. That is its own choice for the sum. The floor should then drop about{" "}
          <strong>
            {fallMm(runM, WET_FLOOR_FALL.low).toFixed(0)} to {fallMm(runM, WET_FLOOR_FALL.high).toFixed(0)} mm
          </strong>{" "}
          (1 in {WET_FLOOR_FALL.low} to 1 in {WET_FLOOR_FALL.high}). <SrcChip src={WET_FLOOR_FALL.src} />
        </p>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. when may we paint? */

/** Days of drying before putty: 28 on one paint maker's page (FINISH_RULES). Another guide asks for three to six months. */
const DRY_DAYS = 28;
const EARLIEST = PLASTER.wetDays + DRY_DAYS;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function dayText(iso: string, add: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + add));
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
}

export function PaintWait() {
  const [end, setEnd] = useState("2027-02-01");
  const [after, setAfter] = useState(3);
  const stage: Tone = after <= PLASTER.wetDays ? "bad" : after < EARLIEST ? "warn" : "good";

  return (
    <Figure title="When may we paint?" caption="Set the day the last coat of plaster went on. Then slide forward and see what the wall needs.">
      <label className="block text-sm font-medium">
        Plastering ended on
        <input type="date" value={end} onChange={(e) => e.target.value && setEnd(e.target.value)} className="mt-1 block w-full max-w-56 rounded-md border border-zinc-500/40 bg-transparent px-2 py-1.5" />
      </label>
      <div className="mt-3">
        <Slider label="Days after that" value={after} onChange={setAfter} min={0} max={49} step={1} format={(v) => `${v} ${v === 1 ? "day" : "days"}`} />
      </div>
      <div className="mt-3" aria-hidden="true">
        <div className="relative flex h-7 overflow-hidden rounded-md text-xs font-medium text-white">
          <div className="flex items-center justify-center" style={{ width: `${((PLASTER.wetDays / 49) * 100).toFixed(2)}%`, backgroundColor: C.blue }}>
            wet
          </div>
          <div className="flex items-center justify-center" style={{ width: `${((DRY_DAYS / 49) * 100).toFixed(2)}%`, backgroundColor: "#a16207" }}>
            drying
          </div>
          <div className="flex flex-1 items-center justify-center" style={{ backgroundColor: "#3f7d20" }}>
            putty
          </div>
          <div className="absolute inset-y-0 w-1 bg-black dark:bg-white" style={{ left: `calc(${((after / 49) * 100).toFixed(2)}% - 2px)` }} />
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="You are on" value={dayText(end, after)} />
        <Readout label="Stop wetting after" value={dayText(end, PLASTER.wetDays)} />
        <Readout label="Earliest putty" value={dayText(end, EARLIEST)} />
      </Readouts>
      <Verdict tone={stage}>
        {stage === "bad"
          ? `Keep the plaster wet, and protect it from extremes of temperature and weather. It needs at least ${PLASTER.wetDays} days of water after the last coat (${PLASTER.cite} cl. 16.2). No putty, no paint.`
          : stage === "warn"
            ? `Let the wall dry. ${EARLIEST - after} more ${EARLIEST - after === 1 ? "day" : "days"} before the earliest putty day.`
            : `By the ${DRY_DAYS} days of one paint maker, putty may start, if the wall is really dry. A damp patch means wait, and find where the water comes from.`}
      </Verdict>
      <p className="mt-2 text-xs opacity-75">
        Counted as {PLASTER.wetDays} wet days, then {DRY_DAYS} drying days. The {DRY_DAYS} days come from one paint maker&apos;s page; another guide asks for three to six months at the least. The sources do not say whether the wet week counts inside the {DRY_DAYS} days. Counting them after it is this lesson&apos;s own cautious reading.
      </p>
    </Figure>
  );
}
