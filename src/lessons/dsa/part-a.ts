import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "big-o": () => import("./big-o"),
  "arrays-two-pointers": () => import("./arrays-two-pointers"),
  "hash-maps": () => import("./hash-maps"),
  "stacks-queues": () => import("./stacks-queues"),
  "linked-lists": () => import("./linked-lists"),
  "binary-search": () => import("./binary-search"),
  "sliding-window": () => import("./sliding-window"),
};
