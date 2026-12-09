import type { Metadata } from "next";
import Link from "next/link";
import { Visualizer } from "@/components/visualizer/visualizer";
import { namesAndObjectsExamples } from "@/content/python/names-and-objects";

export const metadata: Metadata = {
  title: "Names, objects & mutability in Python",
  description:
    "Step through Python code and watch names point at objects. See aliasing, mutation vs rebinding, and the list multiplication trap.",
};

const keyIdeas = [
  {
    title: "Variables are names, not boxes",
    body: "A name is a label pointing at an object. Assignment (=) points a name at an object. It never copies.",
  },
  {
    title: "Mutation vs rebinding",
    body: "list.append, list[i] = x and list += change the object itself, and every name sharing it sees the change. A plain = moves one name and affects nothing else.",
  },
  {
    title: "Immutable types can't change",
    body: "int, float, str, tuple and frozenset can't be modified. Any operation that looks like a change builds a new object.",
  },
  {
    title: "is vs ==",
    body: "a is b asks \"same object?\" (same id). a == b asks \"equal values?\". Two separate lists [1] and [1] are == but not is.",
  },
];

const questions = [
  {
    q: "What does b = a do when a is a list?",
    a: "It makes b point at the same list object as a. No copy is made, so a mutation through b (like b.append(4)) is visible through a. To get an independent copy use a.copy(), list(a) or a[:].",
  },
  {
    q: "Why does x stay 10 after y = x; y += 1?",
    a: "ints are immutable. y += 1 can't change the 10 in place, so Python creates a new int 11 and rebinds y to it. x still points at 10.",
  },
  {
    q: "Is Python pass-by-value or pass-by-reference?",
    a: "Neither, exactly. It's often called pass-by-object-reference (or call by sharing): the function gets a new name bound to the same object. Mutating that object is visible to the caller. Rebinding the parameter inside the function is not.",
  },
  {
    q: "What's wrong with grid = [[0] * 3] * 3?",
    a: "The outer * 3 repeats a reference to one inner list, so all three rows are the same object and changing one cell changes every row. Use [[0] * 3 for _ in range(3)] to build a new row each time.",
  },
  {
    q: "When is a += b different from a = a + b?",
    a: "For mutable types like list, += mutates in place (it calls __iadd__), so other names sharing the list see the change. a = a + b builds a new list and rebinds only a. For immutable types both build a new object.",
  },
];

export default function NamesAndObjectsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <nav className="pt-8 text-sm text-zinc-500">
        <Link href="/python" className="hover:text-zinc-900">
          Python
        </Link>
        <span className="mx-2 text-zinc-300">/</span>
        <span className="text-zinc-700">Names, objects &amp; mutability</span>
      </nav>

      <header className="pb-8 pt-4">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">Names, objects &amp; mutability</h1>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed text-zinc-600">
          In Python, a variable doesn&apos;t hold a value. It&apos;s a name pointing at an object. Most &quot;why did
          my list change?&quot; bugs, and plenty of interview questions, come down to this. Step through each example
          and watch the arrows.
        </p>
      </header>

      <Visualizer examples={namesAndObjectsExamples} />

      <section className="mt-16">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">Key ideas</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {keyIdeas.map((k) => (
            <div key={k.title} className="rounded-xl border border-zinc-200 bg-white p-5">
              <h3 className="font-semibold text-zinc-900">{k.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{k.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">Interview questions</h2>
        <p className="mt-1 text-sm text-zinc-500">Answer out loud first, then open the card to check.</p>
        <div className="mt-4 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
          {questions.map((item) => (
            <details key={item.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden justify-between gap-4 font-medium text-zinc-900">
                {item.q}
                <span className="text-zinc-400 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
