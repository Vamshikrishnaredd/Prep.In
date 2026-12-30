"use client";

import { useMemo, useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, Segmented } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { APPLICANTS, APPROVE_AT, ASHA, FEATURE, FEATURES, KEYS, approved, chance, shapley } from "../loan-model";
import type { FeatureKey } from "../loan-model";

const pc = (v: number) => `${(100 * v).toFixed(1)}%`;
const points = (v: number) => `${v < 0 ? "−" : "+"}${Math.abs(100 * v).toFixed(1)}`;

/* ---------- Snow detector ---------- */

type Animal = "wolf" | "husky";
type Ground = "snow" | "grass";
type Cover = "none" | "animal" | "ground";
type Photo = { animal: Animal; ground: Ground; cover: Cover };

/** The toy model: white snow counts a lot, the shape of the animal counts very little. */
function wolfChance({ animal, ground, cover }: Photo): number {
  const snow = cover !== "ground" && ground === "snow" ? 1 : 0;
  const shape = cover === "animal" ? 0 : animal === "wolf" ? 1 : -1;
  return 1 / (1 + Math.exp(-(-2.2 + 4.5 * snow + 0.4 * shape)));
}

/** Fixed positions for the snowflakes and grass blades. */
const SPOTS = Array.from({ length: 36 }, (_, i) => ({ x: 8 + ((i * 83) % 305), y: 128 + ((i * 29) % 66) }));
const FLAKES = Array.from({ length: 24 }, (_, i) => ({ x: 6 + ((i * 97) % 309), y: 8 + ((i * 37) % 100) }));

function AnimalShape({ animal }: { animal: Animal }) {
  const wolf = animal === "wolf";
  const body = wolf ? "#78716c" : "#334155";
  const light = wolf ? "#a8a29e" : "#f8fafc";
  const legTop = 130;
  const legLength = wolf ? 42 : 34;
  return (
    <g>
      {wolf ? (
        <path d="M100 112 Q70 122 62 158 Q84 148 106 128 Z" fill={body} />
      ) : (
        <path d="M104 112 Q68 100 80 72 Q92 58 104 74 Q90 76 94 90 Q100 102 120 106 Z" fill={body} />
      )}
      {[108, 128, 180, 198].map((x) => (
        <rect key={x} x={x} y={legTop} width={10} height={legLength} rx={4} fill={body} />
      ))}
      <ellipse cx={154} cy={122} rx={58} ry={27} fill={body} />
      <ellipse cx={164} cy={134} rx={40} ry={13} fill={light} />
      <path d="M188 112 L208 76 L236 90 L214 128 Z" fill={body} />
      <path d="M208 70 L212 44 L226 68 Z M228 68 L242 44 L246 74 Z" fill={body} />
      <circle cx={227} cy={86} r={22} fill={body} />
      <path d={wolf ? "M238 84 L280 98 L240 104 Z" : "M238 84 L264 98 L240 106 Z"} fill={light} />
      {!wolf && <path d="M213 90 Q227 72 244 90 Q240 108 222 104 Z" fill={light} />}
      <circle cx={232} cy={83} r={3} fill={wolf ? "#facc15" : "#38bdf8"} />
      <circle cx={wolf ? 279 : 263} cy={98} r={4} fill="#18181b" />
    </g>
  );
}

