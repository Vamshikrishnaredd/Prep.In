# Prep.In

Visual interview prep for data scientists. Every concept is something you play with: drag the points, move the sliders, step
through the algorithm, run the simulation, and watch the result change. No walls of text.

## What's inside

19 tracks, each ordered from **Basics** to **Core** to **Advanced**:

| Group | Tracks |
| --- | --- |
| Coding | Python for Data Science · Data Structures & Algorithms · SQL for Analytics |
| Math foundations | Linear Algebra · Calculus & Optimization · Probability · Statistics & Experimentation |
| Machine learning | Machine Learning · Deep Learning · Generative AI & LLMs · Model Interpretability |
| Systems | System Design · OS & Networking |
| Interview edge | Puzzles & Brainteasers |
| Aptitude for exams | Quantitative Aptitude · Reasoning |
| Finance certifications | NISM Research Analyst |
| House & Vastu | Vastu · Building the House |

Every lesson follows the same shape: a short lead, sections that climb from the basic picture to senior-level depth, at least
three interactive figures, quick checks aimed at real misconceptions, formulas explained in words, code where an interviewer
expects it, a cheat sheet, and interview questions with model answers.

## Tech

- [Next.js](https://nextjs.org) 16 (App Router, static prerendering) + React 19 + TypeScript
- Tailwind CSS 4
- [KaTeX](https://katex.org) for math, rendered on the server
- All charts and diagrams are hand-built SVG/HTML (no chart library)
- Hosted on Vercel. Every push to `main` deploys to production.

## Run it locally

You need **Node.js 20.19 or newer** (22 LTS recommended) and Git.

```bash
git clone https://github.com/Vamshikrishnaredd/Prep.In.git
cd Prep.In
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run lint` | ESLint (includes the React Compiler rules) |
| `npm run build` | Production build (run this before pushing) |
| `npm start` | Serve the production build |

## Project layout

```
src/
  app/
    page.tsx                    Home: hero, learning path, track cards
    [track]/page.tsx            Track page: lessons grouped by level
    [track]/[topic]/page.tsx    Lesson page: sidebar, header, lesson body, prev/next
  content/
    tracks.ts                   The catalog: every track and topic (slug, title, blurb, level)
  lessons/
    registry.ts                 Which topics have a lesson (drives "live" vs "coming soon")
    <track>/index.ts            Registers that track's lessons (some tracks split into part-a/part-b)
    <track>/<topic>.tsx         A lesson body (server component)
    <track>/widgets/<topic>.tsx Its interactive figures (client components)
  components/
    viz/                        Plotting and interaction toolkit: Plot + marks, DragPoint, Slider,
                                Figure, useStepper, MatrixView/Heatmap, colors
    lesson/                     Lesson building blocks: Section, Callout, Formula, CodeBlock,
                                QuickCheck, CompareTable, KeyIdeas, InterviewQuestions
    math/tex.tsx                KaTeX wrapper
    home/                       Home page pieces (the Galton board)
    visualizer/                 Step-through code + memory diagram (Python lessons)
  lib/
    stats.ts                    Descriptive stats, distributions (pdf/cdf/inverse), special functions
    linalg.ts                   2D vectors/matrices, eigen/SVD, solve, least squares
    rng.ts                      Seeded random numbers and samplers
    format.ts                   Number formatting
docs/
  lesson-authoring.md           How to write a lesson: structure, engagement bar, toolkit, rules
  lesson-cheatsheet.md          One-page version: lean lesson shape, exact toolkit props, rules, checks
```

## Add a lesson

Read [`docs/lesson-authoring.md`](docs/lesson-authoring.md) first. In short:

1. Make sure the topic exists in `src/content/tracks.ts`.
2. Write the lesson in `src/lessons/<track>/<topic>.tsx` and its widgets in `src/lessons/<track>/widgets/<topic>.tsx`.
3. Check it: `npx tsc --noEmit` and `npx eslint src/lessons/<track>`.
4. Register it in `src/lessons/<track>/index.ts`. The topic turns live everywhere (home, track page, sidebar, prev/next).
5. `npm run lint && npm run build`, then push.

## Workflow

- Work on a branch, open a pull request, merge to `main`.
- Vercel builds a preview link for each pull request and deploys `main` to production.
