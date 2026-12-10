import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "message-queues": () => import("./message-queues"),
  "rate-limiting": () => import("./rate-limiting"),
  "cap-consistency": () => import("./cap-consistency"),
};
