# Writing a Prep.In lesson

Prep.In teaches interview topics through **visuals you play with**, not text you read. A lesson that is mostly prose with one
chart has failed. The reference lesson that sets the bar is
[`src/lessons/machine-learning/linear-regression.tsx`](../src/lessons/machine-learning/linear-regression.tsx) with its widgets in
[`src/lessons/machine-learning/widgets/linear-regression.tsx`](../src/lessons/machine-learning/widgets/linear-regression.tsx).
Read both before writing anything. Open it at `http://localhost:3000/machine-learning/linear-regression` to see it running.

## Files and registration

| What | Where |
| --- | --- |
| Catalog (titles, blurbs, levels, slugs) | `src/content/tracks.ts` (don't edit when writing lessons) |
| Lesson body (server component, default export) | `src/lessons/<track>/<topic-slug>.tsx` |
| Its interactive widgets (`"use client"`, named exports) | `src/lessons/<track>/widgets/<topic-slug>.tsx` |
| Helpers shared by several lessons in one track | `src/lessons/<track>/widgets/_shared.tsx` (or similar) |
| Registration | `src/lessons/<track>/index.ts`, or `part-a.ts` / `part-b.ts` when a track has two writers |

Register a lesson only **after** it typechecks and lints cleanly: one broken registered lesson breaks every lesson page in dev.

```ts
export const lessons: LessonLoaders = {
  "topic-slug": () => import("./topic-slug"),
};
```

The page route (`src/app/[track]/[topic]/page.tsx`) already renders the breadcrumb, title, blurb, level badge, track sidebar and
prev/next links. Your default export renders everything **below the blurb**.

## Structure of every lesson

1. `<Lead>`: 2–4 sentences. Why interviewers ask about this and what the reader will be able to do afterwards.
2. 3–6 `<Section id=... title=... eyebrow=...>` blocks that climb from basics to advanced. Use eyebrows such as "Basics", "Core",
   "Advanced", "See it", "The math", "In practice".
3. **At least 3 interactive figures** (most lessons should have 4), each teaching one idea, spread through the sections.
4. 1–2 `<QuickCheck>` questions placed right after the idea they test, aimed at a real misconception.
5. Math in `<Formula>` / `<Tex>` where it matters, always explained in words. Code in `<CodeBlock>` (Python or SQL) where an
   interviewer would expect code.
6. `<Callout kind="intuition" | "tip" | "pitfall" | "definition" | "example" | "note">` for the asides.
7. `<CompareTable>` when contrasting options (e.g. L1 vs L2, TCP vs UDP).
8. A final `<Section id="cheat-sheet" title="Cheat sheet">` with `<KeyIdeas>` (4–6 items).
9. `<InterviewQuestions>` last: 6–8 questions with strong, specific model answers, mixing `Easy`, `Medium` and `Hard`.

Write like a sharp senior colleague: short sentences, concrete numbers, no filler, no "In this lesson we will". Accuracy matters
more than anything: derive and double-check every formula and every number. Prefer computing numbers in code over hard-coding claims.

## What makes a visual engaging

Every figure must make the reader *do* something and *see* the consequence immediately. Mix these interaction types across a lesson:

- **Drag**: points, vectors, thresholds, boundaries (`DragPoint`). Everything dependent recomputes live.
- **Sliders that drive a live model**: parameters, learning rates, sample sizes (`Slider`), with live `Readout`s.
- **Step-through animation**: algorithms and processes advance step by step with `useStepper` + `StepControls`, highlight what changed
  (color, ring, fade-in with the `pi-pop` class), and narrate each step in plain words with `<Narration>`.
- **Simulation**: run 1, 100 or 10,000 trials with buttons, live counters and histograms converging to the theory curve
  (`useInterval` / `useAnimationFrame`).
- **Games and challenges**: "predict, then reveal", "beat the algorithm" with a score, "find the bug", "guess the answer before running".
- **Comparisons**: two panels side by side reacting to the same control (e.g. train vs test error, BFS vs DFS).

Visual quality rules:

- Show cause and effect on one screen. Put the readouts next to the picture they describe.
- Animate state changes (CSS `transition-*` on HTML elements; interpolate positions in `useAnimationFrame` for SVG).
- Each figure gets a `title` and a `caption` that says what to try and what to notice.
- Color by meaning, consistently: categorical series take `C.blue`, `C.orange`, `C.aqua`, `C.yellow`, `C.magenta`, `C.green`,
  `C.violet`, `C.red` in that order. Use `seq(t)` for magnitudes and `diverging(t)` for signed values. Text stays in zinc inks.
- With two or more series, add a `<Legend>` and make identity not depend on color alone (dashes, labels, shapes).
- Non-plot visuals (arrays, tables, stacks, memory, network diagrams, architecture diagrams) are welcome: build them with HTML +
  Tailwind or raw SVG. For systems topics, animate requests/packets moving along paths.
- Must work on a phone: plots redraw at phone width (position marks through `s` only); wrap wide tables in `overflow-x-auto`; keep controls in a `ControlGrid`.

## The toolkit

Import from these modules; read the source for full props.

| Module | Exports |
| --- | --- |
| `@/components/lesson/blocks` | `Lead`, `Section`, `SubHeading`, `Callout`, `Formula`, `KeyIdeas`, `CompareTable`, `StepsList`, `TwoCol`, `Card`, `InterviewQuestions` |
| `@/components/lesson/code-block` | `CodeBlock({ code, lang: "python" \| "sql" \| "text", title?, highlightLines?, output? })` |
| `@/components/lesson/quick-check` | `QuickCheck({ question, options, answer, explanation })` (client, takes JSX props) |
| `@/components/math/tex` | `Tex` (inline), `TexBlock` (display). Write TeX with `String.raw`: ``<Tex>{String.raw`\frac{a}{b}`}</Tex>`` |
| `@/components/viz/plot` | `Plot`, `FnPath`, `ParamPath`, `Polyline`, `Seg`, `HLine`, `VLine`, `Dot`, `Arrow`, `Area`, `Rect`, `Bars`, `Label`, `Legend`, `eventToData`, `clientToData`, `niceTicks`, `fnPathD`, `pointsPathD` |
| `@/components/viz/drag` | `DragPoint` (mouse, touch and keyboard) |
| `@/components/viz/controls` | `Slider`, `Segmented`, `Toggle`, `Button`, `ControlGrid` |
| `@/components/viz/figure` | `Figure`, `Readout`, `Readouts`, `Narration` |
| `@/components/viz/stepper` | `useStepper`, `StepControls`, `useAnimationFrame`, `useInterval` |
| `@/components/viz/matrix` | `MatrixView`, `Heatmap` |
| `@/components/viz/colors` | `C`, `SERIES`, `SEQ_BLUE`, `seq`, `diverging`, `mix`, `textOn` (hex colors only) |
| `@/lib/stats` | descriptive stats, `histogram`, `linearFit`, `pearson`, normal/t/chi²/beta/gamma/binomial/Poisson/geometric pdfs & cdfs, `normalInv`, `tInv`, `sigmoid`, `softmax`, `linspace`, `range`, `clamp`, `lerp` |
| `@/lib/linalg` | 2D vectors/matrices (`dot`, `norm`, `project`, `mulVec`, `mul2`, `det2`, `inv2`, `eig2`, `eigSym2`, `svd2`, `lerpMat2`), general `matmul`, `transpose`, `solve`, `lstsq`, `polyfit` |
| `@/lib/rng` | `mulberry32(seed)`, `newSeed`, `uniform`, `randInt`, `randn`, `bernoulli`, `binomial`, `exponential`, `poisson`, `shuffle`, `choice`, `resample` |
| `@/lib/format` | `fmt(n, digits)`, `pct(p)`, `signed(n)` |

`Plot` usage: `<Plot x={[x0, x1]} y={[y0, y1]} ariaLabel="..." xLabel="x" yLabel="y" equal? axes="frame" | "origin" | "none">{(s) => ...marks}</Plot>`.
Children are clipped to the plot area; pass `clip={false}` or use `overlay` for labels near edges. Every mark takes the scale `s`.
`s.x(v)` / `s.y(v)` convert data to SVG pixels if you need raw SVG. To catch clicks on empty plot space, render a transparent
`<rect>` covering `s.left..s.right` × `s.top..s.bottom` first and use `eventToData(e, s)` (see `DragTheData` in the reference).

## Hard technical rules

These are enforced by `eslint` (React Compiler rules) or by Next.js prerendering. Breaking them fails the build.

- Lesson files are **server components**: no hooks, no `"use client"`, no event handlers. Only pass serializable props (numbers,
  strings, arrays, JSX) to client widgets, never functions.
- **Deterministic render.** Never call `Math.random()`, `Date.now()` or `new Date()` while rendering (including `useState`
  initializers and `useMemo`). Seed data with `mulberry32(constant)`. Call `newSeed()` / `Math.random()` only inside event handlers,
  intervals or animation-frame callbacks.
- **No synchronous `setState` in an effect body.** Set state in event handlers, interval/rAF callbacks, or observer callbacks.
  Derive values during render instead of syncing them with effects.
- **No reading or writing `ref.current` during render.** Refs are for handlers and effects only.
- **Don't define components inside components.** Hoist them to module level.
- **Don't reassign outer variables inside render-time callbacks** (e.g. `let n = 0; items.map(() => n++)` fails). Use the index.
- **Pure state updaters.** Updater functions may run twice: never push to outer arrays or call other setters inside them.
- Don't mutate props or state; copy (`arr.slice()`, spread) then set.
- Tailwind class names must be complete literal strings (`"bg-indigo-600"`, never `` `bg-${c}-600` ``). Use inline `style` for computed colors.
- Keep SVGs light (under ~2,000 elements) and memoize heavy computation with `useMemo` keyed on real inputs.
- `useEffectEvent` is available (React 19.3) for callbacks used inside effects.

## Verify before you register, then after

```bash
npx tsc --noEmit -p . 2>&1 | grep "src/lessons/<track>/"     # no output = clean (ignore other folders and .next/types)
npx eslint src/lessons/<track>/<your files>                   # must be clean
# register the lesson, then (the dev server on :3000 hot-reloads):
curl -s -m 120 -o "$TEMP/page.html" -w "%{http_code}\n" http://localhost:3000/<track>/<topic-slug>   # expect 200
grep -c "katex-error" "$TEMP/page.html"                        # expect 0
```

In Git Bash on Windows, `export MSYS_NO_PATHCONV=1` first so paths aren't rewritten, and write temp files under `$TEMP` (not `/tmp`).
The first request to a page compiles it and can take 20–60 seconds; use a generous curl timeout.
