import type { LessonLoaders } from "../types";

// Register each lesson here: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  derivatives: () => import("./derivatives"),
  integrals: () => import("./integrals"),
  "chain-rule": () => import("./chain-rule"),
  "partial-derivatives-gradients": () => import("./partial-derivatives-gradients"),
  "gradient-descent": () => import("./gradient-descent"),
  "taylor-series": () => import("./taylor-series"),
  "lagrange-multipliers": () => import("./lagrange-multipliers"),
  "convexity-hessian": () => import("./convexity-hessian"),
};
