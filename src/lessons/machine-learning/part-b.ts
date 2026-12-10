import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "naive-bayes": () => import("./naive-bayes"),
  "decision-trees": () => import("./decision-trees"),
  "random-forests": () => import("./random-forests"),
  "k-means": () => import("./k-means"),
  "gradient-boosting": () => import("./gradient-boosting"),
  "svm": () => import("./svm"),
  "recommender-systems": () => import("./recommender-systems"),
  "clustering-beyond-kmeans": () => import("./clustering-beyond-kmeans"),
};
