import type { LessonLoaders } from "../types";

// Register each lesson here: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "query-execution-order": () => import("./query-execution-order"),
  "filtering-and-nulls": () => import("./filtering-and-nulls"),
  "joins": () => import("./joins"),
  "group-by-having": () => import("./group-by-having"),
  "window-functions": () => import("./window-functions"),
  "subqueries-ctes": () => import("./subqueries-ctes"),
  "sql-interview-patterns": () => import("./sql-interview-patterns"),
  "indexes-query-plans": () => import("./indexes-query-plans"),
};
