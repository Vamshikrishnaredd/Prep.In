import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AttentionTwoWays, NoteByLayer, PatchLab, TooManyIdeas } from "./widgets/inside-llms";

/** Three people pass a note along a table; the guess written on it gets better. */
function RelayPicture() {
  const people = [
    { x: 40, note: "a …?", name: "layer 1" },
    { x: 130, note: "Rome?", name: "layer 2" },
    { x: 220, note: "Paris", name: "layer 3" },
  ];
  return (
    <svg
      viewBox="0 0 260 120"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three people pass a note along a table. The guess on the note goes from a, to Rome, to Paris."
    >
      <line x1={10} y1={88} x2={250} y2={88} stroke="#a1a1aa" strokeWidth={3} />
      {people.map((p) => (
        <g key={p.name}>
          <circle cx={p.x} cy={24} r={11} fill="#4f46e5" />
          <path d={`M ${p.x - 18} 58 Q ${p.x} 24 ${p.x + 18} 58 Z`} fill="#4f46e5" />
          <rect x={p.x - 27} y={64} width={54} height={20} rx={3} fill="#fef3c7" stroke="#d97706" />
          <text x={p.x} y={78} fontSize={11} textAnchor="middle" fill="#18181b">
            {p.note}
          </text>
          <text x={p.x} y={106} fontSize={10} textAnchor="middle" fill="#71717a">
            {p.name}
          </text>
        </g>
      ))}
      <text x={85} y={60} fontSize={16} textAnchor="middle" fill="#71717a">
        →
      </text>
      <text x={175} y={60} fontSize={16} textAnchor="middle" fill="#71717a">
        →
      </text>
    </svg>
  );
}

const LENS_CODE = `import numpy as np

words = ["a", "Rome", "Paris"]
U = np.array([[1, 0],    # direction of "a"
              [0, 1],    # direction of "Rome"
              [-1, 1]])  # direction of "Paris"
notes = np.array([[2, 0],    # note after layer 1
                  [1, 2],    # note after layer 2
                  [-1, 2]])  # note after layer 3

for layer, h in enumerate(notes, start=1):
    scores = U @ h                                    # multiply and add
    p = np.exp(scores) / np.exp(scores).sum()         # softmax
    percent = "  ".join(f"{w} {v:.1%}" for w, v in zip(words, p))
    print(f"layer {layer}: scores {scores.tolist()}  |  {percent}")`;

const LENS_OUTPUT = `layer 1: scores [2, 0, -2]  |  a 86.7%  Rome 11.7%  Paris 1.6%
layer 2: scores [1, 2, 1]  |  a 21.2%  Rome 57.6%  Paris 21.2%
layer 3: scores [-1, 2, 3]  |  a 1.3%  Rome 26.5%  Paris 72.1%`;

