import type { Words } from "@/lib/i18n";
import { PLAN_TE } from "@/lib/vastu/te-plan";

/** Telugu for the figures of this lesson: the English text in the figure file is the key. The words of a drawn plan are in te-plan.ts. */
export const words: Words = {
  ...PLAN_TE,

  /* the drawing in the text */
  "Four plots with north at the top, each with the road on a different side. In all four the house stands towards the south-west, the kitchen is in the south-east, the master bedroom in the south-west and the water in the north-east. Only the door moves: it is always on the road side.":
    "ఉత్తరం పైన ఉన్న నాలుగు స్థలాలు, ఒక్కో దానికి రోడ్డు ఒక్కో వైపు. నాలుగింటిలోనూ ఇల్లు నైరుతి వైపు జరిగి ఉంది; వంటగది ఆగ్నేయంలో, మాస్టర్ బెడ్‌రూమ్ నైరుతిలో, నీరు ఈశాన్యంలో ఉన్నాయి. ద్వారం మాత్రమే మారుతుంది: అది ఎప్పుడూ రోడ్డు వైపే ఉంటుంది.",
  "North-facing": "ఉత్తర ముఖం",
  "East-facing": "తూర్పు ముఖం",
  "South-facing": "దక్షిణ ముఖం",
  "West-facing": "పడమర ముఖం",

  /* facing, inside a sentence */
  "facing|North": "ఉత్తర ముఖం",
  "facing|East": "తూర్పు ముఖం",
  "facing|South": "దక్షిణ ముఖం",
  "facing|West": "పడమర ముఖం",
  "a north-facing": "ఉత్తర ముఖం",
  "an east-facing": "తూర్పు ముఖం",
  "a south-facing": "దక్షిణ ముఖం",
  "a west-facing": "పడమర ముఖం",

  /* the same home on four plots */
  "The same home on four plots": "ఒకే ఇల్లు, నాలుగు స్థలాలు",
  "Each plot is the same size and holds the same home. Only the road changes side. North is at the top of every drawing. In the tables, rooms are read in the nine zones of the house and things outside in the nine zones of the plot: N, NE, E, SE, S, SW, W, NW and C for the centre.":
    "స్థలాలన్నీ ఒకే కొలత, అన్నిటిలోనూ ఒకే ఇల్లు. రోడ్డు ఉన్న వైపు మాత్రమే మారుతుంది. ప్రతి బొమ్మలోనూ ఉత్తరం పైన ఉంది. పట్టికలలో గదులను ఇంటి తొమ్మిది భాగాలలో, బయట ఉన్నవాటిని స్థలం తొమ్మిది భాగాలలో చూపించాం: ఉత్తరం, ఈశాన్యం, తూర్పు, ఆగ్నేయం, దక్షిణం, నైరుతి, పడమర, వాయవ్యం, మధ్య.",
  "Plot: along the road × depth, in feet": "స్థలం: రోడ్డు వెంట × లోతు, అడుగులలో",
  Home: "ఇల్లు",
  "Floors (G+1: a home on each floor)": "అంతస్తులు (G+1: ఒక్కో అంతస్తులో ఒక ఇల్లు)",
  "Ground only": "కింది అంతస్తు మాత్రమే",
  "Drawing the four plans…": "నాలుగు ప్లాన్లు గీస్తోంది…",
  "Tap a plot to open its full drawing further down.": "ఒక స్థలాన్ని తాకండి, దాని పూర్తి ప్లాన్ కింద కనిపిస్తుంది.",
  "K kitchen, M master bedroom, B bedroom, T toilet, P pooja, L living, D dining. Brown bars: the main door and the gate. Blue: sump and borewell. Tan: septic tank. Purple: outside staircase. Dashed: parking. Green dot: tulsi. Grey band: the road.":
    "వం వంటగది, మా మాస్టర్ బెడ్‌రూమ్, పడ పడక గది, టా టాయిలెట్, పూ పూజ, హా హాలు, భో భోజనాల గది. గోధుమ రంగు గీతలు: సింహద్వారం, గేటు. నీలం: సంపు, బోరు. లేత గోధుమ రంగు: సెప్టిక్ ట్యాంక్. ఊదా రంగు: బయటి మెట్లు. చుక్కల గీత: పార్కింగ్. ఆకుపచ్చ చుక్క: తులసి. బూడిద రంగు పట్టీ: రోడ్డు.",
  K: "వం",
  M: "మా",
  B: "పడ",
  T: "టా",
  P: "పూ",
  L: "హా",
  D: "భో",
  "{side} facing": "{side}",
  "{name}: small plan, north at the top": "{name}: చిన్న ప్లాన్, ఉత్తరం పైన",
  "No plan fits": "ఏ ప్లానూ పట్టలేదు",
  "{bhk} BHK · nothing to look at again": "{bhk} BHK · మళ్లీ చూడాల్సినవి లేవు",
  "{bhk} BHK · {n} to look at again": "{bhk} BHK · మళ్లీ చూడాల్సినవి {n}",

  /* its three tables */
  "The same on all four plots": "నాలుగు స్థలాలలోనూ ఒకటే",
  "table|Moves with the road": "రోడ్డుతో మారేవి",
  "Changes with the room that is left": "మిగిలిన చోటును బట్టి మారేవి",
  "Road on the": "రోడ్డు ఏ వైపు",
  "Other bedrooms": "మిగతా పడక గదులు",
  "Roof tank": "ఓవర్‌హెడ్ ట్యాంక్",
  "North more open than south": "దక్షిణం కంటే ఉత్తరం ఎక్కువ ఖాళీ",
  "East more open than west": "పడమర కంటే తూర్పు ఎక్కువ ఖాళీ",
  "Main door: wall of the house": "సింహద్వారం: ఇంటి ఏ గోడ",
  "Main door: half of that wall": "సింహద్వారం: ఆ గోడలో ఏ సగం",
  "Gate: side of the plot": "గేటు: స్థలం ఏ వైపు",
  "Gate: half of that side": "గేటు: ఆ వైపులో ఏ సగం",
  "Outside staircase: corner of the house front": "బయటి మెట్లు: ఇంటి ముందు ఏ మూల",
  yes: "అవును",
  no: "కాదు",
  "– means it was not drawn, or no place kept its rules. * a shelf in the hall, not a room of its own. Turning the road turns the plot too: this plot is {a} east to west with the road on the north or the south, and {b} east to west with the road on the east or the west. The house changes shape with it, and the front takes its share of the open space. So a part with more than one accepted place can land in a different one.":
    "– అంటే అది గీయలేదు, లేదా దాని నియమాలు కుదిరే చోటు లేదు. * అంటే వేరే గది కాదు, హాలులో ఒక అర. రోడ్డు వైపు మారితే స్థలం కూడా తిరుగుతుంది: రోడ్డు ఉత్తరం లేదా దక్షిణం వైపు ఉంటే ఈ స్థలం తూర్పు పడమరలుగా {a}, రోడ్డు తూర్పు లేదా పడమర వైపు ఉంటే తూర్పు పడమరలుగా {b}. దానితో ఇంటి ఆకారం మారుతుంది, ముందు భాగం ఖాళీ జాగాలో తన వాటా తీసుకుంటుంది. అందుకే ఒకటి కంటే ఎక్కువ చోట్లు ఒప్పుకునే భాగం ఒక్కోసారి ఒక్కో చోట పడుతుంది.",

  /* the chosen plot in words */
  "{side}-facing plot, {w} east to west and {h} north to south": "{side} స్థలం: తూర్పు పడమరలుగా {w}, ఉత్తర దక్షిణాలుగా {h}",
  "The road runs east to west along the {side} side, so the side that is along the road is the east–west size of this plot.":
    "రోడ్డు ఈ స్థలానికి {side} వైపు, తూర్పు పడమరలుగా వెళ్తుంది. కాబట్టి రోడ్డు వెంట ఉన్న కొలతే ఈ స్థలం తూర్పు–పడమర కొలత.",
  "The road runs north to south along the {side} side, so the side that is along the road is the north–south size of this plot.":
    "రోడ్డు ఈ స్థలానికి {side} వైపు, ఉత్తర దక్షిణాలుగా వెళ్తుంది. కాబట్టి రోడ్డు వెంట ఉన్న కొలతే ఈ స్థలం ఉత్తరం–దక్షిణం కొలత.",
  "Main door": "సింహద్వారం",
  "Open space": "ఖాళీ జాగా",
  House: "ఇల్లు",
  "Outside staircase": "బయటి మెట్లు",
  Checks: "పరీక్షలు",
  "{side} wall of the house, from {from} to {to} measured from its {end} end. The wall is {length} long. The centre of the door is in pada {pada} ({deity}), in the exalted half.":
    "ఇంటి {side} వైపు గోడలో, దాని {end} వైపు చివర నుంచి కొలిస్తే {from} నుంచి {to} వరకు. గోడ పొడవు {length}. ద్వారం మధ్య బిందువు {pada}వ పదంలో ({deity}), ఉచ్చ సగంలో ఉంది.",
  "{side} wall of the house, from {from} to {to} measured from its {end} end. The wall is {length} long. The centre of the door is in pada {pada} ({deity}).":
    "ఇంటి {side} వైపు గోడలో, దాని {end} వైపు చివర నుంచి కొలిస్తే {from} నుంచి {to} వరకు. గోడ పొడవు {length}. ద్వారం మధ్య బిందువు {pada}వ పదంలో ({deity}) ఉంది.",
  "{side} side of the plot, from {from} to {to} measured from its {end} end.": "స్థలం {side} వైపున, దాని {end} వైపు చివర నుంచి కొలిస్తే {from} నుంచి {to} వరకు.",
  "North {a} and south {b}: north is the more open of the two, as the rule asks.": "ఉత్తరం {a}, దక్షిణం {b}: నియమం కోరినట్టే రెండిటిలో ఉత్తరం వైపు ఎక్కువ ఖాళీ ఉంది.",
  "North {a} and south {b}: north is not the more open of the two.": "ఉత్తరం {a}, దక్షిణం {b}: రెండిటిలో ఉత్తరం వైపు ఎక్కువ ఖాళీ లేదు.",
  "East {a} and west {b}: east is the more open of the two, as the rule asks.": "తూర్పు {a}, పడమర {b}: నియమం కోరినట్టే రెండిటిలో తూర్పు వైపు ఎక్కువ ఖాళీ ఉంది.",
  "East {a} and west {b}: east is not the more open of the two.": "తూర్పు {a}, పడమర {b}: రెండిటిలో తూర్పు వైపు ఎక్కువ ఖాళీ లేదు.",
  "{w} east to west and {h} north to south. {bhk} BHK.": "తూర్పు పడమరలుగా {w}, ఉత్తర దక్షిణాలుగా {h}. {bhk} BHK.",
  "{w} east to west and {h} north to south. {bhk} BHK, one home on each of {n} floors.":
    "తూర్పు పడమరలుగా {w}, ఉత్తర దక్షిణాలుగా {h}. {bhk} BHK, {n} అంతస్తులలో ఒక్కో దానిలో ఒక ఇల్లు.",
  "Against the front wall, at the {zone} corner of the front of the house.": "ముందు గోడను ఆనుకుని, ఇంటి ముందు భాగం {zone} మూలలో.",
  "That is where guides put it for {facing} house.": "{facing} ఇంటికి వ్యాసాలు చెప్పే చోటు కూడా అదే.",
  "Guides give the {place} for {facing} house.": "{facing} ఇంటికి వ్యాసాలు చెప్పే చోటు: {place}.",
  "Every check is met, or is only a note.": "ప్రతి పరీక్షా సరిపోయింది, లేదా అది ఒక గమనిక మాత్రమే.",
  "1 check says Look again: {titles}.": "1 పరీక్ష “మళ్లీ చూడండి” అంటోంది: {titles}.",
  "{n} checks say Look again: {titles}.": "{n} పరీక్షలు “మళ్లీ చూడండి” అంటున్నాయి: {titles}.",
  "What the plan maker changed or could not keep on this plot": "ఈ స్థలంలో ప్లాన్ మేకర్ మార్చినవి, పాటించలేకపోయినవి",
  "To change the parking, the open spaces or the number of floors, and to read every check, open the {link}.":
    "పార్కింగ్, ఖాళీ జాగాలు, అంతస్తుల సంఖ్య మార్చడానికీ, ప్రతి పరీక్షనూ చదవడానికీ {link} తెరవండి.",
  "house plan maker": "ఇంటి ప్లాన్ మేకర్ (ఇంగ్లిష్‌లో)",

  /* one wall, two claims */
  "One wall, two claims: the door and the staircase": "ఒకే గోడ, రెండిటికీ అదే కావాలి: ద్వారం, మెట్లు",
  "The grey band is the road and north is at the top. The numbers are the eight door positions of the wall, the green tint is the exalted half and the solid green bar is the stretch where the centre of the door may fall. The staircase is {length} long and {depth} deep, the size this site draws: that is building practice, not a Vastu rule. Rooms inside can narrow the door's place further.":
    "బూడిద రంగు పట్టీ రోడ్డు, ఉత్తరం పైన ఉంది. అంకెలు గోడలోని ఎనిమిది ద్వార స్థానాలు. లేత ఆకుపచ్చ రంగు ఉచ్చ సగం. ముదురు ఆకుపచ్చ గీత, ద్వారం మధ్య బిందువు పడగలిగే భాగం. మెట్లు {length} పొడవు, {depth} లోతు, ఈ సైట్ గీసే కొలత: అది కట్టడం పద్ధతి, వాస్తు నియమం కాదు. లోపలి గదుల వల్ల ద్వారం చోటు ఇంకా తగ్గవచ్చు.",
  "The road is on the": "రోడ్డు ఏ వైపు ఉంది",
  "Outside staircase (a home on each floor)": "బయటి మెట్లు (ఒక్కో అంతస్తులో ఒక ఇల్లు)",
  "The {side} wall of a house seen from above, with its door and its outside staircase": "పై నుంచి చూసిన ఇంటి {side} వైపు గోడ, దాని ద్వారం, బయటి మెట్లు",
  stairs: "మెట్లు",
  door: "ద్వారం",
  "Front wall of the house": "ఇంటి ముందు గోడ పొడవు",
  "Staircase slid into the side open space by": "మెట్లను పక్క ఖాళీ జాగాలోకి జరిపిన దూరం",
  "Door centre may be": "ద్వారం మధ్య బిందువు పడగలిగే చోటు",
  "{a} to {b}": "{a} నుంచి {b}",
  "no place": "చోటు లేదు",
  "from the {end} end of the wall": "గోడ {end} వైపు చివర నుంచి",
  "Staircase takes": "మెట్లు తీసుకునేది",
  "the first {n}": "మొదటి {n}",
  "the last {n}": "చివరి {n}",
  nothing: "ఏమీ లేదు",
  "of the front wall": "ముందు గోడలో",
  "Shortest wall that works": "గోడకు కావాల్సిన కనీస పొడవు",
  none: "లేదు",
  "with the staircase where it is": "మెట్లు ఇప్పుడున్న చోటే ఉంటే",
  "for the door alone": "ద్వారం ఒక్కదానికే",
  "Both fit.": "రెండూ పడతాయి.",
  "The door fits.": "ద్వారం పడుతుంది.",
  "The centre of the door is {n} from the {end} end, in pada {pada} ({deity}), in the exalted half.":
    "ద్వారం మధ్య బిందువు {end} వైపు చివర నుంచి {n} దూరంలో, {pada}వ పదంలో ({deity}), ఉచ్చ సగంలో ఉంది.",
  "The centre of the door is {n} from the {end} end, in pada {pada} ({deity}).": "ద్వారం మధ్య బిందువు {end} వైపు చివర నుంచి {n} దూరంలో, {pada}వ పదంలో ({deity}) ఉంది.",
  "The staircase stops {n} short of the door.": "ద్వారానికి {n} ముందే మెట్లు ముగుస్తాయి.",
  "The staircase covers the door's place.": "మెట్లు ద్వారం చోటును కప్పేశాయి.",
  "The centre of the door has to lie between {a} and {b} from the {end} end, and the staircase takes the first {n} of the wall.":
    "ద్వారం మధ్య బిందువు {end} వైపు చివర నుంచి {a}, {b} మధ్య ఉండాలి; మెట్లు గోడలో మొదటి {n} తీసుకుంటున్నాయి.",
  "The centre of the door has to lie between {a} and {b} from the {end} end, and the staircase takes the last {n} of the wall.":
    "ద్వారం మధ్య బిందువు {end} వైపు చివర నుంచి {a}, {b} మధ్య ఉండాలి; మెట్లు గోడలో చివరి {n} తీసుకుంటున్నాయి.",
  "Slide the staircase towards the corner of the plot, or make the front wall longer: with the staircase where it is now, both fit from {n}.":
    "మెట్లను స్థలం మూల వైపు జరపండి, లేదా ముందు గోడ పొడవు పెంచండి: మెట్లు ఇప్పుడున్న చోటే ఉన్నా, గోడ పొడవు {n} లేదా అంతకంటే ఎక్కువైతే రెండూ పడతాయి.",
  "Slide the staircase towards the corner of the plot, or make the front wall longer.": "మెట్లను స్థలం మూల వైపు జరపండి, లేదా ముందు గోడ పొడవు పెంచండి.",
  "This wall is too short.": "ఈ గోడ పొడవు సరిపోదు.",
  "A {n} door cannot sit in the agreed place on it. Make the wall longer.": "{n} వెడల్పు ద్వారం ఇందులో ఒప్పుకున్న చోట పట్టదు. గోడ పొడవు పెంచండి.",
  "Guides put the outside staircase of {facing} house at the {place}.": "{facing} ఇంటికి వ్యాసాలు బయటి మెట్లకు చెప్పే చోటు: {place}.",
  "Guides put the outside staircase of {facing} house at the {place} ({second} is the other choice).":
    "{facing} ఇంటికి వ్యాసాలు బయటి మెట్లకు చెప్పే చోటు: {place} (ఇంకో ఎంపిక: {second}).",
  "The door goes at {where}.": "ద్వారం చోటు: {where}.",

  /* stays or moves */
  "Stays or moves?": "మారుతుందా, మారదా?",
  "Think of the same home on a north-facing plot and then on a south-facing plot. For each part, decide first, then tap. A rule that names a direction keeps its place. A rule that names the road side moves with the road.":
    "ఒకే ఇంటిని ముందు ఉత్తర ముఖం స్థలంలో, తర్వాత దక్షిణ ముఖం స్థలంలో ఊహించుకోండి. ఒక్కో భాగానికి ముందు మీరు నిర్ణయించుకుని, తర్వాత తాకండి. దిక్కు చెప్పే నియమం ఉన్నది చోటు మారదు. రోడ్డు వైపు చెప్పే నియమం ఉన్నది రోడ్డుతో పాటు మారుతుంది.",
  Stays: "మారదు",
  "Moves with the road": "రోడ్డుతో మారుతుంది",
  "Sump and borewell": "సంపు, బోరు",
  "The sides that get more open space": "ఎక్కువ ఖాళీ జాగా ఉండే వైపులు",
  "It is always on the road side, and every side has its own good place. North wall: {north}. East wall: {east}, counted from the north-east corner. South wall: {south}. West wall: {west}.":
    "అది ఎప్పుడూ రోడ్డు వైపే ఉంటుంది, ప్రతి వైపుకూ దానికంటూ ఒక మంచి చోటు ఉంది. ఉత్తర గోడ: {north}. తూర్పు గోడ: ఈశాన్య మూల నుంచి లెక్కిస్తే {east}. దక్షిణ గోడ: {south}. పడమర గోడ: {west}.",
  "It follows the road and sits in the exalted half of that side: towards the north-east on a north or an east side, towards the south-east on a south side, towards the north-west on a west side.":
    "అది రోడ్డు ఉన్న వైపే వస్తుంది, ఆ వైపు ఉచ్చ సగంలో ఉంటుంది: ఉత్తరం లేదా తూర్పు వైపు అయితే ఈశాన్యానికి దగ్గరగా, దక్షిణం వైపు అయితే ఆగ్నేయానికి దగ్గరగా, పడమర వైపు అయితే వాయవ్యానికి దగ్గరగా.",
  "North-facing: the {north}. East-facing: the {east}. South-facing and west-facing: the {south}.": "ఉత్తర ముఖం: {north}. తూర్పు ముఖం: {east}. దక్షిణ ముఖం, పడమర ముఖం: {south}.",
  "More on the north than on the south and more on the east than on the west, whichever side the road is on. On a south- or west-facing plot that puts the larger open space at the back. On a small plot with a staircase in front it cannot always be kept, and the plan maker says so.":
    "రోడ్డు ఏ వైపు ఉన్నా, దక్షిణం కంటే ఉత్తరం వైపు, పడమర కంటే తూర్పు వైపు ఎక్కువ ఖాళీ ఉండాలి. దక్షిణ ముఖం, పడమర ముఖం స్థలాలలో దానివల్ల ఎక్కువ ఖాళీ జాగా వెనుక వైపు వస్తుంది. ముందు మెట్లు ఉన్న చిన్న స్థలంలో ఇది ప్రతిసారీ కుదరదు; అప్పుడు ప్లాన్ మేకర్ ఆ సంగతి చెబుతుంది.",
  "It goes in the north, the north-east or the east of the plot, whichever side the road is on.": "రోడ్డు ఏ వైపు ఉన్నా, అది స్థలం ఉత్తరంలో, ఈశాన్యంలో లేదా తూర్పులో ఉంటుంది.",
  "✓ Right.": "✓ సరైనదే.",
  "✗ Not quite.": "✗ ఇది కాదు.",
  "It stays.": "అది మారదు.",
  "It moves.": "అది మారుతుంది.",
  "Ten parts of a plan.": "ప్లాన్‌లోని పది భాగాలు.",
  "{n} of {all} right": "{all}లో {n} సరైనవి",
  "{n} of {all} right. That is all ten.": "{all}లో {n} సరైనవి. పది భాగాలూ పూర్తయ్యాయి.",
  "Start again": "మళ్లీ మొదలుపెట్టండి",
};
