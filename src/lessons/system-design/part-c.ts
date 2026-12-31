import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "api-design": () => import("./api-design"),
  "choosing-a-database": () => import("./choosing-a-database"),
  "login-security": () => import("./login-security"),
  "microservices": () => import("./microservices"),
  "reliability-monitoring": () => import("./reliability-monitoring"),
  "design-autocomplete": () => import("./design-autocomplete"),
  "design-news-feed": () => import("./design-news-feed"),
  "design-chat-app": () => import("./design-chat-app"),
  "design-video-streaming": () => import("./design-video-streaming"),
  "design-ride-booking": () => import("./design-ride-booking"),
  "design-payments": () => import("./design-payments"),
};
