import type { LessonLoaders } from "../types";

// Register each lesson here: "topic-slug": () => import("./topic-slug"),
export const lessons: LessonLoaders = {
  "vectors-and-dot-product": () => import("./vectors-and-dot-product"),
  "matrices-as-transformations": () => import("./matrices-as-transformations"),
  "matrix-multiplication": () => import("./matrix-multiplication"),
  "determinant-inverse-rank": () => import("./determinant-inverse-rank"),
  "eigenvalues-eigenvectors": () => import("./eigenvalues-eigenvectors"),
  "projections-least-squares": () => import("./projections-least-squares"),
  "svd": () => import("./svd"),
  "pca": () => import("./pca"),
};
