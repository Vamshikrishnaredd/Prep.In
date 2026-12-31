"use client";

// Puts a Vastu lesson into Telugu: the figures and shared blocks inside look their texts up here.
// The rule texts and fixed labels are the same for every lesson, so they sit in this file's bundle, which the browser keeps.

import { useMemo, type ReactNode } from "react";
import { LangProvider } from "@/components/i18n/lang";
import type { Words } from "@/lib/i18n";
import { UI_TE } from "@/lib/te-ui";
import { RULES_TE } from "@/lib/vastu/te";

export function TeluguVastu({ words, children }: { words?: Words; children: ReactNode }) {
  const all = useMemo(() => (words ? [words, RULES_TE, UI_TE] : [RULES_TE, UI_TE]), [words]);
  return (
    <LangProvider lang="te" words={all}>
      {children}
    </LangProvider>
  );
}
