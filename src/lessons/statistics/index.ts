import type { LessonLoaders } from "../types";
import { lessons as partA } from "./part-a";
import { lessons as partB } from "./part-b";

// Lessons are registered in part-a.ts and part-b.ts.
export const lessons: LessonLoaders = { ...partA, ...partB };
