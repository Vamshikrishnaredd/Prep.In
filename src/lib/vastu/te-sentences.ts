// The sentences of the plan engine in Telugu: its notes and reasons, and the title, the paragraph and the source of every check.
// The key is the English sentence as build.ts, bay.ts or check.ts writes it, with gaps for what changes: see plan-text.ts.
// A sentence that is changed there is changed here too. node scripts/check-telugu.cjs house-plan-maker lists what is missing.
// Rule texts quoted from rules.ts are in te.ts, the names on a drawn plan in te-plan.ts.

import type { Words } from "@/lib/i18n";

export const PLAN_SENTENCES_TE: Words = {
  /* ---------------------------------------------------------------- words that stand in a gap */
  // "The entrances of the first and second floors …"
  First: "మొదటి",
  Second: "రెండో",
  Third: "మూడో",
  Other: "మరో",
  Bed: "మంచం",
  Wardrobe: "బీరువా",
  Sofa: "సోఫా",
  // a line about something outside the house
  "In front of the car bay.": "కారు చోటు ముందు ఉంటుంది.",
  "Park with the bonnet towards the north or east.": "బానెట్ ఉత్తరం లేదా తూర్పు వైపు ఉండేలా నిలపండి.",
  "On the roof of the stair-head room.": "మెట్ల గది పైకప్పు మీద.",
  "On a raised platform.": "ఎత్తు దిమ్మ మీద.",
  "{1} users": "{1} మందికి సరిపడేది",
  "{1} users, {2} from the water": "{1} మందికి సరిపడేది, నీటి నుంచి {2} దూరంలో",

  /* ---------------------------------------------------------------- where a rule comes from */
  Telugu: "తెలుగువారి ఆచారం",
  "BS 53": "బృహత్ సంహిత 53",
  "BS 53.25; common": "బృహత్ సంహిత 53.25; ఎక్కువ వ్యాసాలు",
  "BS 53.72–75; Telugu": "బృహత్ సంహిత 53.72–75; తెలుగువారి ఆచారం",
  "BS 53.80; Matsya Purana 255.16": "బృహత్ సంహిత 53.80; మత్స్య పురాణం 255.16",
  "common, Telugu": "ఎక్కువ వ్యాసాలు, తెలుగువారి ఆచారం",
  "Telugu; common": "తెలుగువారి ఆచారం; ఎక్కువ వ్యాసాలు",
  "common (three guides)": "మూడు వ్యాసాలు",
  practice: "కట్టడం పద్ధతి",
  "National Building Code (secondary summaries)": "నేషనల్ బిల్డింగ్ కోడ్ (సారాంశాల నుంచి)",
  "Mayamata 21.95 (clockwise climb); common": "మయమతం 21.95 (సవ్య దిశలో ఎక్కడం); ఎక్కువ వ్యాసాలు",
  "Mayamata 21.94 (odd number of steps); common; one tradition for the remainder rule": "మయమతం 21.94 (బేసి సంఖ్యలో మెట్లు); ఎక్కువ వ్యాసాలు; శేషం నియమానికి ఒక సంప్రదాయం",
  "Telugu practice; see the Ayadi lesson": "తెలుగువారి ఆచారం; ఆయాది పాఠం చూడండి",

  /* ---------------------------------------------------------------- the plot */
  "Plot {1} × {2}: sides {3} : {4}": "స్థలం {1} × {2}: పక్కల నిష్పత్తి {3} : {4}",
  "{1} sq ft = {2} sq yd (gajas) = {3} sq m.": "{1} చదరపు అడుగులు = {2} చదరపు గజాలు = {3} చదరపు మీటర్లు.",
  "A square is the best shape and a rectangle up to 1 : 1.5 comes next; this plot is inside that.":
    "చతురస్రం అన్నిటికంటే మంచి ఆకారం, దాని తర్వాతది 1 : 1.5 వరకు ఉండే దీర్ఘ చతురస్రం; ఈ స్థలం ఆ లోపే ఉంది.",
  "Most guides accept a rectangle up to 1 : 2; one guide stops at 1 : 1.5.": "దీర్ఘ చతురస్రాన్ని ఎక్కువ వ్యాసాలు 1 : 2 వరకు ఒప్పుకుంటాయి; ఒక వ్యాసం 1 : 1.5 దగ్గరే ఆగుతుంది.",
  "Longer than 1 : 2, which guides call too narrow a plot. The plan is drawn anyway.": "1 : 2 కంటే పొడవు; వ్యాసాలు దీన్ని మరీ ఇరుకైన స్థలం అంటాయి. అయినా ప్లాన్ గీసింది.",
  "North-facing plot": "ఉత్తర ముఖం స్థలం",
  "East-facing plot": "తూర్పు ముఖం స్థలం",
  "South-facing plot": "దక్షిణ ముఖం స్థలం",
  "West-facing plot": "పడమర ముఖం స్థలం",

  "More open ground is left on the north than on the south, and the house sits towards the south.": "దక్షిణం కంటే ఉత్తరం వైపు ఎక్కువ ఖాళీ వదిలింది, ఇల్లు దక్షిణం వైపు జరిగి ఉంది.",
  "More open ground is left on the east than on the west, and the house sits towards the west.": "పడమర కంటే తూర్పు వైపు ఎక్కువ ఖాళీ వదిలింది, ఇల్లు పడమర వైపు జరిగి ఉంది.",
  "The north is not more open than the south. The rule asks for more open ground on the north; this plot could not spare it.":
    "దక్షిణం కంటే ఉత్తరం ఎక్కువ ఖాళీగా లేదు. ఉత్తరం వైపు ఎక్కువ ఖాళీ ఉండాలని నియమం అడుగుతుంది; ఈ స్థలంలో దానికి చోటు చాలలేదు.",
  "The east is not more open than the west. The rule asks for more open ground on the east; this plot could not spare it.":
    "పడమర కంటే తూర్పు ఎక్కువ ఖాళీగా లేదు. తూర్పు వైపు ఎక్కువ ఖాళీ ఉండాలని నియమం అడుగుతుంది; ఈ స్థలంలో దానికి చోటు చాలలేదు.",
  "On this plot one square is {1} from north to south, so that rule keeps {2} open on the north and on the south. Present-day guides do not ask for this.":
    "ఈ స్థలంలో ఒక్కో గడి ఉత్తరం నుంచి దక్షిణానికి {1}, కాబట్టి ఆ నియమం ఉత్తరం వైపు, దక్షిణం వైపు {2} చొప్పున ఖాళీ వదులుతుంది. నేటి వ్యాసాలు దీన్ని అడగవు.",
  "On this plot one square is {1} from east to west, so that rule keeps {2} open on the east and on the west. Present-day guides do not ask for this.":
    "ఈ స్థలంలో ఒక్కో గడి తూర్పు నుంచి పడమరకు {1}, కాబట్టి ఆ నియమం తూర్పు వైపు, పడమర వైపు {2} చొప్పున ఖాళీ వదులుతుంది. నేటి వ్యాసాలు దీన్ని అడగవు.",

  // Sump, borewell, septic tank, car, two-wheelers
  "{thing}: {zone} of the plot ({fit})": "{thing}: స్థలంలో {zone} భాగం ({fit})",
  "Car bay inside the house: {zone} ({fit})": "ఇంటి లోపలి కారు చోటు: {zone} ({fit})",
  "The car stands in a covered bay in the {zone} of the ground floor, with rooms of the floor above over it.":
    "కారు కింది అంతస్తు {zone} భాగంలో, పైకప్పు ఉన్న చోటులో నిలుస్తుంది; దాని పైన పై అంతస్తు గదులు ఉంటాయి.",
  "The tradition's first choice for vehicles is the north-west, the south-east comes next, and the north-east is never used.":
    "వాహనాలకు సంప్రదాయం మొదటి ఎంపిక వాయవ్యం, తర్వాతది ఆగ్నేయం; ఈశాన్యాన్ని ఎప్పుడూ వాడరు.",
  "Park with the bonnet towards the road, which here is the {side}.": "బానెట్ రోడ్డు వైపు, అంటే ఇక్కడ {side} వైపు, ఉండేలా నిలపండి.",
  "No guide that was read speaks of a car bay inside the house with rooms above it, so the rules for a car porch are applied to it.":
    "పైన గదులు ఉండే ఇంటి లోపలి కారు చోటు గురించి చదివిన వ్యాసాలలో ఏదీ చెప్పలేదు, అందుకే కారు పోర్టికో నియమాలను దీనికి వాడాం.",
  "Car bay {1} × {2} inside its walls: a car up to {3} long": "కారు చోటు గోడల లోపల {1} × {2}: {3} పొడవు వరకు ఉండే కారు పడుతుంది",
  "A car bay is 9 ft wide at the least. With the car against the outer wall there is a way {1} wide beside it, and 3 ft is kept behind it to reach the staircase.":
    "కారు చోటు వెడల్పు కనీసం 9 అడుగులు ఉండాలి. కారును బయటి గోడ పక్కగా నిలిపితే దాని పక్కన {1} వెడల్పు దారి మిగులుతుంది; మెట్ల దగ్గరికి వెళ్లడానికి దాని వెనుక 3 అడుగులు వదిలింది.",
  "A mid-size sedan (about 14 ft 6 in) fits.": "మధ్య రకం సెడాన్ (సుమారు 14 అడుగుల 6 అంగుళాలు) పడుతుంది.",
  "A car under 4 m long (most hatchbacks and compact sedans, about 13 ft) fits. A longer car would stand in the way to the staircase.":
    "4 మీటర్ల లోపు పొడవున్న కారు (ఎక్కువ హ్యాచ్‌బ్యాక్‌లు, చిన్న సెడాన్లు, సుమారు 13 అడుగులు) పడుతుంది. అంతకంటే పొడవైన కారు మెట్లకు వెళ్లే దారికి అడ్డు వస్తుంది.",
  "You asked for {1}: the main door has to stay in the good part of the road-side wall, and that limits the bay on this plot.":
    "మీరు {1} అడిగారు: సింహద్వారం రోడ్డు వైపు గోడలోని మంచి భాగంలోనే ఉండాలి, అందుకే ఈ స్థలంలో కారు చోటు అంతకంటే పెరగదు.",
  "The car drives in through the gate and stands under the house. Park it with the bonnet towards the north or east. The north-west is the tradition's first choice for vehicles and the north-east is never used.":
    "కారు గేటు లోంచి వచ్చి ఇంటి కింద నిలుస్తుంది. బానెట్ ఉత్తరం లేదా తూర్పు వైపు ఉండేలా నిలపండి. వాహనాలకు సంప్రదాయం మొదటి ఎంపిక వాయవ్యం; ఈశాన్యాన్ని ఎప్పుడూ వాడరు.",
  "The car stands just inside the gate. The gate is 12 ft wide: 9 ft for the car and a 3 ft way in beside it for people. The tradition's first choice for a car is the north-west, but the car has to come in through the gate, and the gate belongs in the good half of the road side; so the car stands behind the gate, and never in the north-east. Park it with the bonnet towards the north or east.":
    "కారు గేటు దాటగానే, దాని వెనుకే నిలుస్తుంది. గేటు వెడల్పు 12 అడుగులు: కారుకు 9 అడుగులు, దాని పక్కన మనుషులు నడవడానికి 3 అడుగులు. కారుకు సంప్రదాయం మొదటి ఎంపిక వాయవ్యం. కానీ కారు గేటు లోంచే రావాలి, గేటు రోడ్డు వైపు మంచి సగంలోనే ఉండాలి; అందుకే కారు గేటు వెనుక నిలుస్తుంది, ఈశాన్యంలో మాత్రం ఎప్పుడూ కాదు. బానెట్ ఉత్తరం లేదా తూర్పు వైపు ఉండేలా నిలపండి.",
  "Two-wheelers go in the north-west first, the south-east next, and never in the north-east.": "బైకులు, స్కూటర్లకు ముందు వాయవ్యం, తర్వాత ఆగ్నేయం; ఈశాన్యంలో ఎప్పుడూ వద్దు.",

  /* ---------------------------------------------------------------- the main door */
  "Main door: {side} wall, pada {1} ({deity})": "సింహద్వారం: {side} వైపు గోడ, {1}వ పదం ({deity})",
  "The centre of the door is {1} from the {side} end of the wall, which is {2} long ({3}% of the way).":
    "ద్వారం మధ్య బిందువు గోడ {side} చివర నుంచి {1} దూరంలో ఉంది; గోడ పొడవు {2} (అందులో {3}% దగ్గర).",
  "The old text's result for this pada: {result}.": "ఈ పదానికి ప్రాచీన గ్రంథం చెప్పే ఫలితం: {result}.",
  "It lies in the exalted half, {half}.": "ఇది ఉచ్చ సగంలో ఉంది: {half}.",
  "It lies outside the exalted half, which is {half}.": "ఇది ఉచ్చ సగం బయట ఉంది; ఉచ్చ సగం అంటే {half}.",
  "The opening covers pada {1} {deity} ({2}%).": "ద్వారం వెడల్పు పడేది: {1}వ పదం {deity} ({2}%).",
  "The opening covers pada {1} {deity} ({2}%) and pada {3} {deityB} ({4}%).": "ద్వారం వెడల్పు పడేది: {1}వ పదం {deity} ({2}%), {3}వ పదం {deityB} ({4}%).",
  "The opening covers pada {1} {deity} ({2}%) and pada {3} {deityB} ({4}%) and pada {5} {deityC} ({6}%).":
    "ద్వారం వెడల్పు పడేది: {1}వ పదం {deity} ({2}%), {3}వ పదం {deityB} ({4}%), {5}వ పదం {deityC} ({6}%).",
  "Present-day 32-entrance lists count this pada as good too.": "32 ద్వార స్థానాల నేటి జాబితాలు కూడా ఈ పదాన్ని మంచిదిగానే లెక్కిస్తాయి.",
  "Guides differ here: present-day 32-entrance lists do not name this pada. On this wall they name {listOfPadas}.":
    "ఇక్కడ వ్యాసాలు విభేదిస్తాయి: 32 ద్వార స్థానాల నేటి జాబితాలలో ఈ పదం లేదు. ఈ గోడలో అవి చెప్పే పదాలు: {listOfPadas}.",
  "{deity} ({1})": "{deity} ({1})",
  "81-square reading: square {1} of 9 ({deity})": "81 గడుల లెక్క: 9 గడులలో {1}వది ({deity})",
  "81-square reading: square {1} of 9": "81 గడుల లెక్క: 9 గడులలో {1}వది",
  "With the wall cut in nine, as the 81-square plan does, the centre of the door falls in this square. The door is placed where the eight-part and the nine-part readings both give a good square.":
    "81 గడుల పద్ధతిలో గోడను తొమ్మిది భాగాలు చేస్తే, ద్వారం మధ్య బిందువు ఈ గడిలో పడుతుంది. ఎనిమిది భాగాల లెక్క, తొమ్మిది భాగాల లెక్క రెండూ మంచి గడి ఇచ్చే చోటే ద్వారం పెట్టింది.",
  "Main door {1} wide: the largest door of the house": "సింహద్వారం వెడల్పు {1}: ఇంట్లో అన్నిటికంటే పెద్ద ద్వారం",
  "Make it about {1} high: the old text gives the height as twice the width.": "దాని ఎత్తు సుమారు {1} ఉంచండి: ఎత్తు వెడల్పుకు రెండింతలని ప్రాచీన గ్రంథం చెబుతుంది.",
  "The other doors here are {listOfSizes} wide.": "ఇక్కడి మిగతా తలుపుల వెడల్పు: {listOfSizes}.",
  "The main door opens inwards, hinged on the right as you enter": "సింహద్వారం లోపలికి తెరుచుకుంటుంది; లోపలికి వచ్చేటప్పుడు కీళ్లు కుడి వైపు ఉంటాయి",
  "Drawn with the hinges on your right hand as you walk in, so that the door swings clockwise into the house.":
    "మీరు లోపలికి నడిచేటప్పుడు కీళ్లు మీ కుడి చేతి వైపు ఉండేలా గీసింది; అలా ద్వారం సవ్య దిశలో ఇంటి లోపలికి తెరుచుకుంటుంది.",

  "The staircase opens in line with the main door": "మెట్లు సింహద్వారానికి సూటిగా ఎదురుగా వస్తాయి",
  "Guides ask that the staircase should not face the main door. Put a screen or a half wall before the first step, so that the stairs are not the first thing seen on coming in.":
    "మెట్లు సింహద్వారానికి ఎదురుగా ఉండకూడదని వ్యాసాలు అడుగుతాయి. లోపలికి రాగానే మొదట మెట్లే కనిపించకుండా, మొదటి మెట్టు ముందు ఒక తెర గానీ సగం ఎత్తు గోడ గానీ పెట్టండి.",
  "The stove can be seen from the main door": "సింహద్వారం నుంచి స్టవ్ కనిపిస్తుంది",
  "Guides ask that the kitchen fire should not be seen from the main door. Hang a door or a screen on the kitchen opening.":
    "వంటగది మంట సింహద్వారం నుంచి కనిపించకూడదని వ్యాసాలు అడుగుతాయి. వంటగది దారికి ఒక తలుపు గానీ తెర గానీ పెట్టండి.",
  "The stove is in line with the main door: the kitchen has a door to hide it": "స్టవ్ సింహద్వారానికి సూటిగా ఉంది: అది కనిపించకుండా వంటగదికి తలుపు ఉంది",
  "No place for the kitchen doorway hides the stove from the main door on this plan, so the doorway is drawn with a door leaf. Keep it shut, or hang a curtain, when the main door is open.":
    "ఈ ప్లాన్‌లో వంటగది దారిని ఎక్కడ పెట్టినా స్టవ్ సింహద్వారం నుంచి కనిపిస్తుంది, అందుకే ఆ దారికి తలుపు గీసింది. సింహద్వారం తెరిచి ఉన్నప్పుడు ఆ తలుపు మూసి ఉంచండి, లేదా తెర వేయండి.",
  "Neither the stove nor the staircase faces the main door": "సింహద్వారానికి ఎదురుగా స్టవ్ గానీ మెట్లు గానీ లేవు",
  "Standing at the main door you do not look at the stove or straight up the staircase.": "సింహద్వారం దగ్గర నిలబడి చూస్తే స్టవ్ గానీ, సూటిగా పైకి వెళ్లే మెట్లు గానీ కనిపించవు.",

  /* ---------------------------------------------------------------- the gates */
  "Gate {1} wide: pada {2} ({deity}) of the {side} side of the plot": "గేటు వెడల్పు {1}: స్థలం {side} వైపున {2}వ పదం ({deity})",
  "The centre of the gate is {1} from the {side} end of the {2} road side, in the exalted half: {half}.":
    "గేటు మధ్య బిందువు {2} పొడవున్న రోడ్డు వైపున, {side} చివర నుంచి {1} దూరంలో ఉంది. అది ఉచ్చ సగంలోనే పడుతుంది: {half}.",
  "The centre of the gate is {1} from the {side} end of the {2} road side, outside the exalted half, which is {half}.":
    "గేటు మధ్య బిందువు {2} పొడవున్న రోడ్డు వైపున, {side} చివర నుంచి {1} దూరంలో ఉంది. అది ఉచ్చ సగం బయట పడుతుంది; ఉచ్చ సగం అంటే {half}.",
  "Gates open inwards: use a sliding gate, or keep 5 ft clear behind a pair of swing leaves.":
    "గేట్లు లోపలికి తెరుచుకోవాలి: పక్కకు జరిగే (స్లైడింగ్) గేటు వాడండి, లేదా రెండు రెక్కల గేటు వెనుక 5 అడుగులు ఖాళీ ఉంచండి.",
  "Hang the gate to open inwards.": "గేటు లోపలికి తెరుచుకునేలా పెట్టండి.",
  "This is the walking gate and the main gate of the house; the car has a gate of its own in front of its bay.": "ఇది మనుషులు నడిచే గేటు, ఇంటికి ఇదే ప్రధాన గేటు; కారుకు దాని చోటు ముందు వేరే గేటు ఉంది.",
  "If you add a second gate, keep it smaller than this one and in the same half.": "రెండో గేటు పెడితే, అది దీని కంటే చిన్నదిగా, ఇదే సగంలో ఉండాలి.",

  "Car gate {1} wide: pada {2} ({deity}), in the exalted half of the {side} side": "కారు గేటు వెడల్పు {1}: {2}వ పదం ({deity}), {side} వైపు ఉచ్చ సగంలో",
  "Car gate {1} wide: pada {2} ({deity}), outside the exalted half of the {side} side": "కారు గేటు వెడల్పు {1}: {2}వ పదం ({deity}), {side} వైపు ఉచ్చ సగం బయట",
  "The car drives straight into its bay, so its gate stands in front of the bay: its centre is {1} from the {side} end of the {2} road side, in the exalted half: {half}.":
    "కారు సూటిగా దాని చోటులోకి వెళ్తుంది, కాబట్టి దాని గేటు ఆ చోటు ముందే ఉంటుంది: గేటు మధ్య బిందువు {2} పొడవున్న రోడ్డు వైపున, {side} చివర నుంచి {1} దూరంలో ఉంది. అది ఉచ్చ సగంలోనే పడుతుంది: {half}.",
  "The walking gate in line with the main door is the main gate. Keep the car gate no taller than it.":
    "సింహద్వారానికి సూటిగా ఉన్న, మనుషులు నడిచే గేటే ప్రధాన గేటు. కారు గేటు దాని కంటే ఎత్తుగా ఉండకూడదు.",
  "The car drives straight into its bay, so its gate has to stand in front of the bay: its centre is {1} from the {side} end of the {2} road side, outside the exalted half, which is {half}.":
    "కారు సూటిగా దాని చోటులోకి వెళ్తుంది, కాబట్టి దాని గేటు ఆ చోటు ముందు ఉండక తప్పదు: గేటు మధ్య బిందువు {2} పొడవున్న రోడ్డు వైపున, {side} చివర నుంచి {1} దూరంలో ఉంది. అది ఉచ్చ సగం బయట పడుతుంది; ఉచ్చ సగం అంటే {half}.",
  "The gate rule keeps every gate in the exalted half and wants a second gate smaller than the main one; this one is in the other half and wider than the walking gate.":
    "గేటు నియమం ప్రకారం ప్రతి గేటూ ఉచ్చ సగంలోనే ఉండాలి, రెండో గేటు ప్రధాన గేటు కంటే చిన్నదిగా ఉండాలి; ఇది అవతలి సగంలో ఉంది, పైగా నడిచే గేటు కంటే వెడల్పైనది.",
  "No guide that was read allows that, so it is shown here as a cost of keeping the car inside the house.":
    "చదివిన వ్యాసాలలో ఏదీ దీన్ని ఒప్పుకోదు, అందుకే కారును ఇంటి లోపల ఉంచడం వల్ల వచ్చే నష్టంగా దీన్ని ఇక్కడ చూపిస్తుంది.",
  "By the old text's own table this stretch of the side is pada {1} ({deity}), which it counts as a good position for an entrance.":
    "ప్రాచీన గ్రంథం సొంత పట్టిక ప్రకారం ఈ చోటు {1}వ పదం ({deity}); ప్రవేశానికి ఇది మంచి స్థానమని ఆ గ్రంథం లెక్కిస్తుంది.",
  "By the old text's table this stretch of the side is pada {1} ({deity}), which it does not count as a good position either.":
    "ప్రాచీన గ్రంథం పట్టిక ప్రకారం ఈ చోటు {1}వ పదం ({deity}); దీన్ని ఆ గ్రంథం కూడా మంచి స్థానంగా లెక్కించదు.",
  "A bay {1} wide would bring the centre of the car gate into a pada the old text counts as good.":
    "కారు చోటు వెడల్పు {1} ఉంటే, కారు గేటు మధ్య బిందువు ప్రాచీన గ్రంథం మంచిదని చెప్పే పదంలోకి వస్తుంది.",
  "What reduces it: the walking gate, in the good part and in line with the main door, is the main gate and the one used every day and for every ceremony. Keep the car gate shut except when the car moves, and no taller than the walking gate.":
    "ఈ నష్టాన్ని తగ్గించేది: మంచి భాగంలో, సింహద్వారానికి సూటిగా ఉన్న నడిచే గేటే ప్రధాన గేటు; రోజూ, ప్రతి శుభకార్యానికీ దాన్నే వాడాలి. కారు బయటికి, లోపలికి వెళ్లేటప్పుడు తప్ప కారు గేటు మూసి ఉంచండి; అది నడిచే గేటు కంటే ఎత్తుగా ఉండకూడదు.",

  "The gate is in line with the main door": "గేటు సింహద్వారానికి సూటిగా ఉంది",
  "The gate is {1} {side} of the door line": "గేటు ద్వారం గీతకు {1} దూరంలో, {side} వైపు ఉంది",
  "The gate stands on the line of the door of the floor above.": "పై అంతస్తు ద్వారానికి సూటిగా గేటు ఉంది.",
  "You walk straight from the gate to the door.": "గేటు నుంచి ద్వారానికి నేరుగా నడిచి వెళ్తారు.",
  "The door is placed by the walls of the house and the gate by the sides of the plot, so on this plot the two good positions do not line up exactly. The walk from gate to door runs at a slant.":
    "ద్వారం చోటును ఇంటి గోడను బట్టి, గేటు చోటును స్థలం పక్కను బట్టి నిర్ణయిస్తారు; అందుకే ఈ స్థలంలో ఆ రెండు మంచి చోట్లూ సరిగ్గా ఒకే గీత మీదికి రాలేదు. గేటు నుంచి ద్వారానికి దారి కొంచెం ఏటవాలుగా వెళ్తుంది.",

  /* ---------------------------------------------------------------- the entrance of an upper home */
  "The home is entered from the stair lobby, through a door in its {side} wall": "ఈ ఇంట్లోకి మెట్ల లాబీ నుంచి, {side} వైపు గోడలో ఉన్న ద్వారం గుండా వస్తారు",
  "No rule was found for where the entrance of an upper-floor home should be: the door rules that were read are about the main door of the house on the ground. Guides that mention flats prefer an entrance in a north or east wall. The staircase stands in the south-west, where it belongs, so its lobby is on the west side of the floor and the home is entered through its west wall.":
    "పై అంతస్తు ఇంటి ద్వారం ఎక్కడ ఉండాలో చెప్పే నియమం దొరకలేదు: చదివిన ద్వారం నియమాలన్నీ నేల మీది ఇంటి సింహద్వారం గురించినవే. ఫ్లాట్ల గురించి చెప్పే వ్యాసాలు ఉత్తరం లేదా తూర్పు గోడలో ద్వారం మేలంటాయి. మెట్లు ఉండాల్సిన నైరుతిలోనే ఉన్నాయి కాబట్టి వాటి లాబీ ఆ అంతస్తులో పడమర వైపు వస్తుంది, ఇంట్లోకి పడమర గోడ గుండా వస్తారు.",
  "The stove is seen from this door: hang a door or a screen at the kitchen.": "ఈ ద్వారం నుంచి స్టవ్ కనిపిస్తుంది: వంటగదికి తలుపు గానీ తెర గానీ పెట్టండి.",
  "The stove is seen from this door only while the kitchen door stands open.": "వంటగది తలుపు తెరిచి ఉన్నప్పుడు మాత్రమే ఈ ద్వారం నుంచి స్టవ్ కనిపిస్తుంది.",
  "The stove is not seen from this door.": "ఈ ద్వారం నుంచి స్టవ్ కనిపించదు.",

  "The entrances of the {listOfFloors} floors stand above the doors below them": "{listOfFloors} అంతస్తుల ద్వారాలు సరిగ్గా కింది ద్వారాల పైన వస్తాయి",
  "The entrance of the {nth} floor stands above the door below it": "{nth} అంతస్తు ద్వారం సరిగ్గా కింది ద్వారం పైన వస్తుంది",
  "These homes are entered at the same place on the wall as the home below, so one entrance door stands directly over another.":
    "ఈ ఇళ్ల ద్వారాలు గోడలో కింది ఇంటి ద్వారం ఉన్న చోటే ఉన్నాయి, కాబట్టి ఒక ద్వారం సరిగ్గా మరో ద్వారం పైన వస్తుంది.",
  "This home is entered at the same place on the wall as the home below, so one entrance door stands directly over another.":
    "ఈ ఇంటి ద్వారం గోడలో కింది ఇంటి ద్వారం ఉన్న చోటే ఉంది, కాబట్టి ఒక ద్వారం సరిగ్గా మరో ద్వారం పైన వస్తుంది.",
  "Two old texts count a door above a door as a fault. The present-day guides that were read do not mention it. The old rule is kept only if the upper door is moved along the wall until no part of it stands over the door below: the door is {1} wide, so it has to move at least that far. This plan maker does not draw that.":
    "ద్వారం పైన ద్వారం ఉండటాన్ని రెండు ప్రాచీన గ్రంథాలు దోషంగా లెక్కిస్తాయి. చదివిన నేటి వ్యాసాలు దీని గురించి చెప్పవు. పై ద్వారంలో ఏ భాగమూ కింది ద్వారం పైన లేకుండా, దాన్ని గోడ వెంట జరిపితేనే ఆ ప్రాచీన నియమం నెరవేరుతుంది: ద్వారం వెడల్పు {1}, కాబట్టి కనీసం అంత దూరం జరగాలి. ఈ ప్లాన్ మేకర్ అలా గీయదు.",
  "No entrance stands above another": "ఏ ఇంటి ద్వారమూ మరో ఇంటి ద్వారం పైన లేదు",
  "No entrance door of an upper home stands over the entrance door of a floor below it.": "పై అంతస్తు ఇంటి ద్వారం ఏదీ కింది అంతస్తు ఇంటి ద్వారం పైన రాలేదు.",
  "A door above a door is not auspicious (Brihat Samhita 53.80). The Matsya Purana (255.16) is harsher and calls it the mouth of Death. Both verses stand in the passage on the doors of a house, beside the rules for the main door. The texts do not say whether inside doors are meant as well, so only the entrances are checked here.":
    "ద్వారం పైన ద్వారం శుభం కాదు (బృహత్ సంహిత 53.80). మత్స్య పురాణం (255.16) ఇంకా కఠినంగా, దాన్ని మృత్యువు నోరు అంటుంది. ఈ రెండు శ్లోకాలూ ఇంటి ద్వారాల గురించి చెప్పే భాగంలో, సింహద్వారం నియమాల పక్కనే ఉన్నాయి. లోపలి తలుపులకు కూడా ఇది వర్తిస్తుందో లేదో ఆ గ్రంథాలు చెప్పలేదు, అందుకే ఇక్కడ ఇళ్లలోకి వచ్చే ద్వారాలను మాత్రమే పరీక్షించింది.",

  /* ---------------------------------------------------------------- rooms */
  "{room}: {zone} ({fit})": "{room}: {zone} ({fit})",
  "{1} × {2} inside, {3} sq ft.": "లోపలి కొలత {1} × {2}, {3} చదరపు అడుగులు.",
  "{1} × {2} inside.": "లోపలి కొలత {1} × {2}.",
  "Pooja shelf: north-east corner of the hall": "పూజ అర: హాలు ఈశాన్య మూలలో",
  "The hall is too small for a walled pooja room, so the pooja is a shelf on the east wall at the north-east corner. You face east before it. Keep it clear of the door swing.":
    "గోడలతో వేరే పూజ గది కట్టడానికి హాలు చాలదు, అందుకే పూజకు ఈశాన్య మూలలో, తూర్పు గోడకు ఒక అర ఉంది. దాని ముందు మీ ముఖం తూర్పు వైపు ఉంటుంది. తలుపు తెరుచుకునేటప్పుడు అది అడ్డు రాకుండా చూడండి.",
  "A toilet shares a wall: {listOfPairs}": "ఒకే గోడను పంచుకుంటున్న టాయిలెట్: {listOfPairs}",
  "No toilet shares a wall with the kitchen or the pooja": "ఏ టాయిలెట్‌కూ వంటగదితో గానీ పూజతో గానీ ఒకే గోడ లేదు",
  "A toilet should not share a wall with the kitchen or the pooja room.": "టాయిలెట్‌కు వంటగదితో గానీ పూజ గదితో గానీ ఒకే గోడ ఉండకూడదు.",
  "A toilet is over or under a kitchen or pooja: {listOfPairs}": "వంటగది లేదా పూజకు పైన గానీ కింద గానీ టాయిలెట్ ఉంది: {listOfPairs}",
  "{room} ({floor}) is above the {other} ({floorB})": "{floor} {room}, {floorB} {other} పైన ఉంది",
  "{room} ({floor}) is below the {other} ({floorB})": "{floor} {room}, {floorB} {other} కింద ఉంది",
  "No toilet is above or below a kitchen or a pooja": "వంటగదికి గానీ పూజకు గానీ పైనా కిందా ఏ టాయిలెట్టూ లేదు",
  "Checked between the two floors of the duplex.": "డూప్లెక్స్ రెండు అంతస్తుల మధ్య సరిచూసింది.",
  "The floors do not all have the same plan, so each floor is checked against the floor above it.": "అంతస్తులన్నిటికీ ఒకే ప్లాన్ లేదు, అందుకే ప్రతి అంతస్తునూ దాని పై అంతస్తుతో సరిచూసింది.",
  "Every floor repeats the same plan, so toilets stand over toilets and kitchens over kitchens.": "ప్రతి అంతస్తులోనూ అదే ప్లాన్, కాబట్టి టాయిలెట్ల పైన టాయిలెట్లు, వంటగదుల పైన వంటగదులు వస్తాయి.",
  "The pooja is on the lower floor of the home": "పూజ ఇంటి కింది అంతస్తులో ఉంది",
  "In a home on two floors the pooja stays on the entrance floor, and the owner's bedroom goes on the upper floor in the south-west.":
    "రెండు అంతస్తుల ఇంట్లో పూజ ప్రవేశం ఉన్న అంతస్తులోనే ఉంటుంది, యజమాని పడక గది పై అంతస్తు నైరుతిలో ఉంటుంది.",

  /* ---------------------------------------------------------------- the centre */
  "Heavy furniture stands on the central ninth: {listOfThings}": "ఇంటి మధ్య భాగం మీద బరువైన వస్తువులు ఉన్నాయి: {listOfThings}",
  "The middle of the house is kept unloaded. This room is too tight to keep the piece clear of it: when you furnish, move it towards the south or west wall.":
    "ఇంటి మధ్యలో బరువు ఉంచరు. ఈ గది ఇరుకు కాబట్టి ఆ వస్తువు మధ్య భాగంలోకి వచ్చింది: సామాను పెట్టేటప్పుడు దాన్ని దక్షిణం లేదా పడమర గోడ వైపు జరపండి.",
  "No heavy furniture stands on the central ninth": "ఇంటి మధ్య భాగం మీద బరువైన ఫర్నిచర్ లేదు",
  "Beds, wardrobes and sofas are kept off the middle of the house; at most a corner of one touches it. Light furniture there is fine.":
    "మంచాలు, బీరువాలు, సోఫాలు ఇంటి మధ్యలోకి రాకుండా ఉంచింది; మహా అయితే ఒకదాని మూల మాత్రం తగులుతుంది. తేలికైన ఫర్నిచర్ అక్కడ ఉన్నా పర్వాలేదు.",
  "The dining table reaches the central ninth": "భోజనాల బల్ల ఇంటి మధ్య భాగంలోకి వచ్చింది",
  "Guides differ on a dining table in the middle of the house: one allows it and two avoid it. This hall has no other free place for it.":
    "ఇంటి మధ్యలో భోజనాల బల్ల గురించి వ్యాసాలు విభేదిస్తాయి: ఒకటి ఒప్పుకుంటుంది, రెండు వద్దంటాయి. ఈ హాలులో దానికి వేరే ఖాళీ చోటు లేదు.",
  "The central ninth is open floor": "ఇంటి మధ్య భాగం ఖాళీగా, తెరిచి ఉంది",
  "The middle of the house (the Brahmasthan) is hall: {1}% of it.": "ఇంటి మధ్య భాగంలో (బ్రహ్మస్థానం) {1}% హాలు.",
  "The middle of the house (the Brahmasthan) is lounge and passage: {1}% of it.": "ఇంటి మధ్య భాగంలో (బ్రహ్మస్థానం) {1}% లాంజ్, నడక దారి.",
  "No wall-enclosed room reaches it.": "గోడలున్న గది ఏదీ దానిలోకి రాలేదు.",
  "Open hall covers {1}% of the central ninth": "ఇంటి మధ్య భాగంలో {1}% ఖాళీ హాలు",
  "The middle of the house (the Brahmasthan) is best left as open floor. The rooms that reach into it are listed below.":
    "ఇంటి మధ్య భాగాన్ని (బ్రహ్మస్థానం) ఖాళీగా, తెరిచి ఉంచడమే మంచిది. దానిలోకి వచ్చే గదులు కింద ఉన్నాయి.",
  "{room} covers {1}% of the central ninth": "{room} ఇంటి మధ్య భాగంలో {1}% ఆక్రమించింది",
  "A toilet or a staircase must never stand on the centre.": "టాయిలెట్ గానీ మెట్లు గానీ ఇంటి మధ్యలో ఎప్పుడూ ఉండకూడదు.",
  "A kitchen, a store or a wash area should stay out of the centre. On this plot no layout kept it out.":
    "వంటగది, స్టోర్, కడిగే చోటు ఇంటి మధ్యలోకి రాకూడదు. ఈ స్థలంలో ఏ అమరికా దీన్ని బయట ఉంచలేకపోయింది.",
  "Only a corner of it touches the centre.": "దీని ఒక మూల మాత్రమే మధ్య భాగానికి తగులుతుంది.",
  "The middle of the house is best left as open floor of the home. Here a strip of the car bay reaches it: the walkway beside the car, not the car, which stands against the outer wall clear of the centre. A bay wide enough for a car cannot stay out of the middle third of a house this size.":
    "ఇంటి మధ్య భాగం ఇంట్లోని ఖాళీ నేలగా ఉంటేనే మంచిది. ఇక్కడ కారు చోటులోని ఒక పట్టీ దానిలోకి వచ్చింది: అది కారు పక్కన నడిచే దారి, కారు కాదు; కారు బయటి గోడ పక్కన, మధ్య భాగానికి తగలకుండా నిలుస్తుంది. ఇంత కొలత ఉన్న ఇంట్లో, కారు పట్టేంత వెడల్పున్న చోటు మధ్య మూడో వంతులోకి రాక తప్పదు.",
  "A lobby is open floor, which is what the centre should be. Only its walls stand there.": "లాబీ అంటే ఖాళీ నేల, మధ్య భాగం ఉండాల్సింది కూడా అలాగే. అక్కడ ఉండేవి దాని గోడలు మాత్రమే.",
  "A bedroom over part of the centre is a mild fault: keep heavy furniture on its south and west walls, away from the middle of the house.":
    "మధ్య భాగంలో కొంత పడక గది రావడం చిన్న దోషం: బరువైన ఫర్నిచర్‌ను ఆ గది దక్షిణం, పడమర గోడల వైపు, ఇంటి మధ్యకు దూరంగా పెట్టండి.",

  /* ---------------------------------------------------------------- stairs */
  "Inside staircase: climbs south, turns to the right": "లోపలి మెట్లు: దక్షిణం వైపు ఎక్కి, కుడి వైపు తిరుగుతాయి",
  "You start at the north end and climb towards the south on the east side; at the landing you turn right (clockwise seen from above) and come back up on the west side.":
    "ఉత్తరం చివర మొదలుపెట్టి, తూర్పు పక్కన దక్షిణం వైపు ఎక్కుతారు; మధ్య మలుపు దగ్గర కుడి వైపు (పై నుంచి చూస్తే సవ్య దిశలో) తిరిగి, పడమర పక్కన పైకి వస్తారు.",
  "Inside staircase: flights {1} m wide, treads {2} mm, landing {3}": "లోపలి మెట్లు: వరుస వెడల్పు {1} m, ట్రెడ్ {2} mm, మధ్య మలుపు {3}",
  "The Code asks for flights at least {1} m wide, treads of {2} mm or more, risers of {3} mm or less and no more than {4} risers in a flight.":
    "కోడ్ అడిగేది: మెట్ల వరుస వెడల్పు కనీసం {1} m, ట్రెడ్ {2} mm లేదా ఎక్కువ, రైజర్ {3} mm లేదా తక్కువ, ఒక వరుసలో {4} కంటే ఎక్కువ రైజర్లు వద్దు.",
  "This house is tight: the landing or the flight is a little under that, so have the engineer adjust the stair well.":
    "ఈ ఇల్లు ఇరుకు: మధ్య మలుపు గానీ మెట్ల వరుస గానీ దాని కంటే కొంచెం తక్కువ వచ్చింది, కాబట్టి మెట్ల చోటును ఇంజినీరుతో సరిచేయించండి.",
  "Here: {1} steps of {2} in ({3} mm) for a floor {4} high, in two flights of {5} and {6}.":
    "ఇక్కడ: {4} ఎత్తున్న అంతస్తుకు, ఒక్కోటి {2} అంగుళాల ({3} mm) ఎత్తుతో {1} మెట్లు, రెండు వరుసలలో {5}, {6} చొప్పున.",
  "{1} steps of {2} in ({3} mm) for a floor {4} high, in two flights of {5} and {6}.":
    "{4} ఎత్తున్న అంతస్తుకు, ఒక్కోటి {2} అంగుళాల ({3} mm) ఎత్తుతో {1} మెట్లు, రెండు వరుసలలో {5}, {6} చొప్పున.",
  "Outside staircase: {zone} corner of the house front": "బయటి మెట్లు: ఇంటి ముందు భాగంలో {zone} మూల",
  "For {facing} house the outside staircase goes at the {corner}; it is never put in the north-east.": "{facing} ఇంటికి బయటి మెట్లు పెట్టే చోటు {corner}; ఈశాన్యంలో ఎప్పుడూ పెట్టరు.",
  "On the plot it stands in the {zone}.": "స్థలంలో అవి {zone} భాగంలో ఉన్నాయి.",
  "The first flight starts beside the main door and climbs towards the {side}; at the half landing you turn right (clockwise seen from above).":
    "మొదటి వరుస సింహద్వారం పక్కన మొదలై {side} వైపు ఎక్కుతుంది; మధ్య మలుపు దగ్గర కుడి వైపు (పై నుంచి చూస్తే సవ్య దిశలో) తిరుగుతారు.",
  "Its far end stands {1} out past the {side} end of the front wall, in the corner of the plot: that keeps the good part of the front wall free for the main door.":
    "దాని అవతలి చివర ముందు గోడ {side} చివర దాటి {1} బయటికి, స్థలం మూలలోకి వెళ్తుంది: అలా ముందు గోడలోని మంచి భాగం సింహద్వారానికి ఖాళీగా ఉంటుంది.",
  "The open space on the {side} side is closed at the front by it, so the way to the back of the house is along the {other} side.":
    "దాని వల్ల {side} వైపు ఖాళీ జాగా ముందు భాగంలో మూసుకుపోతుంది, కాబట్టి ఇంటి వెనక్కి {other} వైపు నుంచి వెళ్లాలి.",
  "Outside staircase: flights {1} m wide, treads {2} mm": "బయటి మెట్లు: వరుస వెడల్పు {1} m, ట్రెడ్ {2} mm",
  "The Code asks for flights at least {1} m wide, treads of {2} mm or more and risers of {3} mm or less.": "కోడ్ అడిగేది: మెట్ల వరుస వెడల్పు కనీసం {1} m, ట్రెడ్ {2} mm లేదా ఎక్కువ, రైజర్ {3} mm లేదా తక్కువ.",
  "The stair landing is a balcony on the {side} side": "మెట్ల ల్యాండింగ్ {side} వైపు బాల్కనీలా వస్తుంది",
  "Guides like balconies on the north and east and dispute them on the south and west. This one is the way in to the upper floor, so it stays; keep it no wider than it needs to be.":
    "బాల్కనీలు ఉత్తరం, తూర్పు వైపు ఉంటే వ్యాసాలు ఇష్టపడతాయి; దక్షిణం, పడమర వైపు ఉంటే విభేదిస్తాయి. ఇది పై అంతస్తులోకి వెళ్లే దారి కాబట్టి ఉండక తప్పదు; అవసరానికి మించి వెడల్పు పెట్టకండి.",

  "{1} steps of {2} in to each floor": "ఒక్కో అంతస్తుకు {1} మెట్లు, ఒక్కోటి {2} అంగుళాలు",
  "Each step is {1} in high and the floor is {2} from floor to floor (a room 10 ft high and the slab over it), which gives {3} steps: an odd count, which is what the old text asks for.":
    "ఒక్కో మెట్టు ఎత్తు {1} అంగుళాలు, ఒక అంతస్తు ఫ్లోర్ నుంచి పై అంతస్తు ఫ్లోర్ వరకు {2} (10 అడుగుల ఎత్తు గది, దాని పై స్లాబు). అలా {3} మెట్లు వస్తాయి: అది బేసి సంఖ్య, ప్రాచీన గ్రంథం అడిగేది అదే.",
  "It also leaves 2 when divided by 3, so the stricter present-day tradition accepts it as well.": "దాన్ని 3తో భాగిస్తే 2 మిగులుతుంది కూడా, కాబట్టి కఠినమైన నేటి సంప్రదాయం కూడా దాన్ని ఒప్పుకుంటుంది.",
  "One present-day tradition also wants the count to leave 2 when divided by 3; {1} leaves {2}, though several guides name this very count.":
    "మెట్ల సంఖ్యను 3తో భాగిస్తే 2 మిగలాలని కూడా నేటి ఒక సంప్రదాయం అడుగుతుంది; {1} మెట్లకు మిగిలేది {2}, అయినా పలు వ్యాసాలు ఈ సంఖ్యనే చెబుతాయి.",
  "One present-day tradition also wants the count to leave 2 when divided by 3; {1} leaves {2}.": "మెట్ల సంఖ్యను 3తో భాగిస్తే 2 మిగలాలని కూడా నేటి ఒక సంప్రదాయం అడుగుతుంది; {1} మెట్లకు మిగిలేది {2}.",
  "To satisfy that tradition too with 6 in steps, make the floor 11 ft 6 in high: 23 steps.": "6 అంగుళాల మెట్లతోనే ఆ సంప్రదాయాన్ని కూడా పాటించాలంటే అంతస్తు ఎత్తు 11 అడుగుల 6 అంగుళాలు పెట్టండి: 23 మెట్లు వస్తాయి.",
  "Count the steps of each floor on its own. A floor of exactly 10 ft would need 20 steps of 6 in, an even number that ends in zero, so it is not used.":
    "ప్రతి అంతస్తు మెట్లనూ విడిగా లెక్కపెట్టండి. సరిగ్గా 10 అడుగుల అంతస్తుకు 20 మెట్లు కావాలి, ఒక్కోటి 6 అంగుళాలు; అది సున్నాతో ముగిసే సరి సంఖ్య, అందుకే ఆ ఎత్తు వాడలేదు.",
  "Under the staircase: storage only": "మెట్ల కింద: సామాను మాత్రమే",
  "No staircase to the terrace is drawn": "డాబా మీదికి మెట్లు గీయలేదు",
  "This is a ground-floor house. If you want a staircase to the terrace, switch that option on: it goes outside, at the end of the front wall the tradition gives for this facing.":
    "ఇది కింది అంతస్తు మాత్రమే ఉన్న ఇల్లు. డాబా మీదికి మెట్లు కావాలంటే ఆ ఎంపికను ఆన్ చేయండి: అవి ఇంటి బయట, ఈ ముఖానికి సంప్రదాయం చెప్పే ముందు గోడ చివర వస్తాయి.",

  /* ---------------------------------------------------------------- upper floors and the roof */
  "Upper floor: open terrace in the {zone}": "పై అంతస్తు: {zone} భాగంలో ఖాళీ డాబా",
  "When only part of the upper floor is built, it is built over the south and west, and the north and east are left as open terrace.":
    "పై అంతస్తులో కొంత భాగమే కడితే దాన్ని దక్షిణం, పడమర వైపు కడతారు; ఉత్తరం, తూర్పు వైపు ఖాళీ డాబాగా వదులుతారు.",
  "The upper floor covers the whole house": "పై అంతస్తు ఇల్లంతటి పైనా ఉంది",
  "If you build only part of the upper floor later, build it over the south-west and leave the north and east open.": "తర్వాత ఎప్పుడైనా పై అంతస్తులో కొంత భాగమే కడితే, దాన్ని నైరుతి మీద కట్టి, ఉత్తరం, తూర్పు ఖాళీగా వదలండి.",
  "Stilt floor: no rule of its own was found": "స్టిల్ట్ అంతస్తు: దానికంటూ నియమం దొరకలేదు",
  "The texts and guides that were read say nothing about a stilt floor, so the parking rules are applied to it: vehicles in the north-west first, never in the north-east. The column positions drawn are only a guide for the structural engineer.":
    "చదివిన గ్రంథాలు, వ్యాసాలు స్టిల్ట్ అంతస్తు గురించి ఏమీ చెప్పవు, అందుకే పార్కింగ్ నియమాలను దానికి వాడాం: వాహనాలకు ముందు వాయవ్యం, ఈశాన్యంలో ఎప్పుడూ వద్దు. గీసిన పిల్లర్ల చోట్లు స్ట్రక్చరల్ ఇంజినీరుకు ఒక సూచన మాత్రమే.",
  "{1} floors: {listOfHomes}": "{1} అంతస్తులు: {listOfHomes}",
  "{floor} {1}BHK": "{floor} {1}BHK",
  "The floors are not one home repeated. The outer walls and the staircase keep their places on every floor, and so do the kitchen and the toilets that stand one over the other; every room is checked on its own floor above.":
    "అంతస్తులన్నిటిలోనూ ఒకే ఇల్లు లేదు. బయటి గోడలు, మెట్లు ప్రతి అంతస్తులోనూ ఒకే చోట ఉంటాయి; ఒకదాని పైన ఒకటి వచ్చే వంటగది, టాయిలెట్లు కూడా అంతే. పైన ఉన్న పరీక్షలలో ప్రతి గదినీ దాని సొంత అంతస్తులోనే చూసింది.",
  "The upper homes are entered from the stair lobby.": "పై ఇళ్లలోకి మెట్ల లాబీ నుంచి వస్తారు.",
  "The upper homes are entered from the stair landing.": "పై ఇళ్లలోకి మెట్ల ల్యాండింగ్ నుంచి వస్తారు.",
  "One entrance door stands over another: see the check on a door above a door, under Entrance.": "ఒక ఇంటి ద్వారం మరో ఇంటి ద్వారం పైన వస్తుంది: “ద్వారం, గేటు” కింద, ద్వారం పైన ద్వారం గురించిన పరీక్ష చూడండి.",
  "{1} floors with the same plan": "ఒకే ప్లాన్‌తో {1} అంతస్తులు",
  "Each floor is its own home with the same rooms in the same places, so every room keeps its zone on every floor.": "ప్రతి అంతస్తూ ఒక విడి ఇల్లే; అవే గదులు, అవే చోట్ల. కాబట్టి ప్రతి గదీ ప్రతి అంతస్తులోనూ తన భాగంలోనే ఉంటుంది.",
  "Overhead tank: {zone} of the roof ({fit})": "ఓవర్‌హెడ్ ట్యాంక్: డాబా మీద {zone} భాగం ({fit})",
  "{1} litres, on the roof of the stair-head room.": "{1} లీటర్లు, మెట్ల గది పైకప్పు మీద.",
  "{1} litres, on a raised platform.": "{1} లీటర్లు, ఎత్తు దిమ్మ మీద.",
  "Stair-head room: {zone} of the roof": "మెట్ల గది: డాబా మీద {zone} భాగం",
  "The room over the staircase is on the south or west side of the roof, where the tall parts belong. One book lists a stair cover in the exact south-west as a fault; most guides allow it.":
    "మెట్ల పైన ఉండే గది డాబా మీద దక్షిణం లేదా పడమర వైపు ఉంది; ఎత్తైనవి ఉండాల్సింది అక్కడే. మెట్ల మీది కప్పు సరిగ్గా నైరుతిలో ఉండటాన్ని ఒక పుస్తకం దోషంగా చెబుతుంది; ఎక్కువ వ్యాసాలు ఒప్పుకుంటాయి.",
  "The room over the staircase follows the staircase, which is on this side for a house facing this way. Keep it lower than the tank platform in the south-west, so that the south-west stays the highest point.":
    "మెట్ల పైన ఉండే గది మెట్లు ఉన్న చోటే వస్తుంది; ఈ ముఖం ఇంటికి మెట్లు ఈ వైపే ఉంటాయి. నైరుతి అన్నిటికంటే ఎత్తుగా ఉండేలా, ఈ గదిని నైరుతిలోని ట్యాంక్ దిమ్మ కంటే తక్కువ ఎత్తులో కట్టండి.",
  "Terrace: fall to the north-east, parapet higher on the south and west": "డాబా: వాలు ఈశాన్యం వైపు, పిట్టగోడ దక్షిణం, పడమర వైపు ఎత్తుగా",
  "Slope the roof so that rain water runs towards the north-east, and take the down pipes there. Build the parapet a little higher on the south and west sides than on the north and east.":
    "వాన నీరు ఈశాన్యం వైపు పారేలా డాబాకు వాలు ఇవ్వండి, కిందికి దిగే పైపులు అక్కడే పెట్టండి. పిట్టగోడను ఉత్తరం, తూర్పు వైపు కంటే దక్షిణం, పడమర వైపు కొంచెం ఎత్తుగా కట్టండి.",

  /* ---------------------------------------------------------------- water */
  "{1} × {2} outside, about {3} litres at 5 ft deep.": "బయటి కొలత {1} × {2}, 5 అడుగుల లోతులో సుమారు {3} లీటర్లు.",
  "{1} homes of {2} people each use about {3} litres in {4} days, counted at {5} litres a person a day.":
    "ఒక్కో ఇంట్లో {2} మంది చొప్పున {1} ఇళ్లు {4} రోజులలో సుమారు {3} లీటర్లు వాడతాయి (ఒక మనిషికి రోజుకు {5} లీటర్ల లెక్కన).",
  "{1} home of {2} people uses about {3} litres in {4} days, counted at {5} litres a person a day.":
    "{2} మంది ఉండే {1} ఇల్లు {4} రోజులలో సుమారు {3} లీటర్లు వాడుతుంది (ఒక మనిషికి రోజుకు {5} లీటర్ల లెక్కన).",
  "This sump holds less, about {1} days of water, so it has to fill up more often or be dug deeper.":
    "ఈ సంపులో అంత పట్టదు, సుమారు {1} రోజుల నీరే పడుతుంది; కాబట్టి దీన్ని ఇంకా తరచుగా నింపాలి, లేదా ఇంకా లోతుగా తవ్వాలి.",
  "The Indian standard (IS 1172) gives 150 to 200 litres for a large town with flush toilets, and lets it come down to 135 for lower-income housing; with the full figure you need a bigger sump.":
    "భారతీయ ప్రమాణం (IS 1172) ఫ్లష్ టాయిలెట్లు ఉన్న పెద్ద పట్టణానికి 150 నుంచి 200 లీటర్లు చెబుతుంది, తక్కువ ఆదాయం ఉన్నవారి ఇళ్లకు 135 వరకు తగ్గించవచ్చని అంటుంది; పూర్తి లెక్క వేస్తే ఇంకా పెద్ద సంపు కావాలి.",
  "It stands {1} clear of the walls.": "గోడలకు {1} దూరంలో ఉంది.",
  "It stands {1} clear of the walls, which is tight: guides ask for the sump to stand clear of the compound wall and of the house.":
    "గోడలకు {1} దూరంలో ఉంది, ఇది ఇరుకు: సంపు ప్రహరీ గోడకూ ఇంటికీ తగలకుండా దూరంగా ఉండాలని వ్యాసాలు అడుగుతాయి.",
  "It lies on the line from the north-east corner to the south-west corner. Many consultants keep water off that line (this advice could not be confirmed in an opened source); there was no room to move it off.":
    "ఇది ఈశాన్య మూల నుంచి నైరుతి మూలకు వెళ్లే గీత మీద ఉంది. చాలామంది వాస్తు సలహాదారులు ఆ గీత మీద నీరు లేకుండా చూస్తారు (తెరిచి చదివిన వ్యాసాలలో ఈ సలహాను నిర్ధారించుకోలేకపోయాం); దీన్ని పక్కకు జరపడానికి చోటు లేదు.",
  "It is kept off the corner point itself (one source asks for that) and off the line that joins the north-east and south-west corners (advice that could not be confirmed in an opened source).":
    "ఇది సరిగ్గా మూల బిందువు మీద పడకుండా (ఒక వ్యాసం అలా అడుగుతుంది), ఈశాన్య, నైరుతి మూలలను కలిపే గీత మీద కూడా పడకుండా పెట్టింది (ఈ రెండో సలహాను తెరిచి చదివిన వ్యాసాలలో నిర్ధారించుకోలేకపోయాం).",
  "No sump could be placed": "సంపుకు చోటు దొరకలేదు",
  "An underground sump belongs in the north-east, north or east and should stand clear of the walls. This plot has no open strip wide enough there.":
    "భూమి లోపలి సంపు ఈశాన్యం, ఉత్తరం లేదా తూర్పున, గోడలకు తగలకుండా ఉండాలి. ఈ స్థలంలో అక్కడ అంత వెడల్పు ఖాళీ లేదు.",
  "It lies on the line from the north-east corner to the south-west corner, which many consultants avoid (advice that could not be confirmed in an opened source).":
    "ఇది ఈశాన్య మూల నుంచి నైరుతి మూలకు వెళ్లే గీత మీద ఉంది; చాలామంది వాస్తు సలహాదారులు ఆ గీత వద్దంటారు (తెరిచి చదివిన వ్యాసాలలో ఈ సలహాను నిర్ధారించుకోలేకపోయాం).",
  "It is kept off the line that joins the north-east and south-west corners.": "ఇది ఈశాన్య, నైరుతి మూలలను కలిపే గీత మీద పడకుండా పెట్టింది.",
  "No place for a borewell": "బోరుకు చోటు లేదు",
  "A borewell belongs in the north-east, north or east of the plot. There is no free place there on this plot.": "బోరు స్థలంలో ఈశాన్యం, ఉత్తరం లేదా తూర్పున ఉండాలి. ఈ స్థలంలో అక్కడ ఖాళీ చోటు లేదు.",
  "{1} × {2} outside, long side east–west, {3} clear of the walls.": "బయటి కొలత {1} × {2}, పొడవు వైపు తూర్పు–పడమరగా, గోడలకు {3} దూరంలో.",
  "{1} × {2} outside, long side north–south (east–west is preferred), {3} clear of the walls.":
    "బయటి కొలత {1} × {2}, పొడవు వైపు ఉత్తరం–దక్షిణంగా (తూర్పు–పడమరగా ఉంటే మేలు), గోడలకు {3} దూరంలో.",
  "Septic tank is {1} from the sump": "సంపు నుంచి సెప్టిక్ ట్యాంక్ దూరం {1}",
  "Guides ask for 10 to 15 ft between the septic tank and any water stored in the ground.": "సెప్టిక్ ట్యాంక్‌కూ, భూమిలో నిల్వ ఉండే నీటికీ మధ్య 10 నుంచి 15 అడుగుల దూరం ఉండాలని వ్యాసాలు అడుగుతాయి.",
  "Here they stand closer than that: line the tank well and keep the sump raised and sealed, or connect the house to the street sewer.":
    "ఇక్కడ వాటి మధ్య అంత దూరం లేదు: ట్యాంక్‌కు నీరు లీకు కాకుండా లోపల గట్టి పూత వేయించి, సంపు అంచును నేల కంటే ఎత్తుగా, మూత గట్టిగా ఉంచండి; లేదా ఇంటిని వీధి మురుగు లైనుకు కలపండి.",
  "No position on this plot keeps the rules for a septic tank: north-west or north, long side east–west, clear of the walls and the staircase, away from the water. Connect the house to the street sewer, or take a consultant's advice before placing a tank.":
    "సెప్టిక్ ట్యాంక్ నియమాలు కుదిరే చోటు ఈ స్థలంలో లేదు: వాయవ్యం లేదా ఉత్తరం, పొడవు వైపు తూర్పు–పడమరగా, గోడలకూ మెట్లకూ తగలకుండా, నీటికి దూరంగా. ఇంటిని వీధి మురుగు లైనుకు కలపండి, లేదా ట్యాంక్ పెట్టే ముందు సలహాదారును అడగండి.",
  "Drains and slopes": "డ్రెయిన్లు, వాలు",
  "Slope the floors and the open ground towards the north and east, and let rain water leave the plot at the north-east. Take the pipes from toilets out on the west or north-west side.":
    "ఫ్లోర్లకూ ఖాళీ నేలకూ ఉత్తరం, తూర్పు వైపు వాలు ఇవ్వండి; వాన నీరు ఈశాన్యం దగ్గర స్థలం బయటికి వెళ్లాలి. టాయిలెట్ల పైపులను పడమర లేదా వాయవ్యం వైపు నుంచి బయటికి తీయండి.",

  /* ---------------------------------------------------------------- inside the rooms */
  "{room}: head to the {side}": "{room}: తల {side} వైపు",
  "Head to the south is the first choice.": "తల దక్షిణం వైపు ఉండటం మొదటి ఎంపిక.",
  "Head to the east is the second choice.": "తల తూర్పు వైపు ఉండటం రెండో ఎంపిక.",
  "Head to the west is disputed: some guides allow it, some do not. The room is too short the other way for a bed on the south or east wall.":
    "తల పడమర వైపు ఉండటం గురించి వ్యాసాలు విభేదిస్తాయి: కొన్ని ఒప్పుకుంటాయి, కొన్ని ఒప్పుకోవు. మంచాన్ని దక్షిణం లేదా తూర్పు గోడకు పెట్టడానికి ఈ గది ఆ వైపు పొడవు చాలదు.",
  "Never sleep with the head to the north.": "తల ఉత్తరం వైపు పెట్టి ఎప్పుడూ పడుకోవద్దు.",
  "{room}: no place found for a bed": "{room}: మంచానికి చోటు దొరకలేదు",
  "The doors leave no wall free for a bed with its head to the south, east or west.": "తల దక్షిణం, తూర్పు లేదా పడమర వైపు ఉండేలా మంచం పెట్టడానికి తలుపుల వల్ల ఏ గోడా ఖాళీగా లేదు.",
  "Stove: {zone} of the kitchen, cook faces {side}": "స్టవ్: వంటగదిలో {zone} భాగం, వంట చేసేవారి ముఖం {side} వైపు",
  "The stove goes in the south-east of the kitchen, on the east wall, so that the cook faces east.": "స్టవ్ వంటగది ఆగ్నేయంలో, తూర్పు గోడ దగ్గర ఉంటుంది; అప్పుడు వంట చేసేవారు తూర్పు వైపు చూస్తారు.",
  "Sink: {zone} of the kitchen, {1} from the stove": "సింక్: వంటగదిలో {zone} భాగం, స్టవ్ నుంచి {1} దూరం",
  "Water goes in the north or north-east of the kitchen, kept apart from the fire. In a short kitchen the two share one counter: leave as much counter between them as the room allows.":
    "నీరు వంటగది ఉత్తరం లేదా ఈశాన్యంలో, మంటకు దూరంగా ఉండాలి. చిన్న వంటగదిలో రెండూ ఒకే గట్టు మీద ఉంటాయి: గదిలో వీలైనంత ఎక్కువ గట్టు వాటి మధ్య వదలండి.",
  "WC seats face {listOfSides}": "టాయిలెట్ సీట్ల ముఖం: {listOfSides}",
  "Set the seat so that you face north or south, never east or west.": "సీటు మీద కూర్చుంటే మీ ముఖం ఉత్తరం లేదా దక్షిణం వైపు ఉండాలి, తూర్పు లేదా పడమర వైపు ఎప్పుడూ వద్దు.",
  "Pooja: you face {side}": "పూజ: మీ ముఖం {side} వైపు",
  "The idols stand on the east (or north) side, so that you face east (or north) when you pray.": "విగ్రహాలు తూర్పు (లేదా ఉత్తరం) వైపు ఉంటాయి; అప్పుడు పూజ చేసేటప్పుడు మీ ముఖం తూర్పు (లేదా ఉత్తరం) వైపు ఉంటుంది.",
  "Seating: against the {side} wall, facing {other}": "సోఫా: {side} వైపు గోడ పక్కన, ముఖం {other} వైపు",
  "Heavy seating goes against the south or west wall of the hall, so that the family faces north or east.":
    "బరువైన సోఫాలు హాలు దక్షిణం లేదా పడమర గోడ పక్కన ఉంటాయి; అప్పుడు ఇంట్లోవారు ఉత్తరం లేదా తూర్పు వైపు చూస్తూ కూర్చుంటారు.",
  "Study table: you face {side}": "చదువుకునే బల్ల: మీ ముఖం {side} వైపు",
  "Read and write facing east or north.": "తూర్పు లేదా ఉత్తరం వైపు చూస్తూ చదవండి, రాయండి.",
  "Doors are counted in even numbers; this floor has an odd count.": "ద్వారాల లెక్క సరి సంఖ్యలో ఉండాలి; ఈ అంతస్తులో బేసి సంఖ్య వచ్చింది.",
  "Leave one inner doorway as an open arch, or add a door to an open one.": "లోపలి ఒక దారిని తలుపు లేకుండా ఆర్చ్‌లా వదిలేయండి, లేదా తలుపు లేని ఒక దారికి తలుపు పెట్టండి.",
  "Leave one inner doorway as an open arch.": "లోపలి ఒక దారిని తలుపు లేకుండా ఆర్చ్‌లా వదిలేయండి.",
  "Add a door to an open doorway.": "తలుపు లేని ఒక దారికి తలుపు పెట్టండి.",
  "Leave one inner doorway as an open arch: that makes eight, an even count, though two guides avoid multiples of eight as well. One more door would make ten, which is avoided.":
    "లోపలి ఒక దారిని తలుపు లేకుండా ఆర్చ్‌లా వదిలేయండి: అప్పుడు ఎనిమిది అవుతాయి, అది సరి సంఖ్య; కానీ ఎనిమిదితో పూర్తిగా భాగించబడే సంఖ్యలను కూడా రెండు వ్యాసాలు వద్దంటాయి. ఇంకో తలుపు పెడితే పది అవుతాయి, అది వద్దనే లెక్క.",
  "Ten is an even count, but one that guides avoid. Put doors on two open doorways, which makes twelve.": "పది సరి సంఖ్యే, కానీ వ్యాసాలు దాన్ని వద్దంటాయి. తలుపు లేని రెండు దారులకు తలుపులు పెట్టండి, అప్పుడు పన్నెండు అవుతాయి.",
  "An even count, which is right; two guides also avoid multiples of eight. Open archways are not counted as doors.":
    "సరి సంఖ్య, ఇది సరైనదే; ఎనిమిదితో పూర్తిగా భాగించబడే సంఖ్యలను కూడా రెండు వ్యాసాలు వద్దంటాయి. తలుపు లేని ఆర్చ్‌లను ద్వారాలుగా లెక్కపెట్టరు.",
  "Doors are counted in even numbers, avoiding ten. Open archways (the kitchen, the hall) are not counted.": "ద్వారాల లెక్క సరి సంఖ్యలో ఉండాలి, పది వద్దు. తలుపు లేని ఆర్చ్‌లను (వంటగది, హాలు) లెక్కపెట్టరు.",
  "{1} windows: {2} on the north and east, {3} on the south and west": "{1} కిటికీలు: ఉత్తరం, తూర్పు వైపు {2}; దక్షిణం, పడమర వైపు {3}",
  "Windows are counted in even numbers, with more of them on the north and east than on the south and west. Small ventilators (toilets, stores) are not counted.":
    "కిటికీల లెక్క సరి సంఖ్యలో ఉండాలి; దక్షిణం, పడమర వైపు కంటే ఉత్తరం, తూర్పు వైపు ఎక్కువ ఉండాలి. చిన్న వెంటిలేటర్లను (టాయిలెట్లు, స్టోర్లు) లెక్కపెట్టరు.",

  /* ---------------------------------------------------------------- sizes and law */
  "Rooms under the Code's minimum: {1}": "కోడ్ చెప్పే కనీస కొలత కంటే చిన్న గదులు: {1}",
  "Every room meets the Code's minimum size": "ప్రతి గదీ కోడ్ చెప్పే కనీస కొలతకు సరిపోతుంది",
  "{room} {1} sq m, {2} m wide (needs {3} sq m, {4} m)": "{room} {1} చదరపు మీటర్లు, వెడల్పు {2} m (కావాల్సింది {3} చదరపు మీటర్లు, {4} m)",
  "The National Building Code asks for one habitable room of {1} sq m (the hall here), {2} sq m for the others, {3} sq m for a kitchen and {4} sq m for a bath with WC, and a ceiling of {5} m. Check the current Code and your local rules.":
    "నేషనల్ బిల్డింగ్ కోడ్ అడిగేది: నివసించే ఒక గది {1} చదరపు మీటర్లు (ఇక్కడ హాలు), అలాంటి మిగతా గదులు {2} చదరపు మీటర్లు, వంటగది {3} చదరపు మీటర్లు, స్నానం, టాయిలెట్ కలిసిన గది {4} చదరపు మీటర్లు, పైకప్పు ఎత్తు {5} m. ఇప్పుడు అమలులో ఉన్న కోడ్‌ను, మీ స్థానిక నియమాలను సరిచూసుకోండి.",
  "Open spaces: north {1}, east {2}, south {3}, west {4}": "ఖాళీ జాగాలు: ఉత్తరం {1}, తూర్పు {2}, దక్షిణం {3}, పడమర {4}",
  "The open spaces you typed in are used, with any spare ground added on the north and east. Check them against your local building rules.":
    "మీరు టైప్ చేసిన ఖాళీ జాగాలనే వాడింది; ఇంకా మిగిలిన నేల ఉంటే ఉత్తరం, తూర్పు వైపు కలిపింది. వాటిని మీ స్థానిక కట్టడ నియమాలతో సరిచూసుకోండి.",
  "The smallest open spaces used here follow the pattern of one state's 2012 rules and are only an example: your local authority fixes the real ones, and they change. Type your own figures into the plan maker.":
    "ఇక్కడ వాడిన కనీస ఖాళీ జాగాలు ఒక రాష్ట్రం 2012 నియమాల తీరులో ఉన్నాయి, అవి ఒక ఉదాహరణ మాత్రమే: అసలు కొలతలను మీ స్థానిక అధికారులు నిర్ణయిస్తారు, అవి మారుతూ ఉంటాయి. మీ సొంత అంకెలను ప్లాన్ మేకర్‌లో టైప్ చేయండి.",
  "House {1} × {2}: {3} sq ft on each floor": "ఇల్లు {1} × {2}: ఒక్కో అంతస్తులో {3} చదరపు అడుగులు",
  "It covers {1}% of the plot.": "ఇల్లు స్థలంలో {1}% ఆక్రమిస్తుంది.",
  "Built-up area over {1} floors: {2} sq ft.": "{1} అంతస్తులలో మొత్తం కట్టడం వైశాల్యం: {2} చదరపు అడుగులు.",
  "Built-up area over {1} floor: {2} sq ft.": "{1} అంతస్తులో కట్టడం వైశాల్యం: {2} చదరపు అడుగులు.",
  "Sizes are measured to the outside of 9 in outer walls; inner walls are 4.5 in.": "కొలతలు 9 అంగుళాల బయటి గోడల బయటి అంచు వరకు తీసుకున్నవి; లోపలి గోడలు 4.5 అంగుళాలు.",
  "Ayam of the outer size: {yoni} (a good yoni)": "బయటి కొలతకు ఆయం: {yoni} (మంచి యోని)",
  "Ayam of the outer size: {yoni} (a yoni to avoid)": "బయటి కొలతకు ఆయం: {yoni} (వద్దనే యోని)",
  "By the Telugu sum on the area in square gajas ({1} × 9 ÷ 8), the remainder {2} names {yoni}: {meaning}.":
    "చదరపు గజాలలో ఉన్న వైశాల్యం మీద తెలుగువారి లెక్క ({1} × 9 ÷ 8) ప్రకారం శేషం {2}, అంటే {yoni}: {meaning}.",
  "Schools differ on which measurements go into this sum, and a pandit also matches it to the owner's star. A few inches on the length or breadth change the result.":
    "ఈ లెక్కకు ఏ కొలతలు తీసుకోవాలో సంప్రదాయాలు విభేదిస్తాయి; పండితులు దీన్ని యజమాని నక్షత్రంతో కూడా సరిచూస్తారు. పొడవులో గానీ వెడల్పులో గానీ కొన్ని అంగుళాలు మారితే ఫలితం మారుతుంది.",
  "The sum × 9 ÷ 8 is the first of nine sums in a verse of Vishvakarma, which measures in hastas. An odd remainder is good and an even one bad; the Narada Samhita says the same. The passage asks for this check only for a house of more than 11 and up to 32 hastas, about 16 ft 6 in to 48 ft, and not when an old house is repaired.":
    "× 9 ÷ 8 లెక్క ఒక విశ్వకర్మ శ్లోకంలోని తొమ్మిది లెక్కలలో మొదటిది; ఆ శ్లోకం హస్తాలలో కొలుస్తుంది. శేషం బేసి అయితే మంచిది, సరి అయితే చెడ్డది; నారద సంహిత కూడా అదే చెబుతుంది. ఆ భాగం ఈ పరీక్షను 11 హస్తాలు దాటి 32 హస్తాల వరకు, అంటే సుమారు 16 అడుగుల 6 అంగుళాల నుంచి 48 అడుగుల వరకు ఉన్న ఇంటికే అడుగుతుంది; పాత ఇంటిని మరమ్మతు చేసేటప్పుడు అడగదు.",

  /* ---------------------------------------------------------------- notes: what is different from what was asked for */
  "There is no room for an underground sump that stays clear of the walls: it needs an open strip {1} wide or more on the north or east side.":
    "గోడలకు తగలకుండా సంపు పెట్టడానికి చోటు లేదు: దానికి ఉత్తరం లేదా తూర్పు వైపు కనీసం {1} వెడల్పు ఖాళీ కావాలి.",
  "There is no free place for a borewell in the north-east, north or east of this plot.": "ఈ స్థలంలో ఈశాన్యం, ఉత్తరం, తూర్పున ఎక్కడా బోరుకు ఖాళీ చోటు లేదు.",
  "The septic tank is drawn at the size for 10 users. This building has about {1}: have the tank sized from IS 2470 by an engineer.":
    "సెప్టిక్ ట్యాంక్‌ను 10 మందికి సరిపడే కొలతలో గీసింది. ఈ భవనంలో సుమారు {1} మంది ఉంటారు: IS 2470 ప్రకారం ట్యాంక్ కొలతలను ఇంజినీరుతో లెక్కగట్టించండి.",
  "A duplex needs two bedrooms or more, so each floor is drawn as its own home.": "డూప్లెక్స్‌కు కనీసం రెండు పడక గదులు కావాలి, అందుకే ఒక్కో అంతస్తును విడి ఇల్లుగా గీసింది.",
  "A duplex is one home on two floors: drawn as a stilt floor with two floors above it.": "డూప్లెక్స్ అంటే రెండు అంతస్తుల ఒకే ఇల్లు: స్టిల్ట్ అంతస్తు, దాని పైన రెండు అంతస్తులుగా గీసింది.",
  "A duplex is one home on two floors: drawn as ground and first floor.": "డూప్లెక్స్ అంటే రెండు అంతస్తుల ఒకే ఇల్లు: కింది అంతస్తు, మొదటి అంతస్తుగా గీసింది.",
  "A stilt floor needs a home above it: drawn as a stilt floor with one floor above.": "స్టిల్ట్ అంతస్తు పైన ఇల్లు ఉండాలి: స్టిల్ట్ అంతస్తు, దాని పైన ఒక అంతస్తుగా గీసింది.",
  "With a stilt floor the car already stands under the house, so no car bay is drawn inside a home's floor.":
    "స్టిల్ట్ అంతస్తు ఉంటే కారు ఎలాగూ ఇంటి కిందే నిలుస్తుంది, అందుకే ఇల్లు ఉన్న అంతస్తు లోపల కారు చోటు గీయలేదు.",
  "A car bay inside the ground floor is drawn for separate homes on each floor, not for a duplex, so the car is placed outside.":
    "ఒక్కో అంతస్తులో విడి ఇల్లు ఉన్నప్పుడే కింది అంతస్తు లోపల కారు చోటు గీస్తుంది, డూప్లెక్స్‌కు కాదు; అందుకే కారును బయట పెట్టింది.",

  "After the open spaces the house can be at most {1} wide (east–west) and {2} deep (north–south), and no layout here keeps the rules in that space.":
    "ఖాళీ జాగాలు వదిలాక ఇల్లు మహా అయితే తూర్పు–పడమరగా {1}, ఉత్తరం–దక్షిణంగా {2} ఉండగలదు; అంత చోటులో నియమాలు పాటించే అమరిక ఇక్కడ ఏదీ లేదు.",
  "On a south-facing plot the door has to sit just east of the middle of the south wall, between the main bedroom in the south-west and the kitchen in the south-east. The smallest one-bedroom home drawn here is about 22 ft by 22 ft, or 24 ft east–west by 19 ft north–south.":
    "దక్షిణ ముఖం స్థలంలో ద్వారం దక్షిణ గోడ మధ్యకు కొంచెం తూర్పుగా, నైరుతిలోని మాస్టర్ బెడ్‌రూమ్‌కూ ఆగ్నేయంలోని వంటగదికీ మధ్య రావాలి. ఇక్కడ గీసే అతి చిన్న ఒక పడక గది ఇల్లు సుమారు 22 అడుగులు × 22 అడుగులు, లేదా తూర్పు–పడమరగా 24 అడుగులు, ఉత్తరం–దక్షిణంగా 19 అడుగులు.",
  "On a west-facing plot the door has to sit just north of the middle of the west wall, with the main bedroom south of it. The smallest one-bedroom home drawn here is about 21 ft east–west by 22 ft north–south.":
    "పడమర ముఖం స్థలంలో ద్వారం పడమర గోడ మధ్యకు కొంచెం ఉత్తరంగా రావాలి, మాస్టర్ బెడ్‌రూమ్ దానికి దక్షిణంగా ఉండాలి. ఇక్కడ గీసే అతి చిన్న ఒక పడక గది ఇల్లు సుమారు తూర్పు–పడమరగా 21 అడుగులు, ఉత్తరం–దక్షిణంగా 22 అడుగులు.",
  "The smallest one-bedroom home drawn here is about 17 ft east–west by 21 ft north–south, or 22 ft by 19 ft.":
    "ఇక్కడ గీసే అతి చిన్న ఒక పడక గది ఇల్లు సుమారు తూర్పు–పడమరగా 17 అడుగులు, ఉత్తరం–దక్షిణంగా 21 అడుగులు, లేదా 22 అడుగులు × 19 అడుగులు.",

  "With the car bay inside, the bay and the staircase take the west side of the ground floor, and the home beside them is drawn with one bedroom, not the {1}BHK asked for.":
    "కారు చోటు లోపల ఉంటే, అదీ మెట్లూ కింది అంతస్తు పడమర వైపును తీసుకుంటాయి; అందుకే వాటి పక్కన ఉండే ఇంటిని మీరు అడిగిన {1}BHK కాకుండా ఒక పడక గదితో గీసింది.",
  "This layout is drawn up to a house {1} wide and {2} deep, so on this plot it leaves more open space than the rules ask for. A larger house with the car inside needs its own design.":
    "ఈ అమరికను {1} వెడల్పు, {2} లోతు ఇంటి వరకే గీస్తుంది, కాబట్టి ఈ స్థలంలో నియమాలు అడిగే దాని కంటే ఎక్కువ ఖాళీ మిగులుతుంది. కారు లోపల ఉండే ఇంకా పెద్ద ఇంటికి విడిగా డిజైన్ చేయించాలి.",
  "A {1}BHK does not fit over this plan with the rules kept: the {listOfFloors} is drawn as a {2}BHK.": "నియమాలు పాటిస్తే ఈ ప్లాన్ పైన {1}BHK పట్టదు: {listOfFloors}లో {2}BHK గీసింది.",
  "A {1}BHK does not fit over this plan with the rules kept: the {listOfFloors} are drawn as a {2}BHK.": "నియమాలు పాటిస్తే ఈ ప్లాన్ పైన {1}BHK పట్టదు: {listOfFloors}లో {2}BHK గీసింది.",
  "Not every floor fits what was asked with the rules kept: {listOfFloors}.": "నియమాలు పాటిస్తే అడిగినది ప్రతి అంతస్తులోనూ పట్టదు: {listOfFloors}.",
  "The {floor} is drawn as a {1}BHK ({2}BHK asked)": "{floor}లో {1}BHK గీసింది ({2}BHK అడిగారు)",
  "Homes of different sizes share one outline, the main door stays in the same place on every floor, and no toilet may stand over a kitchen or a pooja.":
    "వేరువేరు కొలతల ఇళ్లకు బయటి గోడలు ఒకటే, సింహద్వారం ప్రతి అంతస్తులోనూ ఒకే చోట ఉంటుంది, వంటగది లేదా పూజ పైన టాయిలెట్ రాకూడదు.",

  "A car bay inside the ground floor is drawn for north-facing plots so far.": "కింది అంతస్తు లోపల కారు చోటును ప్రస్తుతానికి ఉత్తర ముఖం స్థలాలకే గీస్తుంది.",
  "On an east-facing plot the bay would take the south-east, with the staircase behind it, and the home would be left with the north side of the house.":
    "తూర్పు ముఖం స్థలంలో ఆ చోటు ఆగ్నేయాన్ని తీసుకుంటుంది, దాని వెనుక మెట్లు వస్తాయి; ఇంటికి ఉత్తరం వైపు మాత్రమే మిగులుతుంది.",
  "On a south-facing plot the main door stands just east of the middle of the south wall, so the bay beside it would usually take the south-west: the best corner for the owner's bedroom, and one the guides disagree on for a car.":
    "దక్షిణ ముఖం స్థలంలో సింహద్వారం దక్షిణ గోడ మధ్యకు కొంచెం తూర్పుగా ఉంటుంది, కాబట్టి దాని పక్కన కారు చోటు సాధారణంగా నైరుతిలో పడుతుంది: అది యజమాని పడక గదికి అన్నిటికంటే మంచి మూల, కారు విషయంలో మాత్రం వ్యాసాలు విభేదించే మూల.",
  "On a west-facing plot the main door stands just north of the middle of the west wall, so the bay beside it would take the south-west or, on a wide house, the north-west with the staircase behind it in the north or north-east.":
    "పడమర ముఖం స్థలంలో సింహద్వారం పడమర గోడ మధ్యకు కొంచెం ఉత్తరంగా ఉంటుంది, కాబట్టి దాని పక్కన కారు చోటు నైరుతిలో పడుతుంది; ఇల్లు వెడల్పుగా ఉంటే వాయవ్యంలో పడి, దాని వెనుక మెట్లు ఉత్తరంలో లేదా ఈశాన్యంలో వస్తాయి.",
  "No layout that keeps every room rule beside such a bay has been worked out for the plan maker yet. A stilt floor keeps the car under the house on this plot.":
    "అలాంటి కారు చోటు పక్కన గదుల నియమాలన్నీ కుదిరే అమరిక ప్లాన్ మేకర్‌లో ఇంకా లేదు. ఈ స్థలంలో కారు ఇంటి కింద నిలవాలంటే స్టిల్ట్ అంతస్తు ఎంచుకోండి.",
  "The house can be {1} wide here.": "ఇక్కడ ఇల్లు {1} వెడల్పు వరకు రావచ్చు.",
  "A 9 ft car bay in the north-west would push the main door east of the good part of the north wall.":
    "వాయవ్యంలో 9 అడుగుల కారు చోటు పెడితే, సింహద్వారం ఉత్తర గోడలోని మంచి భాగం దాటి తూర్పుకు జరగాల్సి వస్తుంది.",
  "A 9 ft car bay in the north-west would push the main door east of the good part of the north wall; that needs a house {1} wide or more.":
    "వాయవ్యంలో 9 అడుగుల కారు చోటు పెడితే, సింహద్వారం ఉత్తర గోడలోని మంచి భాగం దాటి తూర్పుకు జరగాల్సి వస్తుంది; అది కుదరాలంటే ఇల్లు కనీసం {1} వెడల్పు ఉండాలి.",
  "The house can be {1} deep here.": "ఇక్కడ ఇల్లు {1} లోతు వరకు రావచ్చు.",
  "A car bay with a 3 ft way behind the car to the staircase, and the staircase behind that, needs {1}.": "కారు చోటు, కారు వెనుక మెట్లకు 3 అడుగుల దారి, దాని వెనుక మెట్లు: వీటికి {1} కావాలి.",
  "With the bay, the home beside it is {1} wide: too narrow for a kitchen with a way past it.":
    "కారు చోటు పెడితే దాని పక్కన ఇంటికి {1} వెడల్పే మిగులుతుంది: వంటగది, దాని పక్కన నడిచే దారి పట్టడానికి అది చాలదు.",
  "The house can be {1} by {2} here: too small for a car bay, the staircase behind it and a one-bedroom home beside them.":
    "ఇక్కడ ఇల్లు {1} × {2} వరకు రావచ్చు: కారు చోటు, దాని వెనుక మెట్లు, వాటి పక్కన ఒక పడక గది ఇల్లు పట్టడానికి అది చాలదు.",
  "The car is placed outside the house instead, where the plot allows it.": "దాని బదులు, స్థలంలో చోటు ఉంటే కారును ఇంటి బయట పెడుతుంది.",
  "A car bay inside the ground floor does not fit this plot with every rule kept, so the car is placed outside the house instead, where the plot allows it.":
    "నియమాలన్నీ పాటిస్తే కింది అంతస్తు లోపల కారు చోటు ఈ స్థలంలో పట్టదు; అందుకే, స్థలంలో చోటు ఉంటే, కారును ఇంటి బయట పెట్టింది.",
  "You asked for a car bay {1} wide.": "మీరు {1} వెడల్పు కారు చోటు అడిగారు.",
  "The main door has to stay in the good part of the north wall, east of the bay, so on this plot the bay is {1} wide inside its walls.":
    "సింహద్వారం కారు చోటుకు తూర్పున, ఉత్తర గోడలోని మంచి భాగంలోనే ఉండాలి; అందుకే ఈ స్థలంలో కారు చోటు గోడల లోపల {1} వెడల్పు వచ్చింది.",
  "The full {1} needs a house {2} wide; this one is {3}.": "పూర్తి {1} రావాలంటే ఇల్లు {2} వెడల్పు ఉండాలి; ఇది {3}.",
  "The full {1} needs a house {2} wide, and this plot is only {3} wide.": "పూర్తి {1} రావాలంటే ఇల్లు {2} వెడల్పు ఉండాలి, కానీ ఈ స్థలం వెడల్పే {3}.",
  "On this plot that means open spaces on the east and west sides adding up to {1} or less; they add up to {2} here.":
    "ఈ స్థలంలో అలా కావాలంటే తూర్పు, పడమర ఖాళీ జాగాలు రెండూ కలిపి {1} లేదా తక్కువ ఉండాలి; ఇక్కడ అవి కలిపి {2}.",
  "If your town allows that, type your own open spaces and the bay widens.": "మీ ఊరి నియమాలు దానికి ఒప్పుకుంటే, మీ సొంత ఖాళీ జాగాలను టైప్ చేయండి, కారు చోటు వెడల్పవుతుంది.",
  "The car needs a gate straight in front of its bay, and that falls in the north-west part of the road side. The walking gate, which is the main gate, keeps its place in the good part in line with the main door. See the car gate in the checks.":
    "కారుకు దాని చోటు ముందే సూటిగా గేటు కావాలి, అది రోడ్డు వైపు వాయవ్య భాగంలో పడుతుంది. నడిచే గేటే ప్రధాన గేటు; అది మంచి భాగంలో, సింహద్వారానికి సూటిగా, తన చోటులోనే ఉంటుంది. కింది పరీక్షలలో “కారు గేటు” చూడండి.",

  "A duplex with the staircase inside does not fit this plot, so each floor is drawn as its own home. If your local rules allow smaller open spaces at the sides, type them in: a house a foot or two wider often has room for the staircase inside.":
    "మెట్లు లోపల ఉండే డూప్లెక్స్ ఈ స్థలంలో పట్టదు, అందుకే ఒక్కో అంతస్తును విడి ఇల్లుగా గీసింది. పక్కల ఇంకా తక్కువ ఖాళీ జాగాకు మీ స్థానిక నియమాలు ఒప్పుకుంటే, వాటిని టైప్ చేయండి: ఇల్లు ఒకటి రెండు అడుగులు వెడల్పైతే చాలాసార్లు లోపలి మెట్లకు చోటు వస్తుంది.",
  "Only the ground floor is drawn.": "కింది అంతస్తు మాత్రమే గీసింది.",
  "The staircase belongs at the {zone} end of the front wall, and on a house this small it would cover the place where the main door must be.":
    "మెట్లు ముందు గోడ {zone} చివర ఉండాలి; ఇంత చిన్న ఇంట్లో అవి సింహద్వారం రావాల్సిన చోటును కప్పేస్తాయి.",
  "On a house this small the staircase at the south-west end of the front wall would cover the place where the main door must be.":
    "ఇంత చిన్న ఇంట్లో ముందు గోడ నైరుతి చివర వచ్చే మెట్లు సింహద్వారం రావాల్సిన చోటును కప్పేస్తాయి.",
  "A wider plot, or smaller open spaces, would make room for it.": "స్థలం ఇంకా వెడల్పుగా ఉంటే, లేదా ఖాళీ జాగాలు తక్కువైతే, వాటికి చోటు వస్తుంది.",
  "The staircase to the terrace is left out: in front of this house it would cover the place of the main door, or take the depth the rooms need. A smaller home, a wider plot or smaller open spaces would make room for it.":
    "డాబా మీదికి మెట్లు వదిలేసింది: ఈ ఇంటి ముందు అవి సింహద్వారం చోటును కప్పేస్తాయి, లేదా గదులకు కావాల్సిన లోతును తీసుకుంటాయి. ఇల్లు చిన్నదైతే, స్థలం ఇంకా వెడల్పుగా ఉంటే, లేదా ఖాళీ జాగాలు తక్కువైతే, వాటికి చోటు వస్తుంది.",
  "The staircase to the terrace takes 2 ft of depth from the house. Without it there would be room for an attached toilet as well: switch the staircase off to see that plan.":
    "డాబా మీదికి మెట్లు ఇంటి లోతులో 2 అడుగులు తీసుకుంటాయి. అవి లేకపోతే అటాచ్డ్ టాయిలెట్‌కు కూడా చోటు ఉండేది: ఆ ప్లాన్ చూడటానికి మెట్లను ఆఫ్ చేయండి.",
  "The car does not fit under this stilt floor beside the staircase; two-wheeler parking is drawn.": "ఈ స్టిల్ట్ అంతస్తులో మెట్ల పక్కన కారు పట్టదు; బైకులు, స్కూటర్ల పార్కింగ్ గీసింది.",
  "A car on the ground needs {1} ft of open space in front (a {2} bay just inside the gate and a 3 ft walk to the door), and this plot cannot spare that and keep the home. Two-wheeler parking is drawn; a stilt floor would take the car under the house.":
    "కారు నేల మీద నిలవాలంటే ముందు {1} అడుగుల ఖాళీ కావాలి (గేటు దాటగానే {2} కారు చోటు, ద్వారానికి 3 అడుగుల నడక దారి); అంత చోటు వదిలితే ఈ స్థలంలో ఇల్లు పట్టదు. అందుకే బైకులు, స్కూటర్ల పార్కింగ్ గీసింది; స్టిల్ట్ అంతస్తు ఉంటే కారు ఇంటి కింద నిలుస్తుంది.",
  "No layout on this plot keeps the kitchen, store and utility wholly out of the central ninth. The closest one is drawn, and what reaches the centre is listed in the checks.":
    "వంటగది, స్టోర్, యుటిలిటీ ఇంటి మధ్య భాగంలోకి అసలు రాకుండా ఉండే అమరిక ఈ స్థలంలో లేదు. దానికి అన్నిటికంటే దగ్గరగా ఉన్నది గీసింది; మధ్య భాగంలోకి వచ్చేవి పరీక్షలలో ఉన్నాయి.",
  "This plot is too small to keep more open space on the north than on the south and more open space on the east than on the west and still fit the home, so the smallest open spaces are used there.":
    "ఈ స్థలం చిన్నది: దక్షిణం కంటే ఉత్తరం, పడమర కంటే తూర్పు ఎక్కువ ఖాళీ వదిలితే ఇల్లు పట్టదు. అందుకే అక్కడ కనీస ఖాళీ జాగాలు మాత్రమే వదిలింది.",
  "With the smallest legal open spaces there would be room for an attached toilet as well. It is left out so that the north stays more open than the south.":
    "చట్టం అడిగే కనీస ఖాళీ జాగాలే వదిలితే అటాచ్డ్ టాయిలెట్‌కు కూడా చోటు ఉండేది. దక్షిణం కంటే ఉత్తరం ఎక్కువ ఖాళీగా ఉండాలని దాన్ని వదిలేసింది.",
  "With the smallest legal open spaces there would be room for an attached toilet as well. It is left out so that the east stays more open than the west.":
    "చట్టం అడిగే కనీస ఖాళీ జాగాలే వదిలితే అటాచ్డ్ టాయిలెట్‌కు కూడా చోటు ఉండేది. పడమర కంటే తూర్పు ఎక్కువ ఖాళీగా ఉండాలని దాన్ని వదిలేసింది.",
  "The car on the ground costs this plan something.": "నేల మీద కారు నిలపడం వల్ల ఈ ప్లాన్ కొంత కోల్పోతుంది.",
  "With two-wheelers in its place, {listOfGains}.": "దాని బదులు బైకులు, స్కూటర్లు ఉంటే వచ్చే లాభం: {listOfGains}.",
  "The kitchen and the stores stay out of the centre of the house": "వంటగది, స్టోర్లు ఇంటి మధ్యలోకి రావు",
  "The north stays more open than the south": "దక్షిణం కంటే ఉత్తరం ఎక్కువ ఖాళీగా ఉంటుంది",
  "The east stays more open than the west": "పడమర కంటే తూర్పు ఎక్కువ ఖాళీగా ఉంటుంది",
  "There is room for an attached toilet": "అటాచ్డ్ టాయిలెట్‌కు చోటు వస్తుంది",
  "The pooja gets a room of its own": "పూజకు సొంత గది వస్తుంది",
  "Switch the parking to two-wheelers to see that plan, or choose a stilt floor to keep the car under the house.":
    "ఆ ప్లాన్ చూడటానికి పార్కింగ్‌ను “బైకులు, స్కూటర్లు”గా మార్చండి, లేదా కారు ఇంటి కింద ఉండేలా స్టిల్ట్ అంతస్తు ఎంచుకోండి.",
  "The open space in front was raised from {1} to {2} to make room for the car.": "కారుకు చోటు ఇవ్వడానికి ముందు ఖాళీ జాగాను {1} నుంచి {2} వరకు పెంచింది.",
  "The open space in front was raised from {1} to {2} to make room for the staircase.": "మెట్లకు చోటు ఇవ్వడానికి ముందు ఖాళీ జాగాను {1} నుంచి {2} వరకు పెంచింది.",
};
