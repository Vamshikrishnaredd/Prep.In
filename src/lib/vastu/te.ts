// The texts of rules.ts in Telugu. The key is the English text exactly as it stands in rules.ts.
// Change a rule there and here together: node scripts/check-telugu.cjs fails when a text has no Telugu version, or when
// its numbers or directions differ.
// A key such as "pada|Indra" is for one use of a word only: t("Indra", undefined, "pada").

import { fill, type Values, type Words } from "@/lib/i18n";
import { UI_TE } from "@/lib/te-ui";

export const RULES_TE: Words = {
  /* ------------------------------------------------------------------ directions */
  North: "ఉత్తరం",
  "North-east": "ఈశాన్యం",
  East: "తూర్పు",
  "South-east": "ఆగ్నేయం",
  South: "దక్షిణం",
  "South-west": "నైరుతి",
  West: "పడమర",
  "North-west": "వాయవ్యం",
  Centre: "మధ్య",
  north: "ఉత్తరం",
  "north-east": "ఈశాన్యం",
  east: "తూర్పు",
  "south-east": "ఆగ్నేయం",
  south: "దక్షిణం",
  "south-west": "నైరుతి",
  west: "పడమర",
  "north-west": "వాయవ్యం",
  centre: "మధ్య",
  Uttara: "ఉత్తర",
  Ishanya: "ఈశాన్య",
  Purva: "పూర్వ",
  Agneya: "ఆగ్నేయ",
  Dakshina: "దక్షిణ",
  Nairutya: "నైరుత్య",
  Paschima: "పశ్చిమ",
  // rules.ts names these two halves with the Sanskrit word for west; these pages say పడమర everywhere.
  "పశ్చిమ వాయవ్యం": "పడమర వాయవ్యం",
  "పశ్చిమ నైరుతి": "పడమర నైరుతి",
  Vayavya: "వాయవ్య",
  Brahmasthana: "బ్రహ్మస్థానం",

  Kubera: "కుబేరుడు",
  "Ishana (Shiva)": "ఈశానుడు (శివుడు)",
  Indra: "ఇంద్రుడు",
  Agni: "అగ్ని",
  Yama: "యముడు",
  Nirriti: "నిరృతి",
  Varuna: "వరుణుడు",
  Vayu: "వాయుదేవుడు",
  Brahma: "బ్రహ్మ",
  wealth: "సంపద",
  "knowledge and worship": "జ్ఞానం, పూజ",
  "the gods; rain": "దేవతలు, వర్షం",
  fire: "నిప్పు",
  "death and law": "మరణం, ధర్మం",
  dissolution: "లయం (అంతం)",
  "the waters": "నీళ్లు",
  wind: "గాలి",
  creation: "సృష్టి",
  "Kubera, lord of wealth": "కుబేరుడు, సంపదకు అధిపతి",
  "Ishana (Shiva), lord of knowledge and worship": "ఈశానుడు (శివుడు), జ్ఞానానికీ పూజకూ అధిపతి",
  "Indra, lord of the gods; rain": "ఇంద్రుడు, దేవతలకూ వర్షానికీ అధిపతి",
  "Agni, lord of fire": "అగ్ని, నిప్పుకు అధిపతి",
  "Yama, lord of death and law": "యముడు, మరణానికీ ధర్మానికీ అధిపతి",
  "Nirriti, lord of dissolution": "నిరృతి, లయానికి (అంతానికి) అధిపతి",
  "Varuna, lord of the waters": "వరుణుడు, నీళ్లకు అధిపతి",
  "Vayu, lord of wind": "వాయుదేవుడు, గాలికి అధిపతి",
  "Brahma, lord of creation": "బ్రహ్మ, సృష్టికి అధిపతి",

  "Mercury (Budha)": "బుధుడు",
  "Jupiter (Guru)": "గురువు (బృహస్పతి)",
  "Sun (Surya)": "సూర్యుడు",
  "Venus (Shukra)": "శుక్రుడు",
  "Mars (Kuja)": "కుజుడు (అంగారకుడు)",
  Rahu: "రాహువు",
  "Saturn (Shani)": "శని",
  "Moon (Chandra)": "చంద్రుడు",
  "Water (jala)": "నీరు (జలం)",
  "Fire (agni)": "నిప్పు (అగ్ని)",
  "Earth (prithvi)": "భూమి (పృథ్వి)",
  "Air (vayu)": "గాలి (వాయువు)",
  "Space (akasha)": "ఆకాశం",
  Water: "నీరు",
  Fire: "నిప్పు",
  Earth: "భూమి",
  Air: "గాలి",
  Space: "ఆకాశం",

  "Kept open and low. More open ground is left here than on the south.": "ఈ వైపు ఖాళీగా, పల్లంగా ఉంచుతారు. దక్షిణం కంటే ఇక్కడ ఎక్కువ ఖాళీ జాగా వదులుతారు.",
  "The most sacred corner: the lowest, lightest and most open part of plot and house.":
    "అన్నిటికంటే పవిత్రమైన మూల. స్థలంలోనూ ఇంట్లోనూ అన్నిటికంటే పల్లంగా, తేలికగా, ఖాళీగా ఉండాల్సిన భాగం ఇది.",
  "Kept open and low so the morning sun reaches the house. More open ground here than on the west.":
    "ఉదయపు ఎండ ఇంట్లోకి రావడానికి ఈ వైపు ఖాళీగా, పల్లంగా ఉంచుతారు. పడమర కంటే ఇక్కడ ఎక్కువ ఖాళీ జాగా వదులుతారు.",
  "The fire corner.": "ఇది అగ్ని మూల.",
  "Kept closed, high and heavy. The least open ground is left here.":
    "ఈ వైపు మూసి, ఎత్తుగా, బరువుగా ఉంచుతారు. అన్ని వైపుల కంటే ఇక్కడే తక్కువ ఖాళీ జాగా వదులుతారు.",
  "The heaviest, highest and most closed corner of plot and house.": "స్థలంలోనూ ఇంట్లోనూ అన్నిటికంటే బరువుగా, ఎత్తుగా, మూసి ఉండాల్సిన మూల ఇది.",
  "Kept higher and more closed than the east.": "తూర్పు కంటే ఎత్తుగా, ఎక్కువ మూసి ఉంచుతారు.",
  "The corner of movement: things that come and go.": "కదలికల మూల: వచ్చి పోయే వాటికి అనువైనది.",
  "The centre of the house is kept open, clean and free of load.": "ఇంటి మధ్య భాగాన్ని ఖాళీగా, శుభ్రంగా, బరువు లేకుండా ఉంచుతారు.",

  Entrance: "ప్రవేశం",
  "Living room": "హాలు",
  "Sump or borewell (second choice)": "సంపు లేదా బోరు (రెండో ఎంపిక)",
  Balconies: "బాల్కనీలు",
  "Locker that opens north": "ఉత్తరం వైపు తెరుచుకునే లాకర్",
  Toilets: "టాయిలెట్లు",
  Staircase: "మెట్లు",
  Kitchen: "వంటగది",
  "Heavy storage": "బరువైన సామాను",
  "Pooja room": "పూజ గది",
  "Borewell, well or sump": "బోరు, బావి లేదా సంపు",
  "Open space, tulsi": "ఖాళీ జాగా, తులసి",
  "Overhead tank": "ఓవర్‌హెడ్ ట్యాంక్",
  "Septic tank": "సెప్టిక్ ట్యాంక్",
  "Master bedroom": "మాస్టర్ బెడ్‌రూమ్",
  "Car parking": "కారు పార్కింగ్",
  Windows: "కిటికీలు",
  Study: "చదువుల గది",
  "Tall trees close to the house": "ఇంటికి దగ్గరగా ఎత్తైన చెట్లు",
  "Car parking (second choice)": "కారు పార్కింగ్ (రెండో ఎంపిక)",
  "Borewell or sump": "బోరు లేదా సంపు",
  Bedrooms: "పడక గదులు",
  "Store room": "స్టోర్ రూమ్",
  "Overhead tank (second choice)": "ఓవర్‌హెడ్ ట్యాంక్ (రెండో ఎంపిక)",
  "Tall trees": "ఎత్తైన చెట్లు",
  "Large openings": "పెద్ద కిటికీలు, పెద్ద తలుపులు",
  "The tallest part of the building": "భవనంలో అన్నిటికంటే ఎత్తైన భాగం",
  "Cuts and open pits": "మూల కోత, తెరిచి ఉన్న గుంతలు",
  Dining: "భోజనాల గది",
  "Borewell or sump (most guides)": "బోరు లేదా సంపు (ఎక్కువ వ్యాసాల ప్రకారం)",
  "Guest room": "అతిథి గది",
  "Kitchen (second choice)": "వంటగది (రెండో ఎంపిక)",
  "Grain store": "ధాన్యం నిల్వ",
  "Open hall": "విశాలమైన ఖాళీ హాలు",
  Courtyard: "మండువా (లోపలి వాకిలి)",
  "Heavy walls": "బరువైన గోడలు",
  "Pits and tanks": "గుంతలు, ట్యాంకులు",

  /* ------------------------------------------------------------------ how well something suits */
  Best: "ఉత్తమం",
  Good: "మంచిది",
  Acceptable: "పర్వాలేదు",
  Avoid: "వద్దు",
  Never: "ఎప్పుడూ వద్దు",

  /* ------------------------------------------------------------------ rooms */
  "North, east or north-east, so the hall takes the entrance and the morning light. Heavy seating goes on the south and west walls so people sit facing north or east.":
    "ఉత్తరం, తూర్పు లేదా ఈశాన్యం. అప్పుడు ప్రవేశమూ ఉదయపు వెలుగూ హాలుకే వస్తాయి. బరువైన సోఫాలు దక్షిణ, పడమర గోడల వైపు వేస్తారు. అలా కూర్చున్నవాళ్లు ఉత్తరం లేదా తూర్పు వైపు చూస్తారు.",
  "One guide prefers the north-west for north- and east-facing houses.": "ఉత్తర ముఖం, తూర్పు ముఖం ఇళ్లలో హాలు వాయవ్యంలో ఉండాలని ఒక వ్యాసం చెబుతుంది.",
  "No old text that was read names a living room.": "చదివిన ప్రాచీన గ్రంథాలలో ఏదీ హాలు గురించి చెప్పలేదు.",
  common: "ఎక్కువ వ్యాసాలు",
  "West is named most often, next to the kitchen. People eat facing east or north.":
    "ఎక్కువగా చెప్పేది పడమర, వంటగది పక్కన. తూర్పు లేదా ఉత్తరం వైపు చూస్తూ భోజనం చేస్తారు.",
  "Guides differ: west, north-west, east and south-east are all listed. Two guides say not in the centre of the house; one allows it.":
    "వ్యాసాలు ఒకేలా చెప్పవు: పడమర, వాయవ్యం, తూర్పు, ఆగ్నేయం అన్నీ చెప్పారు. ఇంటి మధ్యలో వద్దని రెండు వ్యాసాలు చెబుతాయి; ఒకటి ఒప్పుకుంటుంది.",
  "West in the Agni Purana (106.18–19), the Narada Samhita (chapter 31) and the sixteen-room verse of Vishvakarma. The Mayamata (27.114–119) puts it on the south side beside its south-east kitchen, and the Manasara (36.26–41) in the south or south-west. On which way to face, the Manu Smriti (2.52) gives a result for every side and forbids none: east long life, south fame, west wealth, north truth.":
    "అగ్ని పురాణం (106.18–19), నారద సంహిత (31వ అధ్యాయం), విశ్వకర్మ పదహారు గదుల శ్లోకం భోజనాల గదిని పడమరలో ఉంచాయి. మయమతం (27.114–119) దాన్ని తన ఆగ్నేయ వంటగది పక్కన, దక్షిణం వైపు ఉంచుతుంది. మానసారం (36.26–41) దక్షిణంలో లేదా నైరుతిలో ఉంచుతుంది. ఏ వైపు చూస్తూ తినాలి అనే విషయంలో మను స్మృతి (2.52) ప్రతి దిక్కుకూ ఒక ఫలితం చెబుతుంది, దేన్నీ నిషేధించదు: తూర్పు దీర్ఘాయుష్షు, దక్షిణం కీర్తి, పడమర సంపద, ఉత్తరం సత్యం.",
  "Agni Purana 106.18–19 and others (west); common": "అగ్ని పురాణం 106.18–19, మరికొన్ని గ్రంథాలు (పడమర); ఎక్కువ వ్యాసాలు",
  "South-east, the fire corner. North-west is the usual second choice. Never the north-east.":
    "ఆగ్నేయం, అంటే అగ్ని మూల. సాధారణంగా రెండో ఎంపిక వాయవ్యం. ఈశాన్యంలో మాత్రం ఎప్పుడూ వద్దు.",
  "One guide calls an east kitchen very favourable; two tell you to avoid the north.":
    "తూర్పు వంటగది చాలా మంచిదని ఒక వ్యాసం చెబుతుంది; ఉత్తరం వద్దని రెండు వ్యాసాలు చెబుతాయి.",
  "South-east in the Brihat Samhita (53.118), the Matsya Purana (256.33–35), the Agni Purana (106.18–19), the Garuda Purana (1.46.14–17), the Narada Samhita and the Vishvakarma verse. The two South Indian texts allow another place: the Mayamata has a south-east kitchen in one layout (27.114–119) but also calls a cooking place in the north-east good for all (27.100), and the Manasara (36.26) puts the kitchen in the north or north-east. Telugu practice and every present-day guide that was read rule the north-east out.":
    "బృహత్ సంహిత (53.118), మత్స్య పురాణం (256.33–35), అగ్ని పురాణం (106.18–19), గరుడ పురాణం (1.46.14–17), నారద సంహిత, విశ్వకర్మ శ్లోకం: అన్నీ వంటగదిని ఆగ్నేయంలో ఉంచాయి. రెండు దక్షిణ భారత గ్రంథాలు మరో చోటును కూడా ఒప్పుకుంటాయి: మయమతం ఒక నమూనాలో వంటగదిని ఆగ్నేయంలో ఉంచుతుంది (27.114–119), కానీ ఈశాన్యంలో వంట చేసే చోటు అందరికీ మంచిదని కూడా చెబుతుంది (27.100). మానసారం (36.26) వంటగదిని ఉత్తరంలో లేదా ఈశాన్యంలో ఉంచుతుంది. తెలుగువారి ఆచారమూ, చదివిన నేటి వ్యాసాలన్నీ ఈశాన్యం వద్దనే చెబుతాయి.",
  "BS 53.118 (kitchen in the south-east); common": "బృహత్ సంహిత 53.118 (వంటగది ఆగ్నేయంలో); ఎక్కువ వ్యాసాలు",
  "North-east first, then north or east. West is a last resort. Not under a staircase and not beside, above or below a toilet. The ground floor is preferred.":
    "ముందు ఈశాన్యం, తర్వాత ఉత్తరం లేదా తూర్పు. వేరే దారి లేకపోతేనే పడమర. మెట్ల కింద వద్దు; టాయిలెట్ పక్కన, పైన, కింద కూడా వద్దు. కింది అంతస్తులో ఉంటే మేలు.",
  "North-east in the Brihat Samhita (53.118), the Matsya Purana (256.33–35), the Agni Purana (106.18–19), the Mayamata (27.114–119) and the Vishvakarma verse.":
    "బృహత్ సంహిత (53.118), మత్స్య పురాణం (256.33–35), అగ్ని పురాణం (106.18–19), మయమతం (27.114–119), విశ్వకర్మ శ్లోకం: అన్నీ పూజ గదిని ఈశాన్యంలో ఉంచాయి.",
  "BS 53.118 (shrine in the north-east); common": "బృహత్ సంహిత 53.118 (పూజా స్థలం ఈశాన్యంలో); ఎక్కువ వ్యాసాలు",
  "South-west, the heaviest corner, for the head of the family. South is the next choice. Not the north-east or south-east.":
    "నైరుతి, అంటే అన్నిటికంటే బరువైన మూల, ఇంటి యజమానికి. తర్వాతి ఎంపిక దక్షిణం. ఈశాన్యం, ఆగ్నేయం వద్దు.",
  "No old text that was read puts the bed in the south-west. The Agni Purana (106.18–19), the Narada Samhita and the Vishvakarma verse put sleeping in the south and give the south-west to weapons; the Brihat Samhita and the Matsya Purana give it to household goods. The Manasara (36.26–41) puts bedrooms on the east side. The south-west bedroom is present-day and Telugu practice.":
    "చదివిన ప్రాచీన గ్రంథాలలో ఏదీ పడకను నైరుతిలో ఉంచలేదు. అగ్ని పురాణం (106.18–19), నారద సంహిత, విశ్వకర్మ శ్లోకం పడకను దక్షిణంలో ఉంచి, నైరుతిని ఆయుధాలకు ఇచ్చాయి. బృహత్ సంహిత, మత్స్య పురాణం నైరుతిని ఇంటి సామానుకు ఇచ్చాయి. మానసారం (36.26–41) పడక గదులను తూర్పు వైపు ఉంచుతుంది. నైరుతిలో పడక గది అనేది నేటి ఆచారం, తెలుగువారి ఆచారం.",
  "common; Telugu": "ఎక్కువ వ్యాసాలు; తెలుగువారి ఆచారం",
  Bedroom: "పడక గది",
  "Children's and other bedrooms go in the west or north-west; south is fine. The south-east is avoided.":
    "పిల్లల గదులు, మిగతా పడక గదులు పడమరలో లేదా వాయవ్యంలో ఉంటాయి; దక్షిణం కూడా పర్వాలేదు. ఆగ్నేయం వద్దు.",
  "For children, some guides also allow east and north; opinions on the north-east differ.":
    "పిల్లల గదికి తూర్పు, ఉత్తరం కూడా కొన్ని వ్యాసాలు ఒప్పుకుంటాయి; ఈశాన్యం గురించి అభిప్రాయాలు వేరువేరుగా ఉన్నాయి.",
  "The Agni Purana, the Narada Samhita and the Vishvakarma verse name one sleeping place, the south. The Vishvakarma verse adds a couple's room between the north-west and the north, and the Manasara (36.26–41) puts bedrooms on the east side.":
    "అగ్ని పురాణం, నారద సంహిత, విశ్వకర్మ శ్లోకం పడకకు ఒకే చోటు చెబుతాయి: దక్షిణం. విశ్వకర్మ శ్లోకం వాయవ్యానికీ ఉత్తరానికీ మధ్య దంపతుల గదిని కూడా చెబుతుంది. మానసారం (36.26–41) పడక గదులను తూర్పు వైపు ఉంచుతుంది.",
  "North-west, the corner of movement. Not the south-west, which is kept for the owner.":
    "వాయవ్యం, అంటే కదలికల మూల. నైరుతి వద్దు, అది యజమాని కోసం ఉంచుతారు.",
  "The Garuda Purana (1.46.14–17) puts the guest house in the south, with a bed and a seat. No old text that was read names the north-west for guests.":
    "గరుడ పురాణం (1.46.14–17) అతిథి గృహాన్ని దక్షిణంలో, పడకతోనూ ఆసనంతోనూ ఉంచుతుంది. చదివిన ప్రాచీన గ్రంథాలలో ఏదీ అతిథులకు వాయవ్యం చెప్పలేదు.",
  "Toilet and bath": "టాయిలెట్, స్నానాల గది",
  "North-west first, then west. Never the north-east or the centre; not the south-west corner. No wall shared with the kitchen or the pooja room, and not above or below them.":
    "ముందు వాయవ్యం, తర్వాత పడమర. ఈశాన్యంలో, ఇంటి మధ్యలో ఎప్పుడూ వద్దు; నైరుతి మూల కూడా వద్దు. వంటగదితో గానీ పూజ గదితో గానీ ఒకే గోడ పంచుకోకూడదు; వాటి పైన గానీ కింద గానీ ఉండకూడదు.",
  "The strip just south of the south-west corner is recommended by some present-day schools and avoided by others. South-east is 'acceptable' in one guide and 'avoid' in another. East is allowed by two charts and avoided by a third.":
    "నైరుతి మూలకు కాస్త దక్షిణంగా ఉండే పట్టీని కొన్ని నేటి సంప్రదాయాలు సూచిస్తాయి, మరికొన్ని వద్దంటాయి. ఆగ్నేయం ఒక వ్యాసంలో ‘పర్వాలేదు’, మరో దానిలో ‘వద్దు’. తూర్పును రెండు పట్టికలు ఒప్పుకుంటాయి, మూడోది వద్దంటుంది.",
  "The old texts keep the two apart. Bathing is in the east (Narada Samhita, chapter 31; Vishvakarma verse), in the north (Manasara 36.26–41) or outside the house (Matsya Purana 256.33–35). The privy is placed only in the Vishvakarma verse: between the south and the south-west. The Narada Samhita's list, read the same way round, has urine in the same place. No old text that was read puts a toilet in the north-west or west: that is present-day practice.":
    "ప్రాచీన గ్రంథాలు ఈ రెండిటినీ వేరుగా ఉంచుతాయి. స్నానం తూర్పులో (నారద సంహిత, 31వ అధ్యాయం; విశ్వకర్మ శ్లోకం), ఉత్తరంలో (మానసారం 36.26–41) లేదా ఇంటి బయట (మత్స్య పురాణం 256.33–35). మరుగుదొడ్డికి చోటు చెప్పింది విశ్వకర్మ శ్లోకం ఒక్కటే: దక్షిణానికీ నైరుతికీ మధ్య. నారద సంహిత జాబితాను అదే వరుసలో చదివితే మూత్రానికి అదే చోటు వస్తుంది. చదివిన ప్రాచీన గ్రంథాలలో ఏదీ టాయిలెట్‌ను వాయవ్యంలో గానీ పడమరలో గానీ ఉంచలేదు: అది నేటి ఆచారం.",
  "common; Telugu (north-west or west)": "ఎక్కువ వ్యాసాలు; తెలుగువారి ఆచారం (వాయవ్యం లేదా పడమర)",
  "South-west, south or west, where weight belongs. Grain and valuables were kept in the north-west in the old text.":
    "నైరుతి, దక్షిణం లేదా పడమర: బరువు ఉండాల్సిన చోటు. ప్రాచీన గ్రంథంలో ధాన్యమూ విలువైన వస్తువులూ వాయవ్యంలో ఉంచేవారు.",
  "Household goods in the south-west: Brihat Samhita (53.118), Matsya Purana (256.33–35). Weapons in the south-west: Agni Purana (106.18–19), Garuda Purana (1.46.14–17), Narada Samhita, Vishvakarma verse. Grain in the north-west: Brihat Samhita, Matsya Purana, Agni Purana, Narada Samhita, Vishvakarma verse. Valuables go with the grain in the north-west in the Brihat Samhita and the Matsya Purana, and in the north in the Agni Purana (106.18–19), the Mayamata (27.114–119), the Manasara (36.26–41) and the Vishvakarma verse. The Garuda Purana also puts its storehouse in the north.":
    "ఇంటి సామాను నైరుతిలో: బృహత్ సంహిత (53.118), మత్స్య పురాణం (256.33–35). ఆయుధాలు నైరుతిలో: అగ్ని పురాణం (106.18–19), గరుడ పురాణం (1.46.14–17), నారద సంహిత, విశ్వకర్మ శ్లోకం. ధాన్యం వాయవ్యంలో: బృహత్ సంహిత, మత్స్య పురాణం, అగ్ని పురాణం, నారద సంహిత, విశ్వకర్మ శ్లోకం. విలువైన వస్తువులు బృహత్ సంహితలో, మత్స్య పురాణంలో ధాన్యంతో పాటు వాయవ్యంలో ఉంటాయి; అగ్ని పురాణం (106.18–19), మయమతం (27.114–119), మానసారం (36.26–41), విశ్వకర్మ శ్లోకంలో ఉత్తరంలో ఉంటాయి. గరుడ పురాణం కూడా తన నిల్వ గదిని ఉత్తరంలో ఉంచుతుంది.",
  "BS 53.118 (household goods south-west; treasury and granary north-west); common":
    "బృహత్ సంహిత 53.118 (ఇంటి సామాను నైరుతి; ధనం, ధాన్యం వాయవ్యం); ఎక్కువ వ్యాసాలు",
  "Staircase (inside)": "మెట్లు (ఇంటి లోపల)",
  "South or west side of the house. Never the north-east or the centre. Climb towards the south or the west and turn clockwise.":
    "ఇంటి దక్షిణం లేదా పడమర వైపు. ఈశాన్యంలో, మధ్యలో ఎప్పుడూ వద్దు. దక్షిణం లేదా పడమర వైపు ఎక్కుతూ, సవ్య దిశలో (గడియారం ముల్లు తిరిగే వైపు) తిరగాలి.",
  "Most guides name the south-west first; one Telugu guide counts the exact south-west corner as bad and prefers the middle of the west or south side. South and west satisfy both.":
    "ఎక్కువ వ్యాసాలు ముందుగా నైరుతిని చెబుతాయి; ఒక తెలుగు వ్యాసం సరిగ్గా నైరుతి మూలను చెడ్డదిగా లెక్కించి, పడమర లేదా దక్షిణం వైపు మధ్య భాగాన్ని ఇష్టపడుతుంది. దక్షిణం, పడమర రెండు అభిప్రాయాలకూ సరిపోతాయి.",
  "The Mayamata (21.94–95) gives two rules: the number of steps is odd, and the climb turns clockwise; it says the reverse brings ruin. No old text that was read says on which side of the house a staircase stands.":
    "మయమతం (21.94–95) రెండు నియమాలు చెబుతుంది: మెట్ల సంఖ్య బేసి, ఎక్కడం సవ్య దిశలో; దీనికి వ్యతిరేకంగా ఉంటే నాశనం అంటుంది. మెట్లు ఇంటికి ఏ వైపు ఉండాలో చదివిన ప్రాచీన గ్రంథాలలో ఏదీ చెప్పలేదు.",
  "Mayamata 21.94–95 (odd number of steps, clockwise climb); common; Telugu":
    "మయమతం 21.94–95 (బేసి సంఖ్యలో మెట్లు, సవ్య దిశలో ఎక్కడం); ఎక్కువ వ్యాసాలు; తెలుగువారి ఆచారం",
  "East, north or north-east, with the reader facing east or north.": "తూర్పు, ఉత్తరం లేదా ఈశాన్యం; చదివేవారు తూర్పు లేదా ఉత్తరం వైపు చూస్తూ కూర్చోవాలి.",
  "One guide prefers the west or south-west for a study.": "చదువుల గదికి ఒక వ్యాసం పడమర లేదా నైరుతిని ఇష్టపడుతుంది.",
  "The Vishvakarma verse puts the room for study between the south-west and the west. No old text that was read names the north or the east for it.":
    "విశ్వకర్మ శ్లోకం చదువుల గదిని నైరుతికీ పడమరకూ మధ్య ఉంచుతుంది. చదివిన ప్రాచీన గ్రంథాలలో ఏదీ దీనికి ఉత్తరం గానీ తూర్పు గానీ చెప్పలేదు.",
  "Utility and wash": "యుటిలిటీ (కడిగే చోటు)",
  "North-west, or south-east beside the kitchen. The washing machine is placed in one of these two.":
    "వాయవ్యం, లేదా వంటగది పక్కన ఆగ్నేయం. వాషింగ్ మెషీన్ ఈ రెండిటిలో ఒక చోట పెడతారు.",
  "No old text that was read names this room.": "చదివిన ప్రాచీన గ్రంథాలలో ఏదీ ఈ గది గురించి చెప్పలేదు.",
  "common (washing machine); no rule found for the room itself": "ఎక్కువ వ్యాసాలు (వాషింగ్ మెషీన్); గదికి మాత్రం నియమం దొరకలేదు",

  /* ------------------------------------------------------------------ things on the plot */
  "Water under the ground belongs in the north-east, then north or east. Keep the pit clear of the compound wall and of the house wall, and dig it before the house is built.":
    "భూమి లోపలి నీటికి ముందు ఈశాన్యం, తర్వాత ఉత్తరం లేదా తూర్పు. గుంత ప్రహరీ గోడకూ ఇంటి గోడకూ తగలకుండా దూరంగా ఉండాలి; ఇల్లు కట్టకముందే తవ్వాలి.",
  "The old text counts north and north-east as the only good directions and east as bad; present-day guides accept east. One guide accepts the fifth part of the west side. One opened source says not to dig on the exact corner point but a little to the north or east of it. Many consultants also keep the pit off the line joining the north-east and south-west corners: that advice was seen only in search summaries, not in an opened source.":
    "ప్రాచీన గ్రంథం ఉత్తరం, ఈశాన్యం మాత్రమే మంచి దిక్కులని, తూర్పు చెడ్డదని చెబుతుంది; నేటి వ్యాసాలు తూర్పును ఒప్పుకుంటాయి. ఒక వ్యాసం పడమర వైపు ఐదో భాగాన్ని ఒప్పుకుంటుంది. చదివిన ఒక వ్యాసం సరిగ్గా మూల బిందువు మీద కాకుండా, దానికి కొంచెం ఉత్తరంగా లేదా తూర్పుగా తవ్వాలని చెబుతుంది. చాలామంది వాస్తు సలహాదారులు ఈశాన్య, నైరుతి మూలలను కలిపే గీత మీద గుంత పడకుండా చూస్తారు: ఈ సలహా వెతుకులాట ఫలితాల సారాంశాలలో మాత్రమే కనిపించింది, తెరిచి చదివిన వ్యాసంలో కాదు.",
  "Brihat Samhita 53.119 gives a result for water in each of the eight directions: north and north-east good, the other six bad. The Mayamata puts the well in the north-east (23.86, 27.117, 29.54). The Matsya Purana (256.33–35) keeps water beside the kitchen, on its north. One text differs: the Manasara (36.26–41), as translated, puts wells at the south-east.":
    "బృహత్ సంహిత 53.119 ఎనిమిది దిక్కులలో నీటికి ఒక్కో ఫలితం చెబుతుంది: ఉత్తరం, ఈశాన్యం మంచివి, మిగతా ఆరు చెడ్డవి. మయమతం బావిని ఈశాన్యంలో ఉంచుతుంది (23.86, 27.117, 29.54). మత్స్య పురాణం (256.33–35) నీటిని వంటగది పక్కన, దానికి ఉత్తరంగా ఉంచుతుంది. ఒక గ్రంథం వేరుగా చెబుతుంది: ఆంగ్ల అనువాదం ప్రకారం మానసారం (36.26–41) బావులను ఆగ్నేయంలో ఉంచుతుంది.",
  "BS 53.119; common; Telugu (sump east or north, no pit in the east part of the south-east)":
    "బృహత్ సంహిత 53.119; ఎక్కువ వ్యాసాలు; తెలుగువారి ఆచారం (సంపు తూర్పున లేదా ఉత్తరాన; ఆగ్నేయంలోని తూర్పు భాగంలో గుంత వద్దు)",
  "On the roof over the south-west or the west, the heavy side; south is the second choice. Raise it a foot or two on a platform.":
    "డాబా మీద నైరుతి లేదా పడమర పైన, అంటే బరువు ఉండాల్సిన వైపు; రెండో ఎంపిక దక్షిణం. ఒకటి రెండు అడుగుల ఎత్తు దిమ్మ మీద పెట్టాలి.",
  "North-west: one guide allows a small tank, another treats it as a defect.": "వాయవ్యం: చిన్న ట్యాంకును ఒక వ్యాసం ఒప్పుకుంటుంది, మరొకటి దాన్ని దోషంగా లెక్కిస్తుంది.",
  "Not in any old text that was read. An overhead tank is a modern thing.": "చదివిన ఏ ప్రాచీన గ్రంథంలోనూ లేదు. ఓవర్‌హెడ్ ట్యాంక్ ఈ కాలపు వస్తువు.",
  "North-west, on the north side: divide the north side into nine parts and use the third part from the north-west corner. Long side east to west, a foot or two clear of the walls, never above plinth level.":
    "వాయవ్యం, ఉత్తరం వైపు: ఉత్తరం వైపును తొమ్మిది భాగాలు చేసి, వాయవ్య మూల నుంచి మూడో భాగం వాడాలి. పొడవు వైపు తూర్పు-పడమరగా ఉండాలి, గోడలకు ఒకటి రెండు అడుగుల దూరం ఉండాలి, ప్లింత్ (ఇంటి ఎత్తు దిమ్మ) మట్టం కంటే పైకి ఎప్పుడూ రాకూడదు.",
  "A Telugu newspaper column wants the middle of the north or the middle of the east side and rules out both the south-east and the north-west corner. The third-ninth position lies between the two views.":
    "ఒక తెలుగు పత్రిక వ్యాసం ఉత్తరం వైపు మధ్యలో లేదా తూర్పు వైపు మధ్యలో ఉండాలని, ఆగ్నేయ మూల, వాయవ్య మూల రెండూ వద్దని చెబుతుంది. తొమ్మిదిలో మూడో భాగం ఈ రెండు అభిప్రాయాలకూ మధ్యలో ఉంటుంది.",
  "Not in any old text that was read. A septic tank is a modern thing.": "చదివిన ఏ ప్రాచీన గ్రంథంలోనూ లేదు. సెప్టిక్ ట్యాంక్ ఈ కాలపు వస్తువు.",
  "North-west first, south-east second. Never the north-east. Park with the car facing north or east.":
    "ముందు వాయవ్యం, తర్వాత ఆగ్నేయం. ఈశాన్యంలో ఎప్పుడూ వద్దు. కారు ముఖం ఉత్తరం లేదా తూర్పు వైపు ఉండేలా నిలపాలి.",
  "South-west: one guide accepts it, one avoids it.": "నైరుతి: ఒక వ్యాసం ఒప్పుకుంటుంది, ఒకటి వద్దంటుంది.",
  "Not in any old text that was read. The nearest thing is the cowshed, which the Garuda Purana (1.46.14–17) puts in the north-west.":
    "చదివిన ఏ ప్రాచీన గ్రంథంలోనూ లేదు. దీనికి దగ్గరగా ఉండేది పశువుల కొట్టం; గరుడ పురాణం (1.46.14–17) దాన్ని వాయవ్యంలో ఉంచుతుంది.",

  /* ------------------------------------------------------------------ water in each direction */
  "More wealth": "ధన వృద్ధి",
  "More sons": "పుత్ర వృద్ధి",
  "Loss of sons": "పుత్ర నష్టం",
  "Danger from fire": "అగ్ని భయం",
  Enemies: "శత్రువులు",
  "Quarrels among the women": "స్త్రీల మధ్య కలహాలు",
  "Loss of the women's good name": "స్త్రీలకు అపకీర్తి",
  Poverty: "దారిద్ర్యం",

  /* ------------------------------------------------------------------ the 32 door positions */
  "from the north-east corner southwards": "ఈశాన్య మూల నుంచి దక్షిణం వైపు",
  "from the south-east corner westwards": "ఆగ్నేయ మూల నుంచి పడమర వైపు",
  "from the south-west corner northwards": "నైరుతి మూల నుంచి ఉత్తరం వైపు",
  "from the north-west corner eastwards": "వాయవ్య మూల నుంచి తూర్పు వైపు",
  "pada|Indra": "ఇంద్ర",
  "pada|Yama": "యమ",
  "pada|Varuna": "వరుణ",
  Shikhi: "శిఖి",
  Parjanya: "పర్జన్య",
  Jayanta: "జయంత",
  Mahendra: "మహేంద్ర",
  Surya: "సూర్య",
  Satya: "సత్య",
  Bhrisha: "భృశ",
  Antariksha: "అంతరిక్ష",
  Akasha: "ఆకాశ",
  Anila: "అనిల",
  Pusha: "పూష",
  Vitatha: "వితథ",
  Brihatkshata: "బృహత్‌క్షత",
  Grihakshata: "గృహక్షత",
  Gandharva: "గంధర్వ",
  Bhringaraja: "భృంగరాజ",
  Mriga: "మృగ",
  Pitri: "పితృ",
  Pitru: "పితృ",
  Dauvarika: "దౌవారిక",
  Sugriva: "సుగ్రీవ",
  Kusumadanta: "కుసుమదంత",
  Pushpadanta: "పుష్పదంత",
  Asura: "అసుర",
  Shosha: "శోష",
  Papayakshma: "పాపయక్ష్మ",
  Roga: "రోగ",
  Ahi: "అహి",
  Naga: "నాగ",
  Mukhya: "ముఖ్య",
  Bhallata: "భల్లాట",
  Soma: "సోమ",
  Bhujaga: "భుజగ",
  Aditi: "అదితి",
  Diti: "దితి",
  bad: "చెడ్డది",
  good: "మంచిది",
  mixed: "మిశ్రమం",
  fair: "మధ్యస్థం",
  worst: "అత్యంత చెడ్డది",
  "Injury from fire": "అగ్ని వల్ల హాని",
  "Birth of daughters": "స్త్రీ సంతానం",
  "Great wealth": "అధిక ధనం",
  "Friendship of the ruler": "రాజు స్నేహం",
  "More anger": "కోపం పెరగడం",
  Untruthfulness: "అసత్యం",
  Cruelty: "క్రూరత్వం",
  Theft: "దొంగతనం",
  "Few sons": "పుత్రులు తక్కువ",
  Servitude: "దాసత్వం",
  "Loss of standing": "హోదా తగ్గడం",
  "Plenty of food and drink, and more sons": "అన్నపానాల సమృద్ధి, పుత్ర వృద్ధి",
  Anger: "కోపం",
  Ingratitude: "కృతఘ్నత",
  "Loss of sons and of valour": "పుత్ర నష్టం, పరాక్రమ నష్టం",
  "Suffering of the sons": "పుత్రులకు పీడ",
  "More enemies": "శత్రు వృద్ధి",
  "Want of wealth and sons": "ధనమూ పుత్రులూ లేకపోవడం",
  "More sons, wealth and strength": "పుత్రులు, ధనం, బలం పెరగడం",
  Opulence: "ధన సంపద",
  "Fear from rulers": "రాజ భయం",
  "Loss of wealth": "ధన నష్టం",
  Disease: "రోగం",
  "Death or imprisonment": "మరణం లేదా చెరసాల",
  "The Sanskrit reads vadha-bandha, death and imprisonment. N. C. Iyer’s 1884 translation words it as “increase of cruelty”.":
    "సంస్కృతంలో వధ-బంధ అని ఉంది, అంటే మరణం, చెరసాల. ఎన్. సి. అయ్యర్ 1884 నాటి ఆంగ్ల అనువాదం దీన్ని “క్రూరత్వం పెరగడం” అని రాసింది.",
  "Gain of wealth and sons": "ధన, పుత్ర లాభం",
  "All virtues": "సర్వ సద్గుణాలు",
  "Sons and wealth": "పుత్రులు, ధనం",
  "Hatred of the sons": "పుత్రులతో వైరం",

  "the east half of the north side (towards the north-east)": "ఉత్తరం వైపున తూర్పు సగం (ఈశాన్యం వైపు)",
  "the north half of the east side (towards the north-east)": "తూర్పు వైపున ఉత్తరం సగం (ఈశాన్యం వైపు)",
  "the east half of the south side (towards the south-east)": "దక్షిణం వైపున తూర్పు సగం (ఆగ్నేయం వైపు)",
  "the north half of the west side (towards the north-west)": "పడమర వైపున ఉత్తరం సగం (వాయవ్యం వైపు)",

  "the fifth eighth of the north wall counted from the north-west corner: just east of the middle":
    "ఉత్తర గోడను ఎనిమిది భాగాలు చేస్తే, వాయవ్య మూల నుంచి ఐదో భాగం: మధ్యకు కొంచెం తూర్పుగా",
  "Soma (5) is the only north pada that is good in the old text and also in the exalted east half. Mukhya (3) and Bhallata (4) are good padas too, but they lie in the west half.":
    "ప్రాచీన గ్రంథంలో మంచిదిగా ఉండి, ఉచ్చమైన తూర్పు సగంలో కూడా పడే ఉత్తరం వైపు పదం సోమ (5) ఒక్కటే. ముఖ్య (3), భల్లాట (4) కూడా మంచి పదాలే, కానీ అవి పడమర సగంలో ఉన్నాయి.",
  "the third and fourth eighths of the east wall counted from the north-east corner: between one quarter and one half of the wall":
    "తూర్పు గోడను ఎనిమిది భాగాలు చేస్తే, ఈశాన్య మూల నుంచి మూడో, నాలుగో భాగాలు: గోడలో పావు వంతుకూ సగానికీ మధ్య",
  "Jayanta (3) and Indra (4): every school agrees on these two.": "జయంత (3), ఇంద్ర (4): ఈ రెండిటినీ అన్ని సంప్రదాయాలూ ఒప్పుకుంటాయి.",
  "the fourth eighth of the south wall counted from the south-east corner: just east of the middle":
    "దక్షిణ గోడను ఎనిమిది భాగాలు చేస్తే, ఆగ్నేయ మూల నుంచి నాలుగో భాగం: మధ్యకు కొంచెం తూర్పుగా",
  "Brihatkshata (4) is the one good south pada in the old text. Present-day lists also accept Vitatha (3), which the old text counts as bad.":
    "ప్రాచీన గ్రంథంలో దక్షిణం వైపు మంచి పదం బృహత్‌క్షత (4) ఒక్కటే. నేటి జాబితాలు వితథ (3)ను కూడా ఒప్పుకుంటాయి, కానీ ప్రాచీన గ్రంథం దాన్ని చెడ్డదిగా లెక్కిస్తుంది.",
  "the fifth eighth of the west wall counted from the south-west corner: just north of the middle":
    "పడమర గోడను ఎనిమిది భాగాలు చేస్తే, నైరుతి మూల నుంచి ఐదో భాగం: మధ్యకు కొంచెం ఉత్తరంగా",
  "Varuna (5) is good in the old text and lies in the exalted north half. Kusumadanta (4) is good in the old text and in present-day lists, but lies in the south half. Present-day lists also accept Sugriva (3), which the old text counts as bad.":
    "వరుణ (5) ప్రాచీన గ్రంథంలో మంచిది, ఉచ్చమైన ఉత్తరం సగంలో ఉంది. కుసుమదంత (4) ప్రాచీన గ్రంథంలోనూ నేటి జాబితాలలోనూ మంచిదే, కానీ దక్షిణం సగంలో ఉంది. నేటి జాబితాలు సుగ్రీవ (3)ను కూడా ఒప్పుకుంటాయి, కానీ ప్రాచీన గ్రంథం దాన్ని చెడ్డదిగా లెక్కిస్తుంది.",

  "Brihat Samhita": "బృహత్ సంహిత",
  "Matsya Purana": "మత్స్య పురాణం",
  "Narada Samhita": "నారద సంహిత",
  "chapter 31": "31వ అధ్యాయం",
  Mayamata: "మయమతం",
  Manasara: "మానసారం",

  "The Narada Samhita divides the ground inside the compound wall into 81 squares, nine by nine. The 32 squares next to the wall are the pishacha share: a house begun there brings sorrow and fear. The nine in the middle are the Brahma place, strongly condemned for building. The 40 squares between give sons and wealth (Narada Purana 1.56.554–556).":
    "నారద సంహిత ప్రహరీ గోడ లోపలి నేలను తొమ్మిది అడ్డం, తొమ్మిది నిలువు చొప్పున 81 గడులుగా విభజిస్తుంది. గోడ పక్కన ఉండే 32 గడులు పిశాచ భాగం: అక్కడ మొదలుపెట్టిన ఇల్లు దుఃఖం, భయం తెస్తుంది. నడిమధ్య తొమ్మిది గడులు బ్రహ్మస్థానం; అక్కడ కట్టడాన్ని గట్టిగా ఖండిస్తుంది. ఈ రెండిటి మధ్య ఉండే 40 గడులు పుత్రులనూ సంపదనూ ఇస్తాయి (నారద పురాణం 1.56.554–556).",
  "The Narada Samhita calls building on the middle nine of 81 squares, the Brahma place, strongly condemned (Narada Purana 1.56.554). The Mayamata (27.96) makes the centre an open court, lower than the floors of the house.":
    "81 గడులలో మధ్య తొమ్మిది, అంటే బ్రహ్మస్థానం మీద కట్టడాన్ని నారద సంహిత గట్టిగా ఖండిస్తుంది (నారద పురాణం 1.56.554). మయమతం (27.96) మధ్య భాగాన్ని తెరిచిన వాకిలిగా, ఇంటి ఫ్లోర్ల కంటే పల్లంగా ఉంచుతుంది.",

  /* ------------------------------------------------------------------ street hits */
  "The old texts that were read have no list of good and bad street hits on a plot. They speak only of a road that runs straight at the door: the Brihat Samhita (53.76–78) says it brings ruin, and the Matsya Purana (255.10–14) says it ruins the whole family. Both add that there is no harm once the thing in front is farther away than twice the height of the house. The good hits in this lesson come from present-day lists and Telugu practice.":
    "చదివిన ప్రాచీన గ్రంథాలలో స్థలానికి తగిలే మంచి, చెడు వీధి పోట్ల జాబితా లేదు. అవి మాట్లాడేది సూటిగా ద్వారం వైపు వచ్చే రోడ్డు గురించి మాత్రమే: అది నాశనం తెస్తుందని బృహత్ సంహిత (53.76–78), కుటుంబం మొత్తాన్ని నాశనం చేస్తుందని మత్స్య పురాణం (255.10–14) చెబుతాయి. ఎదురుగా ఉన్నది ఇంటి ఎత్తుకు రెండింతల కంటే ఎక్కువ దూరంలో ఉంటే హాని లేదని రెండూ చెబుతాయి. ఈ పాఠంలోని మంచి పోట్లు నేటి జాబితాల నుంచి, తెలుగువారి ఆచారం నుంచి వచ్చాయి.",
  "North of north-east": "ఉత్తర ఈశాన్యం",
  "East of north-east": "తూర్పు ఈశాన్యం",
  "West of north-west": "పడమర వాయవ్యం",
  "South of south-east": "దక్షిణ ఆగ్నేయం",
  "East of south-east": "తూర్పు ఆగ్నేయం",
  "North of north-west": "ఉత్తర వాయవ్యం",
  "South of south-west": "దక్షిణ నైరుతి",
  "West of south-west": "పడమర నైరుతి",
  "Counted as very good by every list that was opened.": "చదివిన ప్రతి జాబితా దీన్ని చాలా మంచిదిగా లెక్కించింది.",
  "Good in most lists; one calls it average.": "ఎక్కువ జాబితాలలో మంచిది; ఒకటి మధ్యస్థం అంటుంది.",
  "Good in the English lists; 'medium' in a Telugu column.": "ఇంగ్లిష్ జాబితాలలో మంచిది; ఒక తెలుగు వ్యాసంలో ‘మధ్యమం’.",
  "Bad in every list.": "ప్రతి జాబితాలోనూ చెడ్డది.",
  "Bad in every list; one Telugu column says it is tolerable in a rented house, not in one you buy.":
    "ప్రతి జాబితాలోనూ చెడ్డది; అద్దె ఇంటికైతే పర్వాలేదు, కొనే ఇంటికి వద్దని ఒక తెలుగు వ్యాసం చెబుతుంది.",
  "Counted among the worst.": "అత్యంత చెడ్డవాటిలో ఒకటిగా లెక్కిస్తారు.",

  "north-west corner of the front": "ముందు వైపు వాయవ్య మూల",
  "south-east corner of the front": "ముందు వైపు ఆగ్నేయ మూల",
  "south-west corner of the front": "ముందు వైపు నైరుతి మూల",

  /* ------------------------------------------------------------------ which side the road is on */
  "Preferred with east. The door, the gate, the open space and the water all want the north-east, and the road is already there.":
    "తూర్పుతో పాటు అన్నిటికంటే ఇష్టపడేది. ద్వారం, గేటు, ఖాళీ జాగా, నీరు అన్నీ ఈశాన్యాన్నే కోరుకుంటాయి; రోడ్డు ఇప్పటికే ఆ వైపు ఉంది.",
  "Preferred with north, for the same reason: the front is the side that should stay open.":
    "ఉత్తరంతో పాటు అన్నిటికంటే ఇష్టపడేది. కారణం అదే: తెరిచి ఉండాల్సిన వైపే ఇంటి ముందు వైపు అవుతుంది.",
  "Workable. The front is the side that should be closed, so the open space is kept at the back (east) and the door goes just north of the middle.":
    "పనికొస్తుంది. మూసి ఉండాల్సిన వైపే ముందు వైపు అవుతుంది; అందుకే ఖాళీ జాగా వెనుక (తూర్పు) వదులుతారు, ద్వారం మధ్యకు కొంచెం ఉత్తరంగా వస్తుంది.",
  "The least preferred, but not forbidden: the old text gives a good door position on the south side too. The door goes just east of the middle and the open space is kept at the back (north).":
    "అన్నిటికంటే తక్కువ ఇష్టపడేది, కానీ నిషేధం కాదు: ప్రాచీన గ్రంథం దక్షిణం వైపు కూడా ఒక మంచి ద్వార స్థానం చెబుతుంది. ద్వారం మధ్యకు కొంచెం తూర్పుగా వస్తుంది, ఖాళీ జాగా వెనుక (ఉత్తరం) వదులుతారు.",

  /* ------------------------------------------------------------------ stairs */
  "An odd number of steps, which also means a number that does not end in zero. One tradition adds: divided by three it should leave two (11, 17, 23), counting each floor on its own.":
    "మెట్ల సంఖ్య బేసి కావాలి; అంటే సున్నాతో ముగిసే సంఖ్య కూడా రాదు. ఒక సంప్రదాయం ఇంకో మాట చేరుస్తుంది: మూడుతో భాగిస్తే శేషం రెండు రావాలి (11, 17, 23); ప్రతి అంతస్తునూ విడిగా లెక్కపెట్టాలి.",
  "Several guides suggest 9, 15 or 21 steps, which are odd but leave no remainder; one guide says the count should be even.":
    "పలు వ్యాసాలు 9, 15 లేదా 21 మెట్లు సూచిస్తాయి; అవి బేసి సంఖ్యలే, కానీ మూడుతో భాగిస్తే శేషం రాదు. మెట్ల సంఖ్య సరి ఉండాలని ఒక వ్యాసం చెబుతుంది.",
  "The Mayamata (21.94–95) says the steps are odd in number and the climb turns clockwise; the reverse brings ruin. It has no rule of dividing by three, and no old text that was read gives the side of the house.":
    "మెట్ల సంఖ్య బేసి, ఎక్కడం సవ్య దిశలో అని మయమతం (21.94–95) చెబుతుంది; వ్యతిరేకంగా ఉంటే నాశనం అంటుంది. మూడుతో భాగించే నియమం అందులో లేదు. మెట్లు ఇంటికి ఏ వైపు ఉండాలో చదివిన ప్రాచీన గ్రంథాలలో ఏదీ చెప్పలేదు.",
  "Climb towards the south or the west (start at the north or east end) and turn clockwise, to the right, at the landing.":
    "దక్షిణం లేదా పడమర వైపు ఎక్కాలి (ఉత్తరం లేదా తూర్పు చివర మొదలుపెట్టాలి). మధ్య మలుపు (ల్యాండింగ్) దగ్గర సవ్య దిశలో, అంటే కుడి వైపు తిరగాలి.",
  "The space under a staircase is for ordinary storage only: no pooja, kitchen, toilet or locker there.":
    "మెట్ల కింది చోటు మామూలు సామానుకు మాత్రమే: అక్కడ పూజ, వంటగది, టాయిలెట్, లాకర్ వద్దు.",

  /* ------------------------------------------------------------------ the inner deities of the mandala */
  "the nine central squares: the Brahmasthana": "మధ్యలోని తొమ్మిది గడులు: బ్రహ్మస్థానం",
  Aryaman: "అర్యమ",
  Vivasvan: "వివస్వాన్",
  Mitra: "మిత్ర",
  Prithvidhara: "పృథ్వీధర",
  Apa: "ఆప",
  Apavatsa: "ఆపవత్స",
  Savitra: "సావిత్ర",
  Savita: "సవిత",
  Jaya: "జయ",
  Rudra: "రుద్ర",
  Rajayakshma: "రాజయక్ష్మ",
  "east of Brahma": "బ్రహ్మకు తూర్పున",
  "south of Brahma": "బ్రహ్మకు దక్షిణాన",
  "west of Brahma": "బ్రహ్మకు పడమరన",
  "north of Brahma": "బ్రహ్మకు ఉత్తరాన",
  "inner north-east corner": "లోపలి ఈశాన్య మూల",
  "inner south-east corner": "లోపలి ఆగ్నేయ మూల",
  "inner south-west corner": "లోపలి నైరుతి మూల",
  "inner north-west corner": "లోపలి వాయవ్య మూల",

  /* ------------------------------------------------------------------ Ayadi */
  Aya: "ఆయం",
  income: "ఆదాయం",
  length: "పొడవు",
  "Must be larger than Vyaya.": "వ్యయం కంటే ఎక్కువ ఉండాలి.",
  Vyaya: "వ్యయం",
  expense: "ఖర్చు",
  breadth: "వెడల్పు",
  "Must be smaller than Aya.": "ఆయం కంటే తక్కువ ఉండాలి.",
  "Nakshatra (Rksha)": "నక్షత్రం (ఋక్షం)",
  star: "తార",
  "Read as one of the 27 stars, counted from Ashwini, and compared with the owner's birth star by an astrologer.":
    "అశ్విని నుంచి లెక్కపెట్టి 27 నక్షత్రాలలో ఒకటిగా చదువుతారు; జ్యోతిష్కుడు దాన్ని యజమాని జన్మ నక్షత్రంతో పోలుస్తారు.",
  Yoni: "యోని",
  "source, direction": "మూలం, దిక్కు",
  "Odd remainders are good: 1 Dhwaja (east), 3 Simha (south), 5 Vrishabha (west), 7 Gaja (north).":
    "బేసి శేషాలు మంచివి: 1 ధ్వజ (తూర్పు), 3 సింహ (దక్షిణం), 5 వృషభ (పడమర), 7 గజ (ఉత్తరం).",
  Vara: "వారం",
  weekday: "వారంలో రోజు",
  perimeter: "చుట్టుకొలత",
  "Read as a weekday counted from Sunday. Good: Monday, Wednesday, Thursday and Friday (Manasara 9.75–85).":
    "ఆదివారం నుంచి లెక్కపెట్టి వారంలో ఒక రోజుగా చదువుతారు. మంచివి: సోమవారం, బుధవారం, గురువారం, శుక్రవారం (మానసారం 9.75–85).",
  Tithi: "తిథి",
  "lunar day": "చాంద్రమాన దినం",
  "Read as a day of the lunar month. Summary articles often give the height here; the Manasara takes the distance all round the house.":
    "చాంద్రమాన నెలలో ఒక రోజుగా చదువుతారు. సారాంశ వ్యాసాలు ఇక్కడ తరచుగా ఎత్తును చెబుతాయి; మానసారం ఇంటి చుట్టూ ఉండే దూరాన్ని తీసుకుంటుంది.",
  Sunday: "ఆదివారం",
  Monday: "సోమవారం",
  Tuesday: "మంగళవారం",
  Wednesday: "బుధవారం",
  Thursday: "గురువారం",
  Friday: "శుక్రవారం",
  Saturday: "శనివారం",
  Dhwaja: "ధ్వజ",
  flag: "జెండా",
  "East. Good.": "తూర్పు. మంచిది.",
  Dhuma: "ధూమ",
  smoke: "పొగ",
  "South-east. Bad for a house.": "ఆగ్నేయం. ఇంటికి చెడ్డది.",
  Simha: "సింహ",
  lion: "సింహం",
  "South. Good.": "దక్షిణం. మంచిది.",
  Shwana: "శ్వాన",
  dog: "కుక్క",
  "South-west. Bad for a house.": "నైరుతి. ఇంటికి చెడ్డది.",
  Vrishabha: "వృషభ",
  bull: "ఎద్దు",
  "West. Good.": "పడమర. మంచిది.",
  Khara: "ఖర",
  donkey: "గాడిద",
  "North-west. Bad for a house.": "వాయవ్యం. ఇంటికి చెడ్డది.",
  Gaja: "గజ",
  elephant: "ఏనుగు",
  "North. Good.": "ఉత్తరం. మంచిది.",
  Kaka: "కాక",
  crow: "కాకి",
  "North-east. Bad for a house.": "ఈశాన్యం. ఇంటికి చెడ్డది.",
  Dhana: "ధనం",
  "Should be larger than Rina.": "ఋణం కంటే ఎక్కువ ఉండాలి.",
  Rina: "ఋణం",
  debt: "అప్పు",
  "Should be smaller than Dhana.": "ధనం కంటే తక్కువ ఉండాలి.",
  "Aya (names the yoni)": "ఆయం (యోని పేరు చెప్పేది)",
  "Odd remainders are good: 1 Dhwaja, 3 Simha, 5 Vrishabha, 7 Gaja.": "బేసి శేషాలు మంచివి: 1 ధ్వజ, 3 సింహ, 5 వృషభ, 7 గజ.",
  Nakshatra: "నక్షత్రం",
  "Read as a weekday counted from Sunday. Sunday and Tuesday bring fear of fire; the other days are good (Vishvakarma verse; Narada Samhita). On Saturday the same passage is in two minds: some praise it, and it also warns of thieves.":
    "ఆదివారం నుంచి లెక్కపెట్టి వారంలో ఒక రోజుగా చదువుతారు. ఆదివారం, మంగళవారం అగ్ని భయం తెస్తాయి; మిగతా రోజులు మంచివి (విశ్వకర్మ శ్లోకం; నారద సంహిత). శనివారం గురించి అదే భాగం రెండు రకాలుగా చెబుతుంది: కొందరు మెచ్చుకుంటారు, దొంగల భయం కూడా ఉందని హెచ్చరిస్తుంది.",
  Amsha: "అంశ",
  share: "వాటా",
  "A share from 1 to 9. An astrologer reads it with the star to find the sign of the house; a share ruled by the Sun or Mars is counted bad (Vishvakarma verse).":
    "1 నుంచి 9 వరకు ఒక వాటా. జ్యోతిష్కుడు దీన్ని నక్షత్రంతో కలిపి చదివి ఇంటి రాశి కనుక్కుంటారు; సూర్యుడు లేదా కుజుడు అధిపతిగా ఉన్న వాటాను చెడ్డదిగా లెక్కిస్తారు (విశ్వకర్మ శ్లోకం).",
  "The fourth, ninth and fourteenth days and the new moon are avoided.": "చవితి, నవమి, చతుర్దశి, అమావాస్య వద్దు.",
  Yoga: "యోగం",
  "one of the 27 yogas": "27 యోగాలలో ఒకటి",
  "A bad yoga is counted as loss of wealth and grain.": "చెడ్డ యోగం వస్తే ధన నష్టం, ధాన్య నష్టం అని లెక్క.",
  Ayus: "ఆయుస్సు",
  "years the house stands": "ఇల్లు నిలిచే సంవత్సరాలు",
  "Read as a number of years.": "సంవత్సరాల సంఖ్యగా చదువుతారు.",

  /* ------------------------------------------------------------------ order of work */
  "Bhoomi puja": "భూమి పూజ",
  "Done at the north-east of the plot before any digging.": "ఏ తవ్వకమూ మొదలుపెట్టకముందే, స్థలం ఈశాన్యంలో చేస్తారు.",
  "Days and months are chosen by a priest; that is outside these lessons.": "రోజులు, నెలలు పురోహితుడు నిర్ణయిస్తారు; అది ఈ పాఠాల పరిధిలో లేదు.",
  "Water first": "ముందు నీరు",
  "Sink the borewell or build the sump in the north-east (or north, east) before anything else: the site needs water anyway.":
    "మిగతా పనులన్నిటికంటే ముందు ఈశాన్యంలో (లేదా ఉత్తరం, తూర్పులో) బోరు వేయండి లేదా సంపు కట్టండి: ఎలాగూ పనికి నీళ్లు కావాలి.",
  "Compound wall": "ప్రహరీ గోడ",
  "Build it before the house. South and west sides first; the north side is finished last.":
    "ఇంటి కంటే ముందు కట్టాలి. ముందు దక్షిణం, పడమర వైపులు; ఉత్తరం వైపు చివరగా పూర్తి చేస్తారు.",
  "Guides differ on the starting corner (south-east or south-west).": "మొదలుపెట్టే మూల గురించి వ్యాసాలు వేరువేరుగా చెబుతాయి (ఆగ్నేయం లేదా నైరుతి).",
  Digging: "తవ్వకం",
  "Start digging at the north-east and finish at the south-west, so the north-east is lowered first.":
    "తవ్వకం ఈశాన్యంలో మొదలుపెట్టి నైరుతిలో ముగించాలి; అలా ఈశాన్యం ముందుగా పల్లం అవుతుంది.",
  Foundation: "పునాది",
  "Start the concrete and masonry at the south-west and finish at the north-east, so the south-west rises first.":
    "కాంక్రీటు పని, రాతి లేదా ఇటుక కట్టుబడి నైరుతిలో మొదలుపెట్టి ఈశాన్యంలో ముగించాలి; అలా నైరుతి ముందుగా పైకి లేస్తుంది.",
  "The old text starts elsewhere: in the Sanskrit, Brihat Samhita 53.112 lays the first stone at the south-east corner and goes round clockwise. The 1884 translation prints north-east. The Matsya Purana (256.11, 256.25–26) agrees with the Sanskrit: the measuring cord is first laid at the north-east, the first pillar is set at the south-east, and the rest follow clockwise.":
    "ప్రాచీన గ్రంథం వేరే చోట మొదలుపెడుతుంది: సంస్కృత మూలంలో బృహత్ సంహిత 53.112 మొదటి రాయిని ఆగ్నేయ మూలలో వేసి, సవ్య దిశలో చుట్టూ వెళ్తుంది. 1884 నాటి ఆంగ్ల అనువాదంలో ఈశాన్యం అని ఉంది. మత్స్య పురాణం (256.11, 256.25–26) సంస్కృత మూలంతో ఏకీభవిస్తుంది: కొలత తాడు ముందుగా ఈశాన్యంలో వేస్తారు, మొదటి స్తంభం ఆగ్నేయంలో నిలుపుతారు, మిగతావి సవ్య దిశలో వస్తాయి.",
  "Walls and slab": "గోడలు, స్లాబు",
  "Raise walls in the same order: south-west first, north-east last.": "గోడలు కూడా అదే వరుసలో లేపాలి: ముందు నైరుతి, చివర ఈశాన్యం.",
  Materials: "సామగ్రి",
  "Stack bricks, sand and steel in the south-west, south or west, never in the north-east.":
    "ఇటుకలు, ఇసుక, స్టీలు నైరుతిలో, దక్షిణంలో లేదా పడమరలో పేర్చాలి; ఈశాన్యంలో ఎప్పుడూ వద్దు.",
  "Upper floors": "పై అంతస్తులు",
  "If only part of the upper floor is built, build it over the south-west and leave the north and east as open terrace.":
    "పై అంతస్తులో కొంత భాగమే కడితే, నైరుతి పైన కట్టి ఉత్తరం, తూర్పు వైపులను ఖాళీ డాబాగా వదలాలి.",
  "Griha pravesha": "గృహప్రవేశం",
  "The house-warming is held once the house is complete, on a day chosen by a priest.": "ఇల్లు పూర్తయ్యాక, పురోహితుడు నిర్ణయించిన రోజున గృహప్రవేశం చేస్తారు.",

  /* ------------------------------------------------------------------ sources */
  "Brihat Samhita ch. 53, tr. N. C. Iyer (1884)": "బృహత్ సంహిత 53వ అధ్యాయం, ఎన్. సి. అయ్యర్ ఆంగ్ల అనువాదం (1884)",
  "Brihat Samhita, the Sanskrit text of the same chapter (numbered 52 there), GRETIL": "బృహత్ సంహిత, అదే అధ్యాయం సంస్కృత మూలం (అక్కడ 52వ అధ్యాయంగా ఉంది), GRETIL",
  "Manasara, English translation by P. K. Acharya (soil tests; Ayadi, chapter 9; rooms, chapter 36; doors, chapter 38)":
    "మానసారం, పి. కె. ఆచార్య ఆంగ్ల అనువాదం (నేల పరీక్షలు; ఆయాది, 9వ అధ్యాయం; గదులు, 36వ అధ్యాయం; ద్వారాలు, 38వ అధ్యాయం)",
  "Matsya Purana, chapters 255 and 256 in Sanskrit (doors, rooms, first stone), Sanskrit Wikisource":
    "మత్స్య పురాణం, 255, 256 అధ్యాయాలు సంస్కృతంలో (ద్వారాలు, గదులు, మొదటి రాయి), సంస్కృత వికీసోర్స్",
  "Agni Purana in Sanskrit (rooms, 106.18–19), GRETIL": "అగ్ని పురాణం సంస్కృతంలో (గదులు, 106.18–19), GRETIL",
  "Garuda Purana in Sanskrit (rooms, door count, 1.46), GRETIL": "గరుడ పురాణం సంస్కృతంలో (గదులు, ద్వారాల లెక్క, 1.46), GRETIL",
  "Narada Purana in Sanskrit (1.56.540–599: ground, doors, rooms, Ayadi), GRETIL": "నారద పురాణం సంస్కృతంలో (1.56.540–599: నేల, ద్వారాలు, గదులు, ఆయాది), GRETIL",
  "Mayamata in Sanskrit (doors and rooms, chapter 27; staircase, chapter 21), Sanskrit Wikisource":
    "మయమతం సంస్కృతంలో (ద్వారాలు, గదులు, 27వ అధ్యాయం; మెట్లు, 21వ అధ్యాయం), సంస్కృత వికీసోర్స్",
  "Verses of Vishvakarma quoted in the Vachaspatyam under “griha” (sixteen rooms, ground slope, Ayadi sums), Sanskrit Wikisource":
    "వాచస్పత్యం నిఘంటువులో “గృహ” పదం కింద ఉదహరించిన విశ్వకర్మ శ్లోకాలు (పదహారు గదులు, నేల వాలు, ఆయాది లెక్కలు), సంస్కృత వికీసోర్స్",
  "Oneindia Telugu: exalted and debilitated positions for doors and gates": "వన్‌ఇండియా తెలుగు: ద్వారాలు, గేట్లకు ఉచ్చ, నీచ స్థానాలు",
  "Boloji: Vastu and building formulae (Ayadi)": "బొలోజీ: వాస్తు, కట్టడ సూత్రాలు (ఆయాది)",
  "IS 2470 Part 1 (1985): septic tank sizes": "IS 2470 భాగం 1 (1985): సెప్టిక్ ట్యాంక్ కొలతలు",
};

/** The same as t() for a lesson written in Telugu on the server: tr(DIRECTION.NE.name) is "ఈశాన్యం". */
export function tr(text: string, values?: Values, use?: string): string {
  return fill((use && RULES_TE[`${use}|${text}`]) || RULES_TE[text] || UI_TE[text] || text, values);
}
