// The Vastu track in Telugu: the titles of its lessons and the words of the page around a lesson.
// The lessons themselves are in src/lessons/vastu/te, the rule texts in src/lib/vastu/te.ts.

import type { Words } from "@/lib/i18n";
import { getTrack, type Track } from "./tracks";

const TOPICS: Record<string, { title: string; blurb: string }> = {
  "directions-and-elements": {
    title: "దిక్కులు, పాలకులు, పంచభూతాలు",
    blurb: "ఎనిమిది దిక్కులు, మధ్య భాగం, ఒక్కో దిక్కు పాలకుడు ఎవరు, ఈశాన్యం ఎందుకు తేలికగా, నైరుతి ఎందుకు బరువుగా ఉంటాయి.",
  },
  "vastu-purusha-mandala": {
    title: "వాస్తు పురుష మండలం",
    blurb: "ప్రతి నియమం వెనుక ఉన్న 81 గడుల పటం: 45 దేవతలు, ఖాళీగా ఉండే మధ్య భాగం, ఆ పటం తొమ్మిది భాగాలుగా ఎలా మారుతుంది.",
  },
  "choosing-a-plot": { title: "స్థలం ఎంచుకోవడం", blurb: "ఆకారం, వాలు, మట్టి పరీక్షలు, ఒక్కో వైపు రోడ్లు, ఎనిమిది రకాల వీధి పోట్లు." },
  "main-door-and-gate": {
    title: "సింహద్వారం, గేటు",
    blurb: "32 ద్వార స్థానాలు, ఉచ్చమైన సగాలు, ప్రతి వైపూ ఈ రెండూ కలిసే ఒక్క చోటు.",
  },
  "site-layout": {
    title: "స్థలంలో ఇల్లు ఎక్కడ ఉండాలి",
    blurb: "ఖాళీ జాగా, ప్రహరీ గోడ, గేట్లు, పార్కింగ్, చెట్లు: ఈశాన్యం వైపు తేలిక, నైరుతి వైపు బరువు.",
  },
  "water-and-drainage": {
    title: "నీరు: బోరు, సంపు, ట్యాంకులు, డ్రైనేజీ",
    blurb: "భూమి లోపలా పైనా నీరు ఎక్కడ ఉండాలి, సెప్టిక్ ట్యాంక్ ఎక్కడ ఉండాలి, నీరంతా ఏ వైపు పోవాలి.",
  },
  "room-placement": {
    title: "ఏ గది ఏ దిక్కులో",
    blurb: "వంటగది, పూజ, పడక గదులు, టాయిలెట్లు, భోజనం, స్టోర్: ఒక్కో గదికి ఉత్తమమైన భాగం, వ్యాసాలు ఎక్కడ విభేదిస్తాయి.",
  },
  "staircases-and-floors": {
    title: "మెట్లు, పై అంతస్తులు",
    blurb: "లోపలి మెట్లు, బయటి మెట్లు, మెట్ల లెక్క, G+1 నుంచి G+3 వరకు, డూప్లెక్స్ ఇళ్లు, బాల్కనీలు, డాబాలు, స్టిల్ట్, సెల్లార్.",
  },
  interiors: {
    title: "ఒక్కో గది లోపల",
    blurb: "పడకలో తల పెట్టే దిక్కు, స్టవ్, సింక్, పూజ అర, టాయిలెట్ సీటు, కూర్చునే చోట్లు, బీరువాలు, లాకర్లు.",
  },
  "ayadi-calculation": {
    title: "ఆయాది: ఇంటి కొలతల లెక్కలు",
    blurb: "ఆయం, వ్యయం, యోని, మిగతా లెక్కలు: ఒక పొడవు, వెడల్పును హస్తాలలో లేదా గజాలలో పరీక్షించి చూడండి.",
  },
  "plans-by-facing": {
    title: "ఉత్తరం, తూర్పు, దక్షిణం, పడమర ముఖం స్థలాలకు ప్లాన్లు",
    blurb: "ఒకే ఇల్లు నాలుగు స్థలాల మీద: ఏది మారుతుంది, ఏది మారదు, దక్షిణం, పడమర ముఖాలకు ఎందుకు ఎక్కువ జాగ్రత్త కావాలి.",
  },
  "defects-and-remedies": {
    title: "దోషాలు, పరిహారాలు",
    blurb: "తరచుగా కనిపించే దోషాలు, కట్టడాన్నే మార్చి సరిచేసే మార్గాలు, పిరమిడ్లు, అద్దాలు, యంత్రాల గురించి నిజాయితీగా ఒక పరిశీలన.",
  },
  "construction-sequence": {
    title: "భూమి పూజ నుంచి గృహప్రవేశం వరకు",
    blurb: "ముందు ఏమి కట్టాలి, చివర ఏమి కట్టాలి, తవ్వకం ఎక్కడ మొదలుపెట్టాలి, సామగ్రి ఎక్కడ పేర్చాలి.",
  },
  "house-plan-maker": {
    title: "ఇంటి ప్లాన్ మేకర్",
    blurb: "మీ స్థలం కొలతలు, ముఖం ఇస్తే గదులు, ద్వారాలు, మెట్లు, సంపు, సెప్టిక్ ట్యాంక్, గేటుతో ప్లాన్ గీసి, ప్రతి నియమంతో సరిచూస్తుంది. ఇది ప్రస్తుతం ఇంగ్లిష్‌లో ఉంది.",
  },
};

