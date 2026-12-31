"use client";

// The plan maker in Telugu. Its words are loaded here, in the browser's own file, and not sent along with the page:
// the sentences of the checks alone are longer than the lesson.

import { PlanWords } from "@/components/vastu/plan-words";
import { TeluguVastu } from "@/components/vastu/te-provider";
import { UI_TE } from "@/lib/te-ui";
import { planSpeaker } from "@/lib/vastu/plan-text";
import { RULES_TE } from "@/lib/vastu/te";
import { PLAN_SENTENCES_TE } from "@/lib/vastu/te-sentences";
import { PlanMaker } from "../widgets/house-plan-maker";
import { words } from "./house-plan-maker.words";

const say = planSpeaker([words, RULES_TE, UI_TE], PLAN_SENTENCES_TE);

export function PlanMakerTe() {
  return (
    <TeluguVastu words={words}>
      <PlanWords say={say}>
        <PlanMaker />
      </PlanWords>
    </TeluguVastu>
  );
}
