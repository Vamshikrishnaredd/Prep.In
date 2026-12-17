import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "regularization-dl": () => import("./regularization-dl"),
  cnns: () => import("./cnns"),
  "rnns-lstms": () => import("./rnns-lstms"),
  "attention-by-hand": () => import("./attention-by-hand"),
  "attention-transformers": () => import("./attention-transformers"),
  embeddings: () => import("./embeddings"),
  "llms-decoding": () => import("./llms-decoding"),
  "transformer-end-to-end": () => import("./transformer-end-to-end"),
};
