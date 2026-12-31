import type { LessonLoaders } from "../types";
import { lessons as partA } from "./part-a";
import { lessons as partB } from "./part-b";
import { lessons as partC } from "./part-c";

// Lessons are registered in part-a.ts, part-b.ts and part-c.ts.
export const lessons: LessonLoaders = { ...partA, ...partB, ...partC };
