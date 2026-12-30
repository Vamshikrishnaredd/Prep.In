import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BuildThePdp, IceLines, ImpossiblePeople } from "./widgets/pdp-ice-ale";

/** Five thin lines (five people) and the thick line that is their average. */
function LinesPicture() {
  // heights of each person's line at x = 30, 90, 150, 210
  const people = [
    [40, 46, 90, 98],
    [24, 28, 52, 58],
    [72, 80, 126, 134],
    [96, 102, 140, 146],
    [58, 64, 112, 119],
  ];
  const average = [58, 64, 104, 111];
  const path = (ys: number[]) => ys.map((y, i) => `${30 + 60 * i},${y}`).join(" ");
  return (
    <svg viewBox="0 0 240 180" className="h-auto w-full max-w-sm" role="img" aria-label="Five thin lines, one for each person, and a thick line through the middle that is their average">
      <line x1={20} y1={160} x2={228} y2={160} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={20} y1={160} x2={20} y2={12} stroke="#a1a1aa" strokeWidth={1.5} />
      {people.map((ys, i) => (
        <polyline key={i} points={path(ys)} fill="none" stroke="#a1a1aa" strokeWidth={1.5} />
      ))}
      <polyline points={path(average)} fill="none" stroke="#4f46e5" strokeWidth={4} />
      <text x={214} y={22} fontSize={10} textAnchor="end" fill="#52525b">
        thin: one person
      </text>
      <text x={214} y={36} fontSize={10} textAnchor="end" fill="#4338ca">
        thick: the average
      </text>
      <text x={228} y={174} fontSize={10} textAnchor="end" fill="#52525b">
        one column, moved →
      </text>
      <text x={26} y={14} fontSize={10} fill="#52525b">
        model’s answer ↑
      </text>
    </svg>
  );
}

