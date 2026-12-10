import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  counting: () => import("./counting"),
  "conditional-probability": () => import("./conditional-probability"),
  "random-variables": () => import("./random-variables"),
  "bayes-theorem": () => import("./bayes-theorem"),
  "discrete-distributions": () => import("./discrete-distributions"),
};