const vastu = getTrack("vastu") as Track;

export const vastuTe: Track = {
  ...vastu,
  title: "ఇంటి ప్లాన్‌కు వాస్తు",
  short: "వాస్తు",
  blurb:
    "ఇల్లు కట్టడానికి వాస్తు శాస్త్రం: ప్రాచీన గ్రంథాల నుంచి, నేటి ఆచారం నుంచి. స్థలం, ద్వారం, గదులు, మెట్లు, అంతస్తులు ఒక్కో పాఠంలో నేర్చుకోండి. తర్వాత ప్లాన్ మేకర్ మీ సొంత స్థలానికి ప్లాన్ గీసి, ప్రతి నియమంతో సరిచూస్తుంది.",
  tool: vastu.tool && { ...vastu.tool, label: "ప్లాన్ మేకర్ తెరవండి (ఇంగ్లిష్‌లో)" },
  topics: vastu.topics.map((t) => ({ ...t, ...TOPICS[t.slug] })),
};

/** The plan maker is in English only. A Telugu lesson links to it with this: { ...PLAN_MAKER, why: "…" }. */
export const PLAN_MAKER = { href: "/vastu/house-plan-maker", title: "ఇంటి ప్లాన్ మేకర్ (ఇంగ్లిష్‌లో)" };

/** The words of the page around a lesson. The key is the English text in src/components/pages. */
export const PAGE_TE: Words = {
  Home: "హోమ్",
  "House & Vastu": "ఇల్లు, వాస్తు",
  "Lesson {n} of {all} in {track}": "{track}: {all} పాఠాలలో {n}వది",
  "{track} · Lesson {n} of {all}": "{track} · {all} పాఠాలలో {n}వది",
  "All lessons": "అన్ని పాఠాలు",
  "← Previous": "← వెనుకటి పాఠం",
  "← Back to": "← తిరిగి వెళ్లండి",
  "Next lesson →": "తర్వాతి పాఠం →",
  "Track complete →": "పాఠాలన్నీ పూర్తయ్యాయి →",
  "Pick your next track": "తర్వాత ఏమి నేర్చుకోవాలో ఎంచుకోండి",
  Basics: "మొదటి పాఠాలు",
  Core: "ముఖ్యమైన పాఠాలు",
  Advanced: "లోతైన పాఠాలు",
  "Start here. The core picture every question builds on.": "ఇక్కడ మొదలుపెట్టండి. మిగతా పాఠాలన్నిటికీ ఇవే ఆధారం.",
  "What most questions are about.": "ఇల్లు కట్టేటప్పుడు ఎక్కువగా అవసరమయ్యే విషయాలు.",
  "Senior-level depth, the hardest exam questions and the follow-ups.": "కొలతల లెక్కలు, పూర్తి ప్లాన్లు, దోషాలు, కట్టే వరుస.",
  "Start with “{title}” →": "మొదటి పాఠం: {title} →",
  "{n} lessons · basics to advanced · every lesson is interactive": "{n} పాఠాలు · మొదటి విషయాల నుంచి లోతైన విషయాల వరకు · ప్రతి పాఠంలో మీరే చేసి చూసే బొమ్మలు",
  "Coming soon": "త్వరలో",
  "In English": "ఇంగ్లిష్‌లో",
};
