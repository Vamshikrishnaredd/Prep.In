import type { LessonLoaders } from "../types";

// Register each lesson here: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "processes-threads": () => import("./processes-threads"),
  "cpu-scheduling": () => import("./cpu-scheduling"),
  "virtual-memory": () => import("./virtual-memory"),
  "concurrency-deadlocks": () => import("./concurrency-deadlocks"),
  "tcp-ip": () => import("./tcp-ip"),
};
