import Link from "next/link";
import { Callout, CompareTable, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { WorkbookLink, WorkbookShelf } from "@/components/reader/workbook-shelf";
import { chapterLabel, getTrack } from "@/content/tracks";

const SLUG = "nism-research-analyst";
/** NISM's own page for viewing and downloading its certification workbooks. */
const SOURCE = "https://api.nism.ac.in/cmp/";
/** The newest edition seen on NISM's site and the day that was checked. Change the three together. */
const LATEST = { version: "September 2026", from: "30 October 2026", checked: "23 December 2026" };
/** The edition the lessons and the mock exam were last checked against. */
const LESSONS_VERSION = "September 2026";

/** What that edition changed against the one before it (February 2026), in our own words. Only changes of substance. */
const CHANGES: { chapter: string; slug: string; lesson: string; what: string }[] = [
  {
    chapter: "1 and 2",
    slug: "ra-profession-markets",
    lesson: "The research analyst & the securities market",
    what: "A research report must comply with the SEBI (Research Analysts) Regulations, 2014. REITs and InvITs each keep at least 80% of asset value in completed, income-earning assets (for InvITs it was 90% of unit capital), and the 90% payout line is gone. Anchor investors pay the difference if the final price is higher and get no refund if it is lower. All stocks settle T+1, with an optional T+0 for some. Warehouse receipts are redefined, the sub-broker history is dropped, and the EPF wage ceiling is ₹ 25,000.",
  },
  {
    chapter: "3",
    slug: "equity-debt-terms",
    lesson: "Equity, debt & commodity terms",
    what: "Shares with differential voting rights are capped at 74% of total voting power; the older conditions (a 10% dividend for three years, 25% of post-issue capital) are gone. Contango is tied to the cost of carry, and backwardation to strong near-term demand or short supply.",
  },
  {
    chapter: "4",
    slug: "research-approaches",
    lesson: "Approaches to research",
    what: "Crude oil: the Middle East holds about 57% of known reserves; OPEC has about 80% of proven reserves and exports 50% of the oil sold. Major producers are now the USA, Russia, Saudi Arabia, Canada and Iraq; major consumers are the USA, China, India, Russia and Saudi Arabia.",
  },
  {
    chapter: "6",
    slug: "industry-analysis",
    lesson: "Industry analysis",
    what: "GST: most goods and services are charged at 5% and 18%, and rates run from 0% to 40% (it was mostly 18%, up to 28%).",
  },
  {
    chapter: "7",
    slug: "company-analysis",
    lesson: "Company analysis: business & governance",
    what: "Around 7,800 companies are listed and active on Indian exchanges (it was over 4,000).",
  },
  {
    chapter: "11",
    slug: "commodities-analysis",
    lesson: "Fundamental analysis of commodities",
    what: "The crude oil producer and consumer lists now come from chapter 4, so they changed here too. The gold lists are the same.",
  },
  {
    chapter: "12",
    slug: "risk-return",
    lesson: "Risk & return",
    what: "Return on investment is now written as (total returns − total cost) ÷ total cost × 100.",
  },
  {
    chapter: "14",
    slug: "ra-regulations",
    lesson: "SEBI rules for research analysts",
    what: "New points: real-time price data may be shared for investor education only with a 30-day lag; CARE Ratings Limited is the PaRRVA, with NSE as its data centre; investor-facing intermediaries collect funds through a structured UPI address mechanism; cyber incidents are reported by email within 6 hours and on SEBI's portal within 24 hours.",
  },
];

export default function Lesson() {
  // Every lesson that follows particular chapters. The mock exam covers all of them, so it is left out of the table.
  const lessons = (getTrack(SLUG)?.topics ?? []).filter((t) => t.chapter && t.slug !== "mock-exam");

  return (
    <>
      <Lead>
        Read NISM&apos;s workbook here, next to the lessons that explain it. Add your own copy of the PDF once. After that you can open it at any chapter, find every
        page that mentions a term, and come back to the line where you stopped.
      </Lead>

      <Callout title="Your file stays on your device">
        The workbook is NISM&apos;s book, so this site does not hold a copy of it. You add the PDF you downloaded. It is opened by your browser, saved on this phone or
        computer only, and never uploaded. Clearing your browser&apos;s site data removes it, and each device needs its own copy.
      </Callout>

      <Section id="reader" title="Open the workbook" eyebrow="Reader">
        <p>
          The first time you open a file, the reader goes through it once to find the chapters and to prepare the search. That takes a few seconds and is kept on this
          device, so later visits open straight away.
        </p>
        <WorkbookShelf slot={SLUG} book="the NISM workbook" sourceHref={SOURCE} latest={LATEST} />
      </Section>

      <Section id="get" title="Get the workbook from NISM" eyebrow="Free">
        <p>NISM gives its certification workbooks free of charge on its own site.</p>
        <StepsList
          items={[
            {
              title: "Open NISM's study material page",
              body: (
                <>
                  It is at{" "}
                  <a href={SOURCE} target="_blank" rel="noreferrer">
                    api.nism.ac.in/cmp
                  </a>
                  , and the Study Material item in the menu of nism.ac.in leads to the same page.
                </>
              ),
            },
            {
              title: "Fill in the short form",
              body: "It asks for your name, email, mobile number, city and state before it shows the workbooks.",
            },
            {
              title: "Download the Research Analyst workbook",
              body: "It is the one for NISM-Series-XV. Save the PDF, then add it in the box above.",
            },
          ]}
        />
        <Callout kind="pitfall" title="Check the edition">
          NISM revises the workbook, and the exam follows the newest edition. The edition is printed near the front as <b>Workbook Version</b>. On {LATEST.checked},
          NISM&apos;s site showed version {LATEST.version} of the Research Analyst workbook, for exams on or after {LATEST.from}. The lessons and the mock exam in this
          course have been checked against version {LESSONS_VERSION}. If your copy is older, the lessons are the more current of the two on the points listed in the
          next section. If a lesson and the newest workbook ever differ, go by the workbook.
        </Callout>
      </Section>

      <Section id="changes" title={`What changed in the ${LESSONS_VERSION} edition`} eyebrow="Edition check">
        <p>
          The exam format, the list of chapters and the weight of each chapter are the same as in the February 2026 edition. Chapters 5, 8, 9, 10, 13 and 15 changed
          in wording only. These are the changes of substance, and each lesson named here already follows them.
        </p>
        <CompareTable
          head={["Chapter", "What changed", "Lesson"]}
          rows={CHANGES.map((c) => [
            c.chapter,
            c.what,
            <Link key="lesson" href={`/${SLUG}/${c.slug}`}>
              {c.lesson}
            </Link>,
          ])}
        />
      </Section>

      <Section id="map" title="Which lesson covers which chapter" eyebrow="Lessons and chapters">
        <p>
          Each lesson page names its workbook chapter at the top, and that label opens the reader at the chapter. The same links are collected here. They work once you
          have added your copy above.
        </p>
        <CompareTable
          head={["Workbook", "Lesson", "Read it"]}
          rows={lessons.map((t) => [
            chapterLabel(t.chapter ?? ""),
            <Link key="lesson" href={`/${SLUG}/${t.slug}`}>
              {t.title}
            </Link>,
            <WorkbookLink key="read" to={`chapter-${parseInt(t.chapter ?? "1", 10)}`}>
              Open chapter {parseInt(t.chapter ?? "1", 10)}
            </WorkbookLink>,
          ])}
        />
      </Section>

      <Section id="tips" title="Using the reader" eyebrow="Tips">
        <KeyIdeas
          title="What the reader does"
          items={[
            { title: "Jump to a chapter", body: "The menu in the top bar lists the chapters found in your file and shows which one you are in." },
            { title: "Find a term", body: "Find lists every page that mentions a word or phrase, with the line around it. Choose a result to go to that page." },
            { title: "Keep your place", body: "Close the reader, or the tab. Continue reading brings you back to the same line." },
            {
              title: "On a phone",
              body: "The text fills the width of the screen. Tap the page to hide the bars and tap again to bring them back. For larger text, turn the phone sideways or use the plus button.",
            },
            { title: "On a computer", body: "The left and right arrow keys turn pages, plus and minus zoom, and Esc closes the reader." },
          ]}
        />
      </Section>
    </>
  );
}
