import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "poisoned-wine": () => import("./poisoned-wine"),
  "airplane-seat": () => import("./airplane-seat"),
  "broken-stick": () => import("./broken-stick"),
  "gamblers-ruin": () => import("./gamblers-ruin"),
  "coupon-collector": () => import("./coupon-collector"),
};
