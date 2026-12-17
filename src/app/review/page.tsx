import type { Metadata } from "next";
import { ReviewSession } from "@/components/review/review-session";

export const metadata: Metadata = {
  title: "Review",
  description: "Spaced review of the formulas, shortcuts and traps from every lesson you have studied.",
};

export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="text-xs font-semibold uppercase tracking-wider text-violet-700">Daily review</div>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">Never forget what you learned</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-zinc-600">
        Memory fades fast unless you recall things at the right moments. Each card you rated in a lesson comes back here just before you would
        forget it, and every honest recall pushes the next review further away: 1 day, 2, 4, 8, 16, 32. Your cards are saved on this device only.
      </p>
      <div className="mt-8">
        <ReviewSession />
      </div>
    </div>
  );
}
