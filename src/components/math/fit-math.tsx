"use client";

import { useEffect, useRef } from "react";

/** Smallest scale at which a formula is still comfortable to read. */
const MIN_SCALE = 0.76;
/** Used only when a formula has no place to break: about 12px, still better than scrolling sideways. */
const LAST_SCALE = 0.56;

const el = (className: string) => {
  const span = document.createElement("span");
  span.className = className;
  return span;
};

/** +1 for an opening bracket, -1 for a closing one. \big( is typeset as an ordinary symbol, hence the text check. */
function bracket(c: Element): number {
  if (c.classList.contains("mopen")) return 1;
  if (c.classList.contains("mclose")) return -1;
  if (!c.firstElementChild?.classList.contains("delimsizing")) return 0;
  const t = c.textContent ?? "";
  return /^[([{]$/.test(t) ? 1 : /^[)\]}]$/.test(t) ? -1 : 0;
}

/** Does this piece end in a relation (=, ≤, ≈ …)? */
function endsInRelation(base: Element): boolean {
  let c = base.lastElementChild;
  while (c?.classList.contains("mspace")) c = c.previousElementSibling;
  return !!c?.classList.contains("mrel");
}

/**
 * Lets a wide formula run over several lines the way a textbook sets it. Statements placed side by side
 * (a = b, \qquad c = d) get a line each. Within a statement, lines break after a relation first, then
 * at a + or −, and inside brackets only as a last resort (see fit).
 */
function wrap(math: HTMLElement) {
  const root = math.querySelector<HTMLElement>(".katex-html");
  if (!root) return;
  math.classList.add("pi-wrap");
  // KaTeX renders a formula as a row of "bases" and only ever breaks between two of them.
  let line: HTMLElement | null = null;
  let side: HTMLElement | null = null;
  let group: HTMLElement | null = null;
  let depth = 0;
  const reset = () => {
    line = side = group = null;
    depth = 0;
  };
  for (const base of [...root.children]) {
    if (!base.classList.contains("katex-base")) {
      reset();
      continue;
    }
    if (!line) root.insertBefore((line = el("pi-line")), base);
    if (!side) line.append((side = el("pi-side pi-keep")));
    if (!group) side.append((group = el("pi-group pi-keep")));
    group.append(base);
    for (const c of base.children) depth += bracket(c);
    if (depth <= 0) {
      group = null;
      depth = 0;
      if (endsInRelation(base)) side = null;
    }
    if (base.querySelector(":scope > .allowbreak")) reset();
  }
}

/**
 * Makes a display formula fit its box. A formula that is a little too wide is scaled down; one that is
 * much too wide runs over several lines; one with nowhere to break is scaled down further, then scrolls.
 */
function fit(box: HTMLElement, html: string) {
  if (box.querySelector(".pi-wrap")) box.innerHTML = html;
  const math = box.querySelector<HTMLElement>(".katex-display");
  if (!math || !box.clientWidth) return;
  math.style.fontSize = "";
  const scale = () => (box.clientWidth - 1) / box.scrollWidth;
  const shrink = (k: number) => (math.style.fontSize = `${Math.floor(k * 100 + 1e-6) / 100}em`);
  const k = scale();
  if (k >= 0.995) return;
  if (k >= MIN_SCALE) return shrink(k);
  wrap(math);
  const settle = () => {
    shrink(0.92);
    const w = scale();
    if (w < 0.995) shrink(Math.max(MIN_SCALE, 0.92 * w));
  };
  settle();
  // Whatever is still wider than the screen may break inside: first one side of an equation, then a bracket.
  for (const part of [".pi-side", ".pi-group"]) {
    if (scale() >= 0.995) return;
    for (const g of box.querySelectorAll<HTMLElement>(part)) {
      if (g.offsetWidth > box.clientWidth) g.classList.remove("pi-keep");
    }
    settle();
  }
  const left = scale();
  if (left < 0.995) shrink(Math.max(LAST_SCALE, parseFloat(math.style.fontSize) * left));
}

export function FitMath({ html, className }: { html: string; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let width = -1;
    const ro = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      fit(box, html);
    });
    ro.observe(box);
    // Measured again once the math fonts are in: they change the width.
    let live = true;
    document.fonts.ready.then(() => live && fit(box, html));
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [html]);
  return <div ref={ref} className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
