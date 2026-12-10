import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  sorting: () => import("./sorting"),
  "trees-bst": () => import("./trees-bst"),
  "heaps": () => import("./heaps"),
  "graphs-bfs-dfs": () => import("./graphs-bfs-dfs"),
  "shortest-paths": () => import("./shortest-paths"),
  "dynamic-programming": () => import("./dynamic-programming"),
  "recursion-backtracking": () => import("./recursion-backtracking"),
};
