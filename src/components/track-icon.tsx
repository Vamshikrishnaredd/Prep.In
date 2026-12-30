// Small glyph per track, drawn on a tile in the track's color.

import type { ReactNode } from "react";

const GLYPHS: Record<string, ReactNode> = {
  python: (
    <>
      <path d="M8 7 4 12l4 5M16 7l4 5-4 5" />
      <path d="M13.5 5 10.5 19" />
    </>
  ),
  dsa: (
    <>
      <circle cx="12" cy="5" r="2.2" />
      <circle cx="6" cy="17.5" r="2.2" />
      <circle cx="18" cy="17.5" r="2.2" />
      <path d="M10.8 6.9 7.2 15.6M13.2 6.9l3.6 8.7" />
    </>
  ),
  sql: (
    <>
      <ellipse cx="12" cy="5.5" rx="7" ry="2.5" />
      <path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13" />
      <path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" />
    </>
  ),
  "linear-algebra": (
    <>
      <path d="M4 20 18 13" />
      <path d="m15 11.5 3 1.5-1.6 2.9" />
      <path d="M4 20 9 5" />
      <path d="m6.5 6.6 2.5-1.6 1.2 2.8" />
    </>
  ),
  calculus: (
    <>
      <path d="M3 18c4 0 5-12 9-12s5 12 9 12" />
      <path d="M5 4.5 19 9" strokeDasharray="2 2" />
    </>
  ),
  probability: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <circle cx="8.5" cy="8.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="8.5" cy="15.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="15.5" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  statistics: (
    <>
      <path d="M2.5 19.5c3.5 0 4.5-13 9.5-13s6 13 9.5 13" />
      <path d="M12 6.5v13M3 19.5h18" />
    </>
  ),
  "machine-learning": (
    <>
      <path d="M3 20 21 5" />
      <circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="9" cy="8" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="15" cy="16" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18" cy="13" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="11" cy="17" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  "deep-learning": (
    <>
      <circle cx="5" cy="7" r="1.8" />
      <circle cx="5" cy="17" r="1.8" />
      <circle cx="12" cy="5" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="12" cy="19" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
      <path d="M6.7 7.5 10.3 11M6.7 16.5l3.6-3.5M6.8 6.6l3.4-1.2M6.8 17.4l3.4 1.2M13.8 5.8l3.7 5M13.8 12h3.4M13.8 18.2l3.7-5" />
    </>
  ),
  "gen-ai": (
    <>
      <path d="M11 4.5c.7 4.2 2.3 5.8 6.5 6.5-4.2.7-5.8 2.3-6.5 6.5-.7-4.2-2.3-5.8-6.5-6.5 4.2-.7 5.8-2.3 6.5-6.5Z" />
      <path d="M18 15.5c.3 1.7.9 2.3 2.5 2.6-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.6Z" fill="currentColor" />
    </>
  ),
  interpretability: (
    <>
      <circle cx="10.5" cy="10.5" r="6.8" />
      <path d="m15.6 15.6 4.9 4.9" />
      <path d="M7.8 13v-2M10.5 13V7.6M13.2 13V9.6" />
    </>
  ),
  "nism-research-analyst": (
    <>
      <path d="M4 4v16h16" />
      <path d="m7.5 15 3.5-4 3 2.5L19 7" />
      <path d="M15.5 7H19v3.5" />
    </>
  ),
  "system-design": (
    <>
      <rect x="4" y="3.5" width="16" height="5" rx="1.5" />
      <rect x="4" y="9.5" width="16" height="5" rx="1.5" />
      <rect x="4" y="15.5" width="16" height="5" rx="1.5" />
      <path d="M7.5 6h.01M7.5 12h.01M7.5 18h.01" strokeWidth="2.6" />
    </>
  ),
  "os-networking": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5s1.1-5.9 3.6-8.5Z" />
    </>
  ),
  puzzles: (
    <>
      <path d="M9 4h3a2 2 0 1 1 4 0h3v5a2 2 0 1 0 0 4v6h-5a2 2 0 1 0-4 0H5v-6a2 2 0 1 1 0-4V4h4Z" />
    </>
  ),
  "quantitative-aptitude": (
    <>
      <path d="M19 5 5 19" />
      <circle cx="7" cy="7" r="2.5" />
      <circle cx="17" cy="17" r="2.5" />
    </>
  ),
  vastu: (
    <>
      <path d="M3 11 12 3.5 21 11" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M12 11.5v6M9 14.5h6" />
    </>
  ),
  "house-construction": (
    <>
      <path d="M3 6h18v12H3z" />
      <path d="M3 10h18M3 14h18" />
      <path d="M9 6v4M15 6v4M6 10v4M12 10v4M18 10v4M9 14v4M15 14v4" />
    </>
  ),
  reasoning: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2v.2h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
    </>
  ),
};

export function TrackIcon({ slug, color, size = 40 }: { slug: string; color: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 70%, #000))` }}
    >
      <svg
        width={size * 0.58}
        height={size * 0.58}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {GLYPHS[slug]}
      </svg>
    </span>
  );
}
