import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "continuous-distributions": () => import("./continuous-distributions"),
  "lln-clt": () => import("./lln-clt"),
  "covariance-correlation": () => import("./covariance-correlation"),
  "markov-chains": () => import("./markov-chains"),
};