function PhotoPicture({ photo }: { photo: Photo }) {
  const { animal, ground, cover } = photo;
  const snow = ground === "snow";
  const alt = `${cover === "animal" ? "A covered animal" : `A ${animal}`} ${cover === "ground" ? "with the background covered" : `on ${ground}`}`;
  return (
    <svg viewBox="0 0 320 200" className="mx-auto h-auto w-full max-w-md rounded-lg" role="img" aria-label={alt}>
      {cover === "ground" ? (
        <>
          <rect width={320} height={200} fill="#52525b" />
          <text x={12} y={22} fontSize={12} fill="#f4f4f5">
            background covered
          </text>
        </>
      ) : (
        <>
          <rect width={320} height={200} fill={snow ? "#bae6fd" : "#93c5fd"} />
          <path d="M0 118 Q80 100 160 118 T320 114 V200 H0 Z" fill={snow ? "#f8fafc" : "#65a30d"} />
          {snow
            ? [...FLAKES, ...SPOTS].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={2} fill={p.y > 120 ? "#cbd5e1" : "#ffffff"} />)
            : SPOTS.map((p, i) => <path key={i} d={`M${p.x} ${p.y} l3 -9 l2 9 l4 -7 l1 7 Z`} fill="#3f6212" />)}
        </>
      )}
      {cover === "animal" ? (
        <>
          <rect x={56} y={38} width={232} height={140} rx={8} fill="#52525b" />
          <text x={172} y={112} fontSize={12} textAnchor="middle" fill="#f4f4f5">
            animal covered
          </text>
        </>
      ) : (
        <AnimalShape animal={animal} />
      )}
    </svg>
  );
}

const GUESSES = [
  { value: "animal", label: "The animal" },
  { value: "ground", label: "The ground" },
  { value: "both", label: "Both equally" },
] as const;

export function SnowDetector() {
  const [view, setView] = useState<{ photo: Photo; before: number | null; what: string }>({
    photo: { animal: "wolf", ground: "snow", cover: "none" },
    before: null,
    what: "",
  });
  const [guess, setGuess] = useState<string | null>(null);
  const { photo } = view;
  const p = wolfChance(photo);
  const says: Animal = p >= 0.5 ? "wolf" : "husky";

  const change = (next: Partial<Photo>, what: string) => setView({ photo: { ...photo, ...next }, before: p, what });

  return (
    <Figure
      title="Is it really looking at the animal?"
      caption="A toy model written for this page. It is not the model from the study. Change one thing at a time and watch the number."
      controls={
        <div className="flex flex-wrap items-end gap-3">
          <Segmented
            label="Animal"
            value={photo.animal}
            onChange={(animal: Animal) => change({ animal }, "Swapping the animal")}
            options={[
              { value: "wolf", label: "Wolf" },
              { value: "husky", label: "Husky" },
            ]}
          />
          <Segmented
            label="Ground"
            value={photo.ground}
            onChange={(ground: Ground) => change({ ground }, "Swapping the ground")}
            options={[
              { value: "snow", label: "Snow" },
              { value: "grass", label: "Grass" },
            ]}
          />
          <Segmented
            label="Cover"
            value={photo.cover}
            onChange={(cover: Cover) => change({ cover }, "Changing the cover")}
            options={[
              { value: "none", label: "Nothing" },
              { value: "animal", label: "Animal" },
              { value: "ground", label: "Ground" },
            ]}
          />
        </div>
      }
    >
      <PhotoPicture photo={photo} />
      <Readouts cols={2}>
        <Readout label="Model's chance of “wolf”" value={pc(p)} color={C.blue} />
        <Readout
          label="Model says"
          value={says}
          color={photo.cover === "animal" ? C.orange : says === photo.animal ? C.green : C.red}
          sub={photo.cover === "animal" ? "with no animal in sight" : says === photo.animal ? "correct" : `wrong: it is a ${photo.animal}`}
        />
      </Readouts>
      <Narration>
        {view.before === null
          ? "Start: a wolf on snow. Now change one thing."
          : `${view.what} moved the chance from ${pc(view.before)} to ${pc(p)}: ${(100 * Math.abs(p - view.before)).toFixed(1)} points.`}
      </Narration>
      <div className="mt-3 space-y-2">
        <p className="text-sm font-medium">Your verdict: what does this model mostly look at?</p>
        <div className="flex flex-wrap gap-2">
          {GUESSES.map((g) => (
            <Button key={g.value} size="sm" variant={guess === g.value ? "primary" : "secondary"} onClick={() => setGuess(g.value)}>
              {g.label}
            </Button>
          ))}
        </div>
        {guess && (
          <p className="text-sm" aria-live="polite">
            {guess === "ground" ? "Yes. " : "Not quite. "}
            With the animal in view, swapping wolf and husky moves the chance by less than 8 points. Swapping snow and grass moves it by about 80
            points. This model is mostly a snow detector.
          </p>
        )}
      </div>
    </Figure>
  );
}

