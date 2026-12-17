import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "tokenization": () => import("./tokenization"),
  "llm-training": () => import("./llm-training"),
  "prompting": () => import("./prompting"),
  "vector-search": () => import("./vector-search"),
  "rag": () => import("./rag"),
  "advanced-rag": () => import("./advanced-rag"),
  "fine-tuning-lora": () => import("./fine-tuning-lora"),
  "agents-tools": () => import("./agents-tools"),
  "llm-evaluation": () => import("./llm-evaluation"),
  "llm-serving": () => import("./llm-serving"),
  "diffusion-models": () => import("./diffusion-models"),
};
