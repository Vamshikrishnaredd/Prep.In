import type { LessonLoaders } from "../types";

export const lessons: LessonLoaders = {
  "directions-and-elements": () => import("./directions-and-elements"),
  "vastu-purusha-mandala": () => import("./vastu-purusha-mandala"),
  "choosing-a-plot": () => import("./choosing-a-plot"),
  "main-door-and-gate": () => import("./main-door-and-gate"),
  "site-layout": () => import("./site-layout"),
  "water-and-drainage": () => import("./water-and-drainage"),
  "room-placement": () => import("./room-placement"),
  "staircases-and-floors": () => import("./staircases-and-floors"),
  interiors: () => import("./interiors"),
  "ayadi-calculation": () => import("./ayadi-calculation"),
  "plans-by-facing": () => import("./plans-by-facing"),
  "defects-and-remedies": () => import("./defects-and-remedies"),
  "construction-sequence": () => import("./construction-sequence"),
  "house-plan-maker": () => import("./house-plan-maker"),
};