/* ---------- Who is asking ---------- */

type Who = "customer" | "officer" | "engineer" | "regulator";

const ASKERS: Record<Who, { question: string; scope: string; why: string }> = {
  customer: {
    question: "“Why was I refused, and what can I do about it?”",
    scope: "Local",
    why: "Asha cares about one decision: hers.",
  },
  officer: {
    question: "“What pulled this application down? Does that match what I see in the file?”",
    scope: "Local",
    why: "The officer checks one case before signing off.",
  },
  engineer: {
    question: "“What does the model lean on? Is any input suspiciously strong?”",
    scope: "Global",
    why: "A bug or a leak shows up in the behaviour over many people.",
  },
  regulator: {
    question: "“What does the model use, and does it treat some group of people very differently?”",
    scope: "Global",
    why: "Fairness is about patterns across many decisions.",
  },
};

/** For each input, the smallest change to that input alone that gets Asha approved (null if none does). */
function singleChanges(): { key: FeatureKey; to: number | null }[] {
  return FEATURES.map((f) => {
    let best: number | null = null;
    for (let v = f.min; v <= f.max; v += f.step) {
      if (approved({ ...ASHA, [f.key]: v }) && (best === null || Math.abs(v - ASHA[f.key]) < Math.abs(best - ASHA[f.key]))) best = v;
    }
    return { key: f.key, to: best };
  });
}

function BarRow({ label, value, max, text, color }: { label: string; value: number; max: number; text: string; color: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-2 text-sm">
      <span>{label}</span>
      <div className="h-3 rounded bg-zinc-100">
        <div className="h-3 rounded" style={{ width: `${((100 * Math.abs(value)) / max).toFixed(2)}%`, backgroundColor: color }} />
      </div>
      <span className="text-right tabular-nums">{text}</span>
    </div>
  );
}

function CustomerAnswer() {
  const changes = singleChanges();
  return (
    <div className="space-y-2 text-sm">
      <p>
        Asha&apos;s chance is {pc(chance(ASHA))}, and the bank needs {pc(APPROVE_AT)}. Each line changes one thing and keeps the rest:
      </p>
      <ul className="space-y-1">
        {changes.map(({ key, to }) => (
          <li key={key}>
            <span className="font-medium" style={{ color: FEATURE[key].color }}>
              {FEATURE[key].label}:
            </span>{" "}
            {to === null
              ? "no value of this alone gets an approval."
              : `from ${FEATURE[key].format(ASHA[key])} to ${FEATURE[key].format(to)} gives ${pc(chance({ ...ASHA, [key]: to }))}: approved.`}
          </li>
        ))}
      </ul>
      <p>A good reply picks one she can act on: “bring your debt load down to 39% of your income”.</p>
    </div>
  );
}

function OfficerAnswer() {
  const s = shapley(ASHA);
  const max = Math.max(...KEYS.map((k) => Math.abs(s.values[k])));
  return (
    <div className="space-y-2 text-sm">
      <p>
        The average applicant gets {pc(s.base)}. Asha gets {pc(s.chance)}. The gap is split between her four facts, in percentage points (these
        are Shapley values, taught later in this track):
      </p>
      {KEYS.map((k) => (
        <BarRow key={k} label={FEATURE[k].label} value={s.values[k]} max={max} text={points(s.values[k])} color={FEATURE[k].color} />
      ))}
      <p>Debt load is the main reason the model lowers her chance.</p>
    </div>
  );
}

function EngineerAnswer() {
  const ranked = useMemo(() => {
    const all = APPLICANTS.map((a) => shapley(a));
    return KEYS.map((k) => ({ key: k, size: all.reduce((sum, s) => sum + Math.abs(s.values[k]), 0) / all.length })).sort((a, b) => b.size - a.size);
  }, []);
  return (
    <div className="space-y-2 text-sm">
      <p>For each of the {APPLICANTS.length} applicants, take each input&apos;s push up or down. Ignore the sign and average:</p>
      {ranked.map(({ key, size }) => (
        <BarRow key={key} label={FEATURE[key].label} value={size} max={ranked[0].size} text={(100 * size).toFixed(1)} color={FEATURE[key].color} />
      ))}
      <p>
        {FEATURE[ranked[0].key].label} matters most on average. No input is so strong that it looks like the answer sneaking in.
      </p>
    </div>
  );
}

