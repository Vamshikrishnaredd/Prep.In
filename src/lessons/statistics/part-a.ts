import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "descriptive-statistics": () => import("./descriptive-statistics"),
  "sampling-standard-error": () => import("./sampling-standard-error"),
  "confidence-intervals": () => import("./confidence-intervals"),
  "hypothesis-testing": () => import("./hypothesis-testing"),
  "errors-and-power": () => import("./errors-and-power"),
  "choosing-a-test": () => import("./choosing-a-test"),
};
