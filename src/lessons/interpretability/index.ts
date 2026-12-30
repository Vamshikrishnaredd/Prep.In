import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "why-explain": () => import("./why-explain"),
  "readable-models": () => import("./readable-models"),
  "feature-importance": () => import("./feature-importance"),
  "pdp-ice-ale": () => import("./pdp-ice-ale"),
  lime: () => import("./lime"),
  "shapley-values": () => import("./shapley-values"),
  shap: () => import("./shap"),
  counterfactuals: () => import("./counterfactuals"),
  "saliency-gradcam": () => import("./saliency-gradcam"),
  "inside-llms": () => import("./inside-llms"),
  "explanation-traps": () => import("./explanation-traps"),
};
