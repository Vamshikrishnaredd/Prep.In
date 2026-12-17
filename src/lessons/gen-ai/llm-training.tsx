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
        A large language model (LLM) starts life as billions of random numbers. Three training stages turn those numbers into a helpful assistant. Each stage uses different data and a different goal, and each changes the model in a different way. Knowing which stage does what is one of the most common interview topics in generative AI.
      </Lead>

      <BigIdea
        hook="Pretraining teaches what text looks like; fine-tuning teaches how to answer; preference training teaches which answers people like."
        because="Each stage reuses the weights of the one before it and nudges them with a new kind of data. Knowledge is mostly laid down in stage 1; stages 2 and 3 mostly shape behaviour."
        mnemonic="Read, Copy, Choose: read the internet, copy good answers, choose the better one."
      >
        <StagesPicture />
      </BigIdea>

      <Section id="pretraining" title="Stage 1: pretraining, guess the next token" eyebrow="Basics">
        <p>
          A <strong>token</strong> is a chunk of text, often a word or part of a word. Pretraining uses one very simple game: show the model some text, hide the next token, and ask it to guess. The model outputs a probability for every token in its vocabulary (the list of all tokens it knows). We then look at the probability it gave to the token that really came next.
        </p>
        <p>
          The score for one guess is <Tex>{String.raw`-\ln p`}</Tex>, where <Tex>p</Tex> is the probability given to the correct token. If the model gave it probability 1, the loss is 0. If it gave it a tiny probability, the loss is large. This is called <strong>cross-entropy loss</strong>. We average it over every position in the text.
        </p>
        <Formula
          tex={String.raw`\mathcal{L} = -\frac{1}{T}\sum_{t=1}^{T} \ln p_\theta\!\left(x_t \mid x_1,\dots,x_{t-1}\right)`}
          label="Pretraining loss (next-token cross-entropy)"
          where={[
            ["x_t", "the real token at position t"],
            ["p_\\theta(x_t \\mid x_{<t})", "probability the model gives to it, given all earlier tokens"],
            ["T", "number of positions in the text"],
          ]}
        />
        <p>
          A model that knows nothing gives every token the same probability <Tex>{String.raw`1/V`}</Tex>, so its loss is <Tex>{String.raw`\ln V`}</Tex>. With a real vocabulary of 50,000 tokens that is about 10.8. Training drives it far lower. Try it: the figure uses a toy vocabulary of 20 words, so a pure guess costs ln 20 ≈ 3.00.
        </p>
        <NextTokenLossFigure />
        <Callout kind="intuition" title="Why guessing the next word is not a small task">
          To predict the next word well, the model has to learn grammar (after “the cat” comes a verb, not “the”), facts (after “the capital of France is” comes “Paris”) and patterns of reasoning (after “2 + 2 =” comes “4”). The game is simple, but doing well at it needs a lot of knowledge about the world. That is why one objective on huge amounts of text, trillions of tokens, gives a model that can do many tasks.
        </Callout>
        <Callout kind="note" title="No database inside">
          The model does not store the text and look answers up. The training text is gone after training. What remains are the weights, which hold patterns that were useful for predicting text. When it answers, it predicts one token at a time from those patterns.
        </Callout>
      </Section>

      <Section id="base-model" title="The limit: a base model only continues text" eyebrow="Basics">
        <p>
          After stage 1 you have a <strong>base model</strong>. It is very good at continuing text, but nobody ever asked it to follow instructions. On the internet, a question is often followed by more questions (a quiz page, a forum list), not by an answer.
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
          right="The model predicts the next token from patterns in its weights: 'Paris' gets a high probability after 'The capital of France is'."
          why="This is why a model can be fluent and wrong. Looking things up in real documents is a separate add-on, called retrieval (RAG)."
        />
      </Section>

      <Section id="sft" title="Stage 2: supervised fine-tuning (SFT)" eyebrow="Core">
        <p>
          <strong>Supervised fine-tuning</strong>, also called <strong>instruction tuning</strong>, continues training the base model on a smaller set of (instruction, good response) pairs written or checked by people. The loss is the same next-token cross-entropy as before. The model learns the format of a conversation, and learns that after an instruction comes a helpful answer.
        </p>
        <p>
          One detail matters: the loss is computed <strong>only on the response tokens</strong>. The instruction is shown to the model as context, but it is masked out of the loss. We want the model to learn to write answers, not to imitate what users type. Flip the toggle and watch what changes.
        </p>
        <SftMaskFigure />
        <Callout kind="tip" title="What SFT changes">
          SFT mostly changes behaviour and format: follow the instruction, answer in the right style, stop at the right place. It does not need to teach new facts, because the base model already has them. A small, clean dataset is often enough, because the model only has to learn to unlock what it already knows.
        </Callout>
      </Section>

      <Section id="preferences" title="Stage 3: learning from preferences" eyebrow="Core">
        <p>
          After SFT the model answers, but not always in the way people like best. It can be too long, too confident, or unsafe. It is hard to write the perfect answer for every question, but it is easy for a person to look at two answers and say which one is better. So we collect <strong>comparisons</strong>: for one prompt, two answers A and B, and a label for the one people prefer. (The label can also come from another model; that is called AI feedback.)
        </p>
        <SubHeading>The reward model</SubHeading>
        <p>
          We train a <strong>reward model</strong>: a network that reads a prompt and an answer and outputs one number r, a score. We want the preferred answer to get the higher score. The standard way to say this is the <strong>Bradley–Terry model</strong>: the probability that A is preferred depends on the gap between the scores, through the sigmoid function.
        </p>
        <Formula
          tex={String.raw`P(A \succ B) = \sigma(r_A - r_B) = \frac{1}{1 + e^{-(r_A - r_B)}}, \qquad \mathcal{L}_{\text{RM}} = -\ln \sigma\!\left(r_{\text{chosen}} - r_{\text{rejected}}\right)`}
          label="Reward-model training"
          where={[
            ["r_A", "the reward model's score for answer A"],
            ["\\sigma", "the sigmoid, which turns any gap into a probability between 0 and 1"],
          ]}
        />
        <p>
          Equal scores give a probability of 0.5, a coin flip. A bigger gap gives a more confident preference. Only the gap matters, not the scores themselves.
        </p>
        <QuickCheck
          kind="predict"
          question="We want the reward model to say P(A preferred) = 0.88. What should the score gap r_A − r_B be?"
          options={["0.88", "About 1.99", "About 8.8", "0.12"]}
          answer={1}
          explanation="Undo the sigmoid: gap = ln(0.88 / 0.12) ≈ 1.99. The gap is the log-odds. A gap of 2 already gives about 0.88. Drag the slider in the figure below to see how fast the probability saturates."
        />
        <PreferenceLossFigure />
        <SubHeading>RLHF: use the reward to improve the model</SubHeading>
        <p>
          <strong>RLHF</strong> (reinforcement learning from human feedback) has three steps. First, start from the SFT model. Second, train the reward model on the comparisons above. Third, let the model generate answers, score them with the reward model, and use a reinforcement-learning algorithm (PPO is the classic choice) to change the model so that its answers score higher.
        </p>
        <p>
          If we only maximised the reward, the model would learn to exploit the reward model. The reward model is a stand-in built from a limited set of comparisons, so it has blind spots, for example it may love long, flattering, confident-sounding answers. Chasing the score into those blind spots is called <strong>reward hacking</strong>. To prevent it we subtract a penalty: the <strong>KL divergence</strong> between the new model and the SFT model, which measures how far the new answer probabilities have moved. The new model is trained to maximise
        </p>
        <Formula
          tex={String.raw`\mathbb{E}_{y \sim \pi_\theta}\!\left[\, r(x, y) \,\right] \;-\; \beta \, \mathrm{KL}\!\left(\pi_\theta \,\|\, \pi_{\text{SFT}}\right)`}
          label="The RLHF objective"
          where={[
            ["\\pi_\\theta", "the model being trained (the policy)"],
            ["\\pi_{\\text{SFT}}", "the frozen SFT model, used as the anchor"],
            ["\\beta", "how strongly we punish moving away from the SFT model"],
          ]}
        />
        <KlPenaltyFigure />
        <Trap
          title="RLHF is how the model learns facts"
          wrong="Humans rank answers, so the model learns what is true from the rankings."
          right="Facts and skills come mostly from pretraining. Preference training shapes style, helpfulness, tone and refusals."
          why="Comparisons carry little information about the world compared with trillions of tokens of text. Raters can even prefer a confident wrong answer, which is one reason hallucination is not fixed by RLHF alone."
        />
        <SubHeading>DPO: skip the reward model</SubHeading>
        <p>
          <strong>DPO</strong> (direct preference optimization) reaches a similar goal with a simpler recipe. Instead of training a reward model and then running reinforcement learning, it trains the model directly on the preference pairs with one classification-style loss. The frozen SFT model plays the role of the reference.
        </p>
        <Formula
          tex={String.raw`\mathcal{L}_{\text{DPO}} = -\ln \sigma\!\left(\beta\left[\ln\frac{\pi_\theta(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \ln\frac{\pi_\theta(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)}\right]\right)`}
          label="DPO loss"
          where={[
            ["y_w, y_l", "the preferred (winning) and rejected (losing) answers"],
            ["\\pi_{\\text{ref}}", "the frozen SFT model"],
          ]}
        />
        <p>
          It looks like Figure 3, with the reward replaced by how much more likely the new model makes an answer compared with the reference. It keeps the same idea as the KL penalty (stay close to the reference) but is more stable and cheaper: no sampling loop, no separate reward model. RLHF is still used when you want online sampling from the current model or a reward that is more than a pairwise label.
        </p>
      </Section>

      <Section id="scale" title="Scale: how much compute and data?" eyebrow="Advanced">
        <p>
          Pretraining is by far the most expensive stage. Researchers found that loss falls smoothly and predictably as you add parameters, data and compute: a <strong>power law</strong>, which is a straight line on a log-log plot. This lets teams forecast how good a big model will be from small experiments.
        </p>
        <p>
          Two rules of thumb are worth knowing. First, the <strong>training compute</strong> in floating-point operations (FLOPs) is approximately
        </p>
        <Formula
          tex={String.raw`C \approx 6\,N\,D`}
          label="Training compute (standard approximation)"
          where={[
            ["N", "number of parameters"],
            ["D", "number of training tokens"],
          ]}
        />
        <p>
          (about 2 FLOPs per parameter per token for the forward pass and about 4 for the backward pass). Second, for a fixed compute budget, the 2022 <strong>Chinchilla</strong> study found that parameters and data should grow together, at roughly <strong>20 training tokens per parameter</strong>. Many earlier large models were under-trained: too big for the amount of data they saw. Try different sizes below.
        </p>
        <ScalingFigure />
        <Callout kind="note" title="Compute-optimal is not the only goal">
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
            a: "Next-token prediction. Given the tokens so far, the model outputs a probability distribution over the vocabulary, and we train it to give high probability to the real next token. The loss is the cross-entropy −ln p(correct token), averaged over all positions in the training text. A model that guesses uniformly has loss ln V. Perplexity is exp(loss).",
          },
          {
            level: "Easy",
            q: "What is the difference between a base model and an instruct (chat) model?",
            a: "A base model is the result of pretraining only: it continues text, so a question may be followed by more questions. An instruct or chat model has also been through SFT and usually preference training, so it follows instructions, answers in a helpful format and refuses unsafe requests. The knowledge is mostly the same; the behaviour is different.",
          },
          {
            level: "Medium",
            q: "In SFT, why do we mask the prompt tokens in the loss?",
            a: "The goal is to teach the model to produce good responses given a prompt, not to generate user prompts. Prompt tokens are context, not targets. Counting them would spend model capacity and gradient on imitating user text, which is noisy and not the behaviour we want. So the loss is computed only on the response tokens (the prompt is still fed in and attended to). Some setups train on the prompt too, but masking is the common default.",
          },
          {
            level: "Medium",
            q: "Walk through RLHF. Why is a KL penalty needed?",
            a: "Step 1: SFT model. Step 2: collect human comparisons of answers and train a reward model with the Bradley–Terry loss −ln σ(r_chosen − r_rejected). Step 3: sample answers from the model, score them with the reward model and update the model with RL (often PPO) to maximise reward − β·KL(policy ‖ SFT). The reward model is an imperfect proxy, so a model that only maximises reward finds its blind spots (reward hacking: long, flattering or exploitative answers) and may lose fluency. The KL term keeps the policy close to the SFT model, which limits how far it can exploit the proxy. A larger β means a safer but less improved model.",
          },
          {
            level: "Medium",
            q: "How does DPO differ from RLHF?",
            a: "RLHF trains a separate reward model and then runs an RL loop that samples from the current model. DPO uses a derived loss on preference pairs directly: it increases the log-probability ratio (new model over the frozen reference) of the preferred answer relative to the rejected one, through a sigmoid with temperature β. The reward model is implicit, there is no sampling loop, and training is simpler and more stable, like supervised learning. Trade-offs: DPO is limited to the pairs you already have (offline) and the reward is not an explicit, reusable model; RLHF can explore new answers and use richer rewards.",
          },
          {
            level: "Hard",
            q: "What is compute-optimal training (Chinchilla) and what is the 6ND rule?",
            a: "For a fixed training compute budget, Chinchilla (2022) found that model size and the number of training tokens should be scaled together, at roughly 20 tokens per parameter. Earlier models were often too large for the data they saw. The compute rule is C ≈ 6·N·D FLOPs for N parameters and D tokens (about 2ND for the forward pass and 4ND for the backward pass). Example: N = 70B and D = 20N = 1.4T tokens gives C ≈ 6 × 7×10¹⁰ × 1.4×10¹² ≈ 5.9×10²³ FLOPs. In practice teams often train past the optimum, using more tokens on a smaller model, because the extra training cost is paid once while inference cost is paid for every request.",
          },
        ]}
      />
    </>
  );
}
