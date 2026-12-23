import type { LessonLoaders } from "../types";

export const lessons: LessonLoaders = {
  "direction-sense": () => import("./direction-sense"),
  "coding-decoding": () => import("./coding-decoding"),
  "syllogisms": () => import("./syllogisms"),
  "blood-relations": () => import("./blood-relations"),
  "seating-arrangement": () => import("./seating-arrangement"),
  "clocks": () => import("./clocks"),
  "number-letter-series": () => import("./number-letter-series"),
  "analogies-classification": () => import("./analogies-classification"),
  "calendars": () => import("./calendars"),
  "venn-diagrams": () => import("./venn-diagrams"),
  "order-ranking": () => import("./order-ranking"),
  "cubes-dice": () => import("./cubes-dice"),
  "logic-puzzles": () => import("./logic-puzzles"),
  "data-sufficiency": () => import("./data-sufficiency"),
  "mixed-practice": () => import("./mixed-practice"),
};
