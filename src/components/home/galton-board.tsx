"use client";

import { useEffect, useRef, useState } from "react";
import { mulberry32 } from "@/lib/rng";
import { binomialPmf } from "@/lib/stats";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";

const ROWS = 11;
const W = 440;
const H = 380;
const CX = W / 2;
const TOP = 34;
const DY = 18.5;
const DX = 30;
const BIN_TOP = TOP + ROWS * DY + 8;
const BIN_BOTTOM = H - 18;
const MAX_BALLS = 600;

type Ball = { id: number; ks: number[]; t: number };

function ballPos(b: Ball): [number, number] {
  const r = Math.min(Math.floor(b.t), ROWS);
  const f = b.t - r;
  const kAt = (row: number) => (row === 0 ? 0 : b.ks[row - 1]);
  const xAt = (row: number) => CX + (kAt(row) - row / 2) * DX;
  if (r >= ROWS) return [xAt(ROWS), BIN_TOP + (b.t - ROWS) * 60];
  const x = xAt(r) + (xAt(r + 1) - xAt(r)) * (f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2);
  const y = TOP + r * DY - 7 + f * DY - Math.sin(f * Math.PI) * 5;
  return [x, y];
}

/** Hero animation: balls fall through pegs and pile into a binomial (≈ normal) histogram. */
export function GaltonBoard() {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [counts, setCounts] = useState<number[]>(() => new Array(ROWS + 1).fill(0));
  const [running, setRunning] = useState(false);
  const [rng] = useState(() => mulberry32(2024));
  const spawn = useRef({ acc: 0, id: 0 });
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting && !reduce.matches));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const total = counts.reduce((a, b) => a + b, 0);

  useAnimationFrame(running, (dt) => {
    spawn.current.acc += dt;
    const fresh: Ball[] = [];
    while (spawn.current.acc > 0.07) {
      spawn.current.acc -= 0.07;
      const ks: number[] = [];
      let k = 0;
      for (let i = 0; i < ROWS; i++) {
        if (rng() < 0.5) k++;
        ks.push(k);
      }
      fresh.push({ id: spawn.current.id++, ks, t: 0 });
    }
    const landed: number[] = [];
    const next: Ball[] = [];
    for (const b of [...balls, ...fresh]) {
      const t = b.t + dt * 5.2;
      if (t >= ROWS + 0.6) landed.push(b.ks[ROWS - 1]);
      else next.push({ ...b, t });
    }
    setBalls(next);
    if (landed.length) {
      if (total >= MAX_BALLS) setCounts(new Array(ROWS + 1).fill(0));
      else {
        const out = counts.slice();
        for (const k of landed) out[k]++;
        setCounts(out);
      }
    }
  });

  const peak = Math.max(binomialPmf(ROWS / 2, ROWS, 0.5) * Math.max(total, 120), ...counts, 1);
  const barH = (v: number) => ((BIN_BOTTOM - BIN_TOP - 6) * v) / peak;
  const binX = (k: number) => CX + (k - ROWS / 2) * DX;

  // Expected pile height for the current number of balls (the bell curve the pile converges to).
  const curve = Array.from({ length: 121 }, (_, i) => {
    const k = (i / 120) * ROWS;
    const mu = ROWS / 2;
    const sd = Math.sqrt(ROWS) / 2;
    const dens = Math.exp(-0.5 * ((k - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
    return [binX(k), BIN_BOTTOM - barH(dens * Math.max(total, 120))] as const;
  });

  return (
    <div ref={root}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Galton board: balls bounce off pegs and pile up into a bell-shaped histogram">
        <defs>
          <linearGradient id="gb-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6366f1" />
            <stop offset="1" stopColor="#4338ca" />
          </linearGradient>
        </defs>
        <path d={`M${CX - 24},6 L${CX + 24},6 L${CX + 8},${TOP - 14} L${CX - 8},${TOP - 14}Z`} fill="#e0e7ff" stroke="#a5b4fc" />
        {Array.from({ length: ROWS }, (_, r) =>
          Array.from({ length: r + 1 }, (_, j) => (
            <circle key={`${r}-${j}`} cx={CX + (j - r / 2) * DX} cy={TOP + r * DY} r={2.6} fill={C.faint} />
          )),
        )}
        {Array.from({ length: ROWS + 2 }, (_, k) => (
          <line key={k} x1={binX(k - 0.5)} x2={binX(k - 0.5)} y1={BIN_TOP} y2={BIN_BOTTOM} stroke="#e4e4e7" />
        ))}
        {counts.map((c, k) => {
          const h = barH(c);
          return h > 0.5 ? <rect key={k} x={binX(k) - DX / 2 + 2.5} y={BIN_BOTTOM - h} width={DX - 5} height={h} rx={3} fill="url(#gb-bar)" opacity={0.9} /> : null;
        })}
        <path d={curve.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("")} fill="none" stroke={C.orange} strokeWidth={2.5} strokeDasharray="5 4" />
        <line x1={binX(-0.5)} x2={binX(ROWS + 0.5)} y1={BIN_BOTTOM} y2={BIN_BOTTOM} stroke={C.axis} strokeWidth={1.5} />
        {balls.map((b) => {
          const [x, y] = ballPos(b);
          return <circle key={b.id} cx={x} cy={y} r={4.6} fill={C.orange} stroke="#fff" strokeWidth={1.2} />;
        })}
        <text x={W - 10} y={H - 4} textAnchor="end" fontSize={11} fill={C.muted}>
          {total} balls
        </text>
      </svg>
    </div>
  );
}
