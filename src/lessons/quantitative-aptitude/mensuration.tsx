import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import {
  CircleUnrollFigure,
  MeltFigure,
  MensurationDrill,
  PathFigure,
  ScaleFigure,
  ShapesFigure,
  SolidsFigure,
} from "./widgets/mensuration";

export default function Lesson() {
  return (
    <>
      <Lead>
        Mensuration means measuring: how long, how much surface, how much space inside. Every question gives you a shape and a few
        numbers. The method never changes: name the shape, write its formula, put in the numbers, then check the unit.
      </Lead>

      <Section id="flat-shapes" title="Flat shapes: area and perimeter" eyebrow="Basics">
        <p>
          Perimeter is the walk around the edge, so it is a length (m, cm). Area is the surface inside, so it is in square units
          (m², cm²). Volume is the space inside a solid, so it is in cubic units (m³, cm³).
        </p>
        <CompareTable
          head={["Shape", "Area", "Perimeter"]}
          rows={[
            ["Rectangle", <Tex key="a">{String.raw`l \times b`}</Tex>, <Tex key="b">{String.raw`2(l+b)`}</Tex>],
            ["Square", <Tex key="c">{String.raw`a^2`}</Tex>, <Tex key="d">{String.raw`4a`}</Tex>],
            ["Triangle", <Tex key="e">{String.raw`\tfrac{1}{2} \times b \times h`}</Tex>, "Sum of three sides"],
            ["Parallelogram", <Tex key="f">{String.raw`b \times h`}</Tex>, <Tex key="g">{String.raw`2(a+b)`}</Tex>],
            ["Trapezium", <Tex key="h">{String.raw`\tfrac{1}{2}(a+b)\,h`}</Tex>, "Sum of four sides"],
            ["Rhombus", <Tex key="i">{String.raw`\tfrac{1}{2} d_1 d_2`}</Tex>, <Tex key="j">{String.raw`4 \times \text{side}`}</Tex>],
            ["Circle", <Tex key="k">{String.raw`\pi r^2`}</Tex>, <Tex key="l">{String.raw`2\pi r`}</Tex>],
          ]}
        />
        <p>Pick each shape below and drag the sliders. Watch the working line: it shows the formula with your numbers.</p>
        <ShapesFigure />
        <Callout kind="tip" title="Use 22/7 when r is a multiple of 7">
          Most exam questions say take π = 22/7. If the radius is 7, 14 or 21, the 7 cancels and the answer is a whole number.
          Do the cancelling first, then multiply.
        </Callout>
      </Section>

      <Section id="why-pi-r-squared" title="Why is the circle area π r²?" eyebrow="Idea">
        <p>
          Cut a circle into thin slices like a pizza. Place them side by side, one pointing up, the next pointing down. With
          few slices the edge is a zigzag. With many slices it becomes straight, and you get a rectangle.
        </p>
        <p>
          The long side is half of the circumference, which is π r. The short side is the radius r. So the area is
          π r × r = π r².
        </p>
        <CircleUnrollFigure />
        <QuickCheck
          question="The radius of a circle is doubled. What happens to its area?"
          options={["It doubles", "It becomes 3 times", "It becomes 4 times", "It becomes 8 times"]}
          answer={2}
          explanation="Area = π r². Put 2r in place of r: π (2r)² = 4 π r². Area depends on the square of the radius, so it becomes 4 times."
        />
      </Section>

      <Section id="paths" title="Paths and borders" eyebrow="Method">
        <p>
          A path around a garden is the difference of two rectangles. Always draw both rectangles. Find the outer area and the
          inner area, then subtract.
        </p>
        <Formula
          tex={String.raw`\text{Path area} = \text{Outer area} - \text{Inner area}`}
          label="Path around a rectangle"
        >
          <p>
            Path outside a L × B garden: outer is (L + 2w) × (B + 2w). Path inside: inner is (L − 2w) × (B − 2w). The path
            takes w from both ends of every side, so subtract or add 2w, not w.
          </p>
        </Formula>
        <PathFigure />
        <Callout kind="pitfall" title="Common traps">
          Using w instead of 2w for the new length and breadth. Forgetting the corner squares (the 4w² part). Mixing up the
          fence (a length, priced per metre) with the tiles (an area, priced per square metre).
        </Callout>
      </Section>

      <Section id="solids" title="Solids, nets and surface" eyebrow="Intermediate">
        <p>
          A net is the solid cut open and laid flat. The area of the net is the surface area. Curved surface area (CSA, or
          lateral surface) leaves out the flat top and bottom. Total surface area (TSA) includes them.
        </p>
        <CompareTable
          head={["Solid", "Curved / lateral", "Total surface", "Volume"]}
          rows={[
            ["Cube", <Tex key="a1">{String.raw`4a^2`}</Tex>, <Tex key="a2">{String.raw`6a^2`}</Tex>, <Tex key="a3">{String.raw`a^3`}</Tex>],
            [
              "Cuboid",
              <Tex key="b1">{String.raw`2h(l+b)`}</Tex>,
              <Tex key="b2">{String.raw`2(lb+bh+hl)`}</Tex>,
              <Tex key="b3">{String.raw`lbh`}</Tex>,
            ],
            [
              "Cylinder",
              <Tex key="c1">{String.raw`2\pi r h`}</Tex>,
              <Tex key="c2">{String.raw`2\pi r(r+h)`}</Tex>,
              <Tex key="c3">{String.raw`\pi r^2 h`}</Tex>,
            ],
            [
              "Cone",
              <Tex key="d1">{String.raw`\pi r l`}</Tex>,
              <Tex key="d2">{String.raw`\pi r(r+l)`}</Tex>,
              <Tex key="d3">{String.raw`\tfrac{1}{3}\pi r^2 h`}</Tex>,
            ],
            [
              "Sphere",
              <Tex key="e1">{String.raw`4\pi r^2`}</Tex>,
              <Tex key="e2">{String.raw`4\pi r^2`}</Tex>,
              <Tex key="e3">{String.raw`\tfrac{4}{3}\pi r^3`}</Tex>,
            ],
            [
              "Hemisphere",
              <Tex key="f1">{String.raw`2\pi r^2`}</Tex>,
              <Tex key="f2">{String.raw`3\pi r^2`}</Tex>,
              <Tex key="f3">{String.raw`\tfrac{2}{3}\pi r^3`}</Tex>,
            ],
          ]}
        />
        <p>
          Choose a solid and move the sliders. Compare the drawing with its net. For the cone, the slant height is
          l = √(r² + h²). Try r = 7 and h = 24: then l = 25.
        </p>
        <SolidsFigure />
        <Callout kind="pitfall" title="Height is not slant height">
          Volume of a cone uses the straight height h. Curved surface uses the slant height l. Also check whether the question
          gives the diameter. Halve it first to get r.
        </Callout>
        <QuickCheck
          question="A cone has radius 7 cm and height 24 cm. Using π = 22/7, what is its curved surface area?"
          options={["154 cm²", "528 cm²", "550 cm²", "704 cm²"]}
          answer={2}
          explanation="Slant height l = √(49 + 576) = 25. CSA = π r l = 22/7 × 7 × 25 = 550 cm². (528 uses h instead of l. 704 is the total surface, which adds the base 154.)"
        />
      </Section>

      <Section id="melt-and-scale" title="Melting, pouring and scaling" eyebrow="Advanced">
        <p>
          When a solid is melted and recast, or water is poured from one vessel to another, the volume stays the same. So:
        </p>
        <Formula tex={String.raw`\text{Number of pieces} = \dfrac{\text{Volume of big solid}}{\text{Volume of one small piece}}`} />
        <p>
          Write both volumes as fractions and cancel π and the common numbers before you multiply. Try the three cases below.
        </p>
        <MeltFigure />
        <p>
          Scaling is the quick tool for percentage questions. If every length is multiplied by k, the area is multiplied by
          k² and the volume by k³. A side that grows by 10% means k = 1.1, so the area grows by 1.1² = 1.21, which is 21%.
        </p>
        <ScaleFigure />
        <Callout kind="tip" title="Two changes at once">
          If length changes by x% and breadth by y%, the area changes by x + y + xy/100 percent. Put a minus sign on a
          decrease. Example: +20% and −10% gives 20 − 10 − 2 = +8%.
        </Callout>
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <MensurationDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Units", body: "Length in m, area in m², volume in m³. 1 m³ = 1000 litres. 1 cm³ = 1 mL. Convert before you calculate." },
            { title: "Circle with π = 22/7", body: "Area = π r², circumference = 2π r. If r = 7k, then circumference = 44k and area = 154k²." },
            { title: "Path", body: "Path area = outer − inner. Outside: 2w(L + B + 2w). Inside: 2w(L + B − 2w)." },
            { title: "Solids", body: "Cylinder: V = π r² h, CSA = 2π r h. Cone: V = ⅓ π r² h, CSA = π r l, l = √(r² + h²). Sphere: V = ⁴⁄₃ π r³, S = 4π r²." },
            { title: "Melting and scaling", body: "Volume stays the same, so count = big volume ÷ small volume. Lengths ×k gives area ×k² and volume ×k³." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A rectangular field is 40 m long and 30 m wide. Find the cost of fencing it at ₹12 per metre.",
            a: "Perimeter = 2 × (40 + 30) = 140 m. Cost = 140 × 12 = ₹1,680.",
          },
          {
            level: "Easy",
            q: "The circumference of a circle is 44 cm. Find its area (π = 22/7).",
            a: "2π r = 44, so 2 × 22/7 × r = 44, so r = 7 cm. Area = 22/7 × 7 × 7 = 154 cm².",
          },
          {
            level: "Medium",
            q: "A garden is 20 m × 15 m. A path 2 m wide runs around it, outside. Find the cost of paving the path at ₹30 per m².",
            a: "Outer = (20 + 4) × (15 + 4) = 24 × 19 = 456 m². Inner = 20 × 15 = 300 m². Path = 456 − 300 = 156 m². Cost = 156 × 30 = ₹4,680. Check with the shortcut: 2 × 2 × (20 + 15 + 4) = 4 × 39 = 156.",
          },
          {
            level: "Medium",
            q: "A cone has base radius 7 cm and height 24 cm. Find its total surface area (π = 22/7).",
            a: "Slant height l = √(7² + 24²) = √625 = 25 cm. Curved surface = π r l = 22/7 × 7 × 25 = 550 cm². Base = 22/7 × 7 × 7 = 154 cm². Total = 550 + 154 = 704 cm².",
          },
          {
            level: "Hard",
            q: "A solid metal sphere of radius 6 cm is melted and recast into small cones, each of base radius 3 cm and height 4 cm. How many cones are made?",
            a: "Volume of sphere = ⁴⁄₃ π × 6³ = ⁴⁄₃ π × 216 = 288 π. Volume of one cone = ⅓ π × 3² × 4 = 12 π. Number of cones = 288 π ÷ 12 π = 24.",
          },
          {
            level: "Hard",
            q: "The length of a rectangle is increased by 20% and its breadth is decreased by 10%. What is the percentage change in its area?",
            a: "New length = 1.2 L and new breadth = 0.9 B. New area = 1.2 × 0.9 × LB = 1.08 LB. So the area increases by 8%. Shortcut: 20 − 10 − (20 × 10)/100 = 8.",
          },
        ]}
      />
    </>
  );
}