export default function PdpIceAle() {
  return (
    <>
      <Lead>
        <p>
          A sound mixer has many sliders. To learn what the bass slider does, you move only that one. All the others stay where they are, and you
          listen. A model has sliders too: income, debt, years of credit history. What happens to its answer when you move one of them?
        </p>
        <p>
          Feature importance tells you <em>how much</em> a column matters. It does not tell you <em>which way</em> it pushes, or what shape the push
          has. The three plots on this page do that. You move one column, ask the model again, and draw what it says.
        </p>
      </Lead>

      <BigIdea
        hook="Move one slider for everybody, keep the rest as it is, and draw what the model says."
        because="The model can answer any question you give it. Changing one column and nothing else shows how its answer depends on that column."
      >
        <LinesPicture />
      </BigIdea>

      <Section id="by-hand" title="Three applicants, three pretend debts" eyebrow="Start here">
        <p>
          A small bank has a model that guesses the chance that a loan is repaid. The model, the data and the people are all made up. It looks at four
          facts: income, <strong>debt load</strong> (the share of income that already goes to other loans), years of credit history and late payments.
          Here are three applicants:
        </p>
        <CompareTable
          head={["Person", "Income", "Debt", "History", "Late"]}
          rows={[
            ["Asha", "₹42k", "44%", "6 years", "1"],
            ["Ravi", "₹90k", "20%", "12 years", "0"],
            ["Meena", "₹28k", "15%", "1 year", "2"],
          ]}
        />
        <p>
          We want to know what debt load does. So we play pretend. Give <em>all three</em> a debt load of 20%, keep their other facts, and ask the
          model. Then do it again with 40%, and again with 60%.
        </p>
        <QuickCheck
          kind="predict"
          question="Everyone's debt goes from 20% to 40%, the same change for all three. Whose chance of repaying falls by the most points?"
          options={["Meena, who is already the weakest", "Asha, who is near the middle", "Ravi, who is the strongest", "All three fall by the same amount"]}
          answer={1}
          explanation="Asha falls 26.2 points, Ravi 10.6 and Meena 10.3. The same change hits different people differently. A chance cannot go below 0% or above 100%, so people near either end have less room to move than people near the middle."
        />
        <CompareTable
          head={["Pretend debt", "20%", "40%", "60%"]}
          rows={[
            ["Asha", "75.9%", "49.7%", "23.7%"],
            ["Ravi", "94.1%", "83.5%", "61.4%"],
            ["Meena", "15.9%", "5.6%", "1.8%"],
            ["Average", "62.0%", "46.3%", "29.0%"],
          ]}
          caption="Each cell is the model's chance of repaying if that person had that debt load."
        />
        <p>
          Plot the three averages against 20, 40 and 60, and join the dots. You have a curve that says: <strong>more debt, lower chance</strong>. Plot
          each person&apos;s own row instead, and you have three separate lines.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The column you moved (debt)", "feature of interest"],
            ["The columns you left alone", "the other (complement) features"],
            ["One person's line", "individual conditional expectation (ICE)"],
            ["The line of averages", "partial dependence plot (PDP)"],
          ]}
        />
        <p>
          With only three people the curve depends a lot on who you picked. In practice you do the same with every row of your data, here 240 past
          applicants. The average is then 68.9%, 46.5% and 24.7% at the three debt loads.
        </p>
      </Section>

      <Section id="pdp" title="The partial dependence plot: the average answer" eyebrow="Core">
        <p>
          Think of asking a whole class the same “what if”: what if every one of you studied two hours? Then you average the guesses. A{" "}
          <strong>partial dependence plot (PDP)</strong> does this for a model. For each value on the x-axis, it gives that value to every row, asks
          the model, and averages the answers.
        </p>
        <Formula
          label="Partial dependence"
          tex={String.raw`\hat f_S(x_S) = \frac{1}{n}\sum_{i=1}^{n} \hat f\big(x_S,\; x_C^{(i)}\big)`}
          where={[
            [String.raw`x_S`, "the value you set for the column you study (S)"],
            [String.raw`x_C^{(i)}`, "the other columns of row i, left as they are (C)"],
            [String.raw`\hat f`, "the trained model: facts in, answer out"],
            [String.raw`n`, "the number of rows"],
            [String.raw`\textstyle\sum`, "add this up over all rows"],
          ]}
        >
          <strong>In words:</strong> set the studied column to one value in every row, ask the model, and average. With three people at 40% debt:
          (49.7 + 83.5 + 5.6) ÷ 3 = 46.3%.
        </Formula>
        <p>
          People also say the PDP shows the <strong>marginal effect</strong> of a feature: its effect after averaging over everything else. Careful:
          in statistics “marginal effect” often means something narrower, the slope (how much the answer changes for a small step in x).
        </p>
        <p>
          Below, pick a column and sweep the slider. Watch the cloud of 240 answers move and the big dot leave a trail. Then look at the shape for each
          column: income flattens, debt drops sharply near 40%, and history hardly helps any more after 8 years.
        </p>
        <BuildThePdp />
        <Callout kind="note" title="Going deeper: cost, and two columns at once">
          <p>
            A PDP with 50 grid values and 10,000 rows means 500,000 predictions, so people often use a sample of the rows. You can also move two
            columns together and draw a coloured map. This <strong>two-way PDP</strong> shows <strong>interactions</strong>: cases where the effect of
            one column depends on the other. <strong>Friedman&apos;s H-statistic</strong> turns this into a number: the share of the two-way
            curve&apos;s variation that the two one-way curves cannot explain (0 means no interaction).
          </p>
        </Callout>
      </Section>

      <Section id="ice" title="ICE: do not let the average hide people" eyebrow="Core">
        <p>
          One cricket team averages 30 runs a player. That could be everyone scoring about 30, or half scoring 60 and half scoring 0. An average cannot
          tell you which. The PDP is an average, so it has the same weakness.
        </p>
        <p>
          The fix is to draw every person&apos;s line before you average them. These are the <strong>ICE</strong> lines. The PDP is exactly their
          average.
        </p>
        <Formula label="One ICE line" tex={String.raw`\hat f^{(i)}(x_S) = \hat f\big(x_S,\; x_C^{(i)}\big)`}>
          <strong>In words:</strong> the model&apos;s answers for person i as you slide one column. Asha&apos;s line for debt goes through 75.9%,
          49.7% and 23.7%.
        </Formula>
        <p>
          ICE lines start at very different heights, so their shapes are hard to compare. Slide each line down or up so that it starts at 0 on the
          left. This is <strong>centred ICE</strong> (c-ICE): each line now shows the <em>change</em> from the starting point.
        </p>
        <Formula label="Centred ICE" tex={String.raw`\hat f^{(i)}_{\text{cent}}(x_S) = \hat f^{(i)}(x_S) - \hat f^{(i)}(x_{\min})`}>
          <strong>In words:</strong> the person&apos;s answer now, minus their answer at the left end. Asha from 20% to 60% debt: 23.7 − 75.9 = −52.2
          points.
        </Formula>
        <QuickCheck
          kind="predict"
          question="A shop's model: more messages a week raise the chance that new customers buy, and lower it just as much for old customers. The groups are equal. What does the PDP for messages look like?"
          options={["A line going up", "A line going down", "A flat line", "An X shape"]}
          answer={2}
          explanation="Flat. The rise of one half cancels the fall of the other. The X appears only in the ICE lines. Choose “Two opposite groups” below to see it."
        />
        <p>
          In the figure, turn on the colours for late payments. People with a short history fall much faster. Across all of them, 2 late payments
          instead of 0 costs 39.0 points; for people with a long history it costs 19.2. Then switch to the two opposite groups.
        </p>
        <IceLines />
        <Trap
          title="“a flat PDP means the column does not matter”"
          wrong="The PDP for messages sits at 50% from 0 to 10 messages, so drop the column."
          right="Look at the ICE lines. New customers go from 10% to 90%, old ones from 90% to 10%. The column matters enormously, in opposite directions."
          why="Up and down cancel inside an average. So always look at the lines behind the average."
        />
      </Section>

      <Section id="linked" title="Linked columns, and the fix called ALE" eyebrow="Advanced">
        <p>
          Imagine asking: what is the price of a 20 m² flat with 5 rooms? No such flat exists. Yet a PDP asks questions like this all the time. It
          sets the size to 20 m² in <em>every</em> row, and each row keeps its own number of rooms.
        </p>
        <p>
          When two columns move together (they are <strong>correlated</strong>), many of these made-up rows are impossible. The model never saw
          anything like them. Asking a model about data far outside what it learned from is called <strong>extrapolation</strong>. Its guesses there can
          be wild, and the PDP averages them in.
        </p>
        <SubHeading>ALE by hand: only small moves</SubHeading>
        <p>
          <strong>Accumulated local effects (ALE)</strong> asks a gentler question. “This flat is 45 m². What changes if it goes from 40 to 60 m²?”
          Each flat moves only inside its own narrow <strong>band</strong>, so it stays believable. Take six flats. The model prices a flat (in ₹
          lakh) as size + 10 × rooms. For flats under 40 m² with 3 rooms, which it never saw, it wrongly says 110.
        </p>
        <CompareTable
          head={["Band (m²)", "Flats", "Rooms", "Change", "Added up"]}
          rows={[
            ["20 to 40", "25, 35 m²", "1", "+20", "20"],
            ["40 to 60", "45, 55 m²", "2", "+20", "40"],
            ["60 to 80", "65, 75 m²", "3", "+20", "60"],
          ]}
        />
        <StepsList
          items={[
            { title: "Cut the column into bands", body: "Here 20–40, 40–60 and 60–80 m²." },
            {
              title: "Move each flat from the left edge to the right edge of its own band",
              body: "A 1-room flat: (40 + 10) − (20 + 10) = 20. Its rooms never change, so their price cancels out.",
            },
            { title: "Average the changes inside each band", body: "Both flats in a band change by 20, so each band's local effect is +20." },
            { title: "Add the bands up from left to right", body: "The curve is 0 at 20 m², 20 at 40 m², 40 at 60 m² and 60 at 80 m²." },
            {
              title: "Centre it",
              body: "Read the curve at the six flats: 5, 15, 25, 35, 45, 55. Their average is 30. Subtract it: the curve is now −30, −10, +10, +30. Zero means “the average flat”.",
            },
          ]}
        />
        <p>
          ALE says that going from 20 to 80 m² adds ₹60 lakh. That is right. The PDP at 20 m² asks all six flats to be 20 m². The two 3-room ones get
          the silly answer 110, so the average is (30 + 30 + 40 + 40 + 110 + 110) ÷ 6 = 60 instead of 40. At 80 m² it is 100. So the PDP says that the
          same step adds only ₹40 lakh.
        </p>
        <Formula
          label="Accumulated local effects (one column)"
          tex={String.raw`\hat f_{\text{ALE}}(x) = \sum_{k=1}^{k(x)} \frac{1}{n_k}\sum_{i \in N_k}\Big[\hat f\big(z_k, x_C^{(i)}\big) - \hat f\big(z_{k-1}, x_C^{(i)}\big)\Big] - c`}
          where={[
            [String.raw`z_{k-1},\, z_k`, "the left and right edge of band k"],
            [String.raw`N_k,\; n_k`, "the rows inside band k, and how many there are"],
            [String.raw`k(x)`, "the band that x falls in"],
            [String.raw`x_C^{(i)}`, "the other columns of row i, unchanged"],
            [String.raw`c`, "the centring number, so that the average effect is 0"],
          ]}
        >
          <strong>In words:</strong> average the small changes in each band, add the bands up to reach x, then shift so the average is zero. For the six
          flats: 20 + 20 + 20 = 60, and c = 30.
        </Formula>
        <p>
          Now try it with 140 flats. Set the link to 0%: both curves agree. Push it up and watch the red dots, the PDP&apos;s questions about flats
          far from every real one. Then switch to ALE to see which flats it uses.
        </p>
        <ImpossiblePeople />
        <Trap
          title="“the PDP is safe because it only uses real rows”"
          wrong="Every row in my PDP came from the training data, so every question is realistic."
          right="You overwrote one column. A 3-room row with its size set to 20 m² is a new, impossible flat. With linked columns, prefer ALE."
          why="A PDP keeps each column realistic on its own, but breaks the way the columns go together."
        />
        <QuickCheck
          question="Why does ALE subtract the model's answer at the left edge of a band from the answer at the right edge, for the same row?"
          options={[
            "To make the computation faster",
            "Everything else about the row stays fixed, so only the change due to this column remains",
            "To turn percentages into log-odds",
            "To remove rows with missing values",
          ]}
          answer={1}
          explanation="The difference cancels what the other columns add on their own. This is why ALE also avoids borrowing credit from a linked column: rooms never changes during the move."
        />
        <Callout kind="note" title="Going deeper: why not just average the rows near x?">
          <p>
            You could average the model&apos;s answers over the real rows near x. That is called an <strong>M-plot</strong> (a conditional average). It
            asks only realistic questions, but it mixes effects: bigger flats also have more rooms, so the size curve steals the rooms&apos; credit.
            ALE takes differences for the same row, which removes that. ALE still has limits. Its curve depends on how you choose the bands, few rows in
            a band make it jumpy, and with strongly linked columns you should read it band by band, not as one person&apos;s line.
          </p>
        </Callout>
      </Section>

      <Section id="reading" title="Four rules for reading these curves" eyebrow="Basics">
        <p>Keep these in mind each time you show one of these plots to someone.</p>
        <StepsList
          items={[
            {
              title: "A curve describes the model, not the world",
              body: "Say “the model lowers the chance as debt rises”. Do not say “debt causes default”. The model learned patterns, and patterns are not proof of cause.",
            },
            {
              title: "Do not trust the ends where people are few",
              body: "Draw a rug: small marks under the axis showing where the data are. In the loan data only 3 of 240 people have a debt load above 60%, so that end rests on very little.",
            },
            {
              title: "Lines with different shapes mean an interaction",
              body: "Parallel lines (after centring) say the effect is the same for all. Lines that fan out or cross say it depends on another column. A two-way PDP shows which.",
            },
            {
              title: "Check the y-axis",
              body: "It can be a probability, a log-odds score (the number before it becomes a probability) or a price. A shape in log-odds looks different in probability.",
            },
          ]}
        />
        <p>
          Which plot should you use? Start with a PDP plus ICE lines when your columns are fairly independent. When they are linked, use ALE.
        </p>
        <CompareTable
          head={["", "PDP", "ICE", "ALE"]}
          rows={[
            ["Shows", "average", "each person", "local changes"],
            ["Linked data", "misleads", "misleads", "much better"],
            ["Hidden groups", "hides them", "shows them", "hides them"],
          ]}
        />
        <p>
          The PDP comes from Friedman (2001), ICE from Goldstein and colleagues (2015), and ALE from Apley and Zhu (2020).
        </p>
      </Section>

      <Section id="code" title="The same thing in scikit-learn" eyebrow="Practice">
        <p>
          This is the two-groups shop from above, with a small tree model. <code>kind=&quot;both&quot;</code> returns the average and every ICE line.
          Look at the output: a flat PDP, and two steep lines in opposite directions.
        </p>
        <CodeBlock
          title="PDP and ICE for a model with an interaction"
          code={`import numpy as np
from sklearn.tree import DecisionTreeRegressor
from sklearn.inspection import partial_dependence, PartialDependenceDisplay

# Made-up shop data. New customers like more messages, old ones get annoyed.
messages = np.tile(np.arange(11), 2)              # 0 to 10 messages a week
is_new = np.repeat([1, 0], 11)                    # first 11 rows new, then 11 old
buys = np.where(is_new == 1, 10 + 8 * messages, 90 - 8 * messages)  # % chance
X = np.column_stack([messages, is_new]).astype(float)
model = DecisionTreeRegressor(random_state=0).fit(X, buys)

res = partial_dependence(model, X, features=[0], kind="both", method="brute")
print("messages   ", res["grid_values"][0][::5])
print("PDP        ", res["average"][0][::5])
print("ICE, new   ", res["individual"][0][0][::5])    # row 0 is a new customer
print("ICE, old   ", res["individual"][0][11][::5])   # row 11 is an old one

# The plot: thin ICE lines plus the average. centered=True starts every line at 0.
PartialDependenceDisplay.from_estimator(model, X, features=[0], kind="both", centered=True)`}
          output={`messages    [ 0.  5. 10.]
PDP         [50. 50. 50.]
ICE, new    [10. 50. 90.]
ICE, old    [90. 50. 10.]`}
          highlightLines={[12]}
        />
        <p>
          scikit-learn has PDP and ICE built in. It has no ALE; libraries such as <code>alibi</code> or <code>PyALE</code> provide it.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How do you compute one point of a PDP?", back: "Set the column to that value in every row, keep the other columns, ask the model, and average the answers." },
            { front: "What is an ICE line, and how does it relate to the PDP?", back: "One row's answers as you slide one column. The PDP is the average of all the ICE lines." },
            { front: "How do you compute ALE?", back: "Cut into bands. Move each row from the left edge to the right edge of its band, average the changes, add the bands up, centre to average 0." },
            { front: "Why can a PDP mislead when columns are linked?", back: "It pairs any value with every row, creating impossible rows. The model extrapolates there, and those guesses go into the average." },
            { front: "Why centre ICE lines?", back: "Lines start at different heights. Starting all at 0 shows only the change, so different shapes (interactions) stand out." },
            { front: "The PDP is flat. So the column does not matter?", back: "Not proven. Opposite effects can cancel in the average. Check the ICE lines." },
            { front: "The PDP falls as debt rises. So debt causes default?", back: "No. The curve shows what the model does, not cause and effect in the world." },
            { front: "Three answers at one value: 30%, 50%, 70%. The PDP point?", back: "(30 + 50 + 70) ÷ 3 = 50%." },
          ]}
        />
        <Connections
          items={[
            { href: "/interpretability/feature-importance", title: "Feature importance", why: "It says how much a column matters; these plots say which way and what shape." },
            { href: "/interpretability/shapley-values", title: "Shapley values", why: "They also ask the model about mixed-up rows, and share one answer among the columns." },
            { href: "/interpretability/explanation-traps", title: "Explanation traps", why: "Linked columns and cause versus effect come back there." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "PDP", body: "Average model answer when one column is set to x for every row. Shows direction and shape." },
            { title: "ICE", body: "One line per row. Reveals groups and interactions that the average hides. Centre the lines to compare shapes." },
            { title: "ALE", body: "Average small changes inside bands, add them up, centre. Much safer for linked columns." },
            { title: "The big risk", body: "PDP and ICE create impossible rows when columns are correlated, so the model extrapolates." },
            { title: "Interactions", body: "Crossing or fanning ICE lines, two-way PDPs, and Friedman's H-statistic." },
            { title: "Reading", body: "Model behaviour, not causation. Watch the rug: thin data, weak curve. Check the units of the y-axis." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a partial dependence plot, and how is it computed?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it shows the model&apos;s average answer as one column changes.
                </p>
                <p>
                  Pick a grid of values. For each value, overwrite that column in every row, predict, and average. It estimates{" "}
                  <Tex>{String.raw`\mathbb E_{X_C}[\hat f(x_S, X_C)]`}</Tex>, meaning the average of the model over the other columns as they appear in
                  the data. It costs (rows × grid values) predictions.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How does feature importance differ from a PDP?",
            a: (
              <p>
                Importance is usually one number per column: how much the model relies on it. A PDP is a curve for one column: whether the answer goes up
                or down, and in what shape. A column can be very important while its PDP is flat, if opposite effects cancel.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What do ICE plots add to a PDP, and why centre them?",
            a: (
              <p>
                ICE draws one curve per row, so you see whether the effect differs between people. Crossing or differently shaped curves point to an
                interaction. Curves start at different levels, which hides shape differences; centred ICE subtracts each curve&apos;s value at a chosen
                point (often the left end) so all start at 0.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your two strongest features are highly correlated. What goes wrong with the PDP, and what do you use instead?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the PDP asks about combinations that do not exist, so use ALE.
                </p>
                <p>
                  Setting one feature while keeping the other creates points off the data, where the model extrapolates arbitrarily. ALE uses only rows
                  near each value, takes the change in prediction across a small interval, and accumulates these changes. Also consider studying the two
                  features together, or merging them.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why does ALE take differences instead of averaging predictions near x?",
            a: (
              <p>
                Averaging predictions for rows near x (an M-plot) stays on real data but mixes in every column that moves with x, so it credits the
                studied column with their effects. A difference between two values of the studied column for the same row cancels the parts that do not
                depend on it. Accumulating and centring these differences gives the column&apos;s own main effect. The derivative view: ALE integrates
                the expected partial derivative of the model given <Tex>{String.raw`X_S = z`}</Tex>.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you detect and measure an interaction between two features?",
            a: (
              <p>
                Visually: centred ICE lines that are not parallel, or a two-way PDP (or two-way ALE) that is not the sum of the two one-way curves.
                Numerically: Friedman&apos;s H², the sum of squared differences between the centred two-way partial dependence and the sum of the two
                centred one-way ones, divided by the sum of squares of the two-way one. 0 means no interaction. It is costly, and noisy when the
                effects are weak or the features are correlated.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A stakeholder says: “The curve shows that raising income will get this customer approved.” How do you reply?",
            a: (
              <p>
                The PDP is an average over many people, so it is not this customer&apos;s curve: look at their ICE line. Even that line says what the
                model would answer if only income changed, with everything else fixed. In real life a change in income comes with other changes, and the
                curve is not evidence of cause.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
