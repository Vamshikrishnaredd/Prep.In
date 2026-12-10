import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "linear-regression": () => import("./linear-regression"),
  "ml-foundations": () => import("./ml-foundations"),
  knn: () => import("./knn"),
  "logistic-regression": () => import("./logistic-regression"),
  "bias-variance": () => import("./bias-variance"),
};
