import type { LessonLoaders } from "../types";

export const lessons: LessonLoaders = {
  "build-overview": () => import("./build-overview"),
  materials: () => import("./materials"),
  "concrete-and-steel": () => import("./concrete-and-steel"),
  "marking-out": () => import("./marking-out"),
  "water-and-boundary-first": () => import("./water-and-boundary-first"),
  foundation: () => import("./foundation"),
  "columns-and-plinth": () => import("./columns-and-plinth"),
  "slab-and-beams": () => import("./slab-and-beams"),
  "staircase-building": () => import("./staircase-building"),
  "upper-floors-and-terrace": () => import("./upper-floors-and-terrace"),
  "walls-and-doors": () => import("./walls-and-doors"),
  "plumbing-and-drainage": () => import("./plumbing-and-drainage"),
  "electrical-work": () => import("./electrical-work"),
  finishes: () => import("./finishes"),
  "griha-pravesha": () => import("./griha-pravesha"),
};
