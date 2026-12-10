import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "neuron-perceptron": () => import("./neuron-perceptron"),
  "neural-networks": () => import("./neural-networks"),
  "activation-functions": () => import("./activation-functions"),
  "loss-functions": () => import("./loss-functions"),
  "optimizers": () => import("./optimizers"),
  "backpropagation": () => import("./backpropagation"),
  "training-stability": () => import("./training-stability"),
};
