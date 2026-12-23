"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Closes the surrounding <details> menu when a link inside it is clicked, on a tap outside it, or on Escape. */
export function CloseOnClick({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const menu = ref.current?.closest("details");
    if (!menu) return;
    const close = () => menu.removeAttribute("open");
    const onPointer = (e: PointerEvent) => {
      if (menu.open && !menu.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) e.currentTarget.closest("details")?.removeAttribute("open");
      }}
    >
      {children}
    </div>
  );
}
