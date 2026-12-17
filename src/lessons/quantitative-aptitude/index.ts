import type { LessonLoaders } from "../types";

export const lessons: LessonLoaders = {
  "time-work": () => import("./time-work"),
  "percentages": () => import("./percentages"),
  "profit-loss": () => import("./profit-loss"),
  "speed-distance": () => import("./speed-distance"),
  "number-system": () => import("./number-system"),
  "hcf-lcm": () => import("./hcf-lcm"),
  "simplification": () => import("./simplification"),
  "interest": () => import("./interest"),
};
