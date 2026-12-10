"use client";

import type { ReactNode } from "react";

/** Closes the surrounding <details> menu when a link inside it is clicked. */
export function CloseOnClick({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={className}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) e.currentTarget.closest("details")?.removeAttribute("open");
      }}
    >
      {children}
    </div>
  );
}
