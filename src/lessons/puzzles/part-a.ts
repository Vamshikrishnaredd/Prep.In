import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "fermi-estimation": () => import("./fermi-estimation"),
  "monty-hall": () => import("./monty-hall"),
  "birthday-paradox": () => import("./birthday-paradox"),
  "coin-flip-sequences": () => import("./coin-flip-sequences"),
  "two-eggs": () => import("./two-eggs"),
  "twenty-five-horses": () => import("./twenty-five-horses"),
};
