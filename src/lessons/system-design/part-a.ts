import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "scaling-basics": () => import("./scaling-basics"),
  "capacity-estimation": () => import("./capacity-estimation"),
  "load-balancing": () => import("./load-balancing"),
  "caching": () => import("./caching"),
  "replication-sharding": () => import("./replication-sharding"),
  "consistent-hashing": () => import("./consistent-hashing"),
};
