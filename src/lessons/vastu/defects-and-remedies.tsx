import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DefectPicker, DoorMove, RemedySort, SeverityBoard } from "./widgets/defects-and-remedies";

/** The drawing below is shared with the Telugu lesson, which passes its own words. */
type Words = { t?: (text: string) => string };
const same = (text: string) => text;

export function TwoFixes({ t = same }: Words) {
  return (
    <svg viewBox="0 0 260 130" className="h-auto w-full max-w-sm" role="img" aria-label={t("North is up. Left: a house whose door has moved along the wall. Right: a house with its door unmoved and a small object inside.")}>
      <text x="130" y="13" textAnchor="middle" fontSize="12" fontWeight="700" fill="#18181b">{t("N ↑")}</text>
      <rect x="20" y="28" width="90" height="70" fill="none" stroke="#18181b" strokeWidth="3" />
      <line x1="30" y1="98" x2="50" y2="98" stroke="#a1a1aa" strokeWidth="5" strokeDasharray="4 3" />
      <line x1="63" y1="98" x2="83" y2="98" stroke="#008a17" strokeWidth="7" />
      <path d="M 40 86 H 65 M 59 80 L 67 86 L 59 92" fill="none" stroke="#008a17" strokeWidth="2" />
      <text x="65" y="118" textAnchor="middle" fontSize="12" fill="#18181b">{t("changes the house")}</text>
      <rect x="150" y="28" width="90" height="70" fill="none" stroke="#18181b" strokeWidth="3" />
      <line x1="160" y1="98" x2="180" y2="98" stroke="#a1a1aa" strokeWidth="7" />
      <path d="M 195 50 L 210 76 H 180 Z" fill="#f2a600" />
      <text x="195" y="118" textAnchor="middle" fontSize="12" fill="#18181b">{t("adds an object")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A Vastu defect (వాస్తు దోషం) is a part of a plot or house that breaks a rule of the tradition. Many fixes are offered for it. Some change the building, and some only put an object in
        it.
      </Lead>

      <BigIdea
        hook="Before you accept any remedy, ask one question: does it change the house or its use, or does it only add a symbol?"
        because="The rules are about where things are and how they are used. Moving or re-using something changes that; an object leaves it as it was."
        mnemonic="Move it, or just mark it?"
      >
        <TwoFixes />
      </BigIdea>

      <Section id="what-is-a-defect" title="What counts as a defect" eyebrow="Basics">
        <p>
          The rule tables rate each use in each of the nine zones: best, good, acceptable, avoid or never. A use placed in a “never” zone is the gravest kind of defect. An “avoid” zone is a
          lighter one. The north-east (ఈశాన్యం) and the centre appear often among the “never” zones.
        </p>
        <p>
          Faults also come from the plot itself: a cut or missing corner, a bulge (extension) anywhere except the north-east, ground that falls the wrong way, or a road that runs straight at a
          bad half of a side (వీధి పోటు, street focus). The results named for these faults are the tradition’s claims, not facts of science.
        </p>
        <QuickCheck
          kind="predict"
          question="Which of these has the most “never” zones in the tables?"
          options={["Toilet", "Kitchen", "Borewell or sump", "Overhead tank"]}
          answer={2}
          explanation="Water under the ground is “never” in the south-east, south, south-west and centre. Try each use on the map below and count."
        />
        <SeverityBoard />
      </Section>

      <Section id="old-text" title="What the old text offers" eyebrow="The source">
        <p>The oldest text used in these lessons is the Brihat Samhita, chapter 53. For faults and safety it offers this much:</p>
        <CompareTable
          head={["What", "Where"]}
          rows={[
            ["Worship before building", "verse 99"],
            ["Worship when entering the house", "verse 125"],
            ["If a bad tree cannot be removed, plant good trees between it and the house", "verse 87"],
            ["Something standing in front does no harm if it is farther than twice the height of the house", "verse 76; also Matsya Purana 255.14"],
          ]}
        />
        <p>
          A study summary also says that the Matsya Purana, chapter 268, has a rite for easing Vastu faults, often called Vastu shanti. None of these “repairs” a room in the wrong zone. The
          many room-by-room cures you see today are not in these passages, and they were not found in the chapters of the other old texts
          read for these lessons: the Matsya, Agni, Garuda and Narada Puranas, the Mayamata and the Manasara.
        </p>
      </Section>

      <Section id="building-fixes" title="Fixes that change the building or its use" eyebrow="Physical fixes">
        <p>
          These fixes follow the logic of the rules: the thing that breaks the rule is moved, re-used, reshaped or screened. For example, a door leaf can go to a better pada (one of eight door
          positions on a wall), or a north-east toilet (మరుగుదొడ్డి) can stop being a toilet.
        </p>
        <DefectPicker />
        <p>
          For a door fault, the wall can stay where it is while the opening moves along it. Two readings are used here: the old text’s verdict on each pada, and the Telugu rule of the
          exalted (ఉచ్చ) and debilitated (నీచ) half of each side.
        </p>
        <DoorMove />
        <Callout kind="note" title="Where the sources ran out">
          No remedy for a staircase at the centre of the house was found in any page that was opened. The safest time to deal with it is on the drawing, before it is built.
        </Callout>
      </Section>

      <Section id="symbolic-fixes" title="Symbolic fixes" eyebrow="Objects">
        <p>
          The second kind is sold widely: pyramids, mirrors, metal strips and wires, yantras (diagrams made for worship), crystals, bowls of sea salt, colours and pictures. They leave the
          walls, rooms, water and ground where they were.
        </p>
        <Callout kind="note" title="What some consultants say themselves">
          Three consultant pages say openly that pyramids, salt, mirrors and yantras appear in none of the classical texts, that mirror cures came from Feng Shui (a Chinese system), and that
          such items are modern practice. Some families still choose to use them. That is their decision; it helps to make it knowing this.
        </Callout>
        <RemedySort />
        <Trap
          title="“A pyramid moves the fault out of the house”"
          wrong="There is a toilet in the north-east. We buried pyramids, so the toilet is no longer a fault."
          right="The toilet is still in the north-east and still used. To change that, stop using it, make it a store, or swap room uses. The tables still rate a store in the north-east “avoid”, a lighter fault than “never”."
          why="An object changes neither the position nor the use, which is what the rules are about."
        />
        <QuickCheck
          question="A plan already has a toilet in the north-east. Which fix changes its use?"
          options={["A bowl of sea salt", "Pale paint on its walls", "Turning the room into a store", "A yantra on the door"]}
          answer={2}
          explanation="A store is a different use of the same room, though the tables still rate a north-east store “avoid”, a lighter fault than “never”. The other three are symbolic: the room is still a toilet."
        />
      </Section>

      <Section id="decide" title="How to decide" eyebrow="Judgement">
        <CompareTable
          head={["Ask", "Why it matters"]}
          rows={[
            ["Is it really a fault? Check the zone table and where sources differ.", "Some “faults” are disputed, such as a toilet just south of the south-west corner."],
            ["Is the house still on paper?", "Moving a room on a drawing is far easier than moving it in concrete."],
            ["Does the fix change the building or its use?", "This tells you which kind of fix you are being offered."],
            ["Is it safe and legal?", "A licensed engineer designs the structure, and local setback and height rules come first. Vastu does not cover these."],
          ]}
        />
        <Trap
          title="“Any fault means the house must be broken”"
          wrong="The main door is in a bad pada, so we must rebuild the front of the house."
          right="First check whether the door opening can move to a good pada in the same wall, with an engineer’s advice."
          why="Several faults have a smaller physical fix: a room can change its use, or a gate can shift off the line of a road."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card in your head before you turn it.</p>
        <RecallCards
          cards={[
            { front: "What one question sorts every remedy?", back: "Does it change the house or its use, or does it only add a symbolic object?" },
            { front: "What is the gravest kind of defect in the zone tables?", back: "A use placed in a zone marked “never”, such as a toilet or kitchen in the north-east." },
            { front: "South-west door: what is the physical fix?", back: "Move the door leaf to a better pada in the same wall." },
            { front: "Road hitting a bad half of the plot: physical fixes?", back: "A wall, dense trees, or shifting the gate off the line of the road." },
            { front: "Why does a pyramid not count as a building fix?", back: "The room, water or door stays where it was and is used as before." },
            { front: "What does the old text say about something standing in front?", back: "No harm if it is farther away than twice the height of the house (Brihat Samhita 53.76)." },
            { front: "Are pyramids, salt, mirrors and yantras in the classical texts?", back: "Three consultant pages say no: they are modern practice, and mirror cures came from Feng Shui." },
            { front: "House 20 ft high. A pole stands 50 ft away. Within the twice-height rule?", back: "Twice 20 ft is 40 ft. 50 ft is farther, so the old text counts no harm." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/main-door-and-gate", title: "Main door and gate", why: "The padas and exalted halves behind the door fix." },
            { href: "/vastu/room-placement", title: "Rooms by zone", why: "Where each room belongs, so a fault never gets built." },
            { href: "/vastu/water-and-drainage", title: "Water and drainage", why: "Why a sump goes to the north-east." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See these rules applied to your own plot before anything is built." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Grade the fault", body: "“Never” zones are the gravest; “avoid” zones are lighter. Check whether sources differ." },
            { title: "Two kinds of fix", body: "One changes the building or its use. The other places a symbol in it." },
            { title: "Physical fixes", body: "Move a door leaf, swap or stop a room’s use, add a north-east sump, put the tank south-west, square the plot, fill the south and west, screen a road." },
            { title: "The old text", body: "Offers worship, good trees planted between a bad tree and the house, and the twice-height distance. It does not repair a room in the wrong zone." },
            { title: "Decide for yourself", body: "No fix here is promised to work. Safety, engineering and local rules come first." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What is a symbolic remedy? Give two examples.", a: "An object or colour placed in the house that does not move or re-use anything, for example a pyramid or a yantra." },
          { level: "Easy", q: "A plot’s ground slopes down to the south. What physical fix is listed?", a: "Raise soil on the south and west so that the north-east is the lowest." },
          { level: "Medium", q: "A borewell (బోరు) is in the south-west. What changes the use, and what is only symbolic?", a: "Change: add a sump (సంపు) in the north-east and use it for drinking water. Symbolic: red paint, yantras, buried pyramids." },
          { level: "Medium", q: "The north-east corner of a plot is cut. What can be done?", a: "Square off the irregular plot with a compound wall or fence, and mark the cut north-east and keep it open." },
          { level: "Hard", q: "A consultant says a mirror cure is an ancient Vastu rule. How do you answer fairly?", a: "Ask for the text. Three consultant pages say mirrors, pyramids, salt and yantras are in none of the classical texts and that mirror cures came from Feng Shui. You may still use one, knowing it is modern practice." },
          { level: "Hard", q: "A new plan has a staircase at the centre. What would you do?", a: "Change the drawing: the tables mark the centre “never” for a staircase and put it on the south or west side. No remedy for a built one was found in an opened page." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The Brihat Samhita, chapter 53 (Varahamihira, 6th century), in N. C. Iyer’s 1884 translation; a study summary for the Matsya Purana rite; present-day Vastu guides and consultant pages;
        and Telugu-language columns for the exalted and debilitated halves. These are the rules of a tradition, not proven science.
      </Callout>
    </>
  );
}
