import type { LessonLoaders } from "../types";

export const lessons: LessonLoaders = {
  "averages": () => import("./averages"),
  "mensuration": () => import("./mensuration"),
  "time-work": () => import("./time-work"),
  "mixtures-alligation": () => import("./mixtures-alligation"),
  "percentages": () => import("./percentages"),
  "profit-loss": () => import("./profit-loss"),
  "speed-distance": () => import("./speed-distance"),
  "number-system": () => import("./number-system"),
  "hcf-lcm": () => import("./hcf-lcm"),
  "simplification": () => import("./simplification"),
  "interest": () => import("./interest"),
  "ratio-proportion": () => import("./ratio-proportion"),
  "data-interpretation": () => import("./data-interpretation"),
  "mixed-practice": () => import("./mixed-practice"),
};
