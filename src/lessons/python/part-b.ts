import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "numpy-broadcasting": () => import("./numpy-broadcasting"),
  "pandas-groupby": () => import("./pandas-groupby"),
  "pandas-merge-reshape": () => import("./pandas-merge-reshape"),
  "concurrency-gil": () => import("./concurrency-gil"),
};
