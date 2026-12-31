"use client";

// One set of lesson blocks and figures, two languages. A figure writes its text in English, through t():
//   const t = useT();
//   t("Kitchen")                        "Kitchen" on the English pages, "వంటగది" on the pages under /te
//   t("{n} of {all}", { n: 2, all: 8 })  whole sentences with gaps, never pieces glued together: Telugu puts words in another order
// The English pages have no provider, so t() hands the English back. A Telugu page wraps its lesson in LangProvider with the words.
// node scripts/check-telugu.cjs lists every text that has no Telugu version.

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { fill, type Lang, type Values, type Words } from "@/lib/i18n";

const LangContext = createContext<{ lang: Lang; words: readonly Words[] }>({ lang: "en", words: [] });

/** `words` are searched in order, so a lesson's own words can come before the shared ones. */
export function LangProvider({ lang, words, children }: { lang: Lang; words: readonly Words[]; children: ReactNode }) {
  const value = useMemo(() => ({ lang, words }), [lang, words]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext).lang;
}

/** `use` tells apart two uses of one English word: t("Indra", undefined, "pada") looks for "pada|Indra" first, then for "Indra". */
export type T = (text: string, values?: Values, use?: string) => string;

export function useT(): T {
  const { lang, words } = useContext(LangContext);
  return useCallback(
    (text: string, values?: Values, use?: string) => {
      for (const key of use ? [`${use}|${text}`, text] : [text]) {
        const list = words.find((w) => Object.hasOwn(w, key));
        if (list) return fill(list[key], values);
      }
      if (process.env.NODE_ENV === "development" && lang !== "en" && /[A-Za-z]{2}/.test(text)) console.warn(`No ${lang} text for: ${text}`);
      return fill(text, values);
    },
    [lang, words],
  );
}

/** A fixed label inside a server component: <Say>Quick check</Say>. */
export function Say({ children }: { children: string }) {
  const t = useT();
  return <>{t(children)}</>;
}
