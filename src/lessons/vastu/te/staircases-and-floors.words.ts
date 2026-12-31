import type { Words } from "@/lib/i18n";

/** Telugu for the figures of this lesson: the English text in the figure file is the key. */
export const words: Words = {
  /* step calculator */
  "Count the steps of one floor": "ఒక అంతస్తు మెట్లు లెక్కపెట్టండి",
  "A riser is the height of one step. Every step of one floor is taken as equally high.":
    "రైజర్ అంటే ఒక మెట్టు ఎత్తు. ఒక అంతస్తులోని మెట్లన్నీ ఒకే ఎత్తు ఉంటాయని లెక్కిస్తాం.",
  "Floor-to-floor height": "ఒక ఫ్లోర్ నుంచి పై ఫ్లోర్ వరకు ఎత్తు",
  "Number of risers (steps)": "రైజర్ల (మెట్ల) సంఖ్య",
  "Each riser": "ఒక్కో రైజర్",
  "{n} in": "{n} అంగుళాలు",
  "limit {n} in": "హద్దు {n} అంగుళాలు",
  "Building code": "కట్టడ నియమావళి",
  "Within limit": "హద్దులో ఉంది",
  "Too high": "ఎత్తు ఎక్కువ",
  "riser height only": "రైజర్ ఎత్తు మాత్రమే",
  "Flights needed": "కావాల్సిన మెట్ల వరుసలు",
  "at most {n} risers each": "ఒక్కో వరుసలో గరిష్ఠంగా {n} రైజర్లు",
  "Odd number": "బేసి సంఖ్య",
  "Does not end in zero": "సున్నాతో ముగియదు",
  "Remainder 2 on dividing by 3 (one tradition)": "3తో భాగిస్తే శేషం 2 (ఒక సంప్రదాయం)",
  "{count} is odd.": "{count} బేసి సంఖ్య.",
  "{count} is even.": "{count} సరి సంఖ్య.",
  "{count} ends in {digit}.": "{count} చివరి అంకె {digit}.",
  "{count} ÷ 3 leaves {left}.": "{count} ÷ 3 చేస్తే శేషం {left}.",
  Pass: "పాస్",
  Fail: "ఫెయిల్",
  "For a {height} floor, the pick is {n} steps of {riser} in each. It is the odd count whose step comes nearest to {step} in, the step height this site works to.":
    "{height} ఎత్తు ఉన్న అంతస్తుకు ఎంపిక {n} మెట్లు, ఒక్కొక్కటి {riser} అంగుళాలు. మెట్టు ఎత్తు {step} అంగుళాలకు అన్నిటికంటే దగ్గరగా వచ్చే బేసి సంఖ్య ఇది. ఈ సైట్ లెక్కలు ఆ మెట్టు ఎత్తుతోనే చేస్తుంది.",
  "It also leaves 2 when divided by 3, so the stricter tradition accepts it too.": "3తో భాగిస్తే శేషం 2 కూడా వస్తుంది, కాబట్టి కఠినమైన సంప్రదాయం కూడా దీన్ని ఒప్పుకుంటుంది.",
  "Divided by 3 it leaves {left}, so the tradition that wants a remainder of 2 does not accept it.":
    "3తో భాగిస్తే శేషం {left} వస్తుంది, కాబట్టి శేషం 2 కావాలనే సంప్రదాయం దీన్ని ఒప్పుకోదు.",

  /* climb and turn */
  "Climb and turn, seen from above": "ఎక్కడం, తిరగడం: పై నుంచి చూస్తే",
  "A two-flight staircase with one landing. The arrow is your path going up. North is at the top.":
    "ఒక మధ్య మలుపు, రెండు మెట్ల వరుసలు ఉన్న మెట్లు. బాణం మీరు పైకి ఎక్కే దారి. ఉత్తరం పైన ఉంది.",
  "You start at this end": "మీరు మొదలుపెట్టే చివర",
  "At the landing you turn": "మధ్య మలుపు దగ్గర మీరు తిరిగే వైపు",
  Left: "ఎడమ",
  Right: "కుడి",
  left: "ఎడమ",
  right: "కుడి",
  "Staircase that climbs {dir} and turns {turn}": "{dir} వైపు ఎక్కి, {turn} వైపు తిరిగే మెట్లు",
  Start: "మొదలు",
  Up: "పైకి",
  "Follows both rules.": "రెండు నియమాలకూ సరిపోతుంది.",
  "Follows one rule of two.": "రెండిటిలో ఒక నియమానికే సరిపోతుంది.",
  "Follows neither rule.": "ఏ నియమానికీ సరిపోదు.",
  "The first flight climbs towards the {dir} ({note}).": "మొదటి మెట్ల వరుస {dir} వైపు ఎక్కుతుంది ({note}).",
  "the guides want south or west": "వ్యాసాలు దక్షిణం లేదా పడమర కోరుతాయి",
  "You turn {turn}, which is {kind}.": "మీరు {turn} వైపు తిరుగుతారు, అంటే {kind}.",
  "clockwise (good)": "సవ్య దిశ (మంచిది)",
  "anticlockwise (the guides want clockwise)": "అపసవ్య దిశ (వ్యాసాలు సవ్య దిశ కోరుతాయి)",
  "After the first turn you walk {dir}.": "మొదటి మలుపు తర్వాత మీరు {dir} వైపు నడుస్తారు.",

  /* outside staircase */
  "Where does the outside staircase go?": "బయటి మెట్లు ఎక్కడ ఉండాలి?",
  "Choose the facing (the side with the road), then tap the corner you would use.": "ఇంటి ముఖం (రోడ్డు ఉన్న వైపు) ఎంచుకోండి, తర్వాత మీరు వాడాలనుకునే మూలను తాకండి.",
  "The house faces": "ఇంటి ముఖం",
  "road side": "రోడ్డు వైపు",
  "Tap a corner: north-east, south-east, south-west or north-west.": "ఒక మూలను తాకండి: ఈశాన్యం, ఆగ్నేయం, నైరుతి లేదా వాయవ్యం.",
  "That is not a corner. These rules name corners, so tap one of the four.": "అది మూల కాదు. ఈ నియమాలు మూలలనే చెబుతాయి, కాబట్టి నాలుగు మూలలలో ఒకటి తాకండి.",
  "Never the north-east.": "ఈశాన్యంలో ఎప్పుడూ వద్దు.",
  "Yes. Three guides agree for a {side}-facing house.": "అవును. {side} వైపు ముఖం ఉన్న ఇంటికి మూడు వ్యాసాలు దీన్నే చెబుతాయి.",
  "The one guide with a single rule for all houses accepts it too.": "అన్ని ఇళ్లకూ ఒకే నియమం చెప్పే ఆ ఒక్క వ్యాసం కూడా దీన్ని ఒప్పుకుంటుంది.",
  "Only partly. One guide allows south-east or north-west for every house, but the three-guide rule for this facing names another corner.":
    "కొంతవరకే. ఒక వ్యాసం ప్రతి ఇంటికీ ఆగ్నేయం లేదా వాయవ్యం ఒప్పుకుంటుంది, కానీ ఈ ముఖానికి మూడు వ్యాసాలు చెప్పే నియమంలో మూల వేరు.",
  "Not a corner the sources name for this facing.": "ఈ ముఖానికి ఆధారాలు చెప్పిన మూల కాదు.",
  "The rule for this facing: the {rule}, or the north-west. Green = three guides, amber = one guide only, red = never.":
    "ఈ ముఖానికి నియమం: {rule}, లేదా వాయవ్యం. ఆకుపచ్చ = మూడు వ్యాసాలు, పసుపు = ఒక వ్యాసం మాత్రమే, ఎరుపు = ఎప్పుడూ వద్దు.",
  "The rule for this facing: the {rule}. Green = three guides, amber = one guide only, red = never.":
    "ఈ ముఖానికి నియమం: {rule}. ఆకుపచ్చ = మూడు వ్యాసాలు, పసుపు = ఒక వ్యాసం మాత్రమే, ఎరుపు = ఎప్పుడూ వద్దు.",

  /* partial upper floor */
  "Which part do I build upstairs?": "పైన ఏ భాగం కట్టాలి?",
  "The roof of the ground floor, cut into four quarters. North is at the top.": "కింది అంతస్తు పైకప్పును నాలుగు భాగాలు చేశాం. ఉత్తరం పైన ఉంది.",
  "Build {quarter}": "{quarter} భాగం కట్టండి",
  "room upstairs": "పైన గది",
  "open terrace": "ఖాళీ డాబా",
  "Nothing is built upstairs: the whole roof is open terrace. Switch on a quarter.": "పైన ఏమీ కట్టలేదు: పైకప్పు మొత్తం ఖాళీ డాబా. ఒక భాగాన్ని ఆన్ చేయండి.",
  "A full upper floor. The rule about which part to build applies only when you build a part.": "పై అంతస్తు పూర్తిగా కట్టారు. ఏ భాగం కట్టాలనే నియమం కొంత భాగమే కట్టినప్పుడు వర్తిస్తుంది.",
  "Against the rule. Part of the floor is built but the south-west is left open. Build over the south-west first.":
    "నియమానికి విరుద్ధం. అంతస్తులో కొంత భాగం కట్టారు, కానీ నైరుతి ఖాళీగా ఉంది. ముందు నైరుతి పైన కట్టండి.",
  "Against the rule. The north-east is built over. Leave the north and east open as terrace.": "నియమానికి విరుద్ధం. ఈశాన్యం పైన కట్టారు. ఉత్తరం, తూర్పు ఖాళీ డాబాగా వదలండి.",
  "Follows the rule. The room sits over the south-west, and the north and east stay open as terrace.": "నియమానికి సరిపోతుంది. గది నైరుతి పైన ఉంది, ఉత్తరం, తూర్పు ఖాళీ డాబాగా ఉన్నాయి.",
  "the east side": "తూర్పు వైపు",
  "the north side": "ఉత్తరం వైపు",
  "Partly. The south-west is right, but you also cover part of {parts}, which the guides ask you to leave open.":
    "కొంతవరకే సరైంది. నైరుతి సరిగ్గా ఉంది, కానీ మీరు {parts} కొంత భాగాన్ని కూడా కప్పారు. అక్కడ ఖాళీగా వదలమని వ్యాసాలు చెబుతాయి.",

  /* the drawing in the lesson */
  "North-up house plan: stairs on the middle of the west side, climbing south and turning right, with the north-east corner kept open":
    "ఉత్తరం పైన ఉన్న ఇంటి ప్లాన్: పడమర వైపు మధ్యలో మెట్లు, దక్షిణం వైపు ఎక్కి కుడి వైపు తిరుగుతాయి; ఈశాన్య మూల ఖాళీగా ఉంది",
  "no stairs": "మెట్లు వద్దు",
  start: "మొదలు",
  "climb south,": "దక్షిణానికి ఎక్కి,",
  "turn right": "కుడికి తిరగండి",
};
