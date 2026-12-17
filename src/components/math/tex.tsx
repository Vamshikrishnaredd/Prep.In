// KaTeX math. Renders to HTML string at render time, so it works the same on server and client.
// Write TeX with String.raw so backslashes survive:  <Tex>{String.raw`\frac{a}{b}`}</Tex>

import katex from "katex";

function render(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, { displayMode, throwOnError: false, strict: "ignore", trust: false });
}

/** Inline math. */
export function Tex({ children, className = "" }: { children: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: render(children, false) }} />;
}

/** Display (block) math, centered, scrolls horizontally if too wide. */
export function TexBlock({ children, className = "" }: { children: string; className?: string }) {
  return <div className={`relative overflow-x-auto overflow-y-hidden py-1 ${className}`} dangerouslySetInnerHTML={{ __html: render(children, true) }} />;
}