function RegulatorAnswer() {
  const groups = [
    { label: "History ≤ 3 years", rows: APPLICANTS.filter((a) => a.history <= 3), color: C.red },
    { label: "History > 3 years", rows: APPLICANTS.filter((a) => a.history > 3), color: C.green },
  ];
  return (
    <div className="space-y-2 text-sm">
      <p>The model reads four inputs: {FEATURES.map((f) => f.label.toLowerCase()).join(", ")}. Share of each group it approves:</p>
      {groups.map((g) => {
        const yes = g.rows.filter(approved).length;
        return <BarRow key={g.label} label={g.label} value={yes / g.rows.length} max={1} text={pc(yes / g.rows.length)} color={g.color} />;
      })}
      <p>
        That is {groups[0].rows.length} people against {groups[1].rows.length}. A gap is a question to look into, not yet proof of unfairness.
        Short histories often belong to young people, so the bank must be able to defend the gap.
      </p>
    </div>
  );
}

export function WhoIsAsking() {
  const [who, setWho] = useState<Who>("customer");
  const asker = ASKERS[who];
  return (
    <Figure
      title="One loan model, four askers"
      caption="Asha, the model and all the applicants are made up. Every number is computed from the model as you look."
      controls={
        <Segmented
          label="Who is asking?"
          value={who}
          onChange={(w: Who) => setWho(w)}
          options={[
            { value: "customer", label: "Customer" },
            { value: "officer", label: "Officer" },
            { value: "engineer", label: "Engineer" },
            { value: "regulator", label: "Regulator" },
          ]}
        />
      }
    >
      <div className="space-y-3">
        <p className="text-base font-medium">{asker.question}</p>
        <p className="text-sm">
          <span className="rounded bg-zinc-100 px-2 py-0.5 font-semibold">{asker.scope} explanation</span> {asker.why}
        </p>
        <div className="rounded-lg border border-zinc-200 p-3">
          {who === "customer" && <CustomerAnswer />}
          {who === "officer" && <OfficerAnswer />}
          {who === "engineer" && <EngineerAnswer />}
          {who === "regulator" && <RegulatorAnswer />}
        </div>
      </div>
    </Figure>
  );
}

/* ---------- Method map ---------- */

/** Box number: 0 built-in/one, 1 built-in/whole, 2 after/one, 3 after/whole. */
const BOXES = ["Built-in, one decision", "Built-in, whole model", "After the fact, one decision", "After the fact, whole model"];

const METHODS: { name: string; box: number; says: string }[] = [
  {
    name: "Reading weights",
    box: 1,
    says: "How much does the score move when an input goes up by one? Only for weighted-sum models (model-specific). The same weights can also break down one decision.",
  },
  {
    name: "LIME",
    box: 2,
    says: "Which inputs matter near this one case? It fits a small readable model to the black box's answers nearby (model-agnostic).",
  },
  {
    name: "Permutation importance",
    box: 3,
    says: "How much does the score fall when one column is shuffled? It works on any model (model-agnostic).",
  },
  {
    name: "Small tree (its path)",
    box: 0,
    says: "Which questions led to this answer? You read them off the tree (model-specific). The whole tree can also be read at once.",
  },
  {
    name: "SHAP",
    box: 2,
    says: "How is this one answer's gap from the average shared among the inputs? Averaging many of them gives a whole-model view. Some versions are model-agnostic, some are built for trees or networks.",
  },
  {
    name: "PDP",
    box: 3,
    says: "How does the average answer change as one input changes? PDP means partial dependence plot (model-agnostic).",
  },
  {
    name: "Counterfactual",
    box: 2,
    says: "What small change to this case would flip the answer? It only needs to ask the model (model-agnostic in its basic form).",
  },
  {
    name: "Probes",
    box: 3,
    says: "Can a simple model read some fact from a network's inner numbers? It needs to see inside (model-specific). Readable does not prove that the network uses the fact.",
  },
  {
    name: "Grad-CAM",
    box: 2,
    says: "Which areas of this picture pushed the network towards this label? It is built for image networks (model-specific).",
  },
];

