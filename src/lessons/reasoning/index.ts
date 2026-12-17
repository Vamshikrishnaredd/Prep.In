import type { LessonLoaders } from "../types";

export const lessons: LessonLoaders = {
  "direction-sense": () => import("./direction-sense"),
  "coding-decoding": () => import("./coding-decoding"),
  "syllogisms": () => import("./syllogisms"),
  "blood-relations": () => import("./blood-relations"),
  "seating-arrangement": () => import("./seating-arrangement"),
  "clocks": () => import("./clocks"),
  "number-letter-series": () => import("./number-letter-series"),
  "calendars": () => import("./calendars"),
};
