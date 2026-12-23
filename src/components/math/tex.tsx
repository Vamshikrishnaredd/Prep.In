// KaTeX math. Renders to HTML string at render time, so it works the same on server and client.
// Write TeX with String.raw so backslashes survive:  <Tex>{String.raw`\frac{a}{b}`}</Tex>

import katex from "katex";
import { FitMath } from "./fit-math";

function render(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, { displayMode, throwOnError: false, strict: "ignore", trust: false });
}

/** Inline math. */
export function Tex({ children, className = "" }: { children: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: render(children, false) }} />;
}

/** Display (block) math, centered. Shrinks, wraps or scrolls when it is too wide (see FitMath). */
export function TexBlock({ children, className = "" }: { children: string; className?: string }) {
  // Formulas set side by side (a = b, \qquad c = d) may go on separate lines on a phone.
  const tex = children.replace(/\\q?quad(?![a-zA-Z])/g, "$&\\allowbreak ");
  return <FitMath className={`relative overflow-x-auto overflow-y-hidden py-1 ${className}`} html={render(tex, true)} />;
}
