import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "neuron-perceptron": () => import("./neuron-perceptron"),
  "activation-functions": () => import("./activation-functions"),
};
