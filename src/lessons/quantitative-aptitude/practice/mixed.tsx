"use client";

// Mixed practice: every question type from the quant lessons in one bank. A round takes turns between the topics.
// A new lesson's bank must be added here; scripts/check-practice.cjs fails when one is missing.

import { LevelDrill } from "@/components/viz/level-drill";
import { mixBanks } from "@/lib/practice";
import { bank as averages } from "./averages";
import { bank as dataInterpretation, targets as dataInterpretationTargets } from "./data-interpretation";
import { bank as hcfLcm } from "./hcf-lcm";
import { bank as interest } from "./interest";
import { bank as mensuration } from "./mensuration";
import { bank as mixtures } from "./mixtures-alligation";
import { bank as numberSystem } from "./number-system";
import { bank as percentages } from "./percentages";
import { bank as profitLoss } from "./profit-loss";
import { bank as ratio } from "./ratio-proportion";
import { bank as simplification } from "./simplification";
import { bank as speed } from "./speed-distance";
import { bank as timeWork } from "./time-work";

export const bank = mixBanks("quantitative-aptitude", [
  { slug: "number-system", title: "Number system", bank: numberSystem },
  { slug: "hcf-lcm", title: "HCF & LCM", bank: hcfLcm },
  { slug: "simplification", title: "Simplification", bank: simplification },
  { slug: "percentages", title: "Percentages", bank: percentages },
  { slug: "ratio-proportion", title: "Ratio & proportion", bank: ratio },
  { slug: "averages", title: "Averages", bank: averages },
  { slug: "profit-loss", title: "Profit & loss", bank: profitLoss },
  { slug: "interest", title: "Interest", bank: interest },
  { slug: "time-work", title: "Time & work", bank: timeWork },
  { slug: "speed-distance", title: "Speed & distance", bank: speed },
  { slug: "mixtures-alligation", title: "Mixtures", bank: mixtures },
  { slug: "mensuration", title: "Mensuration", bank: mensuration },
  { slug: "data-interpretation", title: "Data interpretation", bank: dataInterpretation, targets: dataInterpretationTargets },
]);

export function MixedPractice() {
  return <LevelDrill id="quantitative-aptitude/mixed-practice" bank={bank} title="Mixed practice" counts={[10, 25, 50]} startMode="mix" />;
}
