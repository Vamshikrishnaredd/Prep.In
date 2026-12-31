// The words of a drawn plan in Telugu: rooms, things outside, the legend, and the notes and check titles that the lesson on
// plans by facing shows. The key is the English text; figures inside it are numbered gaps, see plan-text.ts.
// The other sentences of the plan engine are in te-sentences.ts: only the plan maker needs them.
// node scripts/check-telugu.cjs plans-by-facing house-plan-maker draws plans and lists what is missing here.

import type { Words } from "@/lib/i18n";

export const PLAN_TE: Words = {
  /* the nine zones, written on the drawing */
  "zone|N": "ఉత్తరం",
  "zone|NE": "ఈశాన్యం",
  "zone|E": "తూర్పు",
  "zone|SE": "ఆగ్నేయం",
  "zone|S": "దక్షిణం",
  "zone|SW": "నైరుతి",
  "zone|W": "పడమర",
  "zone|NW": "వాయవ్యం",
  "zone, short|N": "ఉ",
  "zone, short|NE": "ఈ",
  "zone, short|E": "తూ",
  "zone, short|SE": "ఆ",
  "zone, short|S": "ద",
  "zone, short|SW": "నై",
  "zone, short|W": "ప",
  "zone, short|NW": "వా",

  /* rooms: the full name, then the short one for a small room */
  "Master bed": "మాస్టర్ బెడ్",
  "Bedroom {1}": "పడక గది {1}",
  "Bed {1}": "పడక {1}",
  Living: "హాలు",
  "Living and dining hall": "హాలు, భోజనాల గది",
  "Living, dining": "హాలు, భోజనం",
  Pooja: "పూజ",
  "Entrance foyer": "ప్రవేశ హాలు",
  Foyer: "ప్రవేశం",
  Lobby: "లాబీ",
  Store: "స్టోర్",
  "Utility and store": "యుటిలిటీ, స్టోర్",
  "Wash and utility": "వాష్, యుటిలిటీ",
  Utility: "యుటిలిటీ",
  Dressing: "డ్రెస్సింగ్",
  Dress: "డ్రెస్సింగ్",
  Toilet: "టాయిలెట్",
  "Common toilet": "కామన్ టాయిలెట్",
  "Attached toilet": "అటాచ్డ్ టాయిలెట్",
  Stairs: "మెట్లు",
  "Bedroom (ground floor)": "పడక గది (కింది అంతస్తు)",
  "Family lounge": "ఫ్యామిలీ లాంజ్",
  "Open terrace": "ఖాళీ డాబా",
  Passage: "నడక దారి",
  "Stair lobby": "మెట్ల లాబీ",
  Wash: "వాష్",
  "Wash area": "కడిగే చోటు",

  /* outside the house */
  Sump: "సంపు",
  Borewell: "బోరు",
  Septic: "సెప్టిక్",
  Car: "కారు",
  "Two-wheelers": "బైకులు, స్కూటర్లు",
  Bikes: "బైకులు",
  Tulsi: "తులసి",
  Landing: "ల్యాండింగ్",
  "Water tank": "నీటి ట్యాంక్",
  Tank: "ట్యాంక్",
  "Stair-head room": "మెట్ల గది",
  "Stair head": "మెట్ల గది",
  "Sit-out": "అరుగు",
  "Small gate": "చిన్న గేటు",
  Gate: "గేటు",
  "Car gate": "కారు గేటు",
  "Gate ({1})": "గేటు ({1})",
  "Car gate ({1})": "కారు గేటు ({1})",
  "Walking gate, the main gate ({1})": "నడిచే గేటు, ఇదే ప్రధాన గేటు ({1})",
  "Outside staircase": "బయటి మెట్లు",
  "Stair landing": "మెట్ల ల్యాండింగ్",
  "Two-wheeler": "బైకు లేదా స్కూటరు",
  Column: "పిల్లర్",
  ROAD: "రోడ్డు",
  UP: "పైకి",

  /* the drawing and its legend */
  // facing, inside a sentence
  "facing|North": "ఉత్తర ముఖం",
  "facing|East": "తూర్పు ముఖం",
  "facing|South": "దక్షిణ ముఖం",
  "facing|West": "పడమర ముఖం",
  "a north-facing": "ఉత్తర ముఖం",
  "an east-facing": "తూర్పు ముఖం",
  "a south-facing": "దక్షిణ ముఖం",
  "a west-facing": "పడమర ముఖం",
  "Ground floor": "కింది అంతస్తు",
  "First floor": "మొదటి అంతస్తు",
  "Second floor": "రెండో అంతస్తు",
  "Third floor": "మూడో అంతస్తు",
  "Stilt floor (parking)": "స్టిల్ట్ అంతస్తు (పార్కింగ్)",
  Terrace: "డాబా",
  "Terrace (no staircase)": "డాబా (మెట్లు లేవు)",
  "{floor}: plan of a house on a plot {w} wide and {h} deep, north at the top": "{floor}: {w} వెడల్పు, {h} లోతు ఉన్న స్థలంలో ఇంటి ప్లాన్, ఉత్తరం పైన ఉంది",
  "The home stands above this floor": "ఇల్లు ఈ అంతస్తు పైన ఉంది",
  "Main door (opens in)": "సింహద్వారం (లోపలికి తెరుచుకుంటుంది)",
  Door: "తలుపు",
  Window: "కిటికీ",
  Ventilator: "వెంటిలేటర్",
  "Centre of the house (kept open)": "ఇంటి మధ్య భాగం (ఖాళీగా ఉంచుతారు)",
  "Stairs (arrow points up)": "మెట్లు (బాణం పైకి ఎక్కే వైపు)",

  /* notes: what the plan maker changed or could not keep */
  "The hall is small, so the pooja is a shelf on the east wall at the north-east corner of the hall, not a separate room.":
    "హాలు చిన్నది కాబట్టి పూజకు వేరే గది లేదు: హాలు ఈశాన్య మూలలో, తూర్పు గోడకు ఒక పూజ అర ఉంటుంది.",
  "No place on this plot keeps the septic tank rules (north-west or north, away from the water, clear of the walls and the staircase). Connect the house to the street sewer, or ask a consultant before placing a tank.":
    "సెప్టిక్ ట్యాంక్ నియమాలు (వాయవ్యం లేదా ఉత్తరం, నీటికి దూరంగా, గోడలకూ మెట్లకూ తగలకుండా) కుదిరే చోటు ఈ స్థలంలో లేదు. ఇంటిని వీధి మురుగు లైనుకు కలపండి, లేదా ట్యాంక్ పెట్టే ముందు సలహాదారును అడగండి.",
  "A {1}BHK does not fit this plot with the rules kept, so a {2}BHK is drawn.": "నియమాలు పాటిస్తే ఈ స్థలంలో {1}BHK పట్టదు, అందుకే {2}BHK గీసింది.",
  "With the smallest legal open spaces there would be room for an attached toilet as well. It is left out so that the north and east stay more open than the south and west.":
    "చట్టం అడిగే కనీస ఖాళీ జాగాలే వదిలితే అటాచ్డ్ టాయిలెట్‌కు కూడా చోటు ఉండేది. దక్షిణం, పడమర కంటే ఉత్తరం, తూర్పు ఎక్కువ ఖాళీగా ఉండాలని దాన్ని వదిలేసింది.",
  "This plot is too small to keep more open space on the north than on the south and still fit the home, so the smallest open space is used there. The east is still kept more open than the west.":
    "ఈ స్థలం చిన్నది: దక్షిణం కంటే ఉత్తరం వైపు ఎక్కువ ఖాళీ వదిలితే ఇల్లు పట్టదు. అందుకే అక్కడ కనీస ఖాళీ జాగా మాత్రమే వదిలింది. తూర్పు వైపు మాత్రం పడమర కంటే ఎక్కువ ఖాళీగానే ఉంది.",
  "This plot is too small to keep more open space on the east than on the west and still fit the home, so the smallest open space is used there. The north is still kept more open than the south.":
    "ఈ స్థలం చిన్నది: పడమర కంటే తూర్పు వైపు ఎక్కువ ఖాళీ వదిలితే ఇల్లు పట్టదు. అందుకే అక్కడ కనీస ఖాళీ జాగా మాత్రమే వదిలింది. ఉత్తరం వైపు మాత్రం దక్షిణం కంటే ఎక్కువ ఖాళీగానే ఉంది.",
  "There is no free strip for two-wheelers outside the north-east; they will have to stand on the walk to the door.":
    "ఈశాన్యం కాకుండా బైకులు, స్కూటర్లు నిలపడానికి వేరే ఖాళీ చోటు లేదు; అవి ద్వారానికి వెళ్లే దారిలోనే నిలబడాలి.",

  /* titles of the checks that can say Look again */
  "The entrance of the first floor stands above the door below it": "మొదటి అంతస్తు ద్వారం సరిగ్గా కింది ద్వారం పైన వస్తుంది",
  "No place for a septic tank": "సెప్టిక్ ట్యాంక్‌కు చోటు లేదు",
  "Septic tank is {1} from the sump and borewell": "సంపు, బోరు నుంచి సెప్టిక్ ట్యాంక్ దూరం {1}",
  "Master bedroom covers {1}% of the central ninth": "మాస్టర్ బెడ్‌రూమ్ ఇంటి మధ్య భాగంలో {1}% ఆక్రమించింది",
  "Bedroom {1} covers {2}% of the central ninth": "పడక గది {1} ఇంటి మధ్య భాగంలో {2}% ఆక్రమించింది",
  "Open space: north {1}, south {2}": "ఖాళీ జాగా: ఉత్తరం {1}, దక్షిణం {2}",
  "Open space: east {1}, west {2}": "ఖాళీ జాగా: తూర్పు {1}, పడమర {2}",
  "{1} doors": "{1} ద్వారాలు",
};
