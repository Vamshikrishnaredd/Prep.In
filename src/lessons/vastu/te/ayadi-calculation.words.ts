import type { Words } from "@/lib/i18n";

/** Telugu for the figures of this lesson: the English text in the figure file is the key. */
export const words: Words = {
  /* shared by the calculators */
  "✓ Passes. ": "✓ సరిపోయింది. ",
  "✗ Fails. ": "✗ సరిపోలేదు. ",
  ", taken as {whole}": ", {whole} అని తీసుకున్నాం",
  "left over {left}": "శేషం {left}",
  ", so it counts as {mod}": ", కాబట్టి {mod} అని లెక్క",
  area: "వైశాల్యం",
  Length: "పొడవు",
  Breadth: "వెడల్పు",
  "Measure in": "దేనితో కొలవాలి",
  "Hastas ({n} in)": "హస్తాలు ({n} అంగుళాలు)",
  "Gajas ({n} in)": "గజాలు ({n} అంగుళాలు)",
  "Yoni {n}: {name} ({meaning}).": "యోని {n}: {name} ({meaning}).",
  "not good": "మంచిది కాదు",

  /* six formulas */
  "The six-formula calculator": "ఆరు సూత్రాల లెక్క యంత్రం",
  "Slide the size in steps of 3 inches. The distance all round is worked out from the length and the breadth. Then change only the hasta and watch the results move. The 18 inch hasta is the one most guides use. Other sizes on this slider are only for testing the effect.":
    "కొలతను 3 అంగుళాల చొప్పున జరపండి. చుట్టుకొలతను పొడవు, వెడల్పుల నుంచి లెక్కిస్తాం. తర్వాత హస్తం కొలతను మాత్రమే మార్చి, ఫలితాలు ఎలా మారుతాయో చూడండి. ఎక్కువ వ్యాసాలు వాడేది 18 అంగుళాల హస్తం. ఈ స్లైడర్‌లోని మిగతా కొలతలు తేడా ఎలా ఉంటుందో చూడటానికి మాత్రమే.",
  "One hasta": "ఒక హస్తం",
  "{v} in": "{v} అంగుళాలు",
  "Length in hastas": "పొడవు, హస్తాలలో",
  "Breadth in hastas": "వెడల్పు, హస్తాలలో",
  "All round, in hastas": "చుట్టుకొలత, హస్తాలలో",
  "Aya {aya} is larger than Vyaya {vyaya}. Income must be larger than expense.": "ఆయం {aya}, వ్యయం {vyaya} కంటే ఎక్కువ. ఆదాయం ఖర్చు కంటే ఎక్కువ ఉండాలి.",
  "Aya {aya} is equal to Vyaya {vyaya}. Income must be larger than expense.": "ఆయం {aya}, వ్యయం {vyaya}తో సమానం. ఆదాయం ఖర్చు కంటే ఎక్కువ ఉండాలి.",
  "Aya {aya} is smaller than Vyaya {vyaya}. Income must be larger than expense.": "ఆయం {aya}, వ్యయం {vyaya} కంటే తక్కువ. ఆదాయం ఖర్చు కంటే ఎక్కువ ఉండాలి.",
  "Vara {n}: {day}. The Manasara counts Monday, Wednesday, Thursday and Friday as good.": "వారం {n}: {day}. మానసారం సోమవారం, బుధవారం, గురువారం, శుక్రవారాలను మంచివిగా లెక్కిస్తుంది.",

  /* area calculator */
  "The area calculator": "వైశాల్యంతో లెక్క యంత్రం",
  "It starts at 33' × 27', which is 11 × 9 gajas. Switch to hastas: the house does not change, but the sums do.":
    "ఇది 33' × 27' కొలతతో మొదలవుతుంది, అంటే 11 × 9 గజాలు. హస్తాలకు మార్చి చూడండి: ఇల్లు మారదు, కానీ లెక్కలు మారుతాయి.",
  "Area = {l} × {b} = {result}": "వైశాల్యం = {l} × {b} = {result}",
  "{area} square gajas": "{area} చదరపు గజాలు",
  "{area} square hastas": "{area} చదరపు హస్తాలు",
  "Dhana {dhana} is larger than Rina {rina}. Wealth should be larger than debt.": "ధనం {dhana}, ఋణం {rina} కంటే ఎక్కువ. సంపద అప్పు కంటే ఎక్కువ ఉండాలి.",
  "Dhana {dhana} is equal to Rina {rina}. Wealth should be larger than debt.": "ధనం {dhana}, ఋణం {rina}తో సమానం. సంపద అప్పు కంటే ఎక్కువ ఉండాలి.",
  "Dhana {dhana} is smaller than Rina {rina}. Wealth should be larger than debt.": "ధనం {dhana}, ఋణం {rina} కంటే తక్కువ. సంపద అప్పు కంటే ఎక్కువ ఉండాలి.",

  /* nudge the size */
  same: "అదే",
  "Nudge the size": "కొలతను కొద్దిగా మార్చి చూడండి",
  "Each box is one nearby house: rows change the length, columns change the breadth. Green has a good yoni, red does not. Tap a box. On a phone, scroll the table sideways.":
    "ప్రతి గడి దగ్గరి కొలత ఉన్న ఒక ఇల్లు: అడ్డు వరుసలు పొడవును మారుస్తాయి, నిలువు వరుసలు వెడల్పును మారుస్తాయి. ఆకుపచ్చ గడికి మంచి యోని ఉంది, ఎరుపు గడికి లేదు. ఒక గడిని తాకండి. ఫోన్‌లో పట్టికను పక్కకు జరిపి చూడండి.",
  "L ↓ B →": "పొడవు\u00A0↓ వెడల్పు\u00A0→",
  "{l} by {b}: {name}, good": "{l} పొడవు, {b} వెడల్పు: {name}, మంచిది",
  "{l} by {b}: {name}, not good": "{l} పొడవు, {b} వెడల్పు: {name}, మంచిది కాదు",
  "{count} nearby sizes have a good yoni.": "దగ్గరి కొలతలలో {count} కొలతలకు మంచి యోని ఉంది.",
  "{good} of {all}": "{all}లో {good}",
  "{l} × {b} gives {name} ({n}). Dhana {dhana}, Rina {rina}: dhana is larger than rina.": "{l} × {b} కొలతకు {name} ({n}) వస్తుంది. ధనం {dhana}, ఋణం {rina}: ధనం ఋణం కంటే ఎక్కువ.",
  "{l} × {b} gives {name} ({n}). Dhana {dhana}, Rina {rina}: dhana is not larger than rina.": "{l} × {b} కొలతకు {name} ({n}) వస్తుంది. ధనం {dhana}, ఋణం {rina}: ధనం ఋణం కంటే ఎక్కువ కాదు.",

  /* remainder trainer */
  "Remainder trainer": "శేషం లెక్కల సాధన",
  "Say your answer first, then read it below. Press the button to reach a number that divides exactly.":
    "ముందు మీ జవాబు చెప్పండి, తర్వాత కింద చదవండి. శేషం రాని సంఖ్యకు వెళ్లాలంటే బటన్ నొక్కండి.",
  Number: "సంఖ్య",
  Divisor: "భాగించే సంఖ్య",
  "Make it divide exactly": "శేషం రాని సంఖ్యకు మార్చండి",
  "1. Divide: {n} ÷ {d} = {result}": "1. భాగించండి: {n} ÷ {d} = {result}",
  "2. Keep only the whole part: {q}. So {q} × {d} = {used} is used up.": "2. పూర్ణ సంఖ్య భాగాన్ని మాత్రమే ఉంచండి: {q}. అంటే {q} × {d} = {used} అయిపోయింది.",
  "3. What is left: {n} − {used} = {left}": "3. మిగిలింది: {n} − {used} = {left}",
  "Nothing is left, so this remainder {counted}.": "ఏమీ మిగలలేదు, కాబట్టి ఈ శేషం {counted}.",
  "counts as the divisor: {n}": "భాగించే సంఖ్యగానే లెక్క: {n}",
  "The remainder is {n}.": "శేషం {n}.",
  "As a yoni this is {name}: {verdict}.": "యోనిగా ఇది {name}: {verdict}.",

  /* the drawing at the top of the lesson */
  "Measure the house, multiply, divide, and read what is left over": "ఇంటిని కొలవండి, గుణించండి, భాగించండి, మిగిలిన శేషాన్ని చదవండి",
  "× breadth": "× వెడల్పు",
  "left over": "శేషం",
};