export default function InsideLlms() {
  return (
    <>
      <Lead>
        <p>
          Picture a row of people at a long table. A note travels from one end to the other. Each person reads it, adds a few words and passes it on.
          If you could peek at the note after every person, would you see the answer slowly forming?
        </p>
        <p>
          A language model works much like that, and you can peek. This page shows four ways to look inside it, and what each one can and cannot
          prove. Every number in the figures comes from small toy models made for this page, not from a real language model.
        </p>
      </Lead>

      <BigIdea
        hook="A language model passes a running note through its layers. You can read the note, but only changing it shows what the model really uses."
        because="Each layer adds to the same list of numbers, so it can be read halfway. Seeing something in the note does not mean a later step depends on it."
      >
        <RelayPicture />
      </BigIdea>

      <Section id="by-hand" title="Read a half-finished answer" eyebrow="Start here">
        <p>Five words you need first:</p>
        <ul>
          <li>
            A <strong>token</strong> is a chunk of text: a word or part of a word.
          </li>
          <li>
            A <strong>vector</strong> is a list of numbers, such as (1, 2).
          </li>
          <li>
            A <strong>layer</strong> is one person at the table: one round of processing.
          </li>
          <li>
            An <strong>attention head</strong> is a part of a layer that copies information from earlier tokens to the current one.
          </li>
          <li>
            At the end, the model gives a <strong>score</strong> to every possible next word. Higher means more likely.
          </li>
        </ul>
        <p>
          If these feel rusty, revisit <Link href="/deep-learning/attention-transformers">attention and transformers</Link>.
        </p>
        <p>
          Now the toy. The sentence is “The Eiffel Tower is in ___”. Only three next words exist: “a”, “Rome” and “Paris”. Each word has its own
          vector, called its direction. The note is also two numbers.
        </p>
        <CompareTable
          head={["Word", "Its direction"]}
          rows={[
            ["a", "(1, 0)"],
            ["Rome", "(0, 1)"],
            ["Paris", "(−1, 1)"],
          ]}
        />
        <p>
          A word&apos;s score is “multiply and add”: first number × first number, plus second × second. After layer 1 the note is (2, 0). So “Paris”
          scores (−1 × 2) + (1 × 0) = −2, “a” scores 2 and “Rome” scores 0. The notes after layers 2 and 3 are (1, 2) and (−1, 2).
        </p>
        <QuickCheck
          kind="predict"
          question="The finished model answers “Paris”. Using the note after layer 2, (1, 2), which word is on top?"
          options={["Paris: it is the final answer", "Rome", "a", "All three are tied"]}
          answer={1}
          explanation="Rome. The scores are a = 1, Rome = 2, Paris = −1 + 2 = 1. Halfway through, the model leans to the right kind of word but the wrong city. Check the table and figure below."
        />
        <p>
          To turn scores into percentages, raise the number e (about 2.718) to each score, then divide by the total. This step is called{" "}
          <strong>softmax</strong>.
        </p>
        <CompareTable
          head={["After layer", "Scores", "a", "Rome", "Paris"]}
          rows={[
            ["1", "2, 0, −2", "86.7%", "11.7%", "1.6%"],
            ["2", "1, 2, 1", "21.2%", "57.6%", "21.2%"],
            ["3", "−1, 2, 3", "1.3%", "26.5%", "72.1%"],
          ]}
          caption="Scores are listed in the order a, Rome, Paris."
        />
        <p>
          A vague filler word, then a wrong city, then the right one. Play it below and watch the note move towards the “Paris” arrow.
        </p>
        <NoteByLayer />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The running note", "residual stream", "h"],
            ["One direction per word", "unembedding matrix", "U"],
            ["A word's score before percentages", "logit", "u · h"],
            ["Reading the note early with the final word directions", "logit lens", "softmax(U h)"],
          ]}
        />
        <Formula
          label="Logit lens at layer l"
          tex={String.raw`p_l = \operatorname{softmax}(U h_l)`}
          where={[
            [String.raw`h_l`, "the note (residual stream) after layer l"],
            [String.raw`U`, "one row per word: that word's direction"],
            [String.raw`p_l`, "the percentages you would get if the model stopped here"],
          ]}
        >
          <strong>In words:</strong> multiply and add the note with every word direction, then turn the scores into percentages. At layer 3, “Paris”
          gets (−1 × −1) + (1 × 2) = 3.
        </Formula>
        <p>
          The word “residual” means that each layer <em>adds</em> to the note instead of replacing it: new note = old note + what the layer wrote.
          The <strong>logit lens</strong> was introduced in a 2020 blog post by the pseudonymous author nostalgebraist.
        </p>
        <CodeBlock title="The logit lens of the toy, in NumPy" code={LENS_CODE} output={LENS_OUTPUT} />
        <Callout kind="note" title="Going deeper: a real model">
          <p>
            A real note has hundreds or thousands of numbers, and there are tens of thousands of tokens. A real logit lens also applies the
            model&apos;s final normalisation step (which rescales the note) before U. Early layers can give nonsense, because they may write the note
            in a form the final step does not expect. The <strong>tuned lens</strong> (Belrose and colleagues, 2023) learns a small correction for
            each layer.
          </p>
        </Callout>
      </Section>

      <Section id="attention" title="Attention maps: where did a head look?" eyebrow="Core">
        <p>
          Imagine watching a student&apos;s eyes while they answer a question. You see which line of the page they looked at. You do not learn what
          they did with it.
        </p>
        <p>
          For each token, an attention head shares out 100% over that token and the earlier ones. A big share means “I took a lot from here”. The
          grid of all these shares is the <strong>attention map</strong>.
        </p>
        <Formula
          label="What one head moves"
          tex={String.raw`\text{new}_i = \sum_{j \le i} a_{ij}\, v_j, \qquad \sum_{j \le i} a_{ij} = 1`}
          where={[
            [String.raw`a_{ij}`, "the share token i gives to token j (the number in the map)"],
            [String.raw`v_j`, "what token j offers, called its value"],
            [String.raw`\textstyle\sum`, "add up over the earlier tokens and itself"],
          ]}
        >
          <strong>In words:</strong> the head mixes what the words offer, using the shares. A large share of an empty value adds nothing.
        </Formula>
        <p>
          In the toy below, earlier layers have already copied the “Eiffel” information into the notes of “Tower” and “is”. So the last word can get
          it from several places. Switch between patterns A and B. Then blank out words to find which one matters.
        </p>
        <AttentionTwoWays />
        <Trap
          title="“the head looked hardest at this word, so this word is the reason”"
          wrong="Pattern A puts 70% on “Eiffel” and pattern B puts 5% on it, so “Eiffel” matters only in pattern A."
          right="Blank “Eiffel”: the chance of “Paris” falls from 91.7% to 26.9% in both patterns. Test the word, do not only read the map."
          why="The information had already been mixed into other words, so a head can collect it from them."
        />
        <p>
          Researchers have argued about this. Jain and Wallace (2019), in “Attention is not Explanation”, studied language-processing models,
          mostly recurrent networks with attention (not transformers). They often found very different attention patterns that gave nearly the same answer. Wiegreffe and
          Pinter (2019) replied in “Attention is not not Explanation”: it depends on what you mean by explanation, and a different pattern must be
          tested fairly before it counts. A safe summary: an attention map is a clue about where information moved, not proof of why the model
          answered.
        </p>
        <p>
          Also remember the size of the machine. A real model has many heads in every layer, plus other parts. One head is one small piece, and what
          it moves was already mixed by earlier layers.
        </p>
      </Section>

      <Section id="probes" title="Probes: is the information in there?" eyebrow="Core">
        <p>
          A doctor can read your temperature with a thermometer. The reading tells that the body carries that signal. It does not say which of your
          actions depend on it.
        </p>
        <p>
          A <strong>probe</strong> is a tiny classifier that you train on the model&apos;s inner numbers. These inner numbers are called{" "}
          <strong>activations</strong>. The model is frozen: only the probe learns.
        </p>
        <ul>
          <li>Run many sentences through the model and save the note at one layer.</li>
          <li>Label each sentence, for example “past tense or not”, “happy or unhappy”, “is it a city?”.</li>
          <li>Train logistic regression from the saved notes to the labels.</li>
          <li>Score it on new sentences. A high score means the property can be read from that layer.</li>
        </ul>
        <p>
          A good score has two traps. First, a strong probe can learn the task by itself. <strong>Control tasks</strong> (Hewitt and Liang, 2019)
          check for that: give every word a random fixed label and train the same probe again. If it learns the nonsense labels nearly as well, its
          real score says little. The gap between the two scores is called <strong>selectivity</strong>. Small, simple probes are usually preferred.
        </p>
        <p>Second, readable does not mean used. You will see a cell like that in the next figure.</p>
        <Trap
          title="“the probe finds it with 95% accuracy, so the model uses it”"
          wrong="A probe reads “is it a city?” from layer 3, so the model decides its next word using city-ness."
          right="The information is present at layer 3. To claim it is used, change or remove it and check that the output changes."
          why="A note can carry leftovers that no later step ever reads."
        />
      </Section>

      <Section id="patching" title="Activation patching: change it and see" eyebrow="Core">
        <p>
          You have two radios, one working and one broken. Move one part at a time from the good one into the broken one. The part that brings the
          sound back is the one that mattered.
        </p>
        <p>
          Do the same with two runs of a model. Run 1 reads “The Eiffel Tower is in” and says Paris. Run 2 reads “The Roman Colosseum is in” and says
          Rome. Copy one inner note from run 1 into run 2, then let run 2 finish. This is <strong>activation patching</strong>, also called{" "}
          <strong>causal tracing</strong> (Meng and colleagues, 2022, used a version of it to locate facts).
        </p>
        <p>
          In the toy, each cell holds one number for one word after one layer. Layer 1 combines the two name words at the third word (the{" "}
          <strong>subject</strong>, what the sentence is about). Layer 3 carries the result to the last word.
        </p>
        <QuickCheck
          kind="predict"
          question="In run 2, you copy run 1's note for the subject word “Tower” after layer 3, when it clearly says Paris (+2). What happens to run 2's answer?"
          options={["It flips to Paris", "It stays Rome", "It becomes 50 / 50", "The network stops working"]}
          answer={1}
          explanation="It stays Rome. Layer 3 had already read the subject word and moved the fact to the last word. The number is still there, and a probe could read it, but nothing uses it any more. Try it below."
        />
        <PatchLab />
        <p>
          The pattern is the point: the fact sits at the subject word early, then moves to the last word. Copying a single name word at the start
          gets only halfway, because the other half of the name still says Rome.
        </p>
        <Formula
          label="How much of the answer did the patch bring back?"
          tex={String.raw`\text{recovered} = \frac{P_{\text{patched}} - P_{\text{run 2}}}{P_{\text{run 1}} - P_{\text{run 2}}}`}
          where={[
            [String.raw`P_{\text{run 1}}`, "chance of “Paris” in run 1"],
            [String.raw`P_{\text{run 2}}`, "chance of “Paris” in run 2, untouched"],
            [String.raw`P_{\text{patched}}`, "chance of “Paris” in run 2 after copying"],
          ]}
        >
          <strong>In words:</strong> 0 means the patch did nothing, 1 means it brought everything back. A halfway cell: (50 − 1.8) ÷ (98.2 − 1.8) =
          0.5.
        </Formula>
        <p>
          Papers often call run 1 the <strong>clean</strong> run and run 2 the <strong>corrupted</strong> run.
        </p>
        <p>
          Patching is a <em>test</em>, not only a look: you change something inside and measure what happens. Engineers call this an{" "}
          <strong>intervention</strong>. A group of parts that together do one job is called a <strong>circuit</strong>.
        </p>
        <p>
          The classic small circuit is the <strong>induction head</strong> (Olsson and colleagues, 2022). In text like “A B … A”, it finds the
          earlier A, looks at what came after it, and predicts B. It is one reason models can continue a pattern from their prompt.
        </p>
      </Section>

      <Section id="features" title="One neuron, many meanings" eyebrow="Advanced">
        <p>
          A small kitchen has two shelves and three kinds of jars. Some jars must share a shelf. A <strong>neuron</strong> is one number in a layer,
          and models often have more ideas to store than neurons. So one neuron reacts to unrelated things. This is called being{" "}
          <strong>polysemantic</strong> (“many meanings”).
        </p>
        <p>
          The likely trick is <strong>superposition</strong>: store each idea as its own direction, even though the directions overlap. Here are three
          ideas in two numbers: A = (1, 0), B = (0, 1), C = (−1, −1). The note is the sum of the ideas that are on. To read an idea, multiply and add
          the note with its direction.
        </p>
        <CompareTable
          head={["Ideas on", "Note", "Read A", "Read B", "Read C"]}
          rows={[
            ["B", "(0, 1)", "0", "1", "−1"],
            ["A, B", "(1, 1)", "1", "1", "−2"],
            ["A, C", "(0, −1)", "0", "−1", "1"],
          ]}
          caption="A reading above 0.5 counts as “on”."
        />
        <p>
          The first two rows are right. The third loses A: C overlaps it and cancels it. Superposition works well only when few ideas are on at the
          same time. That property is called <strong>sparsity</strong>. Below are five ideas in two numbers. Try one idea, then two that are not
          next to each other.
        </p>
        <TooManyIdeas />
        <p>
          A <strong>sparse autoencoder</strong> (SAE) tries to undo the squeeze. It is a small extra network that rewrites each note as a much longer
          list of numbers, called <strong>features</strong>, of which only a few are above zero. Adding up those features&apos; directions must give
          back the note. Bricken and colleagues (2023) showed this on a tiny model, and Templeton and colleagues (2024) on a large Claude model.
          Many features turned out to have readable meanings.
        </p>
        <Formula
          label="Sparse autoencoder training goal"
          tex={String.raw`\hat h = \sum_i f_i\, d_i + b, \qquad \text{loss} = \lVert h - \hat h \rVert^2 + \lambda \sum_i \lvert f_i \rvert`}
          where={[
            [String.raw`h,\ \hat h`, "the real note and the rebuilt note"],
            [String.raw`f_i`, "how strongly feature i is on (zero or more)"],
            [String.raw`d_i`, "the direction of feature i (learned)"],
            [String.raw`b`, "a fixed starting vector (the bias)"],
            [String.raw`\lambda`, "lambda: how much we charge for switching features on"],
          ]}
        >
          <strong>In words:</strong> rebuild the note well, but pay a fee for every bit of feature you use. The fee (called an{" "}
          <strong>L1 penalty</strong>) pushes most features to zero.
        </Formula>
        <p>
          Features also allow <strong>steering</strong>: add a feature&apos;s direction to the note while the model runs, and its text moves towards
          that idea.
        </p>
        <Callout kind="note" title="Going deeper: what SAEs do not give you">
          <p>
            The rebuilt note is not exact, so something is left out. The features you find depend on the size of the list and on λ. A feature&apos;s
            name is a human&apos;s guess from examples, so check it by steering or removing it. The toy reader above is simpler than a real SAE: it
            knows the five directions and tries every small set.
          </p>
        </Callout>
      </Section>

      <Section id="ask" title="Why not ask the model?" eyebrow="Advanced">
        <p>
          Ask a friend why they chose a phone. You get a neat reason. The true cause may be an advert they saw yesterday.
        </p>
        <p>
          A <strong>chain of thought</strong> is the step-by-step text a model writes before its answer. It sounds like a reason, but it need not be
          the real reason. The property we want is called <strong>faithfulness</strong>: the explanation matches what actually drove the answer.
        </p>
        <p>
          Turpin and colleagues (2023) gave models a few solved multiple-choice examples where the right answer was always “(A)”. On new questions
          the models&apos; answers shifted towards “(A)”. The written reasoning defended the choice and did not mention the pattern. Written
          reasoning is still useful to read, but treat it as a claim to test.
        </p>
      </Section>

      <Section id="choose" title="Which tool, when?" eyebrow="Summary">
        <p>Start at the top (cheap and weak) and go down only when you need stronger evidence.</p>
        <CompareTable
          head={["Tool", "Shows", "Does not show"]}
          rows={[
            ["Ask the model", "A possible reason, in words", "That this reason drove the answer"],
            ["Attention map", "Where a head took information from", "That the word mattered"],
            ["Probe", "That information can be read from a layer", "That the model uses it"],
            ["Logit lens", "The best guess if it stopped at this layer", "How or why the guess changed"],
            ["Activation patching", "That a place affects the answer, on these inputs", "What happens on other inputs, or every path used"],
            ["Sparse features", "Readable pieces inside a note; can be steered", "All of the note, or guaranteed true names"],
          ]}
          caption="From cheap and weak to expensive and strong. The order is a rough guide."
        />
        <p>
          For pictures, the matching tool is in <Link href="/interpretability/saliency-gradcam">saliency and Grad-CAM</Link>.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the residual stream?", back: "The running list of numbers for each token. Every layer reads it and adds to it." },
            { front: "What is the logit lens?", back: "Apply the final word directions to the note of a middle layer:\np = softmax(U h). It shows the guess at that depth." },
            { front: "Note (1, 2), word direction (−1, 1). Score?", back: "(−1 × 1) + (1 × 2) = 1." },
            { front: "Formula for “how much a patch recovered”?", back: "(P patched − P run 2) ÷ (P run 1 − P run 2). 0 = nothing, 1 = everything. Run 1 is “clean”, run 2 “corrupted”." },
            {
              front: "Why can very different attention maps give the same answer?",
              back: "Earlier layers copy information into several tokens, so a head can collect it from different places.",
            },
            {
              front: "Why does superposition need sparsity?",
              back: "The directions overlap. With few ideas on, there is little interference. With many on, they blur or cancel each other.",
            },
            {
              front: "A probe scores high. Does the model use that information?",
              back: "Not proven. It is only present. Change or remove it and check the output. Use a control task to check the probe itself.",
            },
            {
              front: "The chain of thought gives a reason. Is it why the model answered?",
              back: "Not necessarily. Models can be swayed by a hidden bias in the prompt and write reasons that never mention it.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/attention-transformers", title: "Attention and transformers", why: "How the shares in an attention map are computed." },
            { href: "/deep-learning/embeddings", title: "Embeddings", why: "The same idea that meaning can be a direction in a list of numbers." },
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "The usual model inside a probe." },
            { href: "/interpretability/saliency-gradcam", title: "Saliency and Grad-CAM", why: "The same question for images: does a bright map prove that it mattered?" },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Residual stream", body: "The running note. Each layer adds to it, so you can read it halfway." },
            { title: "Logit lens", body: "softmax(U h) at a middle layer. A rough early view; the tuned lens corrects each layer." },
            { title: "Attention maps", body: "Where information was taken from. A clue, not proof that a word mattered." },
            { title: "Probes", body: "A small classifier on frozen activations. Shows presence, not use. Check selectivity with control tasks." },
            { title: "Patching", body: "Copy activations between runs and measure the change. A causal test, limited to the inputs you chose." },
            { title: "Superposition and SAEs", body: "More ideas than neurons, stored as overlapping directions. SAEs split a note into a few active features." },
            { title: "Self-explanations", body: "Chain of thought can be unfaithful. Test it, do not trust it." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Does an attention map explain a transformer's prediction?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> only partly. It shows where information was taken from, not what mattered.
                </p>
                <p>
                  The weights ignore how large or useful each value vector is, later layers transform the result, and information is already mixed
                  across positions. Jain and Wallace (2019) found different attention distributions with nearly the same output; Wiegreffe and Pinter
                  (2019) argued that the conclusion depends on the definition of explanation and on fairer tests. To claim importance, remove it (ablate) or patch it.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What is the logit lens and what are its limits?",
            a: (
              <p>
                <strong>In short:</strong> it reads the model&apos;s half-finished guess. You apply the final normalisation and unembedding to the
                residual stream of a middle layer. It is cheap and needs no training. But middle layers need not use the same coordinates as the last
                one, so early readings can mislead. The tuned lens learns a per-layer mapping. It is also a look, not a causal test.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A linear probe gets 95% accuracy for part of speech at layer 6. What can you conclude?",
            a: (
              <p>
                <strong>In short:</strong> the information is linearly readable there. You cannot conclude that the model uses it. Compare with simple
                baselines (the word embedding alone, a randomly initialised model) and with a control task to see how much the probe learned by
                itself. To test use, remove the probed direction or patch it and measure the behaviour.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you find where a model stores the fact that the Eiffel Tower is in Paris?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> activation patching.
                </p>
                <p>
                  Build a pair of prompts that differ only in the subject and have the same number of tokens. Run both and save activations. Copy one
                  activation at a time (each layer and position) from the Eiffel run into the other run, and measure how far the probability or logit
                  difference moves back. Repeat over many prompt pairs. Typically the subject tokens matter in earlier layers and the last token in
                  later ones. A location that matters is where the fact is used on these prompts, not a proof that it is stored only there.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is an induction head?",
            a: (
              <p>
                An attention head that completes repeated patterns: after “A B … A” it attends to the token that followed the earlier A and raises the
                score of B. It needs at least two layers working together, typically a previous-token head feeding the induction head. Olsson and
                colleagues (2022) linked their formation to a jump in in-context learning, with the strongest causal evidence in small models.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why are individual neurons often not interpretable, and what do sparse autoencoders do about it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the model packs more features than it has neurons, so one neuron takes part in many.
                </p>
                <p>
                  This is superposition: features are non-orthogonal directions (not at right angles), affordable because each is rarely active. An
                  SAE learns an overcomplete dictionary (more directions than the note has numbers) with an L1 or top-k sparsity constraint and
                  reconstructs the activation from a few of them. Judge it by reconstruction error, sparsity, how much the model&apos;s loss changes
                  when you substitute the reconstruction, and whether features hold up under steering or removal.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A reasoning model explains its answer step by step. Can you use that as an audit trail?",
            a: (
              <p>
                <strong>In short:</strong> not on its own. The text can be unfaithful: Turpin and colleagues (2023) showed that a planted bias changed
                answers while the written reasoning never mentioned it. Test faithfulness: change the suspected cue and see whether the answer moves,
                edit or cut the reasoning and see whether the answer follows, and keep separate checks on inputs and outputs.
              </p>
            ),
          },
        ]}
      />
      <p>
        More ways an explanation can mislead: <Link href="/interpretability/explanation-traps">explanation traps</Link>. For any tool above, ask what
        it would have shown if your story were wrong.
      </p>
    </>
  );
}
