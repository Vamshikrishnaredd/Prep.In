import type { Words } from "@/lib/i18n";

/** Telugu for the figures of this lesson: the English text in the figure file is the key. */
export const words: Words = {
  /* place the three things */
  "Put it on the plot": "స్థలం మీద పెట్టి చూడండి",
  "North is at the top. Choose what you are placing, then tap one of the nine zones.": "ఉత్తరం పైన ఉంది. ఏది పెడుతున్నారో ఎంచుకుని, తొమ్మిది భాగాలలో ఒకదాన్ని తాకండి.",
  "Sump / bore": "సంపు / బోరు",
  "Roof tank": "ఓవర్‌హెడ్ ట్యాంక్",
  Septic: "సెప్టిక్",
  "Colour every zone": "అన్ని భాగాలకూ రంగు వేయండి",
  "{thing} in the {zone}: {fit}": "{zone}లో {thing}: {fit}",
  "Where guides differ: ": "వ్యాసాలు విభేదించే చోటు: ",

  /* the old text, direction by direction */
    // The map is headed "the old text", so its narrow boxes need only the verdict.
  "Text: good": "మంచిది",

    "Text: bad": "చెడ్డది",

  "A well in each direction: the old text": "ఒక్కో దిక్కులో బావి: ప్రాచీన గ్రంథం",
  "Guess good or bad, then tap the zone. North is at the top.": "మంచిదో చెడ్డదో ఊహించి, ఆ భాగాన్ని తాకండి. ఉత్తరం పైన ఉంది.",
  "{count} of {all} directions opened": "{all} దిక్కులలో {count} చూశారు",
  "{zone}: the text says “{result}” (good).": "{zone}: గ్రంథం “{result}” అంటుంది (మంచిది).",
  "{zone}: the text says “{result}” (bad).": "{zone}: గ్రంథం “{result}” అంటుంది (చెడ్డది).",
  "Present-day guides: {fit}.": "నేటి వ్యాసాలు: {fit}.",
  "Old and new agree.": "పాత మాట, కొత్త మాట ఒకటే.",
  "Old and new disagree here.": "ఇక్కడ పాత మాటకూ కొత్త మాటకూ తేడా ఉంది.",
  "Centre:": "మధ్య భాగం:",
  "this list of eight results does not include it.": "ఎనిమిది ఫలితాల ఈ జాబితాలో ఇది లేదు.",
  "Tap any zone to read the result.": "ఫలితం చదవడానికి ఏదైనా భాగాన్ని తాకండి.",

  /* septic tank locator */
  "Find the third ninth": "తొమ్మిదిలో మూడో భాగం కనుక్కోండి",
  "Slide to the length of your plot's north side. The count starts at the north-west corner.": "మీ స్థలం ఉత్తరం వైపు పొడవు ఎంతో స్లైడర్ జరిపి పెట్టండి. లెక్క వాయవ్య మూల నుంచి మొదలవుతుంది.",
  "North side": "ఉత్తరం వైపు",
  "North side of {side} cut into nine parts. The third part from the north-west corner runs from {from} to {to}.":
    "{side} ఉన్న ఉత్తరం వైపు, తొమ్మిది భాగాలు చేసి ఉంది. వాయవ్య మూల నుంచి మూడో భాగం {from} నుంచి {to} వరకు ఉంటుంది.",
  "middle of north side": "ఉత్తరం వైపు మధ్య",
  "NW corner": "వాయవ్య మూల",
  "NE corner": "ఈశాన్య మూల",
  "your plot, north side {side}": "మీ స్థలం, ఉత్తరం వైపు {side}",
  "One ninth": "తొమ్మిదో వంతు",
  Starts: "మొదలు",
  Ends: "ముగింపు",
  "from NW corner": "వాయవ్య మూల నుంచి",
  "The long side of a 5-user tank ({long}) fits inside this one part.": "5 మంది వాడే ట్యాంకు పొడవు వైపు ({long}) ఈ ఒక్క భాగంలో సరిపోతుంది.",
  "The long side of a 5-user tank ({long}) is longer than this one part ({part}), so it will run into the parts next to it. The sources used here give no rule for that case.":
    "5 మంది వాడే ట్యాంకు పొడవు వైపు ({long}) ఈ ఒక్క భాగం ({part}) కంటే పొడవు, కాబట్టి అది పక్క భాగాలలోకి వెళ్తుంది. అలాంటప్పుడు ఏమి చేయాలో ఇక్కడ వాడిన ఆధారాలు చెప్పలేదు.",

  /* tank size */
  "How big should the sump be?": "సంపు ఎంత పెద్దది ఉండాలి?",
  "Engineering, not Vastu. Set the need, then change the inside size of the tank.": "ఇది ఇంజినీరింగ్ లెక్క, వాస్తు కాదు. ముందు ఎంత నీరు కావాలో పెట్టి, తర్వాత ట్యాంకు లోపలి కొలతలు మార్చి చూడండి.",
  People: "మనుషులు",
  "Litres a person a day": "ఒక్కొక్కరికి రోజుకు లీటర్లు",
  "Days to store": "ఎన్ని రోజుల నిల్వ",
  Length: "పొడవు",
  Breadth: "వెడల్పు",
  "Water depth": "నీటి లోతు",
  "You need": "మీకు కావలసింది",
  "Tank holds": "ట్యాంకులో పట్టేది",
  "{n} L": "{n} లీ",
  "Big enough: {n} litres to spare.": "సరిపోతుంది: ఇంకా {n} లీటర్లు మిగులు.",
  "Too small by {n} litres. With this length and depth, the breadth must be at least {breadth} ft.": "{n} లీటర్లు తక్కువ పడుతుంది. ఈ పొడవు, లోతుకు వెడల్పు కనీసం {breadth} అడుగులు ఉండాలి.",

  /* the drawing in the text */
  "A plot with north at the top: sump in the north-east, roof tank in the south-west, septic tank on the north side towards the north-west.":
    "ఉత్తరం పైన ఉన్న స్థలం: సంపు ఈశాన్యంలో, ఓవర్‌హెడ్ ట్యాంక్ నైరుతిలో, సెప్టిక్ ట్యాంక్ ఉత్తరం వైపున వాయవ్యం దగ్గర.",
  sump: "సంపు",
  "roof tank": "పై ట్యాంక్",
  septic: "సెప్టిక్",
  "water drains": "నీరు పారే దారి",
  "SW: high, heavy": "నైరుతి: ఎత్తు, బరువు",
};