const boxClass = "flex min-h-28 flex-col items-start gap-1.5 rounded-lg border border-zinc-200 p-2";

export function MethodMap() {
  const [mode, setMode] = useState<"explore" | "sort">("explore");
  const [open, setOpen] = useState(0);
  const [sort, setSort] = useState<{ i: number; picked: number | null; right: number }>({ i: 0, picked: null, right: 0 });
  const done = sort.i >= METHODS.length;
  const current = METHODS[Math.min(sort.i, METHODS.length - 1)];
  const shown = mode === "explore" ? METHODS : METHODS.slice(0, sort.i + (sort.picked === null ? 0 : 1));

  const pickBox = (box: number) => setSort((s) => (s.picked === null ? { ...s, picked: box, right: s.right + (box === METHODS[s.i].box ? 1 : 0) } : s));

  const box = (b: number) => (
    <div className={boxClass}>
      {shown.map((m) =>
        m.box !== b ? null : mode === "explore" ? (
          <Button key={m.name} size="sm" variant={METHODS[open].name === m.name ? "primary" : "secondary"} onClick={() => setOpen(METHODS.indexOf(m))}>
            {m.name}
          </Button>
        ) : (
          <span key={m.name} className="rounded-md bg-zinc-100 px-2 py-1 text-xs">
            {m.name}
          </span>
        ),
      )}
      {mode === "sort" && !done && sort.picked === null && (
        <Button size="sm" variant="ghost" onClick={() => pickBox(b)}>
          Put it here
        </Button>
      )}
    </div>
  );

  return (
    <Figure
      title="The map of this track"
      caption="Rows: is the model readable by itself, or explained afterwards? Columns: one decision, or the whole model?"
      controls={
        <Segmented
          value={mode}
          onChange={(m: "explore" | "sort") => {
            setMode(m);
            setSort({ i: 0, picked: null, right: 0 });
          }}
          options={[
            { value: "explore", label: "Explore" },
            { value: "sort", label: "Sort them yourself" },
          ]}
        />
      }
    >
      {mode === "sort" && !done && (
        <p className="mb-3 text-sm">
          {sort.i + 1} of {METHODS.length}: where does <strong>{current.name}</strong> belong?
        </p>
      )}
      <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-2">
        <span />
        <span className="text-center text-xs font-semibold">One decision (local)</span>
        <span className="text-center text-xs font-semibold">Whole model (global)</span>
        <span className="self-center text-xs font-semibold">Built-in</span>
        {box(0)}
        {box(1)}
        <span className="self-center text-xs font-semibold">After the fact</span>
        {box(2)}
        {box(3)}
      </div>
      {mode === "explore" ? (
        <Narration>{`${METHODS[open].name}: ${METHODS[open].says}`}</Narration>
      ) : (
        <div className="mt-3 space-y-2">
          {sort.picked !== null && (
            <>
              <Narration>{`${sort.picked === current.box ? "Right." : `Not quite. It goes in “${BOXES[current.box]}”.`} ${current.says}`}</Narration>
              <Button size="sm" onClick={() => setSort({ i: sort.i + 1, picked: null, right: sort.right })}>
                {sort.i + 1 === METHODS.length ? "See my score" : "Next method"}
              </Button>
            </>
          )}
          {done && (
            <>
              <p className="text-sm font-medium">
                You placed {sort.right} of {METHODS.length} correctly.
              </p>
              <Button size="sm" onClick={() => setSort({ i: 0, picked: null, right: 0 })}>
                Try again
              </Button>
            </>
          )}
        </div>
      )}
    </Figure>
  );
}
