"use client";

// A north-up 3 × 3 map of the nine Vastu zones, shared by the Vastu lessons and the plan maker.

import { useLang, useT } from "@/components/i18n/lang";
import { C, textOn } from "@/components/viz/colors";
import { DIRECTION, FIT_COLOR, FIT_LABEL, ZONE_GRID, type Fit } from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";

const NEUTRAL = "#eef1f4";

export function ZoneMap({
  fit,
  fill,
  text,
  value,
  onPick,
  size = 300,
  ariaLabel,
}: {
  /** Colour each zone by how well something suits it. */
  fit?: Partial<Record<Zone, Fit>>;
  /** Or give colours directly (hex). Wins over `fit`. */
  fill?: Partial<Record<Zone, string>>;
  /** A short second line inside a zone (about 12 characters). */
  text?: Partial<Record<Zone, string>>;
  /** The selected zone, ringed. */
  value?: Zone | null;
  onPick?: (zone: Zone) => void;
  /** Width in pixels on a wide screen; it shrinks to fit a phone. */
  size?: number;
  ariaLabel?: string;
}) {
  const t = useT();
  // Telugu names a zone in full: "NE" has no short form that every reader knows.
  const te = useLang() === "te";
  const cell = 90;
  const pad = 26;
  const side = pad * 2 + cell * 3;
  return (
    <svg viewBox={`0 0 ${side} ${side}`} className="mx-auto block h-auto w-full" style={{ maxWidth: size }} role="img" aria-label={ariaLabel ?? t("The nine Vastu zones, north at the top")}>
      <text x={side / 2} y={17} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
      <text x={side / 2} y={side - 7} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.muted}>{t("S")}</text>
      <text x={11} y={side / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.muted}>{t("W")}</text>
      <text x={side - 11} y={side / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.muted}>{t("E")}</text>
      {ZONE_GRID.map((row, r) =>
        row.map((zone, c) => {
          const f = fit?.[zone];
          const color = fill?.[zone] ?? (f ? FIT_COLOR[f] : NEUTRAL);
          const ink = color === NEUTRAL ? C.ink : textOn(color);
          const x = pad + c * cell;
          const y = pad + r * cell;
          const sub = text?.[zone] ?? (f ? t(FIT_LABEL[f]) : "");
          const picked = value === zone;
          return (
            <g
              key={zone}
              onClick={onPick ? () => onPick(zone) : undefined}
              style={{ cursor: onPick ? "pointer" : "default" }}
              role={onPick ? "button" : undefined}
              aria-label={onPick ? t("Zone {zone}", { zone: te ? t(DIRECTION[zone].name) : zone }) : undefined}
            >
              <rect x={x + 2} y={y + 2} width={cell - 4} height={cell - 4} rx={8} fill={color} stroke={picked ? C.ink : "#ffffff"} strokeWidth={picked ? 3 : 1} />
              <text x={x + cell / 2} y={y + cell / 2 - (sub ? 4 : -5)} textAnchor="middle" fontSize={te ? 15.5 : 17} fontWeight={700} fill={ink}>
                {te ? t(DIRECTION[zone].name) : zone === "C" ? "Centre" : zone}
              </text>
              {sub ? (
                <text x={x + cell / 2} y={y + cell / 2 + 16} textAnchor="middle" fontSize={te ? 12.5 : 11} fill={ink}>
                  {sub}
                </text>
              ) : null}
            </g>
          );
        }),
      )}
    </svg>
  );
}

/** The five fit levels with their colours, for use under a ZoneMap. */
export function FitLegend() {
  const t = useT();
  const levels: Fit[] = ["best", "good", "ok", "avoid", "never"];
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-zinc-600">
      {levels.map((f) => (
        <span key={f} className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: FIT_COLOR[f] }} />
          {t(FIT_LABEL[f])}
        </span>
      ))}
    </div>
  );
}
