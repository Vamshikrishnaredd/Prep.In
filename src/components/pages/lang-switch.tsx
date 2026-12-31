import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { languagesOf, type Edition } from "./edition";

const NAME: Record<Lang, string> = { en: "English", te: "తెలుగు" };

/** "English | తెలుగు", on pages that exist in both. */
export function LangSwitch({ edition, topic, className = "" }: { edition: Edition; topic?: string; className?: string }) {
  const links = languagesOf(edition, topic);
  if (links.length < 2) return null;
  return (
    <span role="group" aria-label="Language / భాష" className={`inline-flex shrink-0 rounded-full bg-zinc-100 p-0.5 text-sm font-semibold ring-1 ring-zinc-200 ${className}`}>
      {links.map((l) =>
        l.lang === edition.lang ? (
          <span key={l.lang} lang={l.lang} aria-current="page" className="rounded-full bg-white px-3 py-1.5 leading-5 text-zinc-900 shadow-xs">
            {NAME[l.lang]}
          </span>
        ) : (
          <Link key={l.lang} href={l.href} lang={l.lang} hrefLang={l.lang} className="rounded-full px-3 py-1.5 leading-5 text-zinc-600 transition-colors hover:text-indigo-700">
            {NAME[l.lang]}
          </Link>
        ),
      )}
    </span>
  );
}
