// The words of the plan maker's own page in Telugu. The names on a drawn plan are in src/lib/vastu/te-plan.ts,
// the sentences the engine writes (notes and checks) in src/lib/vastu/te-sentences.ts.

import type { Words } from "@/lib/i18n";
import { PLAN_TE } from "@/lib/vastu/te-plan";

export const words: Words = {
  ...PLAN_TE,

  /* ------------------------------------------------------------ the form */
  "Tell it about your plot and your house": "మీ స్థలం గురించి, మీ ఇంటి గురించి చెప్పండి",
  "The plot": "స్థలం",
  "Common sizes (width along the road × depth, in feet)": "తరచుగా ఉండే కొలతలు (రోడ్డు వెంట వెడల్పు × లోతు, అడుగులలో)",
  "Width along the road": "రోడ్డు వెంట వెడల్పు",
  "Depth, away from the road": "రోడ్డు నుంచి లోపలికి లోతు",
  "{label}: less": "{label}: తగ్గించండి",
  "{label}: more": "{label}: పెంచండి",
  "{label}, in feet": "{label}, అడుగులలో",
  ft: "అడుగులు",
  "The road is on the": "రోడ్డు ఏ వైపు ఉంది",
  "A {facing}-facing plot has the road on its {side} side. This one is {w} east to west and {h} north to south.":
    "{facing} స్థలానికి రోడ్డు {side} వైపు ఉంటుంది. ఈ స్థలం తూర్పు నుంచి పడమరకు {w}, ఉత్తరం నుంచి దక్షిణానికి {h}.",
  "An {facing}-facing plot has the road on its {side} side. This one is {w} east to west and {h} north to south.":
    "{facing} స్థలానికి రోడ్డు {side} వైపు ఉంటుంది. ఈ స్థలం తూర్పు నుంచి పడమరకు {w}, ఉత్తరం నుంచి దక్షిణానికి {h}.",

  "The house": "ఇల్లు",
  "Each home has": "ఒక్కో ఇంట్లో",
  Floors: "అంతస్తులు",
  "The floors are": "అంతస్తుల తీరు",
  "A home on each floor": "ఒక్కో అంతస్తులో ఒక ఇల్లు",
  "One duplex home": "ఒకే డూప్లెక్స్ ఇల్లు",
  "A different home on each floor": "ఒక్కో అంతస్తులో ఒక్కో రకం ఇల్లు",
  Parking: "పార్కింగ్",
  None: "లేదు",
  "The car stands": "కారు నిలిచే చోటు",
  "In the open": "ఆరుబయట",
  "Inside the ground floor": "కింది అంతస్తు లోపల",
  "Width of the car bay": "కారు చోటు వెడల్పు",
  "Stilt floor: parking below, homes above": "స్టిల్ట్ అంతస్తు: కింద పార్కింగ్, పైన ఇళ్లు",
  "Staircase to the terrace": "డాబా మీదికి మెట్లు",

  "Water, drains and open space": "నీరు, డ్రెయిన్లు, ఖాళీ జాగా",
  "Septic tank (switch off if the street has a sewer)": "సెప్టిక్ ట్యాంక్ (వీధిలో మురుగు లైను ఉంటే ఆఫ్ చేయండి)",
  "I will type the open spaces (setbacks) myself": "ఖాళీ జాగాలను (సెట్‌బ్యాక్‌లు) నేనే టైప్ చేస్తాను",
  "{side} (road side)": "{side} (రోడ్డు వైపు)",
  "Use the open spaces your own town or panchayat asks for. They are measured from the plot line to the outside of the house wall.":
    "మీ ఊరి మున్సిపాలిటీ లేదా పంచాయతీ అడిగే ఖాళీ జాగాలను వాడండి. వాటిని స్థలం హద్దు నుంచి ఇంటి గోడ బయటి అంచు వరకు కొలుస్తారు.",

  /* ------------------------------------------------------------ the result */
  "No plan here keeps the rules on this plot": "ఈ స్థలంలో నియమాలు పాటించే ప్లాన్ ఇక్కడ లేదు",
  "Things to try: fewer bedrooms; no car on the ground; or, if your local rules allow it, switch on “I will type the open spaces myself” and enter smaller ones.":
    "ఇలా ప్రయత్నించండి: పడక గదులు తగ్గించండి; నేల మీద కారు వద్దనుకోండి; లేదా, మీ స్థానిక నియమాలు ఒప్పుకుంటే, “ఖాళీ జాగాలను నేనే టైప్ చేస్తాను” ఆన్ చేసి ఇంకా తక్కువ కొలతలు ఇవ్వండి.",
  "What is different from what you asked for": "మీరు అడిగిన దానికీ, గీసిన దానికీ తేడా",
  "{floor}: {n} BHK, {facing}-facing plot {w} × {h}": "{floor}: {n} BHK, {facing} స్థలం {w} × {h}",
  "{floor}: {facing}-facing plot {w} × {h}": "{floor}: {facing} స్థలం {w} × {h}",
  "Drawing…": "గీస్తోంది…",
  Live: "లైవ్",
  "North is at the top. The size written in a room is its inside size, wall to wall, east–west first. Tap a room, or anything outside the house, to read its rule.":
    "ఉత్తరం పైన ఉంది. గదిలో రాసినది గోడ నుంచి గోడకు లోపలి కొలత, ముందు తూర్పు–పడమర. ఒక గదిని గానీ, ఇంటి బయట ఉన్న దేన్నైనా గానీ తాకితే దాని నియమం కనిపిస్తుంది.",
  "Colour the rooms by": "గదుల రంగు చూపేది",
  "Kind of room": "గది రకం",
  "Vastu fit": "వాస్తు ఫలితం",
  "Nine zones": "తొమ్మిది భాగాలు",
  Furniture: "ఫర్నిచర్",
  "Tap a room, the sump, the septic tank or the staircase in the drawing to see the rule it follows.":
    "బొమ్మలో ఒక గదిని గానీ, సంపును గానీ, సెప్టిక్ ట్యాంకును గానీ, మెట్లను గానీ తాకండి: అది పాటించే నియమం కనిపిస్తుంది.",

  Plot: "స్థలం",
  "{n} sq ft": "{n} చదరపు అడుగులు",
  "{n} sq yd": "{n} చదరపు గజాలు",
  "House, outside": "ఇల్లు, బయటి కొలత",
  "{area} on a floor": "ఒక్కో అంతస్తులో {area}",
  "Built-up area": "కట్టడం వైశాల్యం",
  "1 floor of rooms": "గదులున్న అంతస్తు 1",
  "{n} floors of rooms": "గదులున్న అంతస్తులు {n}",
  Homes: "ఇళ్లు",
  "A duplex on two floors": "రెండు అంతస్తుల డూప్లెక్స్",
  "One home": "ఒక ఇల్లు",
  "One on each floor": "ఒక్కో అంతస్తులో ఒకటి",
  "A different home on each floor, lowest first": "ఒక్కో అంతస్తులో ఒక్కో రకం ఇల్లు, అన్నిటికంటే కింది అంతస్తు ముందు",
  "Open space kept around the house: north {n}, east {e}, south {s}, west {w}.": "ఇంటి చుట్టూ వదిలిన ఖాళీ జాగా: ఉత్తరం {n}, తూర్పు {e}, దక్షిణం {s}, పడమర {w}.",
  "The north is kept more open than the south, and the east more open than the west.": "దక్షిణం కంటే ఉత్తరం, పడమర కంటే తూర్పు ఎక్కువ ఖాళీగా ఉంచింది.",
  "The north is kept more open than the south. The plot is too narrow to keep the east more open than the west as well.":
    "దక్షిణం కంటే ఉత్తరం ఎక్కువ ఖాళీగా ఉంచింది. పడమర కంటే తూర్పు కూడా ఎక్కువ ఖాళీగా ఉంచడానికి స్థలం వెడల్పు చాలదు.",
  "The east is kept more open than the west. The plot is too short to keep the north more open than the south as well.":
    "పడమర కంటే తూర్పు ఎక్కువ ఖాళీగా ఉంచింది. దక్షిణం కంటే ఉత్తరం కూడా ఎక్కువ ఖాళీగా ఉంచడానికి స్థలం పొడవు చాలదు.",
  "The plot is too small to keep the north and east more open, so the smallest sizes are used.": "ఉత్తరం, తూర్పు ఎక్కువ ఖాళీగా ఉంచడానికి స్థలం చాలదు, అందుకే అన్నిటికంటే తక్కువ కొలతలు వాడింది.",
  "These are the sizes you typed.": "ఇవి మీరు టైప్ చేసిన కొలతలు.",

  /* ------------------------------------------------------------ the tables */
  "Rooms on the {floor}": "{floor}: గదులు",
  "Door, gate and everything outside the house": "ద్వారం, గేటు, ఇంటి బయట ఉన్నవన్నీ",
  "Outside the rooms on the {floor}": "{floor}: గదుల బయట ఉన్నవి",
  Room: "గది",
  "Part of the house": "ఇంట్లో ఏ భాగం",
  "Inside size": "లోపలి కొలత",
  Area: "వైశాల్యం",
  Vastu: "వాస్తు",
  "no rule": "నియమం లేదు",
  What: "ఏమిటి",
  Where: "ఎక్కడ",
  Size: "కొలత",
  "Main door": "సింహద్వారం",
  centre: "మధ్య",
  "{side} side of the plot, starting {from} from its {end} end, {width} wide": "స్థలం {side} వైపు, {end} చివర నుంచి {from} దూరంలో మొదలై, {width} వెడల్పు",
  "{side} wall of the house, starting {from} from its {end} end, {width} wide": "ఇంటి {side} వైపు గోడ, {end} చివర నుంచి {from} దూరంలో మొదలై, {width} వెడల్పు",
  "Over the {zone} of the house": "ఇంటి {zone} భాగం పైన",
  "{n} from the north side": "ఉత్తరం వైపు నుంచి {n}",
  "{n} from the south side": "దక్షిణం వైపు నుంచి {n}",
  "{n} from the west side": "పడమర వైపు నుంచి {n}",
  "{n} from the east side": "తూర్పు వైపు నుంచి {n}",
  "{zone} of the plot: {ns}, {ew}": "స్థలంలో {zone} భాగం: {ns}, {ew}",
  "{n} wide": "{n} వెడల్పు",
  "A bore pit": "బోరు గుంత",
  "{size}, about {n} litres": "{size}, సుమారు {n} లీటర్లు",

  /* ------------------------------------------------------------ the card of a room or a thing outside */
  "{zone} of the house. Inside size {w} × {h} (east–west × north–south), {area}.": "ఇంట్లో {zone} భాగం. లోపలి కొలత {w} × {h} (తూర్పు–పడమర × ఉత్తరం–దక్షిణం), {area}.",
  "The car stands against the outer wall with its bonnet to the road. The way beside it and the 3 ft behind it lead to the staircase. No guide that was read speaks of a car bay inside the house, so the rule for a car porch is used.":
    "కారు బయటి గోడ పక్కన, బానెట్ రోడ్డు వైపు ఉండేలా నిలుస్తుంది. దాని పక్కన ఉన్న దారి, దాని వెనుక ఉన్న 3 అడుగుల చోటు మెట్ల దగ్గరికి తీసుకెళ్తాయి. ఇంటి లోపలి కారు చోటు గురించి చదివిన వ్యాసాలలో ఏదీ చెప్పలేదు, అందుకే కారు పోర్టికో నియమాన్ని వాడాం.",
  "This is space for walking through. The guides give no zone rule for it; it only has to keep the centre of the house open.":
    "ఇది నడిచి వెళ్లే చోటు. ఇది ఏ భాగంలో ఉండాలో వ్యాసాలు చెప్పవు; ఇంటి మధ్య భాగాన్ని ఖాళీగా ఉంచితే చాలు.",
  "Where the guides differ:": "వ్యాసాలు విభేదించే చోటు:",
  "What the old texts say:": "ప్రాచీన గ్రంథాలు ఏమంటాయి:",
  "What the old texts say": "ప్రాచీన గ్రంథాలు ఏమంటాయి",
  "Basis: {basis}": "ఆధారం: {basis}",

  /* ------------------------------------------------------------ the checks */
  "Every rule, checked on this plan": "ఈ ప్లాన్‌ను ప్రతి నియమంతోనూ సరిచూసిన ఫలితం",
  "{ok} rules are met and {notes} are notes to read.": "{ok} నియమాలు కుదిరాయి, {notes} చదవాల్సిన గమనికలు.",
  "Nothing on this plan breaks a rule.": "ఈ ప్లాన్‌లో ఏ నియమమూ తప్పలేదు.",
  "1 point needs a second look:": "1 విషయాన్ని మళ్లీ చూడాలి:",
  "{n} points need a second look:": "{n} విషయాలను మళ్లీ చూడాలి:",
  Met: "కుదిరింది",
  "Look again": "మళ్లీ చూడండి",
  Broken: "తప్పింది",
  "{n} met": "కుదిరినవి {n}",
  "{n} note": "గమనికలు {n}",
  "{n} look again": "మళ్లీ చూడాల్సినవి {n}",
  "{n} broken": "తప్పినవి {n}",
  "group|Plot": "స్థలం",
  "group|Entrance": "ద్వారం, గేటు",
  "group|Rooms": "గదులు",
  "group|Centre": "ఇంటి మధ్య భాగం",
  "group|Stairs and floors": "మెట్లు, అంతస్తులు",
  "group|Water": "నీరు",
  "group|Inside the rooms": "గదుల లోపల",
  "group|Sizes and law": "కొలతలు, చట్టం",
  "Shape, facing, open space and parking": "ఆకారం, ముఖం, ఖాళీ జాగా, పార్కింగ్",
  "Main door, gate and what faces them": "సింహద్వారం, గేటు, వాటికి ఎదురుగా ఉండేవి",
  "Which zone each room is in": "ఏ గది ఏ భాగంలో ఉంది",
  "The middle ninth of the house": "ఇంటి తొమ్మిది భాగాలలో మధ్యది",
  "Staircase, upper floors and the roof": "మెట్లు, పై అంతస్తులు, డాబా",
  "Sump, borewell, tanks, septic tank and drains": "సంపు, బోరు, ట్యాంకులు, సెప్టిక్ ట్యాంక్, డ్రెయిన్లు",
  "Beds, stove, seats, doors and windows": "మంచాలు, స్టవ్, సీట్లు, తలుపులు, కిటికీలు",
  "Building Code sizes, open spaces and areas": "బిల్డింగ్ కోడ్ కొలతలు, ఖాళీ జాగాలు, వైశాల్యాలు",
  "How to read “Basis”: {bs} is chapter 53 of the Brihat Samhita, the old text (the numbers are its verses). {common} means the present-day guides agree. {telugu} is the practice of Telugu vastu writers. {old} gives what the old texts that were read say on the same point. They were read in Sanskrit, except the Manasara, which was read in English. The plan follows today's practice where the two differ, and says so. The National Building Code figures are from summaries of the Code, so check them against the current Code and your local rules.":
    "“ఆధారం” ఎలా చదవాలి: {bs} అంటే ప్రాచీన గ్రంథమైన బృహత్ సంహితలో 53వ అధ్యాయం (దాని తర్వాతి అంకెలు శ్లోకాలు). {common} అంటే నేటి వ్యాసాలు ఏకీభవిస్తాయని. {telugu} అంటే తెలుగు వాస్తు రచయితలు పాటించే ఆచారం. చదివిన ప్రాచీన గ్రంథాలు అదే విషయం గురించి చెప్పేది “{old}” కింద ఉంటుంది. వాటిని సంస్కృతంలో చదివాం, మానసారాన్ని మాత్రం ఇంగ్లిష్‌లో. ఈ రెండూ వేరుగా ఉన్న చోట ప్లాన్ నేటి ఆచారాన్నే అనుసరిస్తుంది, ఆ మాట కూడా చెబుతుంది. నేషనల్ బిల్డింగ్ కోడ్ అంకెలు ఆ కోడ్ సారాంశాల నుంచి తీసుకున్నవి, కాబట్టి వాటిని ఇప్పుడు అమలులో ఉన్న కోడ్‌తో, మీ స్థానిక నియమాలతో సరిచూసుకోండి.",
};
