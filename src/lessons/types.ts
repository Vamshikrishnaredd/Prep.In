import type { ComponentType } from "react";

/** A lesson file's default export: the lesson body (a server component). */
export type LessonModule = { default: ComponentType };

/** topic slug -> lazy import of the lesson module. */
export type LessonLoaders = Record<string, () => Promise<LessonModule>>;
