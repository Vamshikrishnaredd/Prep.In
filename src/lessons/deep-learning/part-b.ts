import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "regularization-dl": () => import("./regularization-dl"),
  cnns: () => import("./cnns"),
  "rnns-lstms": () => import("./rnns-lstms"),
  "attention-transformers": () => import("./attention-transformers"),
  embeddings: () => import("./embeddings"),
  "llms-decoding": () => import("./llms-decoding"),
};
