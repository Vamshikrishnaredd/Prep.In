# Building the house: facts brief (`house-construction` track)

This file is the only source of facts for the lessons of the `house-construction` track: how a house is built from an
empty plot to the house-warming, following a Vastu plan. Tables and calculators live in code:
`src/lib/build/rules.ts` (rules, each with its source mark) and `src/lib/build/sample.ts` (the sample house).
`scripts/check-build.cjs` tests both. Lesson writers read section 0, section 1 and their own lesson section.

Marks used here and in code:

| Mark | Meaning |
|---|---|
| **[IS …]** (`IS`) | Read in the text of the Indian Standard named, in the edition published online, December 2026 |
| **[IS-2nd]** (`IS2`) | Guides attribute it to a standard or the National Building Code; the text was not read |
| **[guides]** | Two or more builders' guides agree |
| **[one]** | A single guide |
| **[calc]** | Arithmetic or geometry |
| **[sample]** | A choice made for the sample house, not a rule |
| **[ours]** (`ours`) | A site check these lessons add themselves; no source was read for it |
| **[old: …]** (`old`) | An old text, read in the Sanskrit: BS = Brihat Samhita ch. 53, MP = Matsya Purana, NP = Narada Purana 1.56, MM = Mayamata |
| **[common]** | Most present-day Vastu guides that were opened |
| **[two]** | Two present-day sources, and no more |
| **[Telugu]** | Two or more Telugu-language Vastu columns |
| **[none]** | Nothing was found in the sources that were read; the row says where we looked |

## 0. Framing every lesson keeps

- **Reader.** A person about to build their own house, often in Telangana or Andhra Pradesh, reading English as a
  second language. They will deal with a mason (mestri), an engineer and a priest. The lesson lets them follow the
  stage, ask the right questions and check the work. It does not make them an engineer. Short sentences, plain words,
  every term defined when it first appears.
- **Three voices, kept apart in every lesson.** (1) What Vastu says at this stage, each rule with its source kind:
  use `<VastuRules lesson="slug" />`, which prints the list from `VASTU_AT_STAGE`. (2) The engineer's rule: clauses of
  Indian Standards that were read, and practice from builders' guides: use `<EngRules rules={…} />` or prose with the
  clause. (3) The owner's check: what you can see or measure on site without being an engineer.
- **Say once in each lesson** (a `Callout kind="note"`): the structural engineer designs the structure. Sizes, steel
  and depths come from the drawings, not from this lesson, and local building rules come first.
- **Vastu outcomes are the tradition's claims.** Report them exactly ("the old text says"), never mock them, never
  call them proved by science. Where the old text and today's practice differ, show both. Where two present-day
  sources differ, show both and name the choice that keeps both.
- **When Vastu and safety pull apart**, safety and the law win, and the lesson says so plainly. One clash of this kind
  exists in the sample house, and it comes from the size of the plot, not from a Vastu rule: a septic tank's soak pit
  cannot keep the standard's 18 m from the borewell on a plot 30 ft wide (lesson 2.12 says so, and points to the
  street sewer).
- **Editions.** Standards were read in the editions published online: IS 456:2000 (with its amendments), IS 2212:1991,
  IS 1661:1972, IS 4082:1996, IS 1904:1986, IS 3764:1992, IS 6313 part 2:2001, IS 13920:1993 (with its amendment),
  IS 1077:1992, IS 1172:1993, IS 1786:2008, IS 3043:1987, IS 383:1970, IS 12894:2002, IS 1489 part 1:1991,
  IS 1742:1983, IS 5329:1983, IS 2065:1983, IS 732:1989, IS 11353:1985,
  IS 2470 parts 1 and 2:1985 and IS 1893 part 1:2002 (its list of towns only). Newer editions exist for some. Say "the engineer follows the edition in
  force" where it matters (`COLUMN_NOTE`, `ANTI_TERMITE_NOTE`).
- **Units.** Feet and inches for the house (`ftIn` from `@/lib/vastu/rules`). Millimetres for steel, cover and thin
  layers, as drawings do. Concrete in cubic metres with cubic feet beside. Cement in 50 kg bags. No prices in rupees:
  only shares of the total.
- **Never invent** a verse number, a clause number, a percentage or a "scientific reason". If a fact is not in this
  file or in the two code modules, leave it out and say so in your final reply.
- **Telugu words**, once each, in Telugu script after the English word, only from this list: foundation పునాది,
  pillar స్తంభం, beam దూలం, wall గోడ, brick ఇటుక, sand ఇసుక, stone chips కంకర, door తలుపు, threshold గడప,
  window కిటికీ, steps మెట్లు, compound wall ప్రహరీ గోడ, parapet పిట్టగోడ, borewell బోరు బావి, mason మేస్త్రీ,
  ground-breaking worship భూమి పూజ, peg-laying శంకుస్థాపన, the peg శంకువు, auspicious time ముహూర్తం,
  house-warming గృహప్రవేశం, full pot పూర్ణ కలశం, north-east ఈశాన్యం, south-east ఆగ్నేయం, south-west నైరుతి,
  north-west వాయవ్యం.

## 1. The sample house (every lesson builds this one)

All numbers are in `src/lib/build/sample.ts`; the test script checks them against the plan maker's output.

- **Plot** 30 ft × 60 ft (200 sq yd), road on the north. **House** 23 ft × 37 ft 3 in, outer face to outer face,
  857 sq ft on each floor. **Open spaces:** north 19 ft (front), east 3 ft 9 in, south 3 ft 9 in, west 3 ft 3 in.
- **Two floors (G+1), a 2 BHK home on each**, reached by an outside staircase. Rooms of each floor (`ROOMS`): Bedroom 2
  north-west, two toilets on the west, master bedroom south-west, lobby at the centre, living room north-east, dining
  east, kitchen south-east, store south, pooja in the north-east corner of the living room. Living, dining and lobby
  form one open hall with no walls inside it. Outer walls 9 in, inner walls 4½ in.
- **Main door** 3 ft 6 in wide on the north wall, in the fourth and fifth of the eight door positions, in the exalted
  half (`MAIN_DOOR`). One home has 6 doors with shutters (main door + 5), 2 open doorways, 6 windows and 4 small
  ventilators (`DOOR_COUNT`, `WINDOW_COUNT`).
- **On the plot** (`SITE`, plot coordinates): gate 12 ft wide on the north; car in the front yard; sump (2,430 litres,
  underground) and borewell in the north-east; septic tank in the north-west of the front yard, 15 ft from the sump;
  outside staircase in the front yard on the west, against the house; tulsi in the north-east. Overhead tank
  1,500 litres on the roof over the south-west (`TANK`). 8 users in the two homes (`USERS`).
- **Staircase** (`STAIR`, `STAIR_PARTS`): 21 steps of 6 in for a floor-to-floor height of 10 ft 6 in, in flights of 11
  and 10, treads 10 in, 3 ft 4½ in wide. The first flight climbs towards the west beside the house, a landing at the
  west end, the second flight climbs back towards the east: a clockwise turn. The same staircase climbs a second
  time, from the first floor to the terrace (`STAIR_RUNS`: 21 more steps), and a stair-head room covers its top
  (`STAIR_HEAD`): it stands over the staircase, in the north-west of the front, as the plan maker places it. Three
  guides put the outside staircase of a north-facing house at the north-west corner of the front [common], so the
  sample keeps that rule. For pressure sums a shower head is taken 6 ft 6 in above its floor (`SHOWER_HEAD_FT`):
  an assumption, to be labelled so.
- **Structure: an illustration only** (`STRUCT_NOTE`; say so wherever it is shown). 12 columns of 9 × 12 in on three
  lines (`COLUMNS`, `LINE_X`, `LINE_Y`): line A along the west wall, line B along the middle wall, line C along the
  east wall; cross lines 1 (north wall), 2 and 3 (lobby walls), 4 (south wall), and 2′ and 3′ for the east columns.
  The B line is set 3 in west of the wall line so that the column beside the main door clears the door frame: the
  door's place is fixed by Vastu, so the column gives way, not the door. Beams join the columns (`BEAMS`); two beams
  frame into the B-line beam instead of a column. Footing pads 4 ft square, 1 ft thick, on a 4 in lean concrete bed, in
  pits 5 ft deep (`STRUCT`). Slabs 5 in.
- **The middle-line rectangle** that is pegged on the ground is 22 ft 3 in × 36 ft 6 in (`GRID_SIZE`); both diagonals
  are 42 ft 9 in (42.747 ft) [calc]. Line A is 4½ in inside the west face, so 3 ft 7½ in from the west boundary; line 1
  is 19 ft 4½ in from the north boundary.
- **Levels** above the ground outside (`LEVELS`): pit bottom −5 ft; floor of the house (plinth) +1 ft 6 in, which is
  three steps of 6 in; sill 3 ft and lintel 7 ft above each floor; first floor +12 ft; roof +22 ft 6 in; parapet
  3 ft 6 in (1.07 m, within the 1.0 to 1.2 m that one guide gives in `TERRACE`); tank base 1 ft 6 in above the roof.
- **Vastu checks on the structure** (`columnVerdict`; it tests the whole body of each column, `columnBody`, not only
  its middle): 12 columns is an even number; no part of any column lies in Brahma's place (`BRAHMA`, the middle third
  each way: 7 ft 8 in × 12 ft 5 in at the centre; `bodyInBrahma`); no column body covers a vital point (`bodyOnMarma`,
  `atimarmas`). Columns B2 and B3 stand at the corners of the lobby, beside Brahma's place. Each is set 6 in off its
  wall line, away from the centre (`B_SETBACK`), so that its body stands 2 in clear of Brahma's place
  (`brahmaClearance`); on the wall line itself its face would reach 4 in into it [sample, calc]. A careless grid for
  comparison (`CARELESS_COLUMNS`: 3 × 5 = 15 columns, one on the exact centre) fails all three checks.
- **Beams and the centre** (`beamsOver`, `beamsInBrahma`) [calc]: no beam passes over the exact centre of the house.
  Two beams run across Brahma's place: beam B between B2 and B3 (its east face is 10½ in west of the centre) and the
  beam on line 2′ (its south face is 1 ft 9 in north of the centre). Beams 2 and 3 only run along its edge and overlap
  it by 4¾ in. The rule of a Telugu page names the exact centre, not the whole middle ninth. Beams are 9 in wide and inner
  walls 4½ in, so some beams show beyond their walls at the ceiling: beam B shows 5¼ in into both bedrooms along
  their east side, beams 2 and 3 show 4½ in on the toilet side, and beam 3′ shows 2¼ in on each side of its wall.
