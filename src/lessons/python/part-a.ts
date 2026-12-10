import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "names-and-objects": () => import("./names-and-objects"),
  "data-structures": () => import("./data-structures"),
  "comprehensions-generators": () => import("./comprehensions-generators"),
  "functions-closures-decorators": () => import("./functions-closures-decorators"),
  "oop-dunder-methods": () => import("./oop-dunder-methods"),
  "python-gotchas": () => import("./python-gotchas"),
};
