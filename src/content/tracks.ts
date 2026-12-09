// The catalogue of tracks and topics shown on the site.
// To add a topic: add an entry here, then create its page under src/app/<track>/<slug>/page.tsx.

export type Topic = {
  slug: string;
  title: string;
  blurb: string;
  /** Live topics link to their page; the rest show as "Coming soon". */
  live: boolean;
};

export type Track = {
  slug: string;
  title: string;
  blurb: string;
  live: boolean;
  topics: Topic[];
};

export const tracks: Track[] = [
  {
    slug: "python",
    title: "Python",
    blurb: "How Python really handles names, objects, scope and functions.",
    live: true,
    topics: [
      {
        slug: "names-and-objects",
        title: "Names, objects & mutability",
        blurb: "Why changing b also changed a, and when it doesn't.",
        live: true,
      },
      {
        slug: "lists-vs-tuples",
        title: "Lists vs tuples",
        blurb: "Mutability, hashing, and when to reach for each.",
        live: false,
      },
      {
        slug: "dicts-and-hashing",
        title: "Dicts & hashing",
        blurb: "How a dict finds a key in O(1), and what makes a key valid.",
        live: false,
      },
      {
        slug: "scope-legb",
        title: "Scope (LEGB)",
        blurb: "Local, Enclosing, Global, Built-in: how Python looks up a name.",
        live: false,
      },
      {
        slug: "mutable-default-arguments",
        title: "Mutable default arguments",
        blurb: "The def f(x=[]) bug, step by step.",
        live: false,
      },
      {
        slug: "closures-and-decorators",
        title: "Closures & decorators",
        blurb: "Functions that remember, and functions that wrap functions.",
        live: false,
      },
      {
        slug: "generators",
        title: "Iterators & generators",
        blurb: "What yield pauses, and why generators save memory.",
        live: false,
      },
      {
        slug: "shallow-vs-deep-copy",
        title: "Shallow vs deep copy",
        blurb: "copy(), deepcopy() and nested lists.",
        live: false,
      },
    ],
  },
  {
    slug: "dsa",
    title: "Data structures & algorithms",
    blurb: "Arrays, linked lists, trees, graphs, sorting and searching.",
    live: false,
    topics: [],
  },
  {
    slug: "sql",
    title: "SQL & databases",
    blurb: "Joins, indexes, transactions and normalization.",
    live: false,
    topics: [],
  },
  {
    slug: "system-design",
    title: "System design",
    blurb: "Caching, load balancing, queues and scaling.",
    live: false,
    topics: [],
  },
  {
    slug: "os-networking",
    title: "OS & networking",
    blurb: "Processes, threads, memory, TCP/IP and HTTP.",
    live: false,
    topics: [],
  },
];

export function getTrack(slug: string): Track | undefined {
  return tracks.find((t) => t.slug === slug);
}
