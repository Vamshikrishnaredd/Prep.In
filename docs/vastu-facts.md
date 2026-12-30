# Vastu facts: the content brief for the `vastu` track

Everything the Vastu lessons and the house plan maker may state. It was put together in December 2026 from the pages
listed under "Sources" (opened and read, not recalled). **Do not add Vastu claims from memory.** If a fact you want is not
here or in `src/lib/vastu/rules.ts`, leave it out and say so in your final reply.

Tables live in code so lessons and the plan maker cannot drift apart: `src/lib/vastu/rules.ts` has `DIRECTIONS`,
`ROOM_RULES`, `SITE_RULES`, `WATER_BY_DIRECTION`, `PADAS`, `PADA_START`, `UCCHA`, `DOOR_CHOICE`, `DOOR_CENTRE`,
`STREET_FOCUS`, `OUTSIDE_STAIR`, `FACING_RANK`, `STAIRS`, `MANDALA_INNER`, `AYADI`, `AREA_AYADI`, `YONIS`, `BUILD_ORDER`, `NBC_MIN` and
helpers (`zoneAt`, `padaRange`, `padaAt`, `ninthAt`, `isUccha`, `doorSpan`, `readDoor`, `mandalaCell`, `stairSteps`,
`ayadi`, `areaAyadi`, `areaYoni`, `ftIn`). Read that file; import from it in widgets instead of retyping values.

