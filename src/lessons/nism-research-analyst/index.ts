import type { LessonLoaders } from "../types";

// Register each lesson here once it typechecks: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "equity-debt-terms": () => import("./equity-debt-terms"),
  "financial-statements": () => import("./financial-statements"),
  "technical-charts": () => import("./technical-charts"),
  "ratio-analysis": () => import("./ratio-analysis"),
  "dcf-valuation": () => import("./dcf-valuation"),
  "industry-analysis": () => import("./industry-analysis"),
  "relative-valuation": () => import("./relative-valuation"),
  "ra-regulations": () => import("./ra-regulations"),
  "company-analysis": () => import("./company-analysis"),
  "technical-indicators": () => import("./technical-indicators"),
  "mock-exam": () => import("./mock-exam"),
  "risk-return": () => import("./risk-return"),
  "corporate-actions": () => import("./corporate-actions"),
  "economic-analysis": () => import("./economic-analysis"),
  "research-reports": () => import("./research-reports"),
  "commodities-analysis": () => import("./commodities-analysis"),
  "research-approaches": () => import("./research-approaches"),
  "ra-profession-markets": () => import("./ra-profession-markets"),
  workbook: () => import("./workbook"),
};
