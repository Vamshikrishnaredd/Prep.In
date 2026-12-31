"use client";

// The sentences of the plan engine, in the language of the page. The engine writes English; on the English pages usePlanText()
// hands a sentence back as it is. A Telugu page puts PlanWords round the plan maker with the function that finds the Telugu.

import { createContext, useContext, type ReactNode } from "react";

export type SayPlan = (text: string) => string;

const same: SayPlan = (text) => text;
const PlanWordsContext = createContext<SayPlan>(same);

export function PlanWords({ say, children }: { say: SayPlan; children: ReactNode }) {
  return <PlanWordsContext.Provider value={say}>{children}</PlanWordsContext.Provider>;
}

export function usePlanText(): SayPlan {
  return useContext(PlanWordsContext);
}
