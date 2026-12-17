import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CalendarDrill, DayFinder, LeapChecker, SameCalendar, WeekWheel } from "./widgets/calendars";

export default function Lesson() {
  return (
    <>
      <Lead>
        A week has 7 days, so the weekday repeats every 7 days. To find the weekday of any date, you only need the leftover days after dividing by 7. These
        leftovers are called odd days. In this lesson you will learn to do it in your head.
      </Lead>

      <Section id="odd-days" title="Odd days" eyebrow="Basics">
        <p>
          Odd days are the days left over after you remove complete weeks. 30 days = 4 weeks + 2 odd days. Add days on the wheel below and watch the pointer
          move only by the remainder.
        </p>
        <WeekWheel />
        <CompareTable
          caption="Odd days you must remember"
          head={["Period", "Days", "Odd days"]}
          rows={[
            ["Ordinary year", "365", "1"],
            ["Leap year", "366", "2"],
            ["100 years", "36524", "5"],
            ["200 years", "73048", "3"],
            ["300 years", "109572", "1"],
            ["400 years", "146097", "0"],
          ]}
        />
        <Callout kind="intuition" title="Why 100 years gives 5">
          100 years have 24 leap years and 76 ordinary years. Odd days = 76 x 1 + 24 x 2 = 124. 124 = 17 x 7 + 5. Only the century that ends in 00 loses a
          leap day, and 400 years bring everything back to 0.
        </Callout>
      </Section>

      <Section id="leap-years" title="Leap years" eyebrow="The rule">
        <p>
          A leap year has 366 days. Divisible by 4 is the usual test, but century years need a stricter test. Try 1900, 2000 and 2100 below.
        </p>
        <LeapChecker />
        <Callout kind="pitfall" title="Exam trap">
          1900 and 2100 are NOT leap years. 2000 and 2400 ARE leap years. Always check the century years first.
        </Callout>
        <QuickCheck
          question="How many odd days are there in 200 years?"
          options={["2", "3", "5", "0"]}
          answer={1}
          explanation="100 years give 5 odd days, so 200 years give 10. 10 = 7 + 3, so 3 odd days."
        />
      </Section>

      <Section id="weekday" title="The weekday of any date" eyebrow="The method">
        <p>
          Count the days from 1 January of year 1 up to your date. Split the count into four parts, turn each part into odd days, add them and divide by 7. The
          remainder gives the weekday: 0 = Sunday, 1 = Monday, 2 = Tuesday, 3 = Wednesday, 4 = Thursday, 5 = Friday, 6 = Saturday.
        </p>
        <DayFinder />
        <Callout kind="tip" title="Shortcut for the 4 parts">
          1. Centuries: take the completed years (year - 1). Use 0, 5, 3, 1 for the first, second, third and fourth century of each 400. 2. Remaining years:
          years + leap years (years / 4, drop the decimal). 3. Month: days before the month, mod 7. 4. The date itself, mod 7.
        </Callout>
        <Callout kind="pitfall" title="Use year - 1">
          For a date in 1947, you count 1946 completed years. The year 1947 itself is counted by its months and days. In a leap year, months after February
          count one extra day.
        </Callout>
        <QuickCheck
          question="26 January 1950 was a Thursday. What day was 26 January 1951?"
          options={["Thursday", "Friday", "Saturday", "Wednesday"]}
          answer={1}
          explanation="1950 is an ordinary year with 1 odd day, so the same date moves forward by 1 day: Friday."
        />
      </Section>

      <Section id="same-calendar" title="Years with the same calendar" eyebrow="Advanced">
        <p>
          Two years have the same calendar if they are the same type (leap or ordinary) and 1 January falls on the same weekday. The odd days between them
          must add up to a multiple of 7. Drag the year and see the next match.
        </p>
        <SameCalendar />
        <Callout kind="note" title="Quick rules">
          An ordinary year repeats after 6 or 11 years. A leap year repeats after 28 years. Around 2100 (not a leap year) the gaps change, so check by adding odd days when a century year is in between.
        </Callout>
      </Section>

      <Section id="practice" title="Practice drill" eyebrow="Speed">
        <p>Answer each question, then read the working. Aim to finish each one in under 60 seconds.</p>
        <CalendarDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Odd days", body: "Odd days = days mod 7. Ordinary year = 1, leap year = 2. 100 years = 5, 200 = 3, 300 = 1, 400 = 0." },
            { title: "Leap year", body: "Divisible by 4. Century years must be divisible by 400. So 1900 and 2100 are not leap, 2000 is." },
            { title: "Weekday method", body: "Centuries + remaining years (years + leaps) + month days + date, then mod 7. 0 = Sunday ... 6 = Saturday." },
            { title: "After n days", body: "Find n mod 7 and move that many days forward. Remainder 0 means the same weekday." },
            { title: "Same calendar", body: "Same type of year and the odd days in between add up to 0 mod 7. Common gaps: 6, 11, 28 years." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "On which day of the week did India become independent on 15 August 1947?",
            a: "Completed years: 1946. 1900 years give 1 odd day (1600 gives 0, 300 gives 1). The remaining 46 years have 11 leap years: 46 + 11 = 57, and 57 mod 7 = 1. Days before August in an ordinary year: 212, and 212 mod 7 = 2. The date: 15 mod 7 = 1. Total = 1 + 1 + 2 + 1 = 5. Day 5 = Friday.",
          },
          {
            level: "Easy",
            q: "The Indian Republic began on 26 January 1950. Which day was it?",
            a: "Completed years: 1949. 1900 years give 1 odd day. The remaining 49 years have 12 leap years: 49 + 12 = 61, and 61 mod 7 = 5. January has 0 days before it. The date: 26 mod 7 = 5. Total = 1 + 5 + 0 + 5 = 11, and 11 mod 7 = 4. Day 4 = Thursday.",
          },
          {
            level: "Medium",
            q: "Mahatma Gandhi was born on 2 October 1869. Which day of the week was it?",
            a: "Completed years: 1868. 1800 years: 18 centuries, 18 mod 4 = 2, so 3 odd days. The remaining 68 years have 17 leap years: 68 + 17 = 85, and 85 mod 7 = 1. Days before October: 273, and 273 mod 7 = 0. The date: 2. Total = 3 + 1 + 0 + 2 = 6. Day 6 = Saturday.",
          },
          {
            level: "Medium",
            q: "If 1 January 2001 was a Monday, what day was 1 January 2026?",
            a: "From 2001 to 2025 there are 25 years, with leap years 2004, 2008, 2012, 2016, 2020 and 2024 = 6. Odd days = 25 + 6 = 31, and 31 mod 7 = 3. Monday + 3 days = Thursday.",
          },
          {
            level: "Medium",
            q: "Which is the next year that has the same calendar as 2015?",
            a: "1 January 2015 was a Thursday and 2015 is an ordinary year. From 2015 to 2025 there are 11 years with 3 leap years (2016, 2020, 2024): 11 + 3 = 14, and 14 mod 7 = 0. So 1 January 2026 is also a Thursday, and 2026 is an ordinary year. Answer: 2026.",
          },
          {
            level: "Hard",
            q: "What day of the week was 1 March 1900? (1900 is not a leap year.)",
            a: "Completed years: 1899. 1800 years give 3 odd days. The remaining 99 years have 24 leap years: 99 + 24 = 123, and 123 mod 7 = 4. Days before March in 1900: 31 + 28 = 59, and 59 mod 7 = 3. The date: 1. Total = 3 + 4 + 3 + 1 = 11, and 11 mod 7 = 4. Day 4 = Thursday. If you wrongly treated 1900 as a leap year, you would get Friday.",
          },
        ]}
      />
    </>
  );
}
