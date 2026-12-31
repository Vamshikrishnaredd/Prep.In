"use client";

import { useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { usePhone } from "@/components/viz/use-phone";
import { ArchCanvas, type ArchEdge, type ArchNode, type Packet } from "./_shared-b";

function group(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

function plural(n: number, one: string, many: string): string {
  return `${group(n)} ${n === 1 ? one : many}`;
}

// ------------------------------------------------------------------
// A. Walk or copy?
// ------------------------------------------------------------------

/** Jobs a day for one reader. Ben (4, 1, 10): walk 40, copy 14. Dev (4, 1, 1): walk 4, copy 5. */
function dailyJobs(follows: number, posts: number, looks: number) {
  const walk = looks * follows;
  const copies = follows * posts;
  return { walk, copies, copy: copies + looks };
}

const STAR_SIZES = [10, 100, 1000, 10000, 100000, 1000000, 10000000];

function JobBar({ label, value, max, color, detail }: { label: string; value: number; max: number; color: string; detail: string }) {
  const pct = max > 0 ? (100 * value) / max : 0;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-semibold text-zinc-800">{label}</span>
        <span className="tabular-nums text-zinc-700">{plural(value, "job", "jobs")} a day</span>
      </div>
      <div className="mt-1 h-5 w-full overflow-hidden rounded bg-zinc-100">
        <div className="h-full rounded" style={{ width: `${pct.toFixed(2)}%`, backgroundColor: color }} />
      </div>
      <div className="mt-0.5 text-xs text-zinc-500">{detail}</div>
    </div>
  );
}

export function WalkOrCopy() {
  const [follows, setFollows] = useState(4);
  const [posts, setPosts] = useState(1);
  const [looks, setLooks] = useState(10);
  const [star, setStar] = useState(2);
  const { walk, copies, copy } = dailyJobs(follows, posts, looks);
  const max = Math.max(walk, copy);
  const isBen = follows === 4 && posts === 1 && looks === 10;
  const isDev = follows === 4 && posts === 1 && looks === 1;

  const verdict =
    walk === copy
      ? `A tie: both ways cost ${plural(walk, "job", "jobs")} a day.`
      : copy < walk
        ? `Copying is cheaper here, by ${plural(walk - copy, "job", "jobs")} a day. Each note is copied once, then read from one box.`
        : `Walking is cheaper here, by ${plural(copy - walk, "job", "jobs")} a day. Too many copies are made for the few times you look.`;

  return (
    <Figure
      title="Walk or copy?"
      caption="Move the sliders, or press Ben or Dev. See which way needs fewer jobs for one reader."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="People you follow" value={follows} onChange={setFollows} min={1} max={500} step={1} />
            <Slider label="Notes each one writes a day" value={posts} onChange={setPosts} min={0} max={10} step={1} />
            <Slider label="Times you look a day" value={looks} onChange={setLooks} min={0} max={50} step={1} />
            <Slider label="A star’s followers" value={star} onChange={setStar} min={0} max={STAR_SIZES.length - 1} step={1} format={(i) => group(STAR_SIZES[i])} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={isBen}
              onClick={() => {
                setFollows(4);
                setPosts(1);
                setLooks(10);
              }}
            >
              Ben
            </Button>
            <Button
              variant="secondary"
              disabled={isDev}
              onClick={() => {
                setFollows(4);
                setPosts(1);
                setLooks(1);
              }}
            >
              Dev
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <JobBar label="Way 1: walk (pull)" value={walk} max={max} color={C.blue} detail={`${plural(looks, "look", "looks")} × ${plural(follows, "board", "boards")}`} />
        <JobBar label="Way 2: copy (push)" value={copy} max={max} color={C.orange} detail={`${plural(copies, "copy", "copies")} + ${plural(looks, "box opening", "box openings")}`} />
      </div>
      <div className="mt-3">
        <Narration>
          {verdict} Separately: one note from a star with {group(STAR_SIZES[star])} followers means {group(STAR_SIZES[star])} copies in way 2.
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// B. One post travels
// ------------------------------------------------------------------

type Who = "normal" | "star";
type Way = "push" | "pull" | "hybrid";
type Hop = { from: string; to: string; text: string };

const FOLLOWERS: Record<Who, number> = { normal: 200, star: 2000000 };

/** Star, push, 100,000 copies a second: 2,000,000 copies, 20 s. Pull: 0 copies, 0 s. */
function postPlan(who: Who, way: Way, rate: number) {
  const followers = FOLLOWERS[who];
  const pushes = way === "push" || (way === "hybrid" && who === "normal");
  const copies = pushes ? followers : 0;
  const seconds = copies / rate;
  const start: Hop[] = [
    { from: "author", to: "api", text: "The author presses Post. The note goes to the post service." },
    { from: "api", to: "posts", text: "The post service saves the note once, in the post store." },
  ];
  const rest: Hop[] = pushes
    ? [
        { from: "api", to: "queue", text: "It puts one job on the queue: “copy this post number”. The author is done and does not wait." },
        { from: "queue", to: "workers", text: "A worker takes the job and reads the list of followers." },
        { from: "workers", to: "box", text: `Workers write the post number into ${group(followers)} boxes. Five of them are drawn.` },
      ]
    : [{ from: "posts", to: "reader", text: "No copies are made. Later a follower looks, and the note is pulled from the post store." }];
  return { followers, pushes, copies, seconds, hops: [...start, ...rest] };
}

function duration(s: number): string {
  if (s === 0) return "no wait";
  if (s < 1) return `${s < 0.01 ? s.toFixed(3) : s.toFixed(2)} s`;
  return `${s < 10 ? s.toFixed(1) : group(s)} s`;
}

export function PostTravels() {
  const phone = usePhone();
  const [who, setWho] = useState<Who>("normal");
  const [way, setWay] = useState<Way>("push");
  const [rate, setRate] = useState(100);
  const plan = postPlan(who, way, rate * 1000);
  const st = useStepper(plan.hops.length + 1, { interval: 1100 });
  const hop = st.i > 0 ? plan.hops[st.i - 1] : null;

  const boxes = [1, 2, 3, 4, 5];
  const active = (id: string) => (hop && (hop.to === id || (hop.to === "box" && id.startsWith("box"))) ? "active" : "normal");
  const pushTone = (id: string) => (plan.pushes ? active(id) : "dim");

  const nodes: ArchNode[] = [
    { id: "author", x: phone ? 70 : 60, y: phone ? 34 : 70, w: 100, label: "Author", kind: "client", color: C.blue, tone: active("author") },
    { id: "api", x: phone ? 262 : 205, y: phone ? 34 : 70, w: 128, label: "Post service", kind: "service", color: C.green, tone: active("api") },
    { id: "posts", x: phone ? 262 : 205, y: phone ? 118 : 190, w: 100, h: 50, label: "Post store", kind: "db", color: C.orange, tone: active("posts") },
    { id: "queue", x: phone ? 70 : 355, y: phone ? 126 : 70, w: 96, label: "Queue", kind: "queue", color: C.violet, tone: pushTone("queue") },
    { id: "workers", x: phone ? 70 : 490, y: phone ? 204 : 70, w: 104, label: "Workers", kind: "worker", color: C.violet, tone: pushTone("workers") },
    { id: "reader", x: phone ? 262 : 360, y: phone ? 204 : 190, w: 104, label: "Follower", kind: "client", color: C.blue, tone: plan.pushes ? "dim" : active("reader") },
    ...boxes.map((b): ArchNode => ({
      id: `box${b}`,
      x: phone ? 36 + (b - 1) * 67 : 635,
      y: phone ? 290 : 30 + (b - 1) * 48,
      w: phone ? 58 : 80,
      h: 34,
      label: `box ${b}`,
      kind: "plain",
      color: C.aqua,
      tone: pushTone(`box${b}`),
    })),
  ];

  const edge = (from: string, to: string, used: boolean, isNow: boolean): ArchEdge => ({ from, to, tone: !used ? "dim" : isNow ? "active" : "normal" });
  const now = (from: string, to: string) => hop?.from === from && hop.to === to;
  const edges: ArchEdge[] = [
    edge("author", "api", true, now("author", "api")),
    edge("api", "posts", true, now("api", "posts")),
    edge("api", "queue", plan.pushes, now("api", "queue")),
    edge("queue", "workers", plan.pushes, now("queue", "workers")),
    ...boxes.map((b) => edge("workers", `box${b}`, plan.pushes, now("workers", "box"))),
    edge("posts", "reader", !plan.pushes, now("posts", "reader")),
  ];

  const packets: Packet[] = !hop
    ? []
    : hop.to === "box"
      ? boxes.map((b) => ({ id: `p${b}`, from: "workers", to: `box${b}`, t: 0.7, color: C.violet }))
      : [{ id: "p", from: hop.from, to: hop.to, t: 0.6, color: C.blue, r: 6 }];

  const change = (fn: () => void) => {
    fn();
    st.reset();
  };

  const how = way === "hybrid" ? (plan.pushes ? "Hybrid chooses push for this author. " : "Hybrid chooses pull for this author. ") : "";

  return (
    <Figure
      title="One post travels"
      caption="Pick who writes and which way. Then press Next or Play and follow the dot."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Segmented
              label="Who writes"
              value={who}
              onChange={(v) => change(() => setWho(v as Who))}
              options={[
                { value: "normal", label: "Normal person" },
                { value: "star", label: "Star" },
              ]}
            />
            <Segmented
              label="Which way"
              value={way}
              onChange={(v) => change(() => setWay(v as Way))}
              options={[
                { value: "push", label: "Push" },
                { value: "pull", label: "Pull" },
                { value: "hybrid", label: "Hybrid" },
              ]}
            />
          </ControlGrid>
          <Slider label="Copies the workers write each second" value={rate} onChange={setRate} min={10} max={200} step={10} format={(v) => group(v * 1000)} />
          <StepControls stepper={st} />
        </div>
      }
    >
      <ArchCanvas width={phone ? 340 : 690} height={phone ? 316 : 250} nodes={nodes} edges={edges} packets={packets} ariaLabel="A post moves from the author to the post service and store, then through a queue and workers into follower boxes, or is pulled later by a follower" />
      <div className="mt-3">
        <Narration>
          {how}
          {hop ? hop.text : `The author has ${group(plan.followers)} followers. Press Next to send one post.`}
        </Narration>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Times the note is saved" value="1" color={C.orange} sub="in the post store" />
          <Readout label="Copies for this post" value={group(plan.copies)} color={C.violet} sub={plan.pushes ? "one for each follower" : "readers fetch it themselves"} />
          <Readout label="Copying takes" value={duration(plan.seconds)} color={C.blue} sub={plan.pushes ? "until the last box has it" : "cost moves to each look"} />
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// C. Time or score?
// ------------------------------------------------------------------

type FeedPost = { who: string; hours: number; close: number; likes: number };

const POSTS: FeedPost[] = [
  { who: "Asha", hours: 1, close: 2, likes: 10 },
  { who: "Bala", hours: 2, close: 9, likes: 20 },
  { who: "Chitra", hours: 3, close: 3, likes: 100 },
  { who: "Dev", hours: 5, close: 10, likes: 10 },
  { who: "Esha", hours: 6, close: 1, likes: 70 },
  { who: "Farid", hours: 8, close: 6, likes: 40 },
];

/**
 * newness = 10 − hours, like points = likes ÷ 10. Ties: newer first.
 * Weights 1,1,1: Chitra 20, Bala 19, Dev 16, Asha 12, Esha 12, Farid 12.
 */
function rank(posts: readonly FeedPost[], wNew: number, wClose: number, wLike: number) {
  return posts
    .map((p) => {
      const newness = 10 - p.hours;
      const likePoints = p.likes / 10;
      return { ...p, newness, likePoints, score: wNew * newness + wClose * p.close + wLike * likePoints };
    })
    .sort((a, b) => b.score - a.score || a.hours - b.hours);
}

export function TimeOrScore() {
  const [wNew, setNew] = useState(1);
  const [wClose, setClose] = useState(1);
  const [wLike, setLike] = useState(1);
  const list = rank(POSTS, wNew, wClose, wLike);
  const byTime = list.every((p, i) => i === 0 || list[i - 1].hours < p.hours);
  const set = (a: number, b: number, c: number) => {
    setNew(a);
    setClose(b);
    setLike(c);
  };

  return (
    <Figure
      title="Time or score?"
      caption="Change how much each thing counts and watch the six posts change places."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Slider label="Weight of newness" value={wNew} onChange={setNew} min={0} max={5} step={1} />
            <Slider label="Weight of closeness" value={wClose} onChange={setClose} min={0} max={5} step={1} />
            <Slider label="Weight of likes" value={wLike} onChange={setLike} min={0} max={5} step={1} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => set(1, 0, 0)} disabled={wNew === 1 && wClose === 0 && wLike === 0}>
              Newest first
            </Button>
            <Button variant="ghost" onClick={() => set(1, 1, 1)} disabled={wNew === 1 && wClose === 1 && wLike === 1}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <ol className="space-y-1.5">
        {list.map((p, i) => (
          <li key={p.who} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-zinc-900">
                {i + 1}. {p.who}
              </span>
              <span className="tabular-nums font-semibold text-indigo-700">score {p.score}</span>
            </div>
            <div className="text-xs text-zinc-500">
              {plural(p.hours, "hour", "hours")} old · closeness {p.close} · {p.likes} likes
            </div>
            <div className="text-xs tabular-nums text-zinc-700">
              {wNew}×{p.newness} + {wClose}×{p.close} + {wLike}×{p.likePoints} = {p.score}
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-3">
        <Narration>
          {byTime ? "The order is newest first." : `${list[0].who} is on top with ${list[0].score} points, and the order is no longer by time.`}
          {wNew + wClose + wLike === 0 ? " All weights are 0, so every score ties and time breaks the tie." : ""}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// D. Merge the lists
// ------------------------------------------------------------------

const LISTS = [
  { name: "Ben’s box", ids: [98, 91, 84, 77, 60] },
  { name: "Star Mia", ids: [95, 80, 79] },
  { name: "Star Raj", ids: [99, 70] },
];
const PAGE = 6;

/** states[k]: after k picks. heads[j] = items already taken from list j. Page: 99, 98, 95, 91, 84, 80. */
function mergeStates(lists: readonly (readonly number[])[], size: number) {
  const states = [{ heads: lists.map(() => 0), page: [] as number[], from: -1 }];
  for (let k = 0; k < size; k++) {
    const last = states[states.length - 1];
    let best = -1;
    lists.forEach((l, j) => {
      if (last.heads[j] >= l.length) return;
      if (best < 0 || l[last.heads[j]] > lists[best][last.heads[best]]) best = j;
    });
    if (best < 0) break;
    states.push({ heads: last.heads.map((h, j) => (j === best ? h + 1 : h)), page: [...last.page, lists[best][last.heads[best]]], from: best });
  }
  return states;
}

const STATES = mergeStates(
  LISTS.map((l) => l.ids),
  PAGE,
);

export function MergeLists() {
  const st = useStepper(STATES.length, { interval: 1000 });
  const s = STATES[st.i];
  const taken = s.page[s.page.length - 1];
  const text =
    st.i === 0
      ? "Each list is already newest first. A bigger number means a newer post. Press Next."
      : `Step ${st.i}: the biggest head was ${taken}, from ${LISTS[s.from].name}. It joins the page, and that list moves down one.` +
        (st.atEnd ? ` The page is full. The cursor is ${taken}: page 2 starts with posts older than that.` : "");

  return (
    <Figure title="Merge the lists" caption="Press Next. Each time, only the top unused post of each list is compared." controls={<StepControls stepper={st} />}>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        {LISTS.map((l, j) => (
          <div key={l.name}>
            <div className="mb-1 font-semibold text-zinc-800">{l.name}</div>
            <ul className="space-y-1">
              {l.ids.map((id, k) => {
                const used = k < s.heads[j];
                const head = k === s.heads[j] && !st.atEnd;
                return (
                  <li
                    key={id}
                    className={`rounded border px-1 py-1 tabular-nums ${used ? "border-zinc-100 bg-zinc-100 text-zinc-400 line-through" : head ? "border-indigo-500 bg-indigo-50 font-bold text-indigo-800" : "border-zinc-200 text-zinc-700"}`}
                  >
                    {id}
                    {head ? " · head" : ""}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
        <span className="font-semibold text-zinc-800">Page 1:</span>
        {Array.from({ length: PAGE }, (_, k) => (
          <span key={k} className="min-w-9 rounded border border-dashed border-zinc-300 px-2 py-0.5 text-center tabular-nums text-zinc-800">
            {s.page[k] ?? "–"}
          </span>
        ))}
      </div>
      <div className="mt-3">
        <Narration>{text}</Narration>
      </div>
    </Figure>
  );
}
