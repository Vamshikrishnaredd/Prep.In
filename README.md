# Prep.In

Visual interview prep. Prep.In explains the concepts interviewers ask about by stepping through them one line at a time, so you watch what happens instead of memorizing definitions.

First track: **Python**. The first live topic is *Names, objects & mutability*, a step-by-step memory diagram that shows names pointing at objects, mutation vs rebinding, and the `[[0] * 2] * 3` trap.

## Tech

- [Next.js](https://nextjs.org) 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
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

Other commands:

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run lint` | ESLint |
| `npm run build` | Production build (run this before pushing) |
| `npm start` | Serve the production build |

## Project layout

```
src/
  app/                          Pages (App Router)
    page.tsx                    Home
    python/page.tsx             Python track: list of topics
    python/names-and-objects/   First topic page
  components/
    site-header.tsx             Header and footer
    visualizer/                 Step-through code + memory diagram
      types.ts                  Data model: Example -> Step -> names/objects
      visualizer.tsx            Tabs, controls, code, output
      memory-diagram.tsx        Names, objects and arrows
      code-view.tsx             Code with the current line highlighted
  content/
    tracks.ts                   All tracks and topics (live or coming soon)
    python/names-and-objects.ts Step data for the first topic
```

## Add a new topic

1. Add (or flip to `live: true`) the topic in `src/content/tracks.ts`.
2. Write its examples in `src/content/<track>/<topic>.ts`. Each `Step` is the program state *after* its `line` runs: the names, the objects they point at, a plain-language `note`, and any printed `output`.
3. Create `src/app/<track>/<topic>/page.tsx` and render `<Visualizer examples={...} />` plus the explanation and interview questions.
4. `npm run lint && npm run build`, then push.

## Workflow

- Work on a branch, open a pull request, merge to `main`.
- Vercel builds a preview link for each pull request and deploys `main` to production.
