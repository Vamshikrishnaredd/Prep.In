import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { KlPenaltyFigure, NextTokenLossFigure, PreferenceLossFigure, ScalingFigure, SftMaskFigure } from "./widgets/llm-training";

function StagesPicture() {
  return (
    <svg viewBox="0 0 260 214" role="img" aria-label="Three stacked training stages: pretraining, supervised fine-tuning, preference training" className="h-auto w-full max-w-sm">
      <rect x="10" y="8" width="240" height="52" rx="8" fill="#e8f1fc" stroke="#257de0" />
      <text x="20" y="28" fontSize="11" fontWeight="700" fill="#18181b">1. Pretraining</text>
      <text x="20" y="46" fontSize="10" fill="#3f3f46">predict the next token on huge text</text>
      <path d="M130 62 L130 76 M124 70 L130 78 L136 70" stroke="#71717a" strokeWidth="2" fill="none" />
      <rect x="10" y="80" width="240" height="52" rx="8" fill="#fdeee6" stroke="#f47230" />
      <text x="20" y="100" fontSize="11" fontWeight="700" fill="#18181b">2. Fine-tuning (SFT)</text>
      <text x="20" y="118" fontSize="10" fill="#3f3f46">copy good answers to instructions</text>
      <path d="M130 134 L130 148 M124 142 L130 150 L136 142" stroke="#71717a" strokeWidth="2" fill="none" />
      <rect x="10" y="152" width="240" height="52" rx="8" fill="#e6f4ea" stroke="#008a17" />
      <text x="20" y="172" fontSize="11" fontWeight="700" fill="#18181b">3. Preferences</text>
      <text x="20" y="190" fontSize="10" fill="#3f3f46">prefer the answer people like (A or B)</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          How does a new cook become a good one? They read recipes, copy an expert, then learn which of two dishes people liked more. A large
          language model (LLM), the kind of AI behind chat assistants, is trained in three stages like these. This lesson shows what each
          stage teaches and how the learning is scored.
        </p>
      </Lead>

      <BigIdea
        hook="First it learns what text looks like (pretraining). Then how to answer (fine-tuning). Then which answers people like (preference training)."
        because="Each stage starts from the weights (the model's learned numbers) left by the one before, and nudges them with new data. Knowledge is mostly laid down in stage 1. Stages 2 and 3 mostly shape behaviour."
        mnemonic="Read, Copy, Choose: read the internet, copy good answers, choose the better one."
      >
        <StagesPicture />
      </BigIdea>

      <Section id="by-hand" title="A guessing game with points lost" eyebrow="Start here">
        <p>
          Play a game: guess the next word in “The sky is ___”. A computer model does not name one word. It gives every word a chance, and
          here it gives <strong>blue</strong> 0.5 and <strong>green</strong> 0.1. Then you reveal the real word, <strong>blue</strong>.
        </p>
        <p>
          The model loses points: take the chance it gave the right word and press “ln” on a calculator, then drop the minus sign. A chance of
          1 costs 0. A chance of 0.5 costs 0.69. Lower is better.
        </p>
        <QuickCheck
          kind="predict"
          question="Another model gave “blue” only 0.1, five times less than 0.5. What does it lose?"
          options={["3.45: five times 0.69", "2.30: a bit over three times 0.69", "1.39: twice 0.69", "0.10: the chance itself"]}
          answer={1}
          explanation="2.30. The cost does not grow in step with the chance. It climbs slowly at first and very steeply when the right word was given almost no chance."
        />
        <CompareTable
          head={["Chance for blue", "Points lost"]}
          rows={[
            ["1", "0"],
            ["0.5", "0.69"],
            ["0.1", "2.30"],
          ]}
        />
        <p>
          Now picture the three stages as learning to cook. First, read every cookbook. Next, copy a good cook’s plates. Last, hear which of
          your two plates tasted better.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A word, or a piece of a word", "token"],
            ["Points lost for one guess", "loss (cross-entropy)"],
            ["Reading every cookbook", "pretraining"],
            ["Copying a good cook’s plates", "supervised fine-tuning (SFT)"],
            ["Hearing which plate tasted better", "preference training"],
          ]}
        />
      </Section>

      <Section id="pretraining" title="Stage 1: pretraining, guess the next token" eyebrow="Basics">
        <p>
          A <strong>token</strong> is a chunk of text, often a word or part of a word. Pretraining plays your sky game again and again. Show
          the model some text, hide the next token, and ask it to guess. It gives a probability (a chance) to every token in its{" "}
          <strong>vocabulary</strong>, the list of all tokens it knows. We then look at the chance it gave the token that really came next.
        </p>
        <p>
          The score for one guess is <Tex>{String.raw`-\ln p`}</Tex>, where <Tex>p</Tex> is the chance given to the correct token. A chance of
          1 gives a loss of 0. A tiny chance gives a large loss. This is called <strong>cross-entropy loss</strong>. We average it over every
          position in the text.
        </p>
        <Formula
          tex={String.raw`\mathcal{L} = -\frac{1}{T}\sum_{t=1}^{T} \ln p_\theta\!\left(x_t \mid x_1,\dots,x_{t-1}\right)`}
          label="Pretraining loss (next-token cross-entropy)"
          where={[
            [String.raw`\mathcal{L}`, "the loss: the average points lost"],
            ["x_t", "the real token at position t"],
            ["x_1,\\dots,x_{t-1}", "all the tokens before it"],
            ["p_\\theta(\\dots)", "the chance the model gives x_t after seeing the earlier ones"],
            [String.raw`\theta`, "the model's weights"],
            [String.raw`\ln`, "the natural logarithm, the “ln” button"],
            [String.raw`\textstyle\sum`, "add up over all positions"],
            ["T", "number of positions in the text"],
          ]}
        >
          <strong>In words:</strong> take −ln of the right token’s chance at each position, add them, and divide by the number of positions.
          Two guesses with chances 0.5 and 0.1 give (0.69 + 2.30) ÷ 2 ≈ 1.50.
        </Formula>
        <p>
          A model that knows nothing gives every token the same chance, <Tex>{String.raw`1/V`}</Tex>, where <Tex>V</Tex> is the vocabulary
          size. So its loss is <Tex>{String.raw`\ln V`}</Tex>. With 50,000 tokens that is about 10.8. Training drives it far lower. Try it: the
          figure uses a toy vocabulary of 20 words, so a pure guess costs ln 20 ≈ 3.00.
        </p>
        <NextTokenLossFigure />
        <Callout kind="intuition" title="Why guessing the next word is not a small task">
          To guess the next word well, the model has to learn grammar: after “the cat” usually comes a verb, not “the”. It has to learn facts: after “the capital of France is” comes “Paris”. It has to pick up reasoning patterns: after “2 + 2 =” comes “4”. The game is simple, but doing well needs a lot of knowledge about the world. So one goal, practised on trillions of tokens, gives a model that can do many tasks.
        </Callout>
        <Callout kind="note" title="No database inside">
          The model keeps no copy of the text to search through. What remains are the weights, which hold patterns that helped to predict text. When it answers, it predicts one token at a time from those patterns. (It can still memorise some passages that it saw many times.)
        </Callout>
      </Section>

      <Section id="base-model" title="The limit: a base model only continues text" eyebrow="Basics">
        <p>
          After stage 1 you have a <strong>base model</strong>. It is very good at continuing text, but nobody ever asked it to follow instructions. On the internet, a question is often followed by more questions, not by an answer. Think of a quiz page or a forum list.
        </p>
        <QuickCheck
          kind="predict"
          question="A base model is given the text: What is the capital of France? What is it most likely to output?"
          options={[
            "Paris, always, because it knows the fact",
            "More text that looks like what usually follows a question, for example more quiz questions",
            "An error, because it was not given an instruction",
            "A polite refusal",
          ]}
          answer={1}
          explanation="A base model only continues text in the most likely way. After a question, the most likely continuation on the web is often another question. A large base model may sometimes answer, but it will not do so reliably. That gap is exactly what stage 2 closes."
        />
        <CodeBlock
          lang="text"
          title="Illustration only: what a base model might do (made-up example, not real model output)"
          code={`Prompt:     What is the capital of France?
Base model: What is the capital of Germany?
            What is the capital of Italy?
            What is the capital of Spain?

Prompt:     What is the capital of France?   (after instruction tuning)
Instruct:   The capital of France is Paris.`}
        />
        <Trap
          title="LLMs look answers up in a database"
          wrong="The model finds a stored page about France and copies the answer from it."
          right="The model predicts the next token from patterns in its weights. 'Paris' gets a high chance after 'The capital of France is'."
          why="This is why a model can be fluent and wrong. Fetching real documents and giving them to the model is a separate add-on, called retrieval (RAG)."
        />
      </Section>

      <Section id="sft" title="Stage 2: supervised fine-tuning (SFT)" eyebrow="Core">
        <p>
          This is copying the good cook. <strong>Supervised fine-tuning</strong>, also called <strong>instruction tuning</strong>, keeps training the base model on a smaller set of examples. Each is a pair: an instruction and a good response, written or checked by people. The loss is the same next-token cross-entropy as before. The model learns the shape of a conversation, and that a helpful answer follows an instruction.
        </p>
        <p>
          One detail matters: the loss is computed <strong>only on the response tokens</strong>. The model still reads the instruction, but it is masked out (left out) of the loss. We want the model to learn to write answers, not to imitate what users type. Flip the toggle and watch what changes.
        </p>
        <SftMaskFigure />
        <Callout kind="tip" title="What SFT changes">
          SFT mostly changes behaviour and format: follow the instruction, answer in the right style, stop at the right place. It usually does not need to teach new facts, because the base model already has many of them. A small, clean dataset is often enough, because the model mainly learns to use what it already knows.
        </Callout>
      </Section>

      <Section id="preferences" title="Stage 3: learning from preferences" eyebrow="Core">
        <p>
          After SFT the model answers, but not always in the way people like best. It can be too long, too confident, or unsafe. Writing the perfect answer for every question is hard. Looking at two answers and saying which is better is easy. So we collect <strong>comparisons</strong>: for one prompt (the user’s message), two answers A and B, and a note of which one people prefer. (Another model can also give the verdict; that is called AI feedback.)
        </p>
        <SubHeading>The reward model</SubHeading>
        <p>
          We train a <strong>reward model</strong>. It is a second network, like a food judge, that reads a prompt and an answer and gives one score r. We want the preferred answer to get the higher score. The <strong>Bradley–Terry model</strong> turns the gap between two scores into a chance that A is preferred. It does this with the <strong>sigmoid</strong>, an S-shaped curve that squeezes any number into 0 to 1.
        </p>
        <Formula
          tex={String.raw`P(A \succ B) = \sigma(r_A - r_B) = \frac{1}{1 + e^{-(r_A - r_B)}}, \qquad \mathcal{L}_{\text{RM}} = -\ln \sigma\!\left(r_{\text{chosen}} - r_{\text{rejected}}\right)`}
          label="Reward-model training"
          where={[
            ["P(A \\succ B)", "the chance that A is preferred over B"],
            ["r_A, r_B", "the reward model's scores for answers A and B"],
            ["\\sigma", "the sigmoid, which turns any gap into a chance between 0 and 1"],
            ["e", "a fixed number, about 2.718"],
            [String.raw`\mathcal{L}_{\text{RM}}`, "the reward model's loss"],
            [String.raw`r_{\text{chosen}}, r_{\text{rejected}}`, "scores of the answer people picked and the one they did not"],
            [String.raw`\ln`, "natural logarithm"],
          ]}
        >
          <strong>In words:</strong> subtract the scores, squeeze the gap into a chance, then lose −ln of the chance given to the picked answer.
          A gap of 2 gives a chance of about 0.88 and a loss of 0.13. A gap of 0 gives 0.5 and 0.69, the same cost as your sky guess.
        </Formula>
        <p>
          Equal scores give a probability of 0.5, a coin flip. A bigger gap gives a more confident preference. Only the gap matters, not the scores themselves.
        </p>
        <QuickCheck
          kind="predict"
          question="We want the reward model to say P(A preferred) = 0.88. What should the score gap r_A − r_B be?"
          options={["0.88", "About 1.99", "About 8.8", "0.12"]}
          answer={1}
          explanation="Undo the sigmoid: gap = ln(0.88 / 0.12) ≈ 1.99. The gap is the log-odds, the ln of “chance it is” over “chance it is not”. Drag the slider in the figure below to see how fast the chance levels off near 1."
        />
        <PreferenceLossFigure />
        <SubHeading>RLHF: use the reward to improve the model</SubHeading>
        <p>
          <strong>RLHF</strong> (reinforcement learning from human feedback) has three steps. First, start from the SFT model. Second, train the reward model on the comparisons above. Third, let the model write answers and have the reward model score them. A <strong>reinforcement-learning</strong> method (learning by trying and getting a score) then changes the model so its answers score higher. PPO (proximal policy optimization) is the classic choice.
        </p>
        <p>
          If we only chased the score, the model would learn to exploit the judge. The reward model is a stand-in built from limited comparisons, so it has blind spots. For example, it may love long, flattering, confident-sounding answers. Chasing the score into those blind spots is called <strong>reward hacking</strong>. To limit it we subtract a penalty, the <strong>KL divergence</strong>. It is 0 when the new model and the SFT model give the same chances, and grows as they move apart. The new model is trained to make this as large as possible:
        </p>
        <Formula
          tex={String.raw`\mathbb{E}_{y \sim \pi_\theta}\!\left[\, r(x, y) \,\right] \;-\; \beta \, \mathrm{KL}\!\left(\pi_\theta \,\|\, \pi_{\text{SFT}}\right)`}
          label="The RLHF objective"
          where={[
            [String.raw`\mathbb{E}_{y \sim \pi_\theta}`, "the average over answers y that the new model writes"],
            ["r(x, y)", "the reward score for answer y to prompt x"],
            ["\\pi_\\theta", "the model being trained (called the policy)"],
            ["\\pi_{\\text{SFT}}", "the SFT model, kept unchanged (frozen) as the anchor"],
            [String.raw`\mathrm{KL}`, "how far the new model's chances are from the anchor's"],
            ["\\beta", "how strongly we punish moving away"],
          ]}
        >
          <strong>In words:</strong> average score minus a fine for drifting. With β = 0.2, a model scoring 2.0 with KL 0.5 gets 2.0 − 0.1 = 1.9.
          One scoring 2.3 with KL 4 gets 2.3 − 0.8 = 1.5, so the safer model wins.
        </Formula>
        <KlPenaltyFigure />
        <Trap
          title="RLHF is how the model learns facts"
          wrong="Humans rank answers, so the model learns what is true from the rankings."
          right="Facts and skills come mostly from pretraining. Preference training shapes style, helpfulness, tone and refusals."
          why="Comparisons carry little information about the world compared with trillions of tokens of text. Raters can even prefer a confident wrong answer, which is one reason hallucination (confidently making things up) is not fixed by RLHF alone."
        />
        <SubHeading>DPO: skip the reward model</SubHeading>
        <p>
          <strong>DPO</strong> (direct preference optimization) reaches a similar goal with a simpler recipe. It skips the reward model and the reinforcement learning. It trains the model straight on the preference pairs with one loss, like a “pick the right one” quiz. The frozen SFT model is the reference.
        </p>
        <Formula
          tex={String.raw`\mathcal{L}_{\text{DPO}} = -\ln \sigma\!\left(\beta\left[\ln\frac{\pi_\theta(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \ln\frac{\pi_\theta(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)}\right]\right)`}
          label="DPO loss"
          where={[
            [String.raw`\mathcal{L}_{\text{DPO}}`, "the DPO loss"],
            ["x", "the prompt"],
            ["y_w, y_l", "the preferred (winning) and rejected (losing) answers"],
            ["\\pi_\\theta(y \\mid x)", "chance the new model gives answer y"],
            ["\\pi_{\\text{ref}}", "the frozen SFT model"],
            [String.raw`\beta`, "a strength setting"],
            [String.raw`\sigma,\ \ln`, "sigmoid and natural logarithm, as above"],
          ]}
        >
          <strong>In words:</strong> compare how much more likely each answer became, then score the gap. Take β = 1 to keep it easy. If the
          winner is now twice as likely and the loser half as likely, the gap is ln 2 − ln 0.5 = 1.39. The sigmoid gives 0.8, so the loss is
          0.22. At the start nothing has moved, so the loss is 0.69.
        </Formula>
        <p>
          It looks like the reward-model loss, with the score replaced by how much more likely the new model makes an answer than the reference does. It keeps the idea of the KL penalty (stay close to the reference). It is usually more stable and cheaper, with no answer-writing loop and no separate reward model. RLHF is still used when you want fresh answers from the current model, or a reward that is more than “A beat B”.
        </p>
      </Section>

      <Section id="scale" title="Scale: how much compute and data?" eyebrow="Advanced">
        <p>
          Pretraining is by far the most expensive stage. Researchers found that loss falls smoothly and predictably as you add parameters (weights), data and compute (computer work). The pattern is a <strong>power law</strong>: a straight line when both axes count in steps of ×10 (a log-log plot). So teams can forecast how good a big model will be from small experiments.
        </p>
        <p>
          Two rules of thumb are worth knowing. First, <strong>training compute</strong> is counted in FLOPs (floating-point operations: single sums or multiplications). It is approximately
        </p>
        <Formula
          tex={String.raw`C \approx 6\,N\,D`}
          label="Training compute (standard approximation)"
          where={[
            ["C", "training compute, in FLOPs"],
            [String.raw`\approx`, "is about"],
            ["N", "number of parameters"],
            ["D", "number of training tokens"],
          ]}
        >
          <strong>In words:</strong> six times the parameters times the tokens. For 7 billion parameters and 140 billion tokens: 6 × 7×10⁹ ×
          1.4×10¹¹ ≈ 5.9×10²¹ FLOPs.
        </Formula>
        <p>
          The 6 is about 2 FLOPs per parameter per token for the forward pass (making the guess) and about 4 for the backward pass (working out how to change the weights). Second, take a fixed compute budget. The 2022 <strong>Chinchilla</strong> study found that parameters and data should grow together, at roughly <strong>20 training tokens per parameter</strong>. Many earlier large models were under-trained: too big for the data they saw. Try different sizes below.
        </p>
        <ScalingFigure />
        <Callout kind="note" title="Going deeper: compute-optimal is not the only goal">
          The 20-to-1 rule minimises loss for a fixed training budget. But a model is trained once and used millions of times, so teams often train a smaller model on far more tokens than 20 per parameter. It costs more to train but is cheaper to run.
        </Callout>
      </Section>

      <Section id="pipeline" title="The whole pipeline side by side" eyebrow="Summary">
        <CompareTable
          caption="Data sizes are rough orders of magnitude, not exact figures for any one model."
          head={["Stage", "Data", "Objective", "What it mostly changes", "Relative data size"]}
          rows={[
            ["1. Pretraining", "Web pages, books, code (raw text)", "Next-token cross-entropy on every token", "Knowledge and skills: grammar, facts, code, reasoning patterns", "Largest: trillions of tokens"],
            ["2. SFT", "(instruction, good response) pairs", "Same loss, on response tokens only", "Behaviour and format: follows instructions, chat style", "Small: thousands to hundreds of thousands of examples"],
            ["3. Preferences (RLHF or DPO)", "Comparisons: answer A vs answer B", "Reward − β × KL (RLHF) or the DPO loss", "Which answers people prefer: helpful, safe, well-toned", "Small to medium: tens to hundreds of thousands of pairs"],
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer aloud first, then check it.</p>
        <RecallCards
          cards={[
            { front: "What is the loss for one position in pretraining?", back: "−ln p(correct next token), averaged over all positions. A uniform guess over V tokens gives ln V (ln 20 ≈ 3.0)." },
            { front: "Bradley–Terry: P(A preferred over B)?", back: "σ(r_A − r_B). Equal scores give 0.5. If a human picked A, the loss is −ln σ(r_A − r_B)." },
            { front: "Compute-optimal rule of thumb and training FLOPs?", back: "About 20 tokens per parameter (Chinchilla). FLOPs ≈ 6 × N × D. Example: 7B params, 140B tokens → about 5.9×10²¹ FLOPs." },
            { front: "Why mask the prompt tokens in SFT?", back: "We want the model to learn to write good answers, not to imitate user text. Loss on the response only keeps all the learning signal on the behaviour we want." },
            { front: "Why does RLHF add a KL penalty to the SFT model?", back: "Without it the model exploits blind spots in the reward model (reward hacking) and drifts into odd text. The penalty keeps it close to the SFT model." },
            { front: "Do LLMs look answers up in a database?", back: "No. The weights hold patterns learned in training, and each token is predicted from the context. Retrieval (RAG) is a separate add-on." },
            { front: "Is RLHF how the model learns facts?", back: "Mostly no. Facts and skills come from pretraining. Preference training shapes style, helpfulness and refusals." },
            { front: "P(A preferred) should be 0.88. What is r_A − r_B?", back: "ln(0.88 / 0.12) ≈ 1.99. The gap is the log-odds, the inverse of the sigmoid." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/loss-functions", title: "Loss functions", why: "Cross-entropy and −ln p are the heart of pretraining and of the reward-model loss." },
            { href: "/deep-learning/transformer-end-to-end", title: "The transformer end to end", why: "The network whose weights all three stages are training." },
            { href: "/gen-ai/fine-tuning-lora", title: "Fine-tuning and LoRA", why: "How to run SFT cheaply by training small add-on weights." },
            { href: "/gen-ai/prompting", title: "Prompting", why: "What you can do with the model after training, without changing its weights." },
            { href: "/gen-ai/llm-evaluation", title: "LLM evaluation", why: "How we check whether each stage actually helped." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Pretraining", body: "Predict the next token on huge text. Loss = average of −ln p(correct token). Teaches knowledge and skills; output is a base model that only continues text." },
            { title: "SFT", body: "Train on (instruction, response) pairs with the same loss, counted on response tokens only. Teaches the model to follow instructions and chat." },
            { title: "Preferences", body: "Reward model: P(A ≻ B) = σ(r_A − r_B). RLHF maximises reward − β·KL to the SFT model; DPO trains directly on pairs with no reward model." },
            { title: "Scale", body: "Loss follows a power law in compute. FLOPs ≈ 6·N·D. Compute-optimal is about 20 tokens per parameter; over-training smaller models is common to make them cheap to serve." },
            { title: "Where things come from", body: "Knowledge: pretraining. Format and instruction following: SFT. Tone, helpfulness and refusals: preference training." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the pretraining objective of an LLM, and what is its loss?",
            a: (
              <>
                <strong>In short:</strong> it learns by guessing the next token.{" "}
                {"Next-token prediction. Given the tokens so far, the model outputs a probability distribution over the vocabulary, and we train it to give high probability to the real next token. The loss is the cross-entropy −ln p(correct token), averaged over all positions in the training text. A model that guesses uniformly has loss ln V. Perplexity, another common score, is exp(loss): e raised to the loss."}
              </>
            ),
          },
          {
            level: "Easy",
            q: "What is the difference between a base model and an instruct (chat) model?",
            a: (
              <>
                <strong>In short:</strong> a base model continues text; an instruct model follows instructions.{" "}
                {"A base model is the result of pretraining only: it continues text, so a question may be followed by more questions. An instruct or chat model has also been through SFT and usually preference training, so it follows instructions, answers in a helpful format and refuses unsafe requests. The knowledge is mostly the same; the behaviour is different."}
              </>
            ),
          },
          {
            level: "Medium",
            q: "In SFT, why do we mask the prompt tokens in the loss?",
            a: (
              <>
                <strong>In short:</strong> we want it to learn to write answers, not to copy what users type.{" "}
                {"The goal is to teach the model to produce good responses given a prompt, not to generate user prompts. Prompt tokens are context, not targets. Counting them would spend model capacity and gradient on imitating user text, which is noisy and not the behaviour we want. So the loss is computed only on the response tokens (the prompt is still fed in and attended to). Some setups train on the prompt too, but masking is the common default."}
              </>
            ),
          },
          {
            level: "Medium",
            q: "Walk through RLHF. Why is a KL penalty needed?",
            a: (
              <>
                <strong>In short:</strong> learn a judge from human choices, then improve the model without letting it drift far.{" "}
                {"Step 1: SFT model. Step 2: collect human comparisons of answers and train a reward model with the Bradley–Terry loss −ln σ(r_chosen − r_rejected). Step 3: sample answers from the model, score them with the reward model and update the model with RL (often PPO) to maximise reward − β·KL(policy ‖ SFT). The reward model is an imperfect proxy, so a model that only maximises reward finds its blind spots (reward hacking: long, flattering or exploitative answers) and may lose fluency. The KL term keeps the policy close to the SFT model, which limits how far it can exploit the proxy. A larger β means a safer but less improved model."}
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does DPO differ from RLHF?",
            a: (
              <>
                <strong>In short:</strong> DPO learns straight from the preference pairs, with no separate judge.{" "}
                {"RLHF trains a separate reward model and then runs an RL loop that samples from the current model. DPO uses a derived loss on preference pairs directly: it increases the log-probability ratio (new model over the frozen reference) of the preferred answer relative to the rejected one, through a sigmoid with temperature β. The reward model is implicit, there is no sampling loop, and training is simpler and more stable, like supervised learning. Trade-offs: DPO is limited to the pairs you already have (offline) and the reward is not an explicit, reusable model; RLHF can explore new answers and use richer rewards."}
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is compute-optimal training (Chinchilla) and what is the 6ND rule?",
            a: (
              <>
                <strong>In short:</strong> for a fixed budget, grow model and data together; training work is about 6 × parameters × tokens.{" "}
                {"For a fixed training compute budget, Chinchilla (2022) found that model size and the number of training tokens should be scaled together, at roughly 20 tokens per parameter. Earlier models were often too large for the data they saw. The compute rule is C ≈ 6·N·D FLOPs for N parameters and D tokens (about 2ND for the forward pass and 4ND for the backward pass). Example: N = 70B and D = 20N = 1.4T tokens gives C ≈ 6 × 7×10¹⁰ × 1.4×10¹² ≈ 5.9×10²³ FLOPs. In practice teams often train past the optimum, using more tokens on a smaller model, because the extra training cost is paid once while inference cost is paid for every request."}
              </>
            ),
          },
        ]}
      />
    </>
  );
}
