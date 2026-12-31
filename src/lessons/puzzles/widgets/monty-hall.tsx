"use client";

import { useState } from "react";
import { HLine, Legend, Plot, Polyline } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { Chip, RateBar, RunButtons } from "./_shared-a";

const CAR = "🚗";
const GOAT = "🐐";

type Tally = { stay: [number, number]; swap: [number, number] };
const EMPTY_TALLY: Tally = { stay: [0, 0], swap: [0, 0] };

/** A door from 0 to n − 1, each equally likely. */
function randomDoor(n: number) {
  return Math.floor(Math.random() * n);
}

/** Host's goat door: not the pick, not the car; random when he has a choice. */
function hostOpens(n: number, pick: number, car: number): number {
  const options = Array.from({ length: n }, (_, i) => i).filter((i) => i !== pick && i !== car);
  return options[Math.floor(Math.random() * options.length)];
}

/** A uniformly random door other than `i`. Call from event handlers only. */
function randomOtherDoor(n: number, i: number): number {
  const k = Math.floor(Math.random() * (n - 1));
  return k >= i ? k + 1 : k;
}

// ------------------------------------------------------------------
// A single door (HTML, 3D swing)
// ------------------------------------------------------------------

function Door({
  label,
  open,
  prize,
  picked,
  dim,
  note,
  onClick,
  disabled,
  size = "lg",
  delay = 0,
  win,
}: {
  label: string;
  open: boolean;
  prize: "car" | "goat";
  picked?: boolean;
  dim?: boolean;
  note?: string;
  onClick?: () => void;
  disabled?: boolean;
  size?: "lg" | "sm";
  delay?: number;
  win?: boolean;
}) {
  const big = size === "lg";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Door ${label}${open ? `, open: ${prize}` : ", closed"}${picked ? ", your pick" : ""}`}
      className={`group relative flex flex-col items-center disabled:cursor-default ${dim ? "opacity-45" : ""} transition-opacity duration-500`}
      style={{ perspective: big ? "700px" : "300px" }}
    >
      <div
        className={`relative ${big ? "h-36 w-22 rounded-t-xl sm:h-48 sm:w-32" : "h-9 w-6 overflow-hidden rounded-t-md sm:h-11 sm:w-8"} ${
          picked ? "ring-4 ring-indigo-500 ring-offset-2" : win ? "ring-4 ring-emerald-500 ring-offset-2" : ""
        }`}
      >
        <div
          className={`absolute inset-0 flex items-center justify-center bg-gradient-to-b from-amber-50 to-amber-100 ${big ? "rounded-t-xl text-6xl" : "text-base sm:text-lg"}`}
        >
          {prize === "car" ? CAR : GOAT}
        </div>
        <div
          className={`absolute inset-0 origin-left bg-gradient-to-br from-rose-700 to-rose-900 transition-transform duration-700 ease-out ${big ? "rounded-t-xl" : ""}`}
          style={{
            transform: open ? "rotateY(-105deg)" : "rotateY(0deg)",
            transitionDelay: `${delay}ms`,
            boxShadow: "inset 0 0 0 3px rgba(0,0,0,.15)",
          }}
        >
          {big ? (
            <>
              <div className="absolute inset-x-3 top-3 h-16 rounded-md border-2 border-rose-950/30" />
              <div className="absolute inset-x-3 bottom-3 h-20 rounded-md border-2 border-rose-950/30" />
              <div className="absolute right-2.5 top-1/2 size-3 rounded-full bg-amber-300 shadow" />
              <div className="absolute inset-x-0 top-6 text-center font-mono text-3xl font-bold text-white/90">{label}</div>
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center font-mono text-[9px] font-bold text-white/90 sm:text-[10px]">{label}</div>
          )}
          {!disabled && !open && <div className="absolute inset-0 bg-white/0 transition-colors group-hover:bg-white/10" />}
        </div>
      </div>
      {big && <div className="h-2 w-24 rounded-b bg-zinc-300 sm:w-36" />}
      {note && big && <div className="mt-1.5 h-5 text-[12px] font-semibold text-zinc-600">{note}</div>}
    </button>
  );
}

// ------------------------------------------------------------------
// 1. Play it: the 3-door game with a personal tally
// ------------------------------------------------------------------

type Phase = "pick" | "decide" | "reveal";

export function MontyGame() {
  const [car, setCar] = useState(1);
  const [pick, setPick] = useState<number | null>(null);
  const [opened, setOpened] = useState<number | null>(null);
  const [final, setFinal] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("pick");
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY);
  const [log, setLog] = useState<{ swap: boolean; win: boolean }[]>([]);

  function choose(i: number) {
    if (phase === "pick") {
      // The car is placed at random here, whatever you pick, so every game (also the first) is fair.
      const c = randomDoor(3);
      setCar(c);
      setPick(i);
      setOpened(hostOpens(3, i, c));
      setPhase("decide");
    } else if (phase === "decide" && i !== opened && pick !== null) {
      finish(i);
    }
  }

  function finish(i: number) {
    if (pick === null) return;
    const swap = i !== pick;
    const win = i === car;
    setFinal(i);
    setPhase("reveal");
    const t: Tally = { stay: [...tally.stay], swap: [...tally.swap] };
    const k = swap ? "swap" : "stay";
    t[k] = [t[k][0] + (win ? 1 : 0), t[k][1] + 1];
    setTally(t);
    setLog([...log, { swap, win }].slice(-24));
  }

  function again() {
    setPick(null);
    setOpened(null);
    setFinal(null);
    setPhase("pick");
  }

  const other = pick !== null && opened !== null ? [0, 1, 2].find((d) => d !== pick && d !== opened)! : null;
  const won = final !== null && final === car;
  const rate = ([w, n]: [number, number]) => (n ? w / n : null);

  const narration =
    phase === "pick"
      ? "One door hides a car. The other two hide goats. Click a door to pick it."
      : phase === "decide"
        ? `You picked door ${pick! + 1}. The host knows where the car is. He opens door ${opened! + 1}: a goat. Stay with door ${pick! + 1} or switch to door ${other! + 1}? (Click a door or a button.)`
        : won
          ? `You ${final === pick ? "stayed" : "switched"} and won the car! ${final === pick ? "Staying wins only if your first pick was right (1 time in 3)." : "Switching wins if your first pick was a goat (2 times in 3)."}`
          : `You ${final === pick ? "stayed" : "switched"} and got a goat. The car was behind door ${car + 1}. ${final === pick ? "Your first pick was wrong. That happens 2 times in 3." : "Your first pick was right. In that 1 case of 3, switching loses."}`;

  return (
    <Figure
      title="Play the three-door game"
      caption="Play at least 20 games. Sometimes stay, sometimes switch. The two bars count your wins. The marks show where they settle after very many games: 1/3 for staying, 2/3 for switching."
      controls={
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="space-y-3">
            <RateBar
              label={`Stay: won ${tally.stay[0]} of ${tally.stay[1]}`}
              value={rate(tally.stay)}
              target={1 / 3}
              color={C.orange}
              pattern
            />
            <RateBar label={`Switch: won ${tally.swap[0]} of ${tally.swap[1]}`} value={rate(tally.swap)} target={2 / 3} color={C.blue} />
          </div>
          <div className="flex flex-wrap gap-2">
            {phase === "decide" && (
              <>
                <Button onClick={() => finish(pick!)}>Stay with {pick! + 1}</Button>
                <Button variant="primary" onClick={() => finish(other!)}>
                  Switch to {other! + 1}
                </Button>
              </>
            )}
            {phase === "reveal" && (
              <Button variant="primary" onClick={again}>
                Play again
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => {
                setTally(EMPTY_TALLY);
                setLog([]);
              }}
            >
              Reset tally
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-5 flex justify-center gap-3 sm:gap-6">
        {[0, 1, 2].map((i) => {
          const isOpen = phase === "reveal" || i === opened;
          return (
            <Door
              key={i}
              label={String(i + 1)}
              open={isOpen}
              prize={i === car ? "car" : "goat"}
              picked={phase === "reveal" ? i === final : i === pick}
              win={phase === "reveal" && i === car}
              dim={phase === "reveal" && i !== final && i !== car}
              note={i === opened ? "host opened" : phase === "reveal" && i === final ? (won ? "you win!" : "your door") : i === pick ? "your pick" : ""}
              onClick={() => choose(i)}
              disabled={phase === "reveal" || (phase === "decide" && i === opened)}
            />
          );
        })}
      </div>
      {log.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
          <span className="mr-1 text-zinc-500">Your games:</span>
          {log.map((g, i) => (
            <span
              key={i}
              title={`${g.swap ? "Switched" : "Stayed"}, ${g.win ? "won" : "lost"}`}
              className={`pv-appear inline-flex size-6 items-center justify-center rounded-md font-mono font-bold ring-1 ${
                g.win ? "bg-emerald-100 text-emerald-800 ring-emerald-300" : "bg-zinc-100 text-zinc-500 ring-zinc-200"
              }`}
            >
              {g.swap ? "W" : "S"}
            </span>
          ))}
        </div>
      )}
      {log.length > 0 && <p className="mt-1.5 text-center text-[11px] text-zinc-500">S = stayed, W = sWitched; green = won the car</p>}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Simulate 1 / 100 / 10,000 games, with an optional "ignorant host"
// ------------------------------------------------------------------

type SimState = { valid: number; stayWins: number; swapWins: number; voided: number; hist: [number, number, number][] };
const EMPTY_SIM: SimState = { valid: 0, stayWins: 0, swapWins: 0, voided: 0, hist: [] };

function simulate(st: SimState, n: number, random: boolean): SimState {
  let { valid, stayWins, swapWins, voided } = st;
  const hist = st.hist.slice();
  for (let g = 0; g < n; g++) {
    const car = Math.floor(Math.random() * 3);
    const pick = Math.floor(Math.random() * 3);
    let open: number;
    if (random) {
      const opts = [0, 1, 2].filter((d) => d !== pick);
      open = opts[Math.floor(Math.random() * 2)];
      if (open === car) {
        voided++;
        continue;
      }
    } else {
      open = hostOpens(3, pick, car);
    }
    const other = 3 - pick - open;
    valid++;
    if (pick === car) stayWins++;
    if (other === car) swapWins++;
    // Keep ~log-spaced history points for the convergence chart.
    const last = hist.length ? hist[hist.length - 1][0] : 0;
    if (valid <= 20 || valid >= last * 1.04) hist.push([valid, stayWins / valid, swapWins / valid]);
  }
  return { valid, stayWins, swapWins, voided, hist };
}

export function MontySim() {
  const [mode, setMode] = useState<"standard" | "random">("standard");
  const [st, setSt] = useState<SimState>(EMPTY_SIM);
  const [pending, setPending] = useState(0);
  const [chunk, setChunk] = useState(1);
  const random = mode === "random";

  useInterval(pending > 0, 30, () => {
    const k = Math.min(pending, chunk);
    setSt(simulate(st, k, random));
    setPending(pending - k);
  });

  function run(n: number) {
    if (n === 1) {
      setSt(simulate(st, 1, random));
      return;
    }
    setChunk(Math.max(1, Math.ceil(n / 70)));
    setPending(pending + n);
  }
  function reset(m = mode) {
    setMode(m);
    setSt(EMPTY_SIM);
    setPending(0);
  }

  const pStay = st.valid ? st.stayWins / st.valid : null;
  const pSwap = st.valid ? st.swapWins / st.valid : null;
  const tStay = random ? 0.5 : 1 / 3;
  const tSwap = random ? 0.5 : 2 / 3;
  const xMax = Math.max(2, Math.log10(Math.max(10, st.valid)) + 0.15);

  return (
    <Figure
      title="The computer plays 10,000 games"
      caption={
        <>
          Each game is scored twice: once for staying, once for switching. The win rates jump at first, then settle near 2/3 and 1/3. Then make the host{" "}
          <strong>random</strong>. He opens another door without looking. Games where he shows the car are thrown out. Now switching no longer helps.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="How the host acts"
              value={mode}
              onChange={(m) => reset(m)}
              options={[
                { value: "standard", label: "Knows, always shows a goat" },
                { value: "random", label: "Opens a door at random" },
              ]}
            />
            <Readouts cols={3}>
              <Readout label="Games counted" value={st.valid.toLocaleString("en-US")} />
              <Readout label="Car shown (dropped)" value={st.voided.toLocaleString("en-US")} sub={random ? "≈ 1/3 of games" : "never happens"} />
              <Readout label="Switch minus stay" value={pStay === null || pSwap === null ? "—" : `${((pSwap - pStay) * 100).toFixed(1)} pts`} />
            </Readouts>
          </ControlGrid>
          <RunButtons counts={[1, 100, 10000]} onRun={run} onReset={() => reset()} disabled={pending > 0} noun={(n) => (n === 1 ? "game" : "games")} />
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-[1fr_1.4fr] md:items-center">
        <div className="space-y-4">
          <RateBar label="Always stay" value={pStay} target={tStay} color={C.orange} pattern sub={`expected ${random ? "1/2" : "1/3"}`} />
          <RateBar label="Always switch" value={pSwap} target={tSwap} color={C.blue} sub={`expected ${random ? "1/2" : "2/3"}`} />
          {random && <Chip tone="amber">Random host: once a goat appears, stay and switch both win 1/2</Chip>}
        </div>
        <div>
          <Plot
            x={[0, xMax]}
            y={[0, 1]}
            height={240}
            xTicks={[0, 1, 2, 3, 4].filter((v) => v <= xMax)}
            formatX={(v) => (10 ** v).toLocaleString("en-US")}
            yTicks={[0, 1 / 3, 0.5, 2 / 3, 1]}
            formatY={(v) => (v === 0 ? "0" : v === 1 ? "1" : Math.abs(v - 0.5) < 1e-9 ? "1/2" : v < 0.5 ? "1/3" : "2/3")}
            xLabel="games played (log scale)"
            yLabel="win rate"
            ariaLabel="Share of games won by staying and by switching, as more games are played"
          >
            {(s) => (
              <>
                <HLine s={s} y={tSwap} color={C.blue} opacity={0.6} />
                <HLine s={s} y={tStay} color={C.orange} opacity={0.6} />
                <Polyline s={s} points={st.hist.map(([n, a]) => [Math.log10(n), a] as const)} color={C.orange} width={2.25} dash="5 3" />
                <Polyline s={s} points={st.hist.map(([n, , b]) => [Math.log10(n), b] as const)} color={C.blue} width={2.25} />
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "Switch", color: C.blue },
              { label: "Stay", color: C.orange, dash: true },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. The 100-door version
// ------------------------------------------------------------------

type HPhase = "pick" | "decide" | "reveal";

export function HundredDoors() {
  const [n, setN] = useState(100);
  const [car, setCar] = useState(37);
  const [pick, setPick] = useState<number | null>(null);
  const [kept, setKept] = useState<number | null>(null);
  const [final, setFinal] = useState<number | null>(null);
  const [phase, setPhase] = useState<HPhase>("pick");
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY);

  function newGame() {
    setPick(null);
    setKept(null);
    setFinal(null);
    setPhase("pick");
  }

  function choose(i: number) {
    if (phase === "pick") {
      // The car is placed at random here, whatever you pick, so every game (also the first) is fair.
      const c = randomDoor(n);
      setCar(c);
      setPick(i);
      // Host keeps exactly one other door closed: the car, or a random goat if you hold the car.
      setKept(i === c ? randomOtherDoor(n, i) : c);
      setPhase("decide");
    } else if (phase === "decide" && (i === pick || i === kept)) {
      decide(i);
    }
  }

  function decide(i: number) {
    if (pick === null) return;
    setFinal(i);
    setPhase("reveal");
    const swap = i !== pick;
    const win = i === car;
    const t: Tally = { stay: [...tally.stay], swap: [...tally.swap] };
    const key = swap ? "swap" : "stay";
    t[key] = [t[key][0] + (win ? 1 : 0), t[key][1] + 1];
    setTally(t);
  }

  const won = final !== null && final === car;
  const narration =
    phase === "pick"
      ? `${n} doors, one car. Pick any door. Your chance of having the car right now: 1 in ${n}.`
      : phase === "decide"
        ? `The host opened ${n - 2} goat doors and left door ${kept! + 1} closed. Which do you trust: your blind first pick (1 in ${n}), or the door he did not open?`
        : won
          ? `Car! ${final === pick ? `You stayed and your first pick was right. That happens 1 time in ${n}.` : `Switching wins if your first pick was wrong: ${n - 1} times in ${n}.`}`
          : `Goat. The car was behind door ${car + 1}. ${final === pick ? `Your first pick had only a 1 in ${n} chance.` : `Your first pick was right. That is the 1-in-${n} case where switching loses.`}`;

  const rate = ([w, k]: [number, number]) => (k ? w / k : null);

  return (
    <Figure
      title="The same game with many doors"
      caption={
        <>
          The host opens every door except yours and one other. Staying bets that your first pick was right (1/n). Switching bets that it was wrong
          ((n−1)/n). Slide n down to 3 to get the first game. The reason is the same, only harder to see.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Number of doors n"
              value={n}
              min={3}
              max={100}
              step={1}
              onChange={(v) => {
                setN(v);
                setTally(EMPTY_TALLY); // wins with another number of doors do not mix
                newGame();
              }}
            />
            <Readouts cols={2}>
              <Readout label="P(stay wins)" value={`1/${n} = ${((1 / n) * 100).toFixed(1)}%`} color={C.orange} />
              <Readout label="P(switch wins)" value={`${((1 - 1 / n) * 100).toFixed(1)}%`} color={C.blue} />
            </Readouts>
          </ControlGrid>
          <div className="grid gap-3 sm:grid-cols-2">
            <RateBar label={`You stayed: won ${tally.stay[0]} of ${tally.stay[1]}`} value={rate(tally.stay)} target={1 / n} color={C.orange} pattern />
            <RateBar label={`You switched: won ${tally.swap[0]} of ${tally.swap[1]}`} value={rate(tally.swap)} target={1 - 1 / n} color={C.blue} />
          </div>
          <div className="flex flex-wrap gap-2">
            {phase === "decide" && (
              <>
                <Button onClick={() => decide(pick!)}>Stay with {pick! + 1}</Button>
                <Button variant="primary" onClick={() => decide(kept!)}>
                  Switch to {kept! + 1}
                </Button>
              </>
            )}
            {phase === "reveal" && (
              <Button variant="primary" onClick={() => newGame()}>
                Play again
              </Button>
            )}
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setTally(EMPTY_TALLY)}>
              Reset tally
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-4 flex flex-wrap justify-center gap-1 sm:gap-1.5">
        {Array.from({ length: n }, (_, i) => {
          const closedNow = phase === "pick" || i === pick || i === kept;
          const open = phase === "reveal" || !closedNow;
          return (
            <Door
              key={`${n}-${i}`}
              size="sm"
              label={String(i + 1)}
              open={open}
              prize={i === car ? "car" : "goat"}
              picked={phase === "reveal" ? i === final : i === pick}
              win={phase === "reveal" && i === car}
              dim={phase === "decide" && !closedNow}
              delay={phase === "decide" ? (i * 900) / n : 0}
              onClick={() => choose(i)}
              disabled={phase === "reveal" || (phase === "decide" && !closedNow)}
            />
          );
        })}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Probability tree with conditioning and host policies
// ------------------------------------------------------------------

type Leaf = { car: number; open: number; p: number; voided: boolean };

function leavesFor(policy: "standard" | "random", q: number): Leaf[] {
  // You always pick door 1 (index 0). Doors 2 and 3 are indices 1 and 2.
  if (policy === "random") {
    const out: Leaf[] = [];
    for (const car of [0, 1, 2]) for (const open of [1, 2]) out.push({ car, open, p: 1 / 6, voided: open === car });
    return out;
  }
  return [
    { car: 0, open: 1, p: (1 - q) / 3, voided: false },
    { car: 0, open: 2, p: q / 3, voided: false },
    { car: 1, open: 2, p: 1 / 3, voided: false },
    { car: 2, open: 1, p: 1 / 3, voided: false },
  ];
}

function frac(p: number): string {
  const known: [number, string][] = [
    [1 / 6, "1/6"],
    [1 / 3, "1/3"],
    [1 / 2, "1/2"],
    [2 / 3, "2/3"],
    [0, "0"],
    [1, "1"],
  ];
  for (const [v, s] of known) if (Math.abs(p - v) < 1e-9) return s;
  return p.toFixed(3);
}

export function MontyTree() {
  const [policy, setPolicy] = useState<"standard" | "random">("standard");
  const [q, setQ] = useState(0.5);
  const [cond, setCond] = useState<"none" | "door3">("door3");

  const leaves = leavesFor(policy, q);
  const consistent = (l: Leaf) => cond === "none" || (l.open === 2 && !l.voided);
  const mass = leaves.filter(consistent).reduce((a, l) => a + l.p, 0);
  const pStay = leaves.filter((l) => consistent(l) && l.car === 0).reduce((a, l) => a + l.p, 0) / (mass || 1);
  const pSwap = cond === "none" ? leaves.filter((l) => !l.voided && l.car !== 0).reduce((a, l) => a + l.p, 0) / (leaves.filter((l) => !l.voided).reduce((a, l) => a + l.p, 0) || 1) : 1 - pStay;
  const stayUncond = cond === "none" ? leaves.filter((l) => !l.voided && l.car === 0).reduce((a, l) => a + l.p, 0) / (leaves.filter((l) => !l.voided).reduce((a, l) => a + l.p, 0) || 1) : pStay;

  // Layout
  const W = 640;
  const H = policy === "random" ? 330 : 270;
  const rootX = 40;
  const midX = 230;
  const leafX = 420;
  const carY = (c: number) => (H / 3) * c + H / 6;
  const leafY = (i: number) => (H / leaves.length) * i + H / leaves.length / 2;
  const strokeOf = (p: number) => 1.5 + p * 14;

  const narration =
    cond === "none"
      ? policy === "random"
        ? "Before the host acts, your door has the car with chance 1/3. A random host shows the car in 2 of the 6 endings (1/3 of games). Those games do not count. In the rest, staying and switching each win half."
        : "Your door has the car with chance 1/3. A knowing host can always show a goat, so that stays 1/3. Switching wins when your first pick was a goat: 2/3."
      : policy === "standard"
        ? `You saw door 3 open. Keep only the bright endings: car behind 1 (chance ${(q / 3).toFixed(3)}) or behind 2 (chance 0.333). Divide each by their sum: stay wins q/(1+q) = ${pStay.toFixed(3)}, switch wins 1/(1+q) = ${(1 - pStay).toFixed(3)}.${Math.abs(q - 0.5) < 1e-9 ? " With a fair host that is the usual 1/3 and 2/3." : ""}`
        : `The random host happened to open door 3 and show a goat. Two endings are left, each with chance 1/6: car behind 1 or behind 2. So it is 1/2 each. His move told you nothing about which of the two it is.`;

  return (
    <Figure
      title="All the cases, and what you saw"
      caption={
        <>
          You pick door 1. Thicker branches are more likely. Choose “Door 3 opened” to keep only the endings that fit what you saw. Their chances are
          then scaled to add up to 1: this is Bayes&apos; rule. Move the slider q. If he opens door 3 whenever he can (q = 1), switching wins only 1/2.
          If he opens it only when forced (q = 0), an open door 3 proves the car is behind door 2.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented
              label="Host"
              value={policy}
              onChange={setPolicy}
              options={[
                { value: "standard", label: "Knows (shows goat)" },
                { value: "random", label: "Random" },
              ]}
            />
            <Segmented
              label="What you saw"
              value={cond}
              onChange={setCond}
              options={[
                { value: "none", label: "None yet" },
                { value: "door3", label: "Door 3 opened, goat" },
              ]}
            />
            <Slider
              label="q: chance he opens 3, car behind 1"
              value={q}
              min={0}
              max={1}
              step={0.05}
              onChange={setQ}
              disabled={policy === "random"}
              format={(v) => v.toFixed(2)}
            />
          </ControlGrid>
          <div className="grid gap-3 sm:grid-cols-2">
            <RateBar label="P(stay wins)" value={cond === "none" ? stayUncond : pStay} color={C.orange} pattern />
            <RateBar label="P(switch wins)" value={pSwap} color={C.blue} />
          </div>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[34rem]" role="img" aria-label="Tree of all cases: where the car is, then which door the host opens">
          <circle cx={rootX} cy={H / 2} r={7} fill={C.ink} />
          <text x={rootX} y={H / 2 + 22} textAnchor="middle" fontSize={11} fill={C.muted}>
            pick 1
          </text>
          {[0, 1, 2].map((c) => (
            <g key={c}>
              <line x1={rootX} y1={H / 2} x2={midX} y2={carY(c)} stroke={C.faint} strokeWidth={strokeOf(1 / 3)} strokeLinecap="round" />
              <text x={(rootX + midX) / 2} y={(H / 2 + carY(c)) / 2 - 8} textAnchor="middle" fontSize={11} fill={C.text}>
                1/3
              </text>
              <rect x={midX - 46} y={carY(c) - 13} width={92} height={26} rx={7} fill="#fff" stroke={C.faint} />
              <text x={midX} y={carY(c) + 4.5} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.ink}>
                {CAR} behind {c + 1}
              </text>
            </g>
          ))}
          {leaves.map((l, i) => {
            const on = consistent(l);
            const y = leafY(i);
            const branchP = l.p * 3;
            const stayWins = l.car === 0;
            const col = l.voided ? C.red : stayWins ? C.orange : C.blue;
            return (
              <g key={`${l.car}-${l.open}`} opacity={on ? 1 : 0.22} style={{ transition: "opacity 300ms" }}>
                {branchP > 0 && (
                  <line x1={midX + 46} y1={carY(l.car)} x2={leafX} y2={y} stroke={col} strokeWidth={strokeOf(l.p)} strokeLinecap="round" opacity={0.8} />
                )}
                <text x={(midX + 46 + leafX) / 2} y={(carY(l.car) + y) / 2 - 6} textAnchor="middle" fontSize={11} fill={C.text}>
                  {frac(branchP)}
                </text>
                <rect x={leafX} y={y - 14} width={215} height={28} rx={7} fill={on ? "#fff" : C.panel} stroke={col} strokeWidth={on ? 2 : 1} />
                <text x={leafX + 10} y={y + 4.5} fontSize={12} fill={C.ink}>
                  opens {l.open + 1} · p = {frac(l.p)} ·{" "}
                  <tspan fontWeight={700} fill={col}>
                    {l.voided ? "car shown" : stayWins ? "stay wins" : "switch wins"}
                  </tspan>
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Ending where staying wins", color: C.orange },
          { label: "Ending where switching wins", color: C.blue },
          ...(policy === "random" ? [{ label: "Host showed the car", color: C.red }] : []),
        ]}
      />
    </Figure>
  );
}