- **Quantities** [calc] (`pitVolume`, `footingConcrete`, `slabConcrete`, `OUTER_WALL_FT`, `INNER_WALL_FT`): 12 pits of
  4 × 4 × 5 ft = 960 cu ft (27.2 m³) of soil; footing pads 5.44 m³; lean bed 1.81 m³; one floor slab alone
  857 sq ft × 5 in = 357 cu ft (10.1 m³); outer walls 120 ft 6 in a floor; inner walls 96 ft 9 in a floor.
- **Clear room sizes** (`clearSize(room)`, wall face to wall face): Bedroom 2 is 9 ft 7 in × 11 ft 4 in (108 sq ft);
  the living room 160 sq ft; the kitchen 7 ft 1 in × 9 ft 4 in (66 sq ft). Use the helper for any other room.
- **Shared drawings.** `<HouseSection upTo={n} highlight={[…]} />` draws the house cut from west to east at any of 12
  stages (`SECTION_STAGES`); `<HousePlan … />` draws it from above with any of: rooms, walls, columns, footings,
  beams, Brahma's place, the 9 × 9 grid, column lines, the plot and its site items. Use them: the reader should see
  the same house in every lesson.

## 2. Lesson briefs

Order of the track (`LESSONS`): build-overview, materials, concrete-and-steel (Basics); marking-out,
water-and-boundary-first, foundation, columns-and-plinth, slab-and-beams, staircase-building,
upper-floors-and-terrace (Core); walls-and-doors, plumbing-and-drainage, electrical-work, finishes, griha-pravesha
(Advanced). In a house with a concrete frame the walls come after the frame, so `walls-and-doors` follows the slabs.

Each brief gives: the point, the facts, the Vastu to explain, the sample numbers, the owner's checks, the section
order, four figures, ideas for quick checks and traps, and connections. Build 3 or 4 of the figures.

### 2.1 `build-overview` — The whole build at a glance

**Point.** The reader sees the whole road before the first step: twelve stages, who does what, which drawing answers
which question, and where the five Vastu rites fall.

**Facts.**
- A house like the sample is a **concrete frame**: footings under the ground, columns on them, beams between the
  columns, slabs on the beams. The frame carries the house. Brick walls only fill the spaces, so they come after the
  frame [guides].
- The twelve stages in site order: `STAGES` (title, weeks, work, Vastu, check, lesson). The weeks for each stage are
  these lessons' own rough estimate (`STAGE_NOTE`); one after another they add up to 43 to 61 weeks (`stageWeeks()`) [calc]. A cement maker's guide gives
  planning 1–2 months, foundation and structure 3–4, walls and roof 3–4, plaster, wiring and plumbing 2–3, flooring,
  paint and fittings 1–2: 10 to 15 months, though the same guide says 12 to 24 months for a whole house [one]. Stages
  overlap; rain, money and labour change everything.
- People: `PEOPLE`. Drawings: `DRAWINGS` (who draws each, what it shows). The house is marked on the ground from the
  centre-line drawing; steel is tied from the structural drawings.
- `DRAWINGS_NOTE`: the list follows one builders' guide; these lessons add the centre-line drawing; the guide does not
  say who draws the plumbing and electrical drawings. `CONTRACTS_NOTE`: the kinds of contract are as one builders'
  guide describes them.
- Permission comes before digging. As the state portals and news pages put it in December 2026 [second-hand; rules
  and portals change, check the current one]: in Telangana a plot up to 75 sq yd with a ground or G+1 house only
  registers online; for other houses the state's BuildNow page says a permission is processed in 21 days. The older
  TG-bPASS page spoke of approval at once, on the owner's self-certification, for plots up to 500 sq m and buildings up
  to 10 m high; one property site says BuildNow replaced TG-bPASS in December 2025. Andhra Pradesh has a self-certification
  scheme (2025) in which a licensed technical person files the application online. Papers asked for: sale deed and
  link documents, a fresh encumbrance certificate, the latest property tax receipt, the drawings [one].
- Contracts: `CONTRACTS`. Whatever the kind, the agreement names brands and grades, and payment follows stages that
  have been finished and checked, never dates; the advance is kept small and a part is held back until the end
  (`PAYMENT_RULE`) [guides].
- Cost shares: `COST_SHARE` [one]: estimates; materials are roughly 55–65% of the cost and labour 35–45% [one].

**Vastu.** `<VastuRules lesson="build-overview" />`. Explain: the Matsya Purana names five times for the Vastu
worship (`RITES`): laying the cord, raising the pillar, raising the door and the roof beam, entering the house,
calming the site. Each maps to a stage and a lesson. Months to begin: the Narada Purana list against the Telugu
columns' list (both in the rule's note); the day and hour are named by a priest. These lessons' own advice: check the
Vastu plan before any drawing is frozen. Once the columns are fixed, a room can no longer be moved.

**Owner's checks.** Building permission or registration, and the structural drawings, in hand before anyone digs; the
agreement names materials and stages; one file for every drawing, bill and test report.

**Sections.** What a framed house is → the twelve stages → who and which drawing → the five rites and the calendar
→ money and agreements.

**Figures.**
1. *The house grows.* Stepper over `SECTION_STAGES` with `<HouseSection upTo={i} ghost />`; readouts: stage name,
   what is built, which lesson covers it.
2. *Stage timeline.* Bars for `STAGES` (low and high weeks); tap a stage to read its work, its Vastu note and its
   check; readout of the running total in months.
3. *Which drawing answers it?* Six owner's questions (how deep is the footing, how far from the boundary, where is
   the switch, how many bars in the beam, where does the drain fall, where are the column centres); the reader picks
   a drawing from `DRAWINGS`; verdict at once.
4. *The five rites on the road.* Tap one of `RITES`: its Sanskrit name, what it is today, the stage it joins.

**Quick checks and traps.** Predict: in a framed house, which comes first, the brick walls or the roof slab? Trap:
"We will fix Vastu later" (wrong: after the columns are cast only furniture can move). Trap: paying by date.

**Connections.** `/vastu/house-plan-maker`, `/vastu/construction-sequence`, `/house-construction/materials`,
`/house-construction/marking-out`.

### 2.2 `materials` — Cement, steel, sand, bricks and water

**Point.** The reader can choose, check and store the five materials that make most of the house, and knows what the
old texts ask of timber.

**Facts.**
- **Cement.** Types: `CEMENT_TYPES` [IS-2nd]. A PPC bag holds 50 kg on average, 25 kg where buyer and maker agree
  [IS 1489 part 1 cl. 10.2, 10.2.1]; cement in a seller's store for more than three months after it was tested may be
  tested again, and rejected if it fails [IS 1489 part 1 cl. 13.2]. The bag carries the date of making, as a week and
  year or a month and year; one cement maker says to use it within three months [one]. Site checks: `CEMENT_CHECKS`. Storage: `CEMENT_STORE` [IS 4082:1996 cl. 4.2.2]:
  planks 150–200 mm above the floor, 600 mm clear of outside walls, at most 10 bags high, cross-stacked above 8, used
  in the order received, wrapped in plastic in the monsoon. Guides give smaller wall gaps (300–450 mm): show the
  standard's figure.
- **Steel.** Grades and least elongation: `STEEL_GRADES` [IS 1786:2008 Table 3]. The number is the yield strength in
  N/mm²; the letter D means more ductile: the bar stretches more before it breaks, which gives warning in an
  earthquake. Weight of a bar in kg per metre = d² / 162 (`barWeight`) [calc]. A batch may differ from that by 7% up
  to 10 mm, 5% over 10 mm up to 16 mm and 3% above 16 mm; one bar on its own may be lighter by up to 8%, 6% and 4%
  [IS 1786:2008 Table 2] (`BAR_MASS_TOLERANCE`, `barTolerance`). Rules: `STEEL_RULES`. Bars of different kinds, sizes
  and lengths are stored apart, painted ends are "desirable" [IS 4082:1996 cl. 4.13.1, 4.13.3]; for long storage they
  are stacked at least 150 mm above the ground with a coat of cement wash [IS 4082:1996 cl. 4.13.2, 4.13.4].
- **Sand and stone.** `SAND_RULES`, `AGGREGATE_RULES`.
- **Water.** `WATER_LIMITS` [IS 456 cl. 5.4, Table 1]: each row carries its own mark. One builders' guide adds: have the water from every
  source tested before the work starts, ground water included [one].
- **Bricks and blocks.** `BRICK` (sizes [IS 1077:1992]; water absorption at most 20%, efflorescence no worse than moderate
  [IS 1077:1992]; site checks), `BLOCKS`.
- **Rough quantities.** `THUMB_QUANTITIES`, `thumbQuantities(sqft)` [one], `THUMB_NOTE`. For the sample's 1,714 sq ft
  (two floors): cement about 690 to 860 bags, steel about 6 to 7.7 tonnes. Estimates for a first talk with the
  supplier only.

