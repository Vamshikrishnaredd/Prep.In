import type { LessonLoaders } from "../types";

// Register each lesson here: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "processes-threads": () => import("./processes-threads"),
  "cpu-scheduling": () => import("./cpu-scheduling"),
  "virtual-memory": () => import("./virtual-memory"),
  "concurrency-deadlocks": () => import("./concurrency-deadlocks"),
  "http-https": () => import("./http-https"),
  "tcp-ip": () => import("./tcp-ip"),
  "what-happens-url": () => import("./what-happens-url"),
};