Marks used below: **[BS n]** = Brihat Samhita ch. 53 verse n (Varahamihira, 6th century; N. C. Iyer's 1884 translation).
**[common]** = most present-day guides agree. **[Telugu]** = Telugu-language practice. **[one]** = a single source.
**[unconfirmed]** = seen only in search summaries; if you mention it, say it could not be confirmed.

## 0. Framing every lesson keeps

- Vastu Shastra (వాస్తు శాస్త్రం) is India's traditional set of rules for choosing a site and planning a building. The
  oldest text used here is the Brihat Samhita, chapter 53. Other texts named by the sources: Manasara, Mayamata, Matsya
  Purana. Regional practice adds its own conventions; Telugu practice has the uccha / neecha rule.
- Teach it as a tradition, exactly and respectfully: "the text says", "guides agree", "Telugu practice holds". Results such
  as wealth or health are the tradition's claims. Never write that they are scientifically proven, and never mock them.
  Some rules also make plain building sense (morning light from the east, drainage with the slope); you may point that out
  as one reading, clearly labelled.
- Schools disagree. Where they do, show both sides and say which choice satisfies both. The plan maker always picks the
  position that the most schools accept.
- Vastu does not cover structure, safety or the law. Every lesson that gives sizes says once: a licensed engineer designs
  the structure, and the local authority's setback and height rules come first.
- The old text ties some rules to the four varnas (soil colour, ground slope, door size) and words results in terms of
  sons, kings and so on. Report such passages as history; do not teach the varna rules as rules to follow.
- Words: "facing" = the side of the plot the road is on (and the way you look when you step out of the main door).
  Zones are the nine parts of a 3 × 3 grid over the plot or the house: N, NE, E, SE, S, SW, W, NW, centre.
- Units: feet and inches (10'6"), square feet, and square yards (గజాలు) for plot area: 1 sq yd = 9 sq ft. Common plots:
  30×40 (133 sq yd), 30×50 (167), 30×60 (200), 40×60 (267), 20×30 (67), 25×40 (111), 60×40.

## 1. Directions (lesson `directions-and-elements`)

- The eight directions each have a guardian (the ashta-dikpalas) and the centre belongs to Brahma: table in `DIRECTIONS`
  (English, Sanskrit, Telugu, lord, planet, element, nature, what suits, what to avoid). The planets are the pairing
  present-day consultants use; lists differ a little between authors.
- Five elements (pancha bhuta): water in the north-east, fire in the south-east, earth in the south-west, air in the
  north-west, space at the centre. [common]
- The one idea behind most rules: **the north-east is the lightest, lowest and most open corner; the south-west is the
  heaviest, highest and most closed.** North and east stay open and low, south and west closed and high. [common, Telugu]
- Ground levels in present-day practice: low on the north, east and north-east; high on the south, west and south-west;
  water should leave by the north, east or north-east. [common, Telugu] "Ground level" means the soil of the plot: to
  raise a part is to fill soil there, to lower it is to cut soil away.
- The old text on level, checked against the Sanskrit (December 2026). Verse numbers are the 1884 translation's (ch. 53);
  the GRETIL Sanskrit numbers the same chapter 52, two verses lower.
  - BS 115 (Sanskrit 52.113, *prāguttara-unnate dhana-suta-kṣayaḥ*): ground raised at the north-east brings loss of
    wealth and sons. Translation and Sanskrit agree. This is the one firm rule.
  - BS 116–117: the 1884 translation reads "raise the house-ground equally on all sides", with bad results for a higher
    east, south, west or north side and "if unavoidable" the east or north slightly higher. The Sanskrit (52.114–115) is
    *icched yadi gṛha-vṛddhiṃ tataḥ samantād vivardhayet tulyam ... yadi vṛddhiḥ*: the growth of the house, made equal on
    all sides, or else on the east or north; it has no word for ground and does not use *unnata* ("raised") as the verse
    before does. The lessons read it as extending a house and do **not** teach "an even level" as the old text's rule.
    Results it gives for a one-sided extension: east enmity with friends, south fear of death, west loss of wealth,
    north mental anguish (not yet taught in any lesson).
  - BS 91 (Sanskrit 52.89, *udagādi-plavam iṣṭaṃ viprādīnām*): a slope to the north, east, south, west is wanted for the
    four varnas in that order; the 1884 translation words it as each class "will suffer". History either way.
- What else the level rule is applied to (read December 2026):
  - One architect's guide: the rule covers the plot, the land round the house, the roofs and the floor levels; flat land
    is acceptable; the north-east is never higher than any other part; fix a raised north-east by digging soil there and
    placing it on the south and west; better not to fight the natural slope; the site stays higher than the road. In a
    reply the author suggests the north-east at least 6 in lower than the south-west in the setbacks [one]. The same
    article names the north-west (west-facing) and south-east (south-facing) as the low corner, against its own rule.
  - Room floors: one book wants the flooring to fall from the south-west to the north-east [one book]. No other guide
    read asks for sloped room floors.
  - Terrace: falls from the south-west to the north-east [that book, and the book cited in section 8; one forum answer
    agrees, another says the opposite]. The same book says the roof slab itself is even, with no slope, and that if the
    fall is not possible the whole terrace is level. How the fall is made, and how much, is engineering: no figure was
    read. That book also wants the plinth at most 1 ft above the road, against the "at least 2 ft" in section 3.
- Finding the directions: use a compass at the centre of the plot, away from steel and vehicles, and take several
  readings. Two guides correct for magnetic declination (true north); in practice the difference in India is small.
- A plot turned away from the directions is a vidisha (diagonal) plot. Guides disagree on the limit: one says even 1° counts
  but 1–3° is tolerable; one says 1–2° ideal and up to 10° accepted; a 16-zone scheme counts a house as north-east facing
  from 33.75° to 56.25°. For a true diagonal plot (about 45°) one guide rates a north-east road best, north-west and
  south-east medium, south-west unsuitable for homes [one]; another says no building should face a diagonal [one].
  **The lessons and the plan maker cover plots whose sides run within about 10° of the directions.** Say so.

## 2. The Vastu Purusha Mandala (lesson `vastu-purusha-mandala`)

- The story: a being was pressed to the ground, face down, by the gods, who then stayed on him [BS 2]. His head lies in
  the north-east [BS 51]. Each god holds the square he sits on; the plan of a building is laid over this figure.
- Two grids: 81 squares (9 × 9) or 64 squares (8 × 8); the text allows either [BS 71]. 45 deities in all: 32 on the outer
  ring and 13 inside [BS 42].
- Outer ring: eight names per side, counted clockwise, each side starting at a corner: east from the north-east, south from
  the south-east, west from the south-west, north from the north-west. Names and door results are in `PADAS`.
  On the 81-square plan a side has nine squares: the side's eight deities, then the corner square that starts the next
  side (`mandalaCell(row, col)` gives the holder of any square, north-up).
- Inside: Brahma holds the nine central squares [BS 46]. Round him: Aryaman (east), Vivasvan (south), Mitra (west),
  Prithvidhara (north), with Savita, Indra, Rajayakshma and Apavatsa between them, and Apa, Savitra, Jaya, Rudra at the
  inner corners [BS 46–50]. Squares held, in the text itself [BS 49–50, checked against the Sanskrit]: Aryaman, Vivasvan,
  Mitra and Prithvidhara three each; the eight inner corner deities one each; the edge deities at positions 3 to 7 of each
  side two each (their own square and the one behind it: twenty names); the other twelve edge deities, three at each
  corner, one each (`mandalaTextCell(row, col)`). The usual drawing keeps every edge deity to one square, gives the four
  side deities six squares each and lets each inner corner block of four be shared by a pair (`MANDALA_INNER`).
  Spellings vary between texts.
- Brahmasthana (బ్రహ్మస్థానం): the centre, 9 of 81 squares (or 4 of 64). Kept open, clean and unloaded: no toilet,
  staircase, kitchen, store, heavy furniture, pit or tank. Light furniture or a courtyard is fine. Disputed: a dining table
  there (one guide allows, two avoid), pillars (one allows if the middle stays clear).
- Marma points: the text lists sensitive points of the figure that pillars, walls and door centres should miss [BS 57–58].
  Mention only; no detail was collected.
- In daily use the grid is read three ways: nine zones (3 × 3) for rooms; eight parts per side (32 padas) for the door;
  the centre kept open.

## 3. Choosing a plot (lesson `choosing-a-plot`)

- Shape: square is best, then a rectangle up to 1 : 2 (one guide says 1 : 1.5). Gomukhi (cow-faced: narrow at the road,
  wide at the back) suits a home; Shermukhi (lion-faced: wide at the road, narrow at the back) suits a shop. Avoid
  triangles, L shapes, circles and ovals. [common]
- Extensions and cuts: a plot that bulges at the north-east is good; a bulge anywhere else is bad. A cut (missing) corner is
  bad, and a cut north-east is the worst. [common] A finer list of half-corner bulges exists in one guide only.
- Slope: low to the north, east or north-east, high to the south and west; flat is fine. Two guides loosely say "towards
  the south-west or north-east", which contradicts the rest: follow the majority. Hills or tall buildings are good on the
  south and west and bad on the north and east; water (a tank, a river) is good to the north or east. [common]
- Level against the road: the road should be lower than the site; if the plot is lower, raise the plinth at least 2 ft
  above the road [one each].
- Soil tests in the old text: (1) dig a pit one cubit deep and refill it with its own earth: earth left over is good,
  just enough is middling, too little is bad [BS 92]; (2) fill the pit with water, walk a hundred paces and come back:
  water still standing is good [BS 93] (the Manasara leaves it overnight); (3) a lamp and a flower placed in the pit, and
  the soil's colour, smell and taste, are read by varna [BS 94–97]: history only. Present-day lists add: avoid rock,
  bones, thorns and a rotten smell [common].
- Surroundings: bad next to a temple, a minister's house, ant-hills or pits [BS 89–90]; one guide asks for 80 ft from a
  temple; present-day lists add graveyards and hospitals, and plots squeezed between two larger ones.
- Roads: roads on all four sides are best. With one road, north and east facing are preferred, west next, south last
  (`FACING_RANK`); the old text does not forbid a south door, it names a good position on every side. With two roads:
  north + east is the best corner; south + west the least liked; sources disagree on the rest (one grades north + west
  high, another only average).
- Street focus (వీధి పోటు / వీధి శూల): a road that runs straight at the plot. Eight cases in `STREET_FOCUS`. The four
  good ones are the four exalted halves (section 4). Dead ends are avoided unless the hit is a good one.
- What stands in front of the door or gate (dwara vedha): a road running at it, a tree, a corner, a well, a pillar or a
  drain. No harm if it is farther away than twice the height of the house [BS 76].

## 4. Main door and gate (lesson `main-door-and-gate`)

- Two systems are in use, and they do not always agree.
- **Exalted halves [Telugu].** Cut each side of the house at its middle. One half is uccha (ఉచ్ఛ, exalted), the other
  neecha (నీచ, debilitated). Exalted: the east half of the north side, the north half of the east side, the east half of
  the south side, the north half of the west side (`UCCHA`, with Telugu names). Doors, gates and street hits are all
  judged this way. One Telugu column also allows the door at the middle of the wall; most guides avoid the exact middle.
- **32 padas [BS 72–75, common].** Each side has eight positions with a deity each; the text gives the result of a door
  in every one (`PADAS`). Good in the old text: east 3 and 4; south 4; west 4 and 5; north 3, 4 and 5 (east 2, "birth of
  daughters", is the text's lesser result). Present-day "32 entrance" lists count as good: north 3, 4, 5; east 3, 4;
  south 3, 4; west 3, 4. They differ from the old text at south 3 and west 3 (bad in the text) and leave out west 5
  (good in the text). The results were checked word by word against the Sanskrit. One differs from the 1884
  translation: north 1 (Roga) reads vadha-bandha, "death and imprisonment"; Iyer words it "increase of cruelty".
  `PADAS` follows the Sanskrit and carries the difference in `note`.
- **Eight parts or nine?** With the 64-square plan and in present-day lists the wall is cut in eight. With the 81-square
  plan it is cut in nine, the ninth square being the next side's corner. The good positions shift slightly.
- **Where everything agrees** (`DOOR_CHOICE`, `DOOR_CENTRE`): put the *centre line* of the door at
  north wall: 51–55.5% of the wall from the north-west corner (Soma);
  east wall: 26–44% from the north-east corner (Jayanta, Indra);
  south wall: 38–44% from the south-east corner (Brihatkshata);
  west wall: 51–55.5% from the south-west corner (Varuna).
  There the pada is good cut in eight, the square is good cut in nine, and the half is exalted. On the north, east and
  south walls present-day lists name the same padas. On the west wall they do not: they name Sugriva (3) and Kusumadanta
  (4) and leave Varuna out, so there the old text and the exalted half agree and the present-day lists differ. Say so. `doorSpan` returns the
  span in feet; `readDoor` reports which padas a given door touches.
- In a small house the door is wider than one pada (a 24 ft wall has 3 ft padas; a main door is about 3'6"), so part of it
  falls in the neighbour. That is why the rule is applied to the centre line.
- Door rules [common]: the main door is the largest door in the house; it opens inwards and clockwise (hinged on the right
  as you enter); height about twice the width [BS 25 gives the 2 : 1 proportion]; not at the exact corner of the house.
  Doors are counted in even numbers, and windows separately in even numbers; 10 is avoided, and two guides also avoid
  multiples of 8. More and larger openings on the north and east; few on the south-west.
- Gate [Telugu, common]: the gate follows the same halves: on the north side towards the north-east, on the east side
  towards the north-east, on the south side towards the south-east, on the west side towards the north-west. Two gates
  are fine with the main one larger; a gate opens inwards and should not stand higher than the wall. Guides give
  slightly different gate padas.

## 5. Placing the house on the plot (lesson `site-layout`)

- Open space: more on the north than the south, more on the east than the west [common, Telugu]. No fixed ratio was found.
  The house may sit towards the south-west. On the south and west it may even touch the wall in some guides; keep a gap
  on the north and east.
- Compound wall: higher and thicker on the south and west, lower on the north and east [common]. One guide: north and east
  about 12 in lower. A Telugu column disagrees and wants the wall level all round. Build it before the house.
- Parking: `SITE_RULES` (north-west first, south-east second, never the north-east; the car faces north or east; keep a
  garage clear of the compound wall; slope the floor north or east).
- Car porch and garage, four pages read (December 2026): a GaneshaSpeaks page on the portico, a Bangalore architect's
  two 2009 posts (House Construction in India blog; architectureideas.info) and a Kerala Kaumudi column of 26 Feb 2026.
  Agreed: avoid the north-east; the porch does not rest on the compound wall; the car faces north or east. They
  disagree on four points. South-west: the architect avoids it, the Kerala column calls it the most suitable.
  Touching the house: one page wants the porch apart on its own pillars, the architect says its roof may touch the
  house. North and east: one page puts the porch there for north and east facing plots, three want the north-east
  left empty. Sizes from the architect: two small cars need 16 × 15 ft, a large car 17 ft of length.
  None of the four speaks of a car bay inside the ground floor with rooms above it; the architect allows a bedroom
  over a south-west garage on a west-facing plot.
- Second gate for the car: no page found allows a gate in the weaker half of the road side. The rule stays as
  written above: two gates are fine, the second smaller and in the same half. Where the plan maker puts a car gate in
  front of a bay inside the house, it shows that gate as a fault ("Look again"), never as met.
- Trees and garden: tall trees on the south, west and south-west, away from the house; tulsi in the north, north-east or
  east. The old text names trees by side (banyan good on the east, peepal on the west, udumbara on the south, another
  fig on the north) and warns against thorny and milky trees near the house [BS 85–87]. Lawn and fountain in the
  north-east: [unconfirmed].
- Outside staircase: `OUTSIDE_STAIR` (section 8). Septic tank, sump, tanks: section 6.

## 6. Water and drainage (lesson `water-and-drainage`)

- Water under the ground (borewell, well, sump): north-east first, then north or east. Avoid south, south-east,
  south-west, the centre, and (most guides) west and north-west. `SITE_RULES.water`.
- The old text, direction by direction [BS 119]: `WATER_BY_DIRECTION`. Only north and north-east are good there; east is
  bad in the text ("loss of sons", suta-hani) but accepted today.
- Keep the pit clear of the compound wall and the house wall. Dig it before construction. [common] Telugu column: sump on
  the east or north; no pit in the east part of the south-east.
- "Not on the exact corner point; shift a little north or east" appears in one opened source [one]; the wider claim "not on
  the north-east to south-west diagonal" was [unconfirmed].
- Overhead tank: south-west or west; south second; never the north-east; avoid the south-east and the centre.
  `SITE_RULES.tank`. A foot or two above the roof on a platform.
- Septic tank: `SITE_RULES.septic`. Most guides: north-west, using the third of nine equal parts of the north side.
  Telugu column: middle of the north or of the east side, not the south-east or the north-west corner. Long side east–west;
  1–2 ft clear of walls and plinth; not above plinth level; liquid chamber on the east, solids on the west; about 15 ft
  from the sump [Telugu column; another guide says 10–15 ft].
- Drains: kitchen waste water leaves to the north or east; toilet pipes run west or north-west; nothing drains south;
  rain water from the roof and the yard leaves by the north, east or north-east. [common]
- Sizes (engineering, not Vastu): a septic tank for 5 users is 1.5 m × 0.75 m with 1.0 m liquid depth, for 10 users
  2.0 m × 0.9 m [IS 2470]. Water needed is often taken as 135 litres a person a day [unconfirmed figure]. A tank's
  volume in litres = length × breadth × depth in feet × 28.3.

## 7. Rooms by zone (lesson `room-placement`)

- One table: `ROOM_RULES` (fit of every room in every zone, the rule, the conflicts). The old text itself names only four:
  shrine north-east, kitchen south-east, household goods south-west, treasury and granary north-west [BS 118].
- Adjacency [common]: no toilet sharing a wall with the kitchen or the pooja room; no toilet above or below them; the
  pooja room is not under a staircase; the kitchen does not face the main door; a staircase does not face the main door.
- The centre stays open (section 2).
- Elders' room, newly-weds' room: the guides contradict each other; say so and give no rule.

## 8. Stairs and floors (lesson `staircases-and-floors`)

- Inside staircase: `ROOM_RULES` stair row. South or west side; never the north-east or the centre; it should not touch
  the north or east outer walls. Most guides name the south-west first; a Telugu guide lists as good the middle of the
  west, the west part of the north-west, the middle of the south and the south part of the south-east, and counts the
  exact south-west corner as bad.
- Climb and turn (`STAIRS.climb`): rise towards the south or the west, turn clockwise. Spiral stairs are avoided.
- Step count (`STAIRS`, `stairSteps`): odd, not ending in zero; one tradition wants remainder 2 on dividing by 3 (11, 17,
  23). Conflicts are in `STAIRS.conflict`.
- Step height: this site works to a step **6 in** high (`STEP_IN`), the owner's standard on site. It is a working size,
  not a Vastu rule, and it is well inside the Code's 190 mm. The count follows from the floor-to-floor height: 9 ft 6 in
  → 19 steps, 10 ft 6 in → 21, 11 ft 6 in → 23. A floor of exactly 10 ft gives 20 (even, ends in zero), so it is not used.
  21 is odd and several guides name it, but it leaves 0 on dividing by 3; only 23 (11 ft 6 in) passes the remainder
  tradition as well. Say this plainly wherever 21 is shown.
- Under the stairs: storage only.
- Outside staircase by facing: `OUTSIDE_STAIR` [three guides agree]; one guide says south-east or north-west for every
  house. Never the north-east. Stairs that wrap round the building are avoided.
- Lift [thin: two pages]: north or east favoured, south-east and north-west acceptable, south-west and centre avoided; the
  north-east is disputed.
- Upper floors [common unless marked]: if only part of the floor above is built, build over the south-west and leave the
  north and east open as terrace. Upper rooms are not taller than the ground floor rooms. Bedrooms and study go upstairs;
  living, dining and kitchen stay on the ground; in a duplex the owner's bedroom is the upper south-west; the pooja
  room stays on the ground floor. No toilet above a kitchen or pooja room [unconfirmed beyond section 7's rule].
  No rule was found for the position of an upper floor's own entrance door (searched again in December 2026: pages on
  flats only say an entrance in a north or east wall is preferred and that the staircase should not face it).
- Balconies and open terraces: north, east, north-east. Avoid the south-west. South and west are disputed (some allow them
  shaded). Rectangular, no cut corners.
- Roof: a sloping roof falls to the north or east and is highest at the south-west; a flat terrace drains from the
  south-west to the north-east [one book]; parapet higher on the south and west [one book]. Stair-head room and tank go
  to the south, west or south-west (one book lists a stair cover in the south-west among defects: disputed).
- Basement [two pages]: under the north, east or north-east part only, never the whole house; not for living. Stilt
  floor: no Vastu rule was found; parking rules apply.
- Flats: the same room zones apply; the facing is read standing inside the main door looking out [unconfirmed].

## 9. Inside each room (lesson `interiors`)

- Bed: head to the south is best, east second. Never north [BS 124, common]. West is disputed: the old text forbids it
  with north [BS 124]; several present-day guides allow it. Bed in the south-west part of the room, not under a beam, not
  in line with the door, no mirror facing it. Wardrobe on the south, south-west or west wall.
- Kitchen: stove in the south-east of the room, the cook facing east (west allowed by two guides, south avoided). Sink in
  the north or north-east, away from the stove. Drinking water north-east. Heavy storage south and west. Fridge: guides
  contradict each other; only "not the north-east" is shared. Kitchen door on the north, east or west.
- Pooja: the worshipper faces east or north. Idols a little away from the wall, not facing each other or the door. A
  two-shutter door.
- Toilet: the seat is set so you face north or south, not east or west. Wash basin on the north or east; shower in the
  north, north-east or east; floor slopes to the north or east; geyser in the south-east.
- Living room: sofa and heavy furniture on the south and west walls so people face north or east; TV in the south-east or
  on the east wall.
- Dining: people face east or north.
- Study: the reader faces east or north.
- Locker or safe: its back to the south wall, the door opening north [two guides].
- Mirrors on north and east walls, not facing the bed or the main door. Clocks on the north or east wall.
- Electrical meter, inverter: south-east [unconfirmed].

## 10. Ayadi (lesson `ayadi-calculation`)

- Ayadi (ఆయాది) tests the size of a house with sums. Two families exist; there is no single agreed set.
- **Six formulas on length, breadth and height** (attributed to the Manasara): `AYADI`. Measure in hastas (`HASTA_IN`: a
  hasta of 24 angulas, taken as 18 in; other hasta sizes are quoted). A remainder of zero counts as the divisor. Aya
  (income) must exceed Vyaya (expense). Yoni: odd is good (`YONIS`). One guide uses the length for tithi. Outer
  foundation size is used [one]; the commentator Utpala uses the inside length × breadth [one].
- **Sums on the area** (attributed to later manuals; sources differ): aya or yoni = area × 9 ÷ 8; dhana = × 8 ÷ 12;
  rina = × 3 ÷ 8 (dhana should exceed rina); nakshatra = × 8 ÷ 27; vara = × 9 ÷ 7; amsha = × 6 ÷ 9; tithi = × 8 ÷ 30 or
  ÷ 15; yoga = × 4 ÷ 27; ayu = × 8 ÷ 120 or × 9 ÷ 12. The first six are in code as `AREA_AYADI`, worked by `areaAyadi(lengthFt, breadthFt, unitIn)` and
  `areaAyadiOf(area)`; `areaYoni` returns the yoni alone. A check that was worked by hand against the manual's own example:
  25 × 15 hastas = 375 gives dhana 12, rina 5, aya 7, nakshatra 3, vara 1, amsha 9 (`areaAyadiOf(375)`).
- **Telugu practice (ఆయం)** [one opened page]: length × breadth in gajas (yards), × 9, ÷ 8; the remainder names the aayam:
  1 Dhwaja, 2 Dhuma, 3 Simha, 4 Shwana, 5 Vrishabha, 6 Khara, 7 Gaja, 8 (or 0) Kaka. Good: Dhwaja, Simha, Vrishabha,
  Gaja. People disagree on whether the outer wall thickness is counted in full, in half or not at all. No worked Telugu
  example was found; make your own and check it in code (11 × 9 gajas: 99 × 9 = 891, remainder 3, Simha). In code:
  `areaYoni(lengthFt, breadthFt, GAJA_IN)` (`GAJA_IN` = 36 inches).
- Owner's star: the house star is counted from the owner's birth star in cycles of nine; 2, 4, 6, 8, 9 good, 1, 3, 5, 7
  bad [two pages]. Leave this to an astrologer; the lesson only explains that the step exists.
- Be plain about the limits: the unit changes the answer, texts differ, and a few inches change the result. Teach it as a
  sum people ask for, and show how to test nearby sizes.

## 11. Defects and remedies (lesson `defects-and-remedies`)

- The Telugu name for a Vastu defect is వాస్తు దోషం (vastu dosham). It is the everyday phrase, not a term taken from an
  opened source.
- What the old text offers: worship before building [BS 99] and at house entry [BS 125]; planting good trees between when
  a bad tree cannot be removed [BS 87]; the twice-the-height rule for obstructions [BS 76]. A study summary says Matsya
  Purana ch. 268 has a rite for easing Vastu faults (the Vastu shanti). None of this "repairs" a room in the wrong zone.
- Fixes that change the building or its use (the kind the logic of the rules supports): move the door leaf to a better
  pada in the same wall; swap the uses of rooms; stop using a wrongly placed toilet or make it a store; add a sump in the
  north-east and use it for drinking water; put the overhead tank in the south-west; square off an irregular plot with a
  compound wall or fence; mark and keep open a cut north-east; raise soil on the south and west so the north-east is
  lowest; for a road hit, a wall, dense trees, or shifting the gate off the road's line.
- Fixes that are symbolic (sold widely): pyramids, mirrors, metal strips and wires, yantras, crystals, bowls of sea salt,
  colours, pictures. Examples per defect are in the research notes: north-east toilet (keep the door shut, pale paint;
  salt, mirror, yantra, strips); south-west borewell (red paint, yantras, buried pyramids); south-west door (keep closed,
  symbols, strips); extended south-west (copper wire, strips).
- Three consultant pages say openly that pyramids, salt, mirrors and yantras appear in none of the classical texts, that
  mirror cures came from Feng Shui, and that such items are modern practice. Teach this honestly: the reader decides,
  but should know which fixes change the house and which are objects.
- No remedy was found in an opened page for a staircase at the centre.

## 12. Order of construction (lesson `construction-sequence`)

- Steps in `BUILD_ORDER`. Key contrast: **dig from the north-east towards the south-west; build from the south-west
  towards the north-east**, so the north-east is always the lower, lighter corner while work goes on.
- The old text lays the first stone at one corner and goes round clockwise, pillars the same [BS 112]. The Sanskrit
  (GRETIL 52.110, *dakṣiṇapūrve koṇe ... śilāṃ nyaset prathamām*; Tripathi's text, no variant from Kern) says the
  **south-east** corner; the 1884 translation prints "north-eastern corner". Lessons follow the Sanskrit and show both.
  Either way it is not present-day practice. A Telugu column agrees with present-day practice (dig from the north-east, first stone in the
  south-west). Teach both and say which is which.
- Bhoomi puja at the north-east, facing east. Days: guides avoid Tuesday, Saturday and Sunday and favour Monday and
  Thursday [one each]; months are a priest's matter. Do not print the "Uttarayana = June to December" claim found on
  two pages: it is the wrong way round.
- Materials are stacked in the south-west, south or west. A storage shed goes in the south-west.

## 13. Building rules and sizes (engineering and law, not Vastu)

- Setbacks are fixed by the local authority and change. Example, Telangana building rules of 2012 (an uploaded copy; later
  amended): plots up to 200 sq m need about 1.5 m in front on roads up to 12 m wide (3 m on wider roads) and 1.0 m on the
  other sides for 100–200 sq m (0.5 m or nothing for smaller plots); 200–300 sq m: 2–3 m in front, 1.0–1.5 m on the
  sides. Andhra Pradesh has its own table. Always check the current rule.
- Room minimums quoted from the National Building Code (secondary summaries): `NBC_MIN`. Stairs: riser at most 190 mm,
  tread at least 250 mm, width 1.0 m, at most 12 risers a flight, headroom 2.2 m.
- Practical sizes: car bay 9 × 18 ft (8 × 15 at the least), two-wheeler 3 × 6 ft, car gate 10–12 ft.
- The plan maker's own defaults: outer walls 9 in, inner walls 4.5 in, floor to floor 10 ft 6 in (a room 10 ft high and
  the slab over it), 21 steps of 6 in in two flights of 11 and 10, treads 10 in.

## Lesson briefs

Shape for every lesson is in the cheat sheet ("Vastu track"). Titles and blurbs are in `src/content/tracks.ts`.

- `directions-and-elements`: sections: what Vastu is and is not (section 0) → the eight directions and the centre → the
  five elements → light north-east, heavy south-west → finding north and turned plots. Figures: tap a zone on `ZoneMap`
  to read its card from `DIRECTIONS`; a 3 × 3 "levels" board where the reader raises and lowers zones and is told
  whether the ground follows the rule; "which facing is this plot" (pick the road side, see the name in English and
  Telugu from `FACING_NAME`/`FACING_TELUGU` and the rank note); a compass-turn slider showing when a plot stops counting
  as cardinal (use the 10° line and say guides differ).
- `vastu-purusha-mandala`: the story → 81 and 64 squares → the outer 32 → the inner 13 and the Brahmasthana → how the grid
  is used today. Figures: a 9 × 9 board built from `mandalaCell` (tap a square: who holds it, which ring, door result
  for outer squares); a toggle that folds the 81 squares into nine zones; "can this go at the centre?" sorting game.
- `choosing-a-plot`: shape → extensions and cuts → slope and soil tests → roads and corners → street focus → what stands in
  front. Figures: plot-shape tester (front width, back width, depth sliders → gomukhi / shermukhi / ratio verdict);
  street-focus board from `STREET_FOCUS` (tap one of eight arrows); the two soil tests as a stepper; roads-on-sides
  toggles.
- `main-door-and-gate`: two systems → the 32 padas → the exalted halves → where they agree → door and gate rules. Figures:
  a wall strip with its eight padas coloured by the old text's verdict and the exalted half shaded (pick the side, drag
  the door; `readDoor` says what it touches); a door finder (wall length and door width sliders → the span from
  `doorSpan`, in feet and inches from the corner); eight-or-nine toggle with `ninthAt`; a guess-first on a west door.
- `site-layout`: open space → weight and height → compound wall and gates → parking → trees. Figures: house-on-plot with four
  setback sliders (verdict: north more than south, east more than west); gate picker on each side using `UCCHA`;
  compound-wall height sliders; parking zone picker from `SITE_RULES.parking`.
- `water-and-drainage`: water below ground → the old text's table → overhead tank → septic tank → drains → sizes. Figures: tap
  a zone to place sump, tank or septic and read the verdict from `SITE_RULES` with the conflict; the `WATER_BY_DIRECTION`
  board; septic locator (north side length → the third-ninth span in feet); tank size calculator (people → litres → a
  size in feet).
- `room-placement`: the four rooms of the old text → room by room → adjacency → the centre. Figures: pick a room, see its
  `ROOM_RULES` fit on `ZoneMap`; "place the rooms" game (assign 8 rooms to zones, score from the fit table); conflict
  explorer listing every `conflict`.
- `staircases-and-floors`: inside stairs → climb, turn and step count → outside stairs by facing → upper floors and duplex →
  balconies and roof → stilt and basement. Figures: step calculator (floor height → `stairSteps`, odd / zero / remainder
  checks); climb-and-turn picker (start side + turn → verdict); outside-stair corner by facing from `OUTSIDE_STAIR`;
  "which part do I build upstairs" toggles on four quarters.
- `interiors`: bed → kitchen → pooja → toilet → living, dining, study → locker, mirrors, clocks. Figures: bed-head direction
  dial (S best, E good, W disputed, N never, with the verse); kitchen 3 × 3 where the reader places stove, sink and
  water; seat-direction picker; a "fix this room" spot-the-fault game.
- `ayadi-calculation`: what the sums test → the six formulas → the area method → the Telugu ఆయం → limits. Figures: calculator
  with length, breadth, height sliders and a hasta-size choice (`ayadi`); gajas calculator (`areaYoni(l, b, GAJA_IN)`); the six area sums from `areaAyadi`;
  "nudge the size" table of nearby lengths and breadths with their results; a worked example computed in code.
- `defects-and-remedies`: what a defect is → what the old text offers → fixes that change the building → symbolic fixes → how
  to decide. Figures: defect picker (choose a fault → both kinds of fix, labelled); sort-the-remedy game (physical or
  symbolic); a severity board on `ZoneMap` (which uses are "never" in which zone, from the fit tables).
- `construction-sequence`: before digging → water and wall → digging and foundation → walls, floors, roof → moving in. Figures:
  a stepper through `BUILD_ORDER` over a plot drawing that lights up where each step happens; dig-versus-build
  animation (two arrows crossing the plot in opposite directions); materials-yard zone picker.

## Sources

- Brihat Samhita ch. 53, tr. N. C. Iyer: https://www.wisdomlib.org/hinduism/book/brihat-samhita/d/doc229297.html
- Manasara (English translation): https://www.wisdomlib.org/hinduism/book/manasara-english-translation/d/doc421048.html
- Puranas on architecture (essay): https://www.wisdomlib.org/hinduism/essay/architectural-data-in-the-puranas/d/doc1460126.html
- Telugu, exalted halves: https://telugu.oneindia.com/jyotishyam/feature/vastu-tips-why-should-the-entrances-and-doors-be-placed-in-certain-places-what-are-the-high-low-p-332218.html
- Telugu, street focus: Oneindia Telugu and Asianet News Telugu columns; Andhra Jyothy (2023).
- Telugu, sump and septic: Namasthe Telangana (ntnews.com) Vastu columns. Telugu, stairs: teluguone.com. Telugu, order of
  work and open space: Oneindia Telugu. Telugu ఆయం: telugubharath.com.
- Present-day guides (rooms, water, stairs, site): UltraTech, JK Cement, Square Yards, Livspace, HomeLane, Asian Paints,
  DesignCafe, GaneshaSpeaks, Indianetzone, Boloji, Studio Matrx, Sohem Vastu, NoBrokerHood, The Hans India, Sentinel
  Assam, Go Digit, Prokerala, Interior Company, Cera.
- Ayadi: Boloji "Vastu and building formulae"; vastulogy.blogspot.com; vedajyoti.org; wisdomlib "Canons of architecture".
- Remedies and their critics: JK Cement, GaneshaSpeaks, Sentinel Assam; purohit.app, vardhinivastu.com, anantvastu.com.
- Codes: IS 2470 Part 1 (1985); summaries of the National Building Code; Telangana G.O.Ms.No.168 (2012).
- Sanskrit text of the Brihat Samhita (Tripathi's edition with Kern's variants):
  https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_varAhamihira-bRhatsaMhitA.htm
- Levels of ground, floors and terrace: "Site slope" on architectureideas.info (an architect's article, 2008);
  "Vaastu Principles" by Ankit Mishra (page text on jainqq.org); a NoBroker forum thread on terraces (user answers).
- subhavaastu.com refuses automated reading and was not used.