**Vastu.** `<VastuRules lesson="materials" />`. Explain: the old texts speak of timber, because houses were wood,
brick and stone. Trees to avoid, the day the tree is cut, which way it falls, the look of the cut, and one, two or
three kinds of wood in a house. Today: teak preferred for doors [common]; two guides advise against reusing old material
[two] (one of them allows old material of assured quality, and a Telugu consultant allows it if free of termites and
rust); sand, bricks and stone kept out of the north-east and the north and stored in the south-west [one] (the Vastu
track's construction-order lesson gives the south-west, south or west).

**Sample.** The open spaces on the south and west are only 3 ft 9 in and 3 ft 3 in wide, so stock cannot stand there.
The front yard is the only space. It is on the north side, so the whole rule cannot be kept on this plot. The part
that can always be kept: nothing in the north-east, which stays clear for the sump and the borewell. For sand, bricks
and stone the lessons suggest the north-west part of the front yard, which keeps them out of the north-east and out of
the middle of the north side (the lessons' own working, said as such).

**Owner's checks.** Date on the cement bag; one metre of bar on a scale; bricks struck together; sand shaken in a bottle of
salt water; cement off the floor and away from the wall.

**Sections.** Cement → steel → sand, stone and water → bricks and blocks → timber and the old texts → storing on
the plot.

**Figures.**
1. *Weigh a metre of bar.* Pick a diameter (`BAR_SIZES_MM`); the figure shows d² / 162 and the allowed band; a slider
   sets the weight on the scale; verdict in or out of tolerance.
2. *Stack the cement.* Sliders: bags high, gap from the wall, height of the planks; each checked against
   `CEMENT_STORE`; the drawing of the stack changes.
3. *Does this brick drink too much?* Sliders for dry weight and weight after 24 hours in water; percent gained;
   verdict against 20% (15% for stronger classes).
4. *Rough order.* Built-up area slider; `thumbQuantities` ranges for cement, steel, sand and stone, with the sample
   house marked, labelled as an estimate.

**Quick checks and traps.** Predict: a 12 mm bar, one metre long, weighs about how much? (0.89 kg). Trap: "Fe 550 is
stronger, so it is better" (strength without ductility is not what a house needs; the engineer names the grade).
Trap: stacking cement against the outside wall of the shed.

**Connections.** `/house-construction/concrete-and-steel`, `/house-construction/water-and-boundary-first`,
`/house-construction/walls-and-doors`, `/vastu/construction-sequence`.

### 2.3 `concrete-and-steel` — Concrete and steel

**Point.** The reader understands the material the frame is made of well enough to stand at a pour and know what is
right: grade, water, cover, laps, curing, and when the supports may go.

**Facts.**
- Concrete is strong when squeezed and weak when pulled. Steel takes the pull. So bars sit where the member
  stretches: near the bottom in the middle of a beam or slab, near the top over a support and in a part that sticks
  out (a balcony). This is basic mechanics, not a rule of any one book; the drawing shows the exact bars.
- **Grade.** M20 means 20 N/mm² on a 150 mm cube after 28 days (`gradeStrength`). The least grade and cover depend
  on exposure: `EXPOSURE` [IS 456 Tables 3, 5, 16]. Inside the house: mild, M20, 20 mm. Buried in soil or exposed to
  rain: moderate, M25, 30 mm. Many small houses use M20 everywhere: ask the engineer which grade the drawing means
  for the footings and the roof.
- **Mix.** `NOMINAL_MIX`, `NOMINAL_MIX_NOTE` [IS 456 Table 9, cl. 9.3]: nominal mix only up to M20, given by weight
  for each bag, with a top figure for water (30 litres a bag for M20). Reinforced concrete may need less
  (Table 9, note 2, as amended): Table 5 limits it to 0.55 by weight in mild exposure (27.5 litres a bag) and 0.50 in
  moderate exposure (25 litres a bag) (`RCC_WATER_PER_BAG_L`). M25 and above is a designed mix, in practice
  ready-mixed concrete. `concreteMaterials(volume)` estimates cement, sand, stone and Table 9's water figure [calc]:
  1 m³ of 1 : 1.5 : 3 takes about 8 bags, 0.42 m³ of sand, 0.84 m³ of stone.
- **Water and workability.** More water makes pouring easy and concrete weak. `SLUMP` [IS 456 cl. 7.1].
- **Pouring.** `POUR_RULES` [IS 456 cl. 10.3, 13.2, 13.3, 13.4]: machine-mixed, for at least 2 minutes "for guidance", placed before it
  starts to set, "as a general guide" not dropped more than 1.5 m, vibrated, joints only where the designer marks. One guide adds: the
  vibrator needle goes in less than 45 cm apart and is drawn out slowly [one]. Another: ready-mixed concrete is
  discharged within 90 minutes of loading at the plant [one].
- **Cover.** `COVER`, `COVER_TOLERANCE` [IS 456 cl. 26.4]: footing 50 mm, column 40 mm, slab or beam inside 20 mm,
  exposed to rain 30 mm. Unless the drawing says otherwise, not less than the figure and not more than 10 mm over it
  [IS 456 cl. 12.3.2]. Held by concrete cover blocks, never stones or broken brick [guides].
- **Laps.** A bar is joined to the next by overlapping. `devLengthFactor`, `lapLengthMm`, `LAP_RULES` [IS 456
  cl. 26.2.1, 26.2.5.1; IS 13920 cl. 7.2.1]: for Fe 500 bars the length to develop full strength is about 57 bar
  diameters in M20 and 49 in M25 [calc]; a lap in bending tension is at least that, and never under 30 diameters. It
  is 1.4 times longer for some top and corner bars and 2 times where both conditions hold [IS 456 cl. 26.2.5.1 (c)].
  In beams and slabs, not more than half the bars lapped at one place is a recommendation [IS 456 cl. 26.2.5]. The
  IS 13920 column rules apply where that code applies.
- **Curing.** `CURING`, `curingDays` [IS 456 cl. 13.5.1]: kept wet at least 7 days with ordinary Portland cement, at
  least 10 days with blended cements (PPC, PSC) or in hot dry weather; 14 days is recommended for blended cements.
- **Removing the supports.** `STRIP_TIMES`, `STRIP_NOTE` [IS 456 cl. 11.3.1]. The times are for ordinary Portland
  cement, 15 °C or warmer, with proper curing; the real test is that the concrete is at least twice as strong as the
  stress it will carry [IS 456 cl. 11.3]. For other cements and colder weather they may be suitably changed. The table
  names columns, walls, slabs, beams and arches.
- **Testing.** `cubeSamples(volume)`, `CUBES_PER_SAMPLE`, `CUBE_NOTE` [IS 456 cl. 15.2.2]: a 10 m³ slab needs 2
  samples, 6 cubes. At least one sample is taken in every work shift [IS 456 note to cl. 15.2.2].

**Vastu.** `<VastuRules lesson="concrete-and-steel" />`. Say plainly: no old text speaks of concrete or steel bars.
What Vastu asks of the frame is where its members stand and how many there are; those rules come in the next lessons.

**Sample.** Footings and columns below ground are buried: moderate exposure. The first-floor slab is inside: mild.
The roof slab meets rain: moderate. The sample house has no balcony; where a part that sticks out is needed as an
example, the lesson says "a balcony" in general.

**Owner's checks.** The grade on the drawing and on the delivery ticket; water added only by measure; cover blocks
under every mesh; cubes cast and labelled with the date; curing every day.

**Sections.** Why concrete needs steel → grade, exposure and mix → pouring → cover and laps → curing, striking
the supports, testing.

**Figures.**
1. *Where does the steel go?* A beam on two supports and a balcony that sticks out; the reader taps top or bottom
   for the bars; the figure bends the member, shows the stretched side, and gives the verdict.
2. *Mix for a pour.* Volume slider in m³ (cubic feet beside); `concreteMaterials` readouts, the water limit, and
   `cubeSamples`; a toggle "add two extra buckets of water" turns the verdict to "over the limit: weaker concrete" (for reinforced concrete the
   limit is `RCC_WATER_PER_BAG_L`).
3. *Cover for each member.* Pick a member and where it is (inside, in rain, in soil); the drawing shows the bar, the
   cover block and the figure from `COVER` and `EXPOSURE`.
4. *How long a lap?* Bar diameter, steel grade and concrete grade; `lapLengthMm` in mm and in bar diameters.
5. *When can the supports go?* A day slider from the pour, cement type and span; each row of `STRIP_TIMES` turns
   from "wait" to "may go", with the curing days left.

**Quick checks and traps.** Predict: where do the main bars of a balcony slab lie, top or bottom? (top). Trap: "more
cement, more water: stronger and easier" (extra water weakens). Trap: removing props when the surface feels hard.

**Connections.** `/house-construction/materials`, `/house-construction/foundation`,
`/house-construction/slab-and-beams`, `/house-construction/columns-and-plinth`.

### 2.4 `marking-out` — Bhoomi puja and marking out

**Point.** The first act on the ground: the worship, then the lines. The reader can check that the house is marked
square, in the right place, and true to the directions.

**Facts.**
- Before marking: the boundary is confirmed, the plot cleared and levelled, north found (link to the Vastu lesson
  on directions).
- Setting out: `SETTING_OUT`. Work from the centre-line drawing [guides]; fix two base lines first, the front setback
  line and one side boundary line, from the sanctioned plan [one]; turn a square corner with 3-4-5 (a bigger triangle
  of the same shape may be used) [guides]; check that opposite sides are equal and measure both diagonals (equal
  opposite sides and equal diagonals together mean square corners; equal diagonals alone do not) [calc]; carry the
  lines to reference pegs about 2 m beyond the digging [one]; mark the width of each pit with lime powder [one]; one
  guide sets a fixed level mark on a masonry pillar, another carries levels with a water-level tube [one].
- `diagonal(a, b)`, `squareError(p, q, r)` [calc].

**Vastu.** `<VastuRules lesson="marking-out" />`. Explain, in this order: what the old text asks before the line is
drawn (ploughing and sowing the ground, cows staying on it, worship, honouring the builders) [old: BS 53.98–100]; the
first of the five rites, laying the cord, starting at the north-east [old: MP 256.11]; lines drawn going round
clockwise [old: BS 53.101–104, MP 256.12]; a house never off the directions [old: BS 53.115, MP 256.27–28].
**The disagreement to show:** where the first act goes. The cord starts at the north-east [old: MP]. The first stone
goes at the south-east [old: BS 53.112; the 1884 English translation prints north-east, the Sanskrit reads
south-east]. The peg (shanku) goes near the navel of the site, at half its length [old: NP 1.56.572–578], and a Telugu
column describes the same and calls the usual north-east pit a later custom. Bhoomi puja at the north-east is today's
common practice. Present-day sources differ on where the building starts: one English site gives the south-west corner
of the trenches on two pages and the north-east of the marking on a third; one Telugu column gives the south-west;
another calls a north-east pit the common practice and argues for the navel point. The family priest decides; the
lesson shows all.

**Sample.** Middle-line rectangle 22 ft 3 in × 36 ft 6 in, both diagonals 42 ft 9 in. Line A is 3 ft 7½ in from the
west boundary; line 1 is 19 ft 4½ in from the north boundary. The outer face of the house is 3 ft 3 in and 19 ft from
those boundaries.

**Owner's checks.** Opposite sides and both diagonals measured in your presence; open spaces measured from the true boundary, not from
a neighbour's wall; reference pegs standing outside the dig; north checked before the first peg.

**Sections.** Before the first line → the worship and the cord → marking the lines → checking square → pegs,
lime and levels.

**Figures.**
1. *Make the corner square.* Choose 3-4-5, 6-8-10 or 9-12-15 feet; drag the third peg; the figure shows the
   measured third side against the true one and the error in inches (`squareError`); verdict square or not.
2. *The diagonal check.* The sample rectangle with one corner that the reader pushes out of place; both diagonals in
   feet and inches (`ftIn`), with the four sides beside them: equal diagonals prove square corners only when the
   opposite sides are equal too; target 42 ft 9 in.
3. *Lines on the ground.* `<HousePlan lines columns />` with a stepper: the long line from the boundary, the square
   corner, the four corners, the diagonals, the inner lines, the reference pegs, the lime marks.
4. *Where does the first act go?* Tap north-east, south-east, the navel, south-west on a plan of the plot: each shows
   which act a source puts there and its source chip.

**Quick checks and traps.** Predict: a rectangle 22 ft 3 in by 36 ft 6 in has equal sides but one diagonal is 3 in
longer: is it square? Trap: measuring the open space from the compound wall when the wall is not on the boundary.
Trap: marking the outer face of the wall where the drawing gives column centres.

**Connections.** `/vastu/directions-and-elements`, `/vastu/vastu-purusha-mandala`, `/vastu/construction-sequence`,
`/house-construction/foundation`.

### 2.5 `water-and-boundary-first` — Water, site yard and compound wall

**Point.** What is set up before the house itself: water, a yard that keeps materials sound, and the boundary.

**Facts.**
- Water is needed from the first day: for mixing and, every day afterwards, for curing. `WATER_DEMAND`,
  `dailyWater(people)`. IS 1172:1993 cl. 4.1 gives 150 to 200 litres a head a day for a town of over 100,000 people
  with flush toilets, and lets it come down to 135 litres for lower-income housing; these lessons count with 135. The
  sump holds about a day's need or more [one]. The sample: 8 people, counted at 135 litres, need 1,080 litres a day;
  the sump holds 2,430 litres [calc]. One builders' guide says to have the water from every source tested before the
  work starts [one] (`WATER_LIMITS`). In Telangana the water law of 2002 asks for the mandal authority's
  permission before any well is sunk, as one page reports it [one, second-hand: check the current rule]. A temporary
  power connection runs the pump, the mixer and the vibrator.
- The yard: a dry shed for cement (`CEMENT_STORE` [IS 4082:1996]), steel off the ground and sorted by size
  (`STEEL_RULES`), heaps of sand and stone on clean hard ground, a place to cut and bend bars.
- A pit for the sump is an excavation: dug soil stays back from the edge by a third of the final depth, or as the
  design requires, and soil in a trench more than 1.5 m deep is shored or sloped back (`EXCAVATION`
  [IS 3764:1992 cl. 7.1, 5.1.1], `bermWidth`). The code does not apply to parts of a trench under 1.5 m deep (cl. 1.2).

**Vastu.** `<VastuRules lesson="water-and-boundary-first" />`. Explain: water in the north-east first, and build with
that water [one]; compound wall before the house [one] (one English guide builds only the south and west sides
first), higher on the south and west [Telugu], not joined to the house walls [one]; sand, bricks and stone out of the
north-east and the north and stored in the south-west [one]; no pits or mounds left [one]. Say that no source gives a place for the workers' shed or the site toilet.

**Sample.** Sump and borewell in the north-east of the front yard, gate 12 ft wide on the north, septic tank in the
north-west of the front yard. The side open spaces are too narrow for stock; the front yard is the only yard, so the
rule that is always kept is: nothing stacked in the north-east. For sand, bricks and stone the lesson suggests the
north-west part of the front yard, because the same columns keep them out of the north as well (the lesson's own
working, said as such).

**Owner's checks.** Water and power working before the first pour; cement on planks in a closed shed; steel on
supports; the compound wall on the true boundary; the gate where the Vastu plan puts it.

**Sections.** Why water comes first → sump and borewell → the yard → the compound wall and the gate → the
order of these first works.

**Figures.**
1. *Lay out the yard.* `<HousePlan plot site />`; the reader picks cement shed, sand heap or steel stack and taps a
   part of the plot; verdict from the ninth of the plot it falls in (for sand: north-east and north never; south-west
   best; others not named), with the note that on this plot only the front yard has room.
2. *How big a sump?* People and days of storage; litres from `dailyWater`; inside size in feet for a chosen depth
   (1 cu ft = 28.3 litres); the sample's 2,430 litres marked.
3. *Wall heights.* Four sliders for the compound wall on each side; verdict: south and west higher than north and
   east [Telugu]; equal heights are shown as "not lower, but not higher", not as a pass.
4. *Which comes first?* Five cards (borewell or sump, power, compound wall, cement shed, digging the pits); the
   reader puts them in order; verdict with the reason for each.

**Quick checks and traps.** Predict: how many litres do 8 people need in a day? Trap: curing with whatever water
arrives by tanker, untested. Trap: building the compound wall last, after materials have been stolen or the
boundary disputed.

**Connections.** `/vastu/water-and-drainage`, `/vastu/site-layout`, `/house-construction/materials`,
`/house-construction/foundation`.

### 2.6 `foundation` — Digging and the foundation

**Point.** The part nobody sees again. The reader knows what a footing is, how deep, in what order it is dug and
built, and what must be checked before concrete covers the steel.

**Facts.**
- Kinds of foundation: `FOUNDATION_TYPES`, `FOUNDATION_TYPES_NOTE`. One guide, citing the National Building Code and
  IS 1904, calls a soil test mandatory for a building above two storeys and on swelling (black cotton) or filled ground
  (`SOIL_TEST`) [IS-2nd]. For a smaller house the lesson says to ask the structural engineer.
  Black cotton soil swells when wet and shrinks when dry: by one guide the footing never rests on it and it is never
  used for filling back [one]; another guide rejects separate pad footings on it (`BLACK_COTTON`). The structural
  engineer decides.
- Depth: `EXCAVATION`. A foundation is at least 50 cm below the natural ground, except on rock where removing the top
  soil may be enough [IS 1904:1986 cl. 7.2]. For two storeys on firm soil one guide gives 1.2 to 1.8 m [one]; the
  engineer fixes it from the soil. Dug soil is kept back by a third of the final depth, or as the design requires
  [IS 3764:1992 cl. 7.1] (`bermWidth`); soil in a trench more than 1.5 m deep is shored or sloped back
  [IS 3764:1992 cl. 5.1.1]; the code does not apply to parts of a trench under 1.5 m deep [cl. 1.2]. The pit bottom is
  watered and rammed, with no soft spot left; water that collects is pumped out [one].
- Termite treatment of the soil: `ANTI_TERMITE`, `ANTI_TERMITE_NOTE` [IS 6313 part 2:2001]. Masonry foundations:
  trench bottom and sides 5 L/m² (cl. 7.2.1), backfill 7.5 L/m² of the vertical face (cl. 7.2.2). Reinforced concrete
  foundations: treatment need not start at the bottom of the pits; it starts 500 mm below ground level on the soil
  touching the concrete, 7.5 L/m² (cl. 7.3.1). Top of the rammed plinth filling 5 L/m² (cl. 7.4). Wall or column to
  floor junctions 7.5 L/m² of the vertical face (cl. 7.5).
- The footing: `FOOTING_RULES`. A lean concrete bed, then the steel mesh on cover blocks, 50 mm cover, the column's
  bars or starter bars (dowels) tied in place [IS 456 cl. 34.4.1, 34.4.3], then the pour. Concrete buried in soil that
  does not attack it is in moderate exposure: M25 is the least grade for reinforced concrete there
  [IS 456 Tables 3 and 5]. The engineer sees the steel before the pour. Earth goes back in layers of not more than
  250 mm, each watered and rammed [one].

**Vastu.** `<VastuRules lesson="foundation" />`. Explain: dig from the north-east towards the south-west, build
from the south-west towards the north-east [common]. **Disagreement:** the first stone: south-east, the rest
clockwise [old: BS 53.112; the 1884 translation prints north-east]; present-day sources differ again: one English site
gives the south-west corner of the trenches on two pages and the north-east of the marking on a third; one Telugu
column gives the south-west; another calls a north-east pit the common practice and argues for the navel point. The
family priest decides. Pillars set clockwise [old: MP
256.25–26]. Vital points not pressed by pillars or buried things [old: BS 53.57–58]; the deposit at the middle of the
house [old: NP 1.56.571] and today's pot of nine gems. No Vastu source gives a depth.

**Sample.** 12 pits, 4 ft × 4 ft × 5 ft deep [sample]: 960 cu ft (27.2 m³) of soil; pads 5.44 m³; lean bed 1.81 m³
[calc]. At 5 ft (1.52 m) the pits are just over 1.5 m deep, where the safety code asks for soil to be shored or sloped
back; the dug soil stays back 1 ft 8 in. The sample has concrete pad footings, so its pit bottoms are not treated
against termites: treatment starts 500 mm below ground level on the soil touching the concrete
[IS 6313 part 2 cl. 7.3.1]. Every pad lies inside the plot.

**Owner's checks.** Pit size and depth measured against the drawing; soft spots dug out; lean concrete under every
pad; cover blocks, not stones; starter bars on the column lines; the engineer's visit before the pour; filling back
in thin layers.

**Sections.** What holds the house up → how deep and how safe → termites and the lean bed → steel, cover and the
pour → the order: dig, build, fill back.

**Figures.**
1. *A pit, cut open.* Depth slider; the drawing shows the heap of dug soil kept back by a third of the depth, the
   lean bed, the pad, the starter bars and the 50 mm cover; verdicts for the least depth and for 1.5 m.
2. *Which pit first?* `<HousePlan columns footings />` and a stepper with three orders: digging from the north-east
   to the south-west, concreting from the south-west to the north-east [common], and the old text's order from the
   south-east going round clockwise; each step lights one pit and names the source.
3. *Soil out, concrete in.* Sliders for pad side and depth; `pitVolume`, `footingConcrete`, bags from
   `concreteMaterials`, cubes from `cubeSamples`, the sample's values marked.
4. *Filling back.* Layer thickness slider; number of layers for the pit depth; verdict against 250 mm.

**Quick checks and traps.** Predict: a pit 5 ft deep: how far back must the dug soil lie? (1 ft 8 in). Trap: a
footing cast on filled or loose soil. Trap: stones under the mesh. Trap: filling the whole pit in one go.

**Connections.** `/house-construction/marking-out`, `/house-construction/concrete-and-steel`,
`/house-construction/columns-and-plinth`, `/vastu/vastu-purusha-mandala`.

### 2.7 `columns-and-plinth` — Columns, plinth beam and floor level

**Point.** The frame comes out of the ground. The reader can check a column before it is cast and knows what Vastu
asks of where the columns stand and how many there are.

**Facts.**
- Columns: `COLUMN_RULES`, `COLUMN_NOTE` [IS 456 cl. 26.5.3, 26.4.2.1; IS 13920:1993]. At least four bars of 12 mm
  or more; links (ties) at least 6 mm, no further apart than the smaller side of the column, 16 times the thinnest
  main bar, or 300 mm; cover 40 mm.
- Earthquake code: IS 13920:1993 as amended (cl. 1.1.1) must be followed in seismic zones III, IV and V; zone II is not
  on that list (`SEISMIC_NOTE`, `SEISMIC_NOTE_SHORT`). Where it applies: a link is a closed loop with ends bent 135°
  into the core; laps only in the middle half of the height, not more than half the bars at one level, links 150 mm
  apart along a lap; a column at least 200 mm on its smaller side (300 mm for long beam spans or tall columns); links
  no more than half the smaller side apart, and 75 to 100 mm near joints. IS 1893 (part 1):2002 Annex E lists
  Hyderabad, Kurnool and Visakhapatnam in zone II and Vijayawada and Nellore in zone III (`SEISMIC_TOWNS`). Both codes
  have newer editions.
- Casting: the box is plumb; "as a general guide" concrete is not dropped more than 1.5 m, so a tall column is filled
  in lifts [IS 456 cl. 13.2]; vibrated; side forms may come off after 16 to 24 hours (`STRIP_NOTE`)
  [IS 456 cl. 11.3.1]; then cured (`curingDays`).
- Plinth: `PLINTH_RULES`. The plinth beam ties the columns at floor level; the floor stands at least 450 mm above
  the ground, as one guide quotes the National Building Code (another gives 300 mm as the least) [IS-2nd]; a
  damp-proof course; filling in layers of not more than 250 mm, rammed, without black cotton soil [one]; termite
  treatment on top of the filling [IS 6313 part 2 cl. 7.4]; then the sand bed or sub-grade of the floor.

**Vastu.** `<VastuRules lesson="columns-and-plinth" />`. Explain: the second rite, raising the first pillar, at the
south-east, decked with garlands and cloth [old: MP 256.11, BS 53.112–113]; pillars even in number [old: NP 1.56.592];
no pillar on a vital point [old: BS 53.57–58] and none in Brahma's place [common] (one of the guides allows a
structural column there, but not a full wall); no pillar in front of the main door
[old: MP 255.12]; pillar shapes [old: BS 53.28, MP 255.2–3]; a house raised at the north-east [old: BS 53.115] and the
floor sloping from the south-west down to the north-east, as one book wants [one]. **How the vital points are found:** the Brihat Samhita names six lines of
the 81-square grid (`VAMSHA_LINES`); their nine meeting points are the most vital points (`atimarmas()`), and the
exact middle of each square is also a vital point, each one eighth of a square in size. The lesson draws them over
the sample house, taking each line from the middle of one deity's square to the middle of the other's, and says so.

**Sample.** `columnVerdict(COLUMNS)`: 12, even, no part of any column in Brahma's place, none over a vital point.
B2 and B3 are set 6 in off their wall lines, away from the centre, and stand 2 in clear of Brahma's place
(`brahmaClearance`); on the wall line their faces would reach 4 in into it. The lesson shows this as the kind of
small change an owner can ask for while the column drawing is still on paper.
`columnVerdict(CARELESS_COLUMNS)`: 15, odd, column B3 on the exact centre, which is both Brahma's place and a vital
point. The B line stands 3 in west of the wall line so the column clears the main door. Floor 1 ft 6 in above the
ground: three steps of 6 in [sample]. Three is odd, so the old text's rule for steps is kept here too.

**Owner's checks.** Number and size of bars against the column schedule; link spacing with a tape; hooks bent into
the core; cover blocks on all four sides; the box checked with a plumb line; laps not at the floor; floor level
marked on every column with a water level before the plinth beam.

**Sections.** What a column does → its steel and its box → the second rite and the Vastu of pillars → plinth
beam and damp-proof course → filling and floor level.

**Figures.**
1. *Check the columns.* A switch between the sample's 12 columns and the careless 15: `<HousePlan columns brahma
   mandala … />` (use `columnSet` for the careless grid) with the six lines and nine meeting points drawn as
   children; three verdicts from `columnVerdict`; tapping a column names it.
2. *How far apart may the links be?* Column size and main bar size; the limit is the least of the smaller side,
   16 bar diameters and 300 mm (closer where the earthquake code applies); a slider sets the spacing on a drawing of
   the column; verdict.
3. *From pit to floor.* `<HouseSection upTo={…} highlight={…} />` stepper over stages 2 to 4, with a slider for the
   floor height: steps of 6 in, odd or even, and the 450 mm check.
4. *Where may the bars be lapped?* A column from floor to beam; the reader drags the lap up and down; verdict from
   the middle-half rule.

**Quick checks and traps.** Predict: 15 columns on a neat 3 × 5 grid: what is wrong by Vastu? Trap: links with 90°
hooks. Trap: all bars lapped just above the floor.

**Connections.** `/house-construction/foundation`, `/house-construction/slab-and-beams`,
`/vastu/vastu-purusha-mandala`, `/vastu/main-door-and-gate`.

### 2.8 `slab-and-beams` — Beams and the roof slab

**Point.** The one day when most of the concrete of a floor is cast. The reader can walk the deck before the pour
and knows what may not be undone afterwards.

**Facts.**
- The mould: sheets on props; beams and slab are cast together [guides]. `PRE_POUR_CHECKS` (each with its reason).
- Steel: `SLAB_RULES` [IS 456 cl. 26.3.3, 26.5.1.5, 12.3.1; IS 13920 cl. 6.3.5]. Main bars no further apart than three
  times the slab's effective depth or 300 mm, whichever is less; where the earthquake code applies, stirrups closer
  near the columns; unless the engineer says otherwise, bars within 10 mm of their place where the effective depth is
  200 mm or less. Laps: not more than half the bars at one place is a recommendation [IS 456 cl. 26.2.5].
  Bottom bars sit on cover blocks, top bars on chairs. Conduits, fan boxes and pipe sleeves go in before the pour.
  The toilet slab is cast lower (sunk) to take the pipes [guides].
- The pour: without a stop up to a construction joint that the designer has shown [IS 456 cl. 13.4], vibrated,
  levelled; cubes cast (`cubeSamples`); curing by ponding from the next day
  (`CURING`, `curingDays`).
- Supports: `STRIP_TIMES`, `STRIP_NOTE` [IS 456 cl. 11.3.1].

**Vastu.** `<VastuRules lesson="slab-and-beams" />`. Explain: the old measure of beams [old: BS 53.30, MP 255.5] as
history; the verse on sleeping along a vaṃśa and its two readings [old: BS 53.124]; today's rule: no bed or seat
under a beam [two], a Telugu column adding the stove; no column at the centre [common], a Telugu page adding no beam
over the exact centre. **Disagreement:** one Telugu column wants the
roof highest at the south-west and lowest at the north-east; one book says the slab is cast level. Both are
kept: the concrete is cast level and the fall is made in the layer laid on top (see the terrace lesson). No source
gives a day or a direction for pouring.

**Sample.** `BEAMS`: beams run over walls, except two stretches where no wall stands under them: beam B between B2
and B3, over the open side of the lobby, and the beam on line 2′ across the hall between living and dining. Both run
across Brahma's place, and neither passes over the exact centre of the house (`beamsOver(HOUSE.w / 2, HOUSE.d / 2)` is
empty): beam B's east face is 10½ in west of the centre, the 2′ beam's south face 1 ft 9 in north of it [calc]. The
Telugu page's rule names the exact centre, so the sample keeps it; say plainly that the two beams do cross the middle ninth.
A house 23 ft wide needs a middle line of support. A family that wants the whole middle ninth free of beams says so
before the structural drawing is made, because it changes the frame [our note, not a source's rule]. Beams 2 and 3 sit over 4½ in walls and are wider than the wall: each is cast flush with the
bedroom face so that no edge hangs over the head of a bed (`FURNITURE` holds the beds, sofa, table and stove; the
test confirms none is under a beam). Slab alone 10.1 m³ (`slabConcrete`): 2 samples, 6 cubes. Longest beam span
about 16 ft (4.9 m), and the slab panels span less than 4.5 m the short way: with ordinary Portland cement the slab
props stay at least 7 days and the beam props 14 (with PPC, ask the engineer: `STRIP_NOTE`).

**Owner's checks.** The eight checks of `PRE_POUR_CHECKS`; the structural engineer's check of the steel; curing water standing on the
slab every day; props left under the slab until the standard allows.

**Sections.** The mould and its props → steel in beams and slab → the walk before the pour → the pour and the
curing → beams and Vastu → when the supports go.

**Figures.**
1. *Is anything under a beam?* `<HousePlan beams />` with a bed the reader slides across a bedroom; verdict; the
   sample's own furniture shown clear.
2. *The walk before the pour.* The eight checks as tick boxes; each shows its reason when ticked; "ready to pour"
   only when all are ticked.
3. *After the pour.* A day slider with cement type: curing days left and each row of `STRIP_TIMES` for the sample's
   spans.
4. *How much concrete?* Slab thickness slider (4 to 6 in); `slabConcrete`, bags or m³ of ready-mix, cubes.

**Quick checks and traps.** Predict: the slab looks hard after 3 days; may the props under it go? Trap: cutting a
slab later for a pipe. Trap: workers walking the top bars flat before the pour.

**Connections.** `/house-construction/concrete-and-steel`, `/house-construction/columns-and-plinth`,
`/house-construction/upper-floors-and-terrace`, `/vastu/interiors`.

### 2.9 `staircase-building` — Building the staircase

**Point.** A staircase is a sloping slab with steps on it. The reader can check its count, its turn and its steel.

**Facts.**
- Parts: the sloping slab (waist slab), flight, landing, riser (height of a step), tread (depth of a step).
- Counting: `stairSteps(floorHeightFt)` from `@/lib/build/rules` (re-exported): 10 ft 6 in at 6 in a step gives 21.
  `STAIRS.code` [IS-2nd, National Building Code as guides quote it]: riser at most 190 mm, tread at least 250 mm,
  width at least 1.0 m, at most 12 risers in a flight, headroom 2.2 m.
- Building: `STAIR_BUILD`. Main bars run along the slope; where the flight meets the landing the bars are crossed
  and anchored so they cannot straighten and burst out [one]; the riser is the floor height divided by the number of
  steps, so all risers are equal [calc]; two builders' pages, not independent of each other, pour the stair with the
  floor slab, keep its formwork 21 days and cure it through that time [one]. The stripping table of IS 456 cl. 11.3.1
  does not name staircases: ask the engineer when the props may go.
- Floor finishes change the first and last step: measure every riser again after the tiles are laid.

**Vastu.** `<VastuRules lesson="staircase-building" />` and `STAIRS` (rule, conflict, old, climb, under). Odd steps
and a clockwise climb [old: MM 21.94–95]. An inside staircase's side of the house [common; no old text gives it]. An
outside staircase at a corner of the front by facing: the north-west corner for a north-facing house [common: three
guides; one guide says south-east or north-west for every house]. The climb rising towards the south or the west
[common; the old text gives only the turn]. Under the stair: ordinary storage only [common]. The Telugu note on
balancing a wide stair's void. The sample: the outside staircase stands at the north-west of the front, where the
three guides put it; its first flight climbs towards the west and the turn is clockwise; the second flight has to
come back towards the east, as in every staircase with two flights.

**Sample.** `STAIR`, `STAIR_PARTS`: 21 steps of 6 in, flights of 11 and 10, treads 10 in, 3 ft 4½ in wide, outside,
in the front yard on the west. First flight: 11 risers and 10 treads, a going of 8 ft 4 in and a rise of 5 ft 6 in.
Each step rises 6 in over 10 in, a slope of about 31°; the sloping slab under the 10 treads is about 9 ft 9 in long
[calc]. The climb goes west, turns at the landing and comes back east: clockwise. The same two flights repeat from
the first floor to the terrace, and a stair-head room covers the top (`STAIR_RUNS`, `STAIR_HEAD`).

**Owner's checks.** Count the steps on the drawing before the mould is made; every riser the same; the turn
clockwise; bars crossed at the bend; props kept until the engineer says they may go.

**Sections.** Parts of a stair → the count and the code → how it is built → the turn and the Vastu → the
sample's stair.

**Figures.**
1. *Step counter.* Floor height slider; `stairSteps`: steps, height of each, odd or not, flights of 12 or fewer.
2. *A flight from the side.* Risers and tread sliders; the drawing shows the sloping slab under the steps, its
   length and angle, and checks riser and tread against `STAIRS.code`.
3. *Which way does it turn?* The sample's stair from above (`STAIR_PARTS` on `<HousePlan plot />` or its own
   drawing); a switch mirrors it; verdict clockwise or not.
4. *One odd step.* A slider adds tile thickness at the top floor only; the last riser changes; verdict "unequal:
   people trip here".

**Quick checks and traps.** Predict: floor to floor 10 ft, steps of exactly 6 in: how many, and is the count allowed?
(20: even. `stairSteps(10)` answers with 21 steps of about 5¾ in; or the floor height changes to 10 ft 6 in.) Trap:
counting the landing as a step. Trap: forgetting the tiles.

**Connections.** `/vastu/staircases-and-floors`, `/house-construction/slab-and-beams`,
`/house-construction/upper-floors-and-terrace`, `/house-construction/finishes`.

### 2.10 `upper-floors-and-terrace` — Upper floors, terrace and water tank

**Point.** The cycle repeats one floor up, then the house is closed at the top: parapet, waterproofing, tank.

**Facts.**
- First floor: columns continue on the same lines, their bars lapped, where the earthquake code applies, in the middle
  half of the height (`LAP_RULES`); the same cycle of mould, steel, pour and curing; props stay under the slab below while work goes on
  above (`STRIP_NOTE`).
- Terrace: `TERRACE`. Parapet about 1.0 to 1.2 m by one guide quoting the National Building Code; another says
  parapets are generally 600 to 900 mm [IS-2nd]; the surface falls to the rainwater pipes at about 1 in 100 to
  1 in 60 [one] (`fallMm`); the roof slab is usually cast level and the fall made in the layer on top [guides]; after
  waterproofing, a ponding test with the outlets plugged and water 2 to 4 inches deep for one to two days [guides]; one guide gives one
  outlet for every 40–50 m² of roof and never fewer than two [one].
- Tank: water weighs 1 kg a litre (`tankWeightKg`) [calc], so the engineer must know the tank's size and place
  before the roof is designed. Every 10.2 m of height gives 1 bar (`headBar`) [calc]: a tank just above the roof
  gives little pressure to the floor below it.

**Vastu.** `<VastuRules lesson="upper-floors-and-terrace" />`. Explain: a house above a house follows the same rules
[old: NP 1.56.593]; each storey a twelfth lower than the one below [old: BS 53.22], as history; a part upper floor
goes over the south-west [common]; tank over the south-west or the west, the south second, never the north-east, on
a raised platform [common]; a Telugu page sets the platform about 1.5 ft above the slab; the north-west is disputed (one guide allows a small tank, another counts
it a defect); parapet higher on the south and west [one]; terrace falling towards the north-east [two]. The
stair-head room stands where the staircase stands: no source gives it a rule of its own.

**Sample.** Roof at 22 ft 6 in; parapet 3 ft 6 in (1.07 m, within one guide's 1.0 to 1.2 m); tank 1,500 litres over the south-west: 1.5 tonnes of water when
full [calc]; tank base 1 ft 6 in above the roof. The staircase reaches the terrace under a stair-head room
(`STAIR_HEAD`, north-west of the front). From the south-west corner to the north-east corner the roof is
43 ft 9 in across; at 1 in 100 that is a fall of 133 mm (5¼ in) [calc]. A first-floor shower head about 6 ft 6 in
above its floor is about 5 ft 6 in below the tank base: about 0.16 bar [calc].

**Owner's checks.** Upper columns standing exactly over the lower ones; laps away from the floor; props kept under
the first slab; the tank's weight told to the engineer; water standing on the terrace for the test and a dry ceiling
below.

**Sections.** The cycle again → the roof slab and the stair-head room → parapet → waterproofing and the fall →
the tank: place, weight and pressure.

**Figures.**
1. *The house grows, upper half.* `<HouseSection upTo={i} ghost />` stepper over stages 6 to 10.
2. *Which way does the rain run?* `<HousePlan rooms={false} />` as the roof; the reader taps the corner for the
   rain pipe and chooses a slope; fall in mm across the roof (`fallMm`); verdict by corner: two books name the
   north-east; any other corner is "not what those books ask", never "avoid" or "bad".
3. *Where on the roof?* Tap one of nine parts of the roof for the tank: verdict (south-west and west first; south
   second; north-east never; north-west disputed; the rest not named), then for the stair-head room: it follows the
   staircase; in the sample it is over the outside staircase at the north-west of the front (`STAIR_HEAD`).
4. *Weight and pressure.* Litres slider and platform height slider; weight in kg and tonnes; pressure at a
   first-floor tap.

**Quick checks and traps.** Predict: how much does the water in a full 1,500-litre tank weigh? Trap: choosing a
bigger tank after the slab is cast. Trap: a terrace laid flat "so that it looks neat".

**Connections.** `/house-construction/slab-and-beams`, `/house-construction/plumbing-and-drainage`,
`/vastu/staircases-and-floors`, `/vastu/water-and-drainage`.

### 2.11 `walls-and-doors` — Walls, door frames and windows

**Point.** The house gets its rooms. The reader can judge brickwork and knows the Vastu of the main door at the
moment its frame goes in.

**Facts.**
- Brickwork: `BRICKWORK` [IS 2212:1991] and `WALL_PRACTICE` [guides]. Full beds of mortar; no part of a wall more
  than one metre above the rest; ends stepped back, not toothed; where a half-brick (4½ in) partition is reinforced,
  steel generally goes in every third or fourth course [cl. 11.8], and the 1 : 4 mortar is for reinforced brickwork
  [cl. 11.8.5]; in hot, dry weather kept wet at least seven days, not for brickwork in mud mortar [cl. 11.10]; sleeves
  left for pipes. **Disagreements to show:** soaking (guides say 8 to 24 hours;
  the standard gives one way to find the time: soak a few bricks and break them); frog up (guides) or frog
  down for a deep frog (the standard).
- Levels: sill about 3 ft, lintel 7 ft above the floor [sample]; a lintel rests about 150 mm on the wall each
  side [one].
- Frames: preferably fixed as the wall rises [IS 2212 cl. 11.7.4]; wooden frames are held by hold-fasts set in the
  brickwork or in slots filled afterwards with cement mortar or concrete [cl. 11.7.1]; iron hold-fasts coated with
  bitumen, wood that touches the wall treated [IS 2212 cl. 11.7].
- Counting bricks: `brickCount(area, layers)` [calc]: about 4.8 bricks a square foot for a 4½ in wall and 9.7 for a
  9 in wall, with 230 × 70 mm brick faces and 10 mm joints. Measure your own bricks.

**Vastu.** `<VastuRules lesson="walls-and-doors" />`. Explain: the third rite, raising the door, with the same care
as the pillar [old: BS 53.113, MP 256.10]; no door finer or larger than the main door [old: MP 255.18]; the main door
decorated and honoured daily [old: MP 255.19]; faults of a door [old: MP 255.15–16]. **Disagreement:** a door above a
door is a fault [old: MP 255.16]; a Telugu column advises the opposite. The sample has it (both homes enter above
one another) and the plan maker flags it. The old measures as history: door post [old: BS 53.26] (`oldDoorPostIn(7)`
gives 3½ in for a 7 ft door), wall thickness [old: BS 53.23] (`oldWallThicknessIn(23)` gives 17¼ in for the sample's
23 ft breadth; today the frame carries the load and the wall is 9 in). Threshold and the nine gems under it
[two for the threshold; one for the gems]. Even counts of doors and windows [common, Telugu; in no old text read].
Walls from the south-west corner first [one].

**Sample.** `DOOR_COUNT`, `WINDOW_COUNT`: 6 doors with shutters and 6 windows in each home: both even, neither ends
in zero. `OUTER_WALL_FT` 120 ft 6 in, `INNER_WALL_FT` 96 ft 9 in; wall height under the beams 9 ft 3 in.

**Owner's checks.** A plumb line on every wall; no part of a wall more than a metre above the rest of the work
(the standard gives no limit "per day"); walls wet for seven days in hot, dry weather;
frames square and plumb, hold-fasts in; the main door frame the largest in the house; lintels long enough.

**Sections.** Bricks into a wall → sills, lintels and openings → the door frame and the third rite → the main
door in the old texts → counting doors, windows and bricks.

**Figures.**
1. *A wall goes up.* A wall in elevation in two stretches; the reader raises one stretch; verdict when it stands
   more than one metre above the other [IS 2212 cl. 11.1.4]; sill and lintel bands appear at their heights.
2. *How many bricks?* Length, height, thickness (4½ or 9 in) and openings; `brickCount` with wastage; the sample's
   outer and inner walls as presets.
3. *The door in the old text.* Door height slider; post thickness from `oldDoorPostIn`, head and threshold one and
   a half times that; a note that these are the old text's measures, shown as history.
4. *Count them.* The sample home's doors and windows; the reader adds or removes one; even or odd, ends in zero or
   not, each verdict with its source chip (common and Telugu; no old text).

**Quick checks and traps.** Predict: 100 sq ft of 9 in wall: about how many bricks? Trap: raising a wall 6 ft in a
day to "finish the room". Trap: fixing door frames later by breaking the wall.

**Connections.** `/vastu/main-door-and-gate`, `/house-construction/materials`, `/house-construction/finishes`,
`/house-construction/plumbing-and-drainage`.

### 2.12 `plumbing-and-drainage` — Plumbing and drainage

**Point.** Water in, water out. Everything is fixed and tested while the walls are still bare.

**Facts.**
- Rules come in groups: `plumbingRules("inside" | "drain" | "rain" | "supply" | "supply-test" | "drain-test" |
  "toilet")`. Each row carries its own mark and clause.
- Supply: sump, pump, overhead tank, pipes down to the taps. `WATER_DEMAND`, `dailyWater`, `headBar`;
  `SUPPLY_PIPES` [one]. The roof tank holds at least half a day's need where water comes at irregular hours
  [IS 2065:1983 cl. 11.11]. Pipes are never cut into columns, beams or slabs; they run straight up or straight across;
  they are pumped above working pressure for an hour or more before plaster [one]. The service pipe is watertight with
  every tap shut [IS 2065 cl. 14.3]; a water pipe keeps away from sewers and drains [IS 2065 cl. 7.6].
- Soil (from toilets) and waste (from basins, baths, sinks) may come down in two pipes, or in one shared pipe, with every
  trap vented or as a single 100 mm stack for up to 5 storeys [IS 5329:1983 cl. 2.20, 6.1.1].
- Trap seals: toilets and floor traps 50 mm; other fixtures 40 mm, or 75 mm on a single stack where the branch is under
  75 mm; none needed for a fixture that drains through a floor trap [IS 5329 Table 2].
- Vent pipe: ends 1.5 m above the flat roof or its parapet, or above a window within 3 m, with a cowl [IS 5329 cl.
  6.8.4]. Indoor branches fall 1 in 50 to 1 in 10 [IS 5329 cl. 6.2.2].
- Sizes: `DRAIN_PIPES` has the standard's size beside one guide's.
- Slope (`DRAIN_SLOPE`, `DRAIN_SPEED`): 100 mm at 1 in 57, 150 mm at 1 in 100, for 0.75 m/s with the pipe half full;
  flatter only where that is not possible, and never below 0.61 m/s; slopes above 2.4 m/s (1 in 5.6; 1 in 9.7) are
  undesirable. A bigger pipe is not a reason for a flatter slope [IS 1742:1983 cl. 4.6.1.2 to 4.6.1.4]. The flattest slope
  (`flattestOneIn`: about 1 in 86; 1 in 151) is our arithmetic [calc]. `DRAIN_SLOPE_NOTE`: one guide's other figures.
- Chambers at every turn and at every change of slope or size; joints at not more than 60°; inside sizes; drains under a
  building only when unavoidable, in cast iron with a chamber just outside at each end [IS 1742 cl. 4.3.4, 4.9].
- Tests: nothing is covered before it is inspected; the trench is filled after the test; water at 1.5 m for ten minutes
  (written for stoneware and concrete pipes); smoke at 25 mm of water for 15 minutes [IS 1742 cl. 5.14.1, 8.1.4.2,
  8.2.2, 8.2.3.1].
- Rainwater pipes: `RAIN_PIPES`, `rainPipesFor` [IS 1742 Table 5]; never joined to a soil, waste or vent pipe
  [cl. 4.10.3.6]. Which rainfall to design for is local: the lesson does not choose one.
- The toilet slab is sunk and waterproofed; each toilet floor is flooded for a day or two (one guide asks for 48 to 72
  hours) before any tile is laid [guides].
- `SEPTIC_USE`: a septic tank is normally made for toilet water only, and its outflow never runs untreated into an open
  drain [IS 2470 (part 1):1985 cl. 3.1.2, 3.1.3].
- Septic tank: sized from the number of users (the Vastu track's water lesson has the sizes). Where the street has
  a sewer the house connects to it.
- Septic tank and soak pit place (`SEPTIC_LOCATION`, `SOAK_PIT_DISTANCE`): IS 2470 (part 1):1985 cl. 3.3.1 gives no
  distance in metres for the tank itself. IS 2470 (part 2):1985 cl. 5.3: a soak pit or dispersion trench not closer
  than 18 m to a source of drinking water such as a well, and not closer than 6 m to the nearest building people live
  in. One site's 3 m from buildings, 5 m from the boundary and 15 m from water for the tank, with no clause, is [one].
- Rainwater [second-hand, check the current rule]: Telangana's water law asks for rainwater harvesting structures
  on premises of 200 sq m or more (the city water board says over 300 sq yd). One guide gives a recharge pit
  1 to 1.5 m square and 1.5 to 3 m deep, filled with stones, gravel and sand, with a silt trap before it [one].

**Vastu.** `<VastuRules lesson="plumbing-and-drainage" />`. Water praised in the north-east, north and east [old:
BS 53.119]; waste water leaving towards the north or east [common], with one Telugu page allowing other outlets for
west- and south-facing houses; the sump never in the south-west, north-west or south-east [one]; recharge pits
near the borewell [one]; septic tank in the north-west, never the north-east, south-west or centre [common] (one book
differs: the middle of the north side on one page, of the east side on another).

**Sample.** Toilets on the west side, one above the other on the two floors: one soil pipe on the west wall. The
drain runs north along the west open space to the septic tank in the front yard: about 36 ft; at 1 in 57 that is a
fall of about 193 mm (7½ in) [calc]. On its way it passes under the landing of the outside staircase, so an inspection
chamber stands before it, where it can be reached [sample]. The septic tank is 15 ft from the sump, the most this plot
allows; one site asks 15 m from any source of water [one], which a 30 ft plot cannot give. The standard's 18 m from
drinking water and 6 m from a building are for the soak pit or trench, not the tank [IS 2470 part 2 cl. 5.3]. That is
why the street
sewer, where there is one, is the better answer. 8 users, 1,080 litres a day; sump
2,430 litres; tank 1,500 litres.

**Owner's checks.** Photographs of every pipe before plaster; the pressure gauge holding steady; the drain tested in its
open trench; water standing in the toilet floors and a dry ceiling below; a bucket of water poured in each drain; the
vent 1.5 m above the terrace wall.

**Sections.** The road of clean water → pipes in the walls and the test → the road of used water → slope, traps
and vents → septic tank, sewer and rainwater.

**Figures.**
1. *Enough fall?* Pipe size, length and slope; fall in mm and inches (`fallMm`), water speed; verdict against the slopes and
   speeds of IS 1742; the sample's 36 ft run as a preset.
2. *Trace the pipes.* `<HousePlan plot site />` with the supply, waste, soil and rain lines as children; tapping a
   kind lights its path and explains it.
3. *A day of water.* People and litres a head; tank and sump sizes; how long each lasts.
4. *Pressure at the tap.* Height of the tank above the tap; pressure in bar (`headBar`); the first-floor shower of
   the sample marked, its head taken at `SHOWER_HEAD_FT` (6 ft 6 in above the floor: an assumption, labelled so).

**Quick checks and traps.** Predict: a 36 ft drain at 1 in 57: about how much fall? Trap: a bigger pipe in place of
the slope. Trap: tiling the toilet before the flood test. Trap: cutting a beam for a pipe.

**Connections.** `/vastu/water-and-drainage`, `/house-construction/upper-floors-and-terrace`,
`/house-construction/electrical-work`, `/house-construction/finishes`.

### 2.13 `electrical-work` — Electrical work

**Point.** Wires are hidden for the life of the house. The reader knows the order of the work, what each device in
the board protects, and where points should be.

**Facts.**
- Rules come in groups: `electricalRules("order" | "conduit" | "circuits" | "board" | "guards" | "bath" | "earth" |
  "points" | "test")`. IS 732 was read in its 1989 edition; a 2019 edition is in force and could not be read, and the
  lesson says so.
- Order: conduits and boxes in the slab before the pour; those in the walls before plaster; wires after plaster [one];
  all conduits of a circuit before any wire [IS 732:1989 cl. 8.1.5.2]; fan hooks cast into the slab [C-8.1 (c)];
  switches and fittings after plaster. No source that was read says whether they come before or after the paint
  (`FINISH_ORDER`, `FINISH_ORDER_NOTE`) [guides].
- Conduits: chases made while the walls go up, fixings every 60 cm, wide bends, not more than four quarter turns between
  boxes, boxes at every joint, inspection boxes at least 75 mm square [IS 732 B-5, cl. 8.7.10].
- Circuits: each on its own way in the board; no fixed number of points and no table of wire sizes [IS 732 cl. 3.1.5,
  6.1.5]. `WIRE_SIZES`, `WIRE_NOTE` and the list of circuits are one guide's [one].
- Colours: `WIRE_COLOURS`, `WIRE_COLOURS_NOTE`. Older set: red (yellow, blue), black neutral, green and yellow [IS
  11353:1985]. Newer set: brown (black, grey), blue neutral [guides, which name IS 732:2019 or IS 11353:2023; not read].
  Blue and black swap meaning between the sets.
- Protection: main switch; switches and fuses in the phase wire only [IS 732 cl. 5.6.4.2, 6.1.7.1]. An MCB acts on too
  much current, an RCCB on a leak [one]. 30 mA or less in a home: regulation 44 of the 2023 safety regulations [quoted
  second-hand]; IS 732:1989 cl. 5.1.3.1 (c) asks for it on socket circuits where the earthing is not effective or the
  house has its own earth electrode. Never the only guard.
- Bathroom: no socket in a room with a fixed bath or shower, no switch within reach, extra bonding [IS 732:1989
  cl. 5.1.6.1]. The geyser is therefore wired in, with its switch outside the door: our reading of cl. 5.1.6.1 and
  5.6.4.4.
- Earth: a separate earth wire, three-pin sockets [IS 732 E-1.1.4, C-2.5]; a plate electrode at least 60 cm square, at
  least 6.3 mm thick in galvanised iron or steel and 3.15 mm in copper [IS 3043:1987 cl. 9.2.1]; pipes bonded, never
  used as the earth.
- Heights: `POINT_HEIGHTS` [one]; `POINT_LIMITS`: a socket more than 200 mm above the floor, a fan at least 2.4 m, a lamp
  at least 2.5 m [IS 732 appendix C]. The standard gives no height for switches and no place for the board.
- Tests before the power is on, insulation at least 1 megohm, a completion certificate from the contractor [IS 732
  cl. 12, E-2.1.5].
- Walk the rooms with the furniture plan before plaster [ours].

**Vastu.** `<VastuRules lesson="electrical-work" />`. No old text speaks of electricity. Meter in the south-east, or
else the north-west [one]; the geyser in the south-east of the bathroom [one]; main board, inverter and switches:
no source that was opened gives a rule [none]. The supply company decides where the meter may be.

**Sample.** A 2 BHK home: lights and fans, sockets, the kitchen, two geysers, bedroom air conditioners. The pump for
the sump is a circuit of its own. The supply company wants the meter where it can be read from the road, which here is
the north side. The north-west end of the front is on the road side and is one of the two Vastu places. But in the
sample the outside staircase stands in front of the west 9 ft 3 in of the front wall, so the meter cannot simply go
on that wall: the exact spot, where the meter reader can see and reach it, is fixed with the supply company and the
electrician [sample; our note, not a source's rule].

**Owner's checks.** Conduits in the slab before the pour; a drawing or photographs of every conduit; one circuit
for each heavy appliance; the RCCB's test button pressed; earth wire at every socket; the test results and the
completion certificate.

**Sections.** The order of the work → circuits and wire sizes → what protects whom → the bathroom → earthing →
where the points go.

**Figures.**
1. *Wire and breaker.* Pick a circuit or an appliance; the figure shows the wire size and the breaker from
   `WIRE_SIZES`, with the note that the electrician sizes each run.
2. *How high?* A wall in elevation with a switch, a socket and an air-conditioner point that the reader drags;
   verdict against `POINT_HEIGHTS`.
3. *Which one trips?* Three events (too many appliances on one circuit, a wire touching another, current leaking
   through a wet hand): the reader picks MCB or RCCB; verdict.
4. *The board of one home.* Tick the appliances of the sample home; the figure counts circuits and breaker ways and
   adds spares.

**Quick checks and traps.** Predict: which device protects a person from a shock? Trap: trusting the colour of a wire.
Trap: a socket near the bathroom mirror. Trap: chasing a column for a conduit.

**Connections.** `/house-construction/slab-and-beams`, `/house-construction/plumbing-and-drainage`,
`/house-construction/finishes`, `/vastu/interiors`.

### 2.14 `finishes` — Plaster, floors, woodwork and paint

**Point.** The last third of the time and much of the money. The order of the trades matters more than anything.

**Facts.**
- Order: `FINISH_ORDER` (each job with what it waits for and its reason), `FINISH_ORDER_NOTE`.
- Plaster: `PLASTER` [IS 1661:1972; guides]. Two coats about 20 mm and not normally more; 15 mm on a concrete ceiling;
  after the last coat kept wet at least seven days; mesh over every joint between brick and concrete before plaster;
  ceiling before walls; one guide counts thick coats among the causes of cracks [one]. One maker's checklist: at most
  15 mm in one coat [one]. `plasterMaterials(area, thickness, sand)` [calc, an estimate].
- Floors and tiles: `FINISH_RULES`; `tileCount(areaSqFt, tileMmA, tileMmB)` with the tile's sides in mm, for example
  600 × 600 [calc]. Wet floors fall to the floor trap, about 1 in 100 to 1 in 80 by one guide (`WET_FLOOR_FALL`)
  [one]; wall tiles are laid before floor tiles [one].
- Paint: new plaster dries before putty and paint: one paint maker says 28 days, another guide three to six months at
  the least [one]; putty in thin coats, not more than 1.5 mm in all; primer; two coats.
- Woodwork: shutters fitted after the plaster [one]; teak is the preferred timber for doors [common];
  the old-text timber rules are in the materials lesson.

**Vastu.** `<VastuRules lesson="finishes" />`. Floors falling from the south-west to the north-east [one]; ceilings
white [one]; built-in cupboards in the south and west walls [one]; paint and electrical fittings finished before
the house-warming [one]. **Two rules that can pull apart [our note, not a source's rule]:** one guide asks that
floors fall from the south-west to the north-east; the builders' rule is that a wet floor falls to its floor trap,
wherever the trap is. No source that was opened reconciles the two. A wet floor has to drain, so its fall goes to
the trap; where the plan lets the trap sit on the north or east side of the wet floor, both are kept.

**Sample.** Room sizes for the calculators: `clearSize(room)` over `ROOMS` (Bedroom 2 is 9 ft 7 in × 11 ft 4 in,
108 sq ft; the living room 160 sq ft; the kitchen 7 ft 1 in × 9 ft 4 in, 66 sq ft). Walls of one floor: outer
120 ft 6 in, inner 96 ft 9 in, 9 ft 3 in high under the beams.

**Owner's checks.** The flood test done before tiles; plaster wet for a week; a straight edge on the plaster; a
bucket of water on every wet floor; paint only on dry walls; every door closing without rubbing.

**Sections.** The order of the trades → plaster → floors and tiles → doors and windows → paint.

**Figures.**
1. *Put the trades in order.* The seven jobs of `FINISH_ORDER` shuffled; the reader places them; verdict from each
   job's `after` links, with the reason for each.
2. *Plaster for a wall.* Area, thickness and mix; verdict on thickness (20 mm for two coats, 15 mm on a ceiling);
   `plasterMaterials`.
3. *Tiles for a room.* Pick a room of the sample or type a size; tile size; `tileCount` with wastage.
4. *When may we paint?* The day plastering ended; the figure counts seven wet days and one paint maker's 28 days and
   gives the earliest day for putty (another guide asks for much longer).

**Quick checks and traps.** Predict: plaster finished today: what is the earliest day for paint? Trap: thick
plaster to hide a crooked wall. Trap: tiles before the flood test. Trap: shutters hung before plastering.

**Connections.** `/house-construction/walls-and-doors`, `/house-construction/plumbing-and-drainage`,
`/house-construction/griha-pravesha`, `/vastu/interiors`.

### 2.15 `griha-pravesha` — Final checks and griha pravesha

**Point.** The house is handed over and entered. The reader knows when a house is ready, by the old text and by
today's practice, and what the rite of entry contains.

**Facts.**
- Readiness: `READY_CHECKS` (each marked old text, present-day sources, or these lessons' own check). A walk through every room with a list of defects, closed
  before the final payment. Papers in one file. Ask the local body whether the house needs an occupancy
  certificate before it is lived in [second-hand: Telangana's portal exempts individual houses on plots up to
  200 sq m and up to 7 m high; rules differ by state and change].

**Vastu.** `<VastuRules lesson="griha-pravesha" />`. Explain: the fourth and fifth rites, entering and calming the
site (`RITES`). The house must have door leaves and a roof, and the offering and feeding must be done [old: NP
1.56.619]. The Vastu worship: 81 squares drawn on rice at the middle of the house, the 45 deities (32 on the outside,
13 inside; verse 602) worshipped, and the prayer to the Vastu Purusha, in translation: "Salutation to you, Vastu Purusha, lord
who lies on the bed of the earth; make my house always rich in wealth, grain and the rest" [old: NP 1.56.600–617; the
prayer is verse 615, our translation].
Entering without it brings illness and trouble [old: NP 1.56.618]. The entry itself: Brahmins in front with a full
pot dressed with curds, unbroken rice, mango leaves, flowers and fruit, the owner in white with incense [old: MP
257.22–23]; the house strewn with flowers, with festoons, pots of water and chanting [old: BS 53.125]. Three kinds of
entry [common]. Telugu practice: the couple go round from the north-east with a cow and calf and a full pot, right
foot first, and stay three nights [one]. Milk boiled over [one]. **Disagreements:** the months (two lists in the
rule's note; two guides say to avoid Chaturmasa, so the sources disagree on Shravana and Kartika); how finished the house must be (the old text asks doors and roof; guides add
paint, water and a working kitchen). The day is named by a priest.

**Sample.** All five rites placed on the stages of this house: cord at marking out, pillar at the first column,
door at the main door frame, entry and calming at the house-warming.

**Owner's checks.** Every item of `READY_CHECKS`; the list of defects signed off; keys, guarantees and drawings
received.

**Sections.** Is the house ready? → the walk and the papers → what the old texts ask at entry → the rite today
→ after the first night.

**Figures.**
1. *Ready to enter?* The items of `READY_CHECKS` as tick boxes with a chip from `READY_KIND_LABEL`; verdict only when
   the two old-text items are ticked, and a fuller one when all are.
2. *The walk.* `<HousePlan />`; tapping a room lists what to test there (taps and drains in wet rooms, switches and
   sockets, doors and windows, the floor's fall).
3. *Five rites, five moments.* The `RITES` on the stages of the build; tap each to read what it was and where in
   the track it was done.
4. *Which entry is it?* Three short cases (a new house; a return after two years abroad; a house rebuilt after a
   fire): the reader picks apurva, sapurva or dvandva.

**Quick checks and traps.** Predict: by the old text, which two things must a house have before it is entered?
Trap: entering a house without doors "because the date is good". Trap: paying the last bill before the defects
are closed.

**Connections.** `/vastu/construction-sequence`, `/vastu/vastu-purusha-mandala`, `/house-construction/finishes`,
`/house-construction/build-overview`.

## 3. Sources

- **Old texts, read in the Sanskrit.** Brihat Samhita of Varahamihira, chapter 53 (chapter 52 in the GRETIL e-text;
  verse numbers follow the 1884 English translation, which run two ahead of the e-text after about verse 60);
  Matsya Purana chapters 255, 256 and 257; Narada Purana 1.56.553–619; Mayamata 21.94–95. Translations here are
  our own.
- **Indian Standards, read in their own text** (editions published online): IS 456:2000 with amendments;
  IS 1786:2008; IS 383:1970; IS 12894:2002; IS 1077:1992; IS 1489 (part 1):1991; IS 1661:1972; IS 2212:1991;
  IS 4082:1996; IS 3043:1987; IS 13920:1993 with its amendment; IS 1904:1986; IS 3764:1992; IS 1172:1993;
  IS 6313 (part 2):2001; IS 2470 (parts 1 and 2):1985; IS 1893 (part 1):2002 (Annex E, the list of towns, only);
  IS 1742:1983; IS 5329:1983; IS 2065:1983; IS 732:1989; IS 11353:1985.
- **Builders' guides** (cement makers' home-building guides, civil engineering practice sites, a paint maker's sheet):
  used for practice, thumb rules and the order of work, and marked [guides] or [one].
- **Vastu guides in English and Telugu newspaper columns** (Oneindia Telugu, Namasthe Telangana, Eenadu and others):
  used for present-day practice, and marked [common], [two], [Telugu] or [one].
- **Not done.** No practising pandit and no structural engineer has reviewed these lessons. The Mayamata's chapters
  on the foundation deposit and on entering the house were not read. Not read: IS 4926, IS 269, IS 455, the National
  Building Code, the electricity safety regulations of 2023, and the current editions of IS 732, IS 11353, IS 13920,
  IS 6313 and IS 1893.
