"use client";

// Mixed practice: every question type from the reasoning lessons in one bank. A round takes turns between the topics.
// A new lesson's bank must be added here; scripts/check-practice.cjs fails when one is missing.

import { LevelDrill } from "@/components/viz/level-drill";
import { mixBanks } from "@/lib/practice";
import { bank as analogies } from "./analogies-classification";
import { bank as bloodRelations } from "./blood-relations";
import { bank as calendars } from "./calendars";
import { bank as clocks } from "./clocks";
import { bank as coding } from "./coding-decoding";
import { bank as cubesDice, targets as cubesDiceTargets } from "./cubes-dice";
import { bank as dataSufficiency, targets as dataSufficiencyTargets } from "./data-sufficiency";
import { bank as directions } from "./direction-sense";
import { bank as logicPuzzles, targets as logicPuzzlesTargets } from "./logic-puzzles";
import { bank as series } from "./number-letter-series";
import { bank as ranking } from "./order-ranking";
import { bank as seating, targets as seatingTargets } from "./seating-arrangement";
import { bank as syllogisms } from "./syllogisms";
import { bank as venn, targets as vennTargets } from "./venn-diagrams";

export const bank = mixBanks("reasoning", [
  { slug: "number-letter-series", title: "Series", bank: series },
  { slug: "analogies-classification", title: "Analogies & odd one out", bank: analogies },
  { slug: "coding-decoding", title: "Coding–decoding", bank: coding },
  { slug: "direction-sense", title: "Direction sense", bank: directions },
  { slug: "blood-relations", title: "Blood relations", bank: bloodRelations },
  { slug: "order-ranking", title: "Order & ranking", bank: ranking },
  { slug: "seating-arrangement", title: "Seating arrangement", bank: seating, targets: seatingTargets },
  { slug: "syllogisms", title: "Syllogisms", bank: syllogisms },
  { slug: "venn-diagrams", title: "Venn diagrams", bank: venn, targets: vennTargets },
  { slug: "calendars", title: "Calendars", bank: calendars },
  { slug: "clocks", title: "Clocks", bank: clocks },
  { slug: "logic-puzzles", title: "Logic puzzles", bank: logicPuzzles, targets: logicPuzzlesTargets },
  { slug: "data-sufficiency", title: "Data sufficiency", bank: dataSufficiency, targets: dataSufficiencyTargets },
  { slug: "cubes-dice", title: "Cubes & dice", bank: cubesDice, targets: cubesDiceTargets },
]);

export function MixedPractice() {
  return <LevelDrill id="reasoning/mixed-practice" bank={bank} title="Mixed practice" counts={[10, 25, 50]} startMode="mix" />;
}
