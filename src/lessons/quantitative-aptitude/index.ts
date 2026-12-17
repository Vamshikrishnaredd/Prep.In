import type { LessonLoaders } from "../types";

export const lessons: LessonLoaders = {
  "time-work": () => import("./time-work"),
  "percentages": () => import("./percentages"),
  "speed-distance": () => import("./speed-distance"),
  "number-system": () => import("./number-system"),
};
