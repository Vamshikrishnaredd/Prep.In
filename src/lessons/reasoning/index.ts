import type { LessonLoaders } from "../types";

export const lessons: LessonLoaders = {
  "direction-sense": () => import("./direction-sense"),
  "syllogisms": () => import("./syllogisms"),
  "blood-relations": () => import("./blood-relations"),
  "seating-arrangement": () => import("./seating-arrangement"),
};
