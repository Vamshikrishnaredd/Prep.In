import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "causality-simpsons": () => import("./causality-simpsons"),
  "ab-testing": () => import("./ab-testing"),
  "maximum-likelihood": () => import("./maximum-likelihood"),
  "bootstrap": () => import("./bootstrap"),
  "bayesian-inference": () => import("./bayesian-inference"),
};
