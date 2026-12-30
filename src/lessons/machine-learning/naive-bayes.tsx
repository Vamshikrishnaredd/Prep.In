import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DoubleCountingLab, GaussianNBLab, NaiveBayesByHand, SpamFilterLab } from "./widgets/naive-bayes";

/** Ten old emails: 4 spam (top row) and 6 normal (bottom row). The ones that contain “free” are filled dark. */
function TenEmailsPicture() {
  // [x, y, contains "free"]
  const emails: [number, number, boolean][] = [
    [8, 24, true],
    [48, 24, true],
    [88, 24, true],
    [128, 24, false],
    [8, 92, true],
    [48, 92, false],
    [88, 92, false],
    [128, 92, false],
    [168, 92, false],
    [208, 92, false],
  ];
  return (
    <svg
      viewBox="0 0 250 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four spam emails, three of them containing the word free, above six normal emails, one of them containing the word free"
    >
      <text x={8} y={16} fontSize={11} fill="#c2410c">
        4 spam emails
      </text>
      <text x={8} y={84} fontSize={11} fill="#1d4ed8">
        6 normal emails
      </text>
      {emails.map(([x, y, free]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width={34} height={26} rx={4} fill={free ? (y < 60 ? "#ea580c" : "#2563eb") : "#f4f4f5"} stroke="#a1a1aa" />
          <text x={x + 17} y={y + 17} fontSize={10} textAnchor="middle" fill={free ? "#ffffff" : "#71717a"}>
            {free ? "free" : "…"}
          </text>
        </g>
      ))}
      <text x={125} y={140} fontSize={11} textAnchor="middle" fill="#18181b">
        4 emails say “free”. 3 of them are spam.
      </text>
    </svg>
  );
}

export default function NaiveBayes() {
  return (
    <>
      <Lead>
        <p>
          A new email arrives and it contains the word “free”. Is it junk mail (called <strong>spam</strong>), or a normal email? You have a pile of
          old emails that are already marked. How would you use them to decide?
        </p>
        <p>
          Naive Bayes counts how often each word showed up in old spam and in old normal mail. It gives each side a score and picks the bigger one.
          It is called “naive” because it pretends that words have nothing to do with each other.
        </p>
      </Lead>

      <BigIdea
        hook="For each side, start with how common it is. Then multiply by how often it uses each word you see. The bigger score wins."
        because="Old emails tell you how common spam is, and which words spam likes. Both facts are evidence, so you combine them."
      >
        <TenEmailsPicture />
      </BigIdea>

      <Section id="by-hand" title="Ten old emails, one new one" eyebrow="Start here">
        <p>
          You have 10 old emails. 4 are spam and 6 are normal. We note which ones contain each of three words. “Free” is in 3 of the 4 spam emails,
          but only in 1 of the 6 normal ones.
        </p>
        <CompareTable head={["", "Emails", "free", "win", "lunch"]} rows={[["Spam", "4", "3", "2", "0"], ["Normal", "6", "1", "1", "3"]]} />
        <QuickCheck
          kind="predict"
          question="A new email contains “free”. Normal mail is more common (6 emails against 4). What is the chance that this email is spam?"
          options={["40%, the share of spam", "Under 50%, because normal mail is more common", "75%", "100%, because spam loves “free”"]}
          answer={2}
          explanation="75%. Count the old emails that contain “free”: there are 4, and 3 of them are spam. So 3 out of 4. The steps below reach the same number with a method that also works for many words."
        />
        <p>Give each side a score:</p>
        <StepsList
          items={[
            { title: "Spam score", body: "How common is spam? 4/10. How often does spam say “free”? 3/4. Multiply: 4/10 × 3/4 = 0.30." },
            { title: "Normal score", body: "How common is normal mail? 6/10. How often does it say “free”? 1/6. Multiply: 6/10 × 1/6 = 0.10." },
            { title: "Compare", body: "0.30 beats 0.10, so the answer is spam." },
            { title: "Turn the scores into percentages", body: "0.30 ÷ (0.30 + 0.10) = 75% spam. The other 25% is normal." },
          ]}
        />
        <p>
          <strong>Now a second word.</strong> The email says “free” and “win”. Spam says “win” in 2 of 4 emails, and normal mail in 1 of 6. Multiply
          each score once more:
        </p>
        <CompareTable head={["Score", "Spam", "Normal"]} rows={[["How common", "4/10", "6/10"], ["× “free”", "3/4", "1/6"], ["× “win”", "2/4", "1/6"], ["Result", "0.15", "0.0167"], ["Share", "90%", "10%"]]} />
        <p>
          Multiplying like this pretends that the two words do not influence each other. Real words often do. That pretence is the “naive” step.
        </p>
        <p>
          <strong>Now a third word.</strong> The email also says “lunch”. No old spam email ever said it. So the spam score is multiplied by 0/4 = 0.
          The score becomes 0, however spammy the other words are. The answer is “normal, 100%”, which is far too sure after only 4 spam emails.
        </p>
        <p>
          The cure is to <strong>start every count at 1</strong>. Pretend you saw one extra email with the word and one without it, on each side.
          “Lunch” in spam goes from 0/4 to 1/6. Do the same for every word:
        </p>
        <CompareTable head={["Score", "Spam", "Normal"]} rows={[["How common", "4/10", "6/10"], ["× “free”", "4/6", "2/8"], ["× “win”", "3/6", "2/8"], ["× “lunch”", "1/6", "4/8"], ["Result", "0.0222", "0.0188"], ["Share", "54%", "46%"]]} />
        <p>
          Now it is nearly a coin toss. That is fair: two words point to spam and one points to normal mail. No single word can end the argument.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Spam or normal: the answer you want", "class", "y"],
            ["The words in the email: what you can see", "features", "x"],
            ["4/10, how common spam is before you read", "prior", "P(y)"],
            ["3/4, how often spam says “free”", "likelihood", "P(x | y), “x given y”"],
            ["75%, the chance of spam after reading", "posterior", "P(y | x)"],
            ["Words treated as not influencing each other", "conditional independence", ""],
            ["Starting every count at 1", "Laplace smoothing", "α = 1"],
          ]}
        />
        <p>
          The bar in P(x | y) means <strong>“given”</strong>. P(“free” | spam) is the share of spam emails that contain “free”. It is not the same as
          P(spam | “free”), the share of “free” emails that are spam.
        </p>
      </Section>

      <Section id="bayes-rule" title="Bayes’ rule, turned into a classifier" eyebrow="Basics">
        <p>
          You know how often spam says “free”. You want the reverse: how often “free” mail is spam. <strong>Bayes’ rule</strong> is the step that
          turns one into the other. A <strong>classifier</strong> is a rule that puts each item into a class. This one picks the class with the bigger
          score.
        </p>
        <Formula
          label="Naive Bayes"
          tex={String.raw`P(y \mid x_1,\dots,x_d) \;=\; \frac{P(y)\,P(x_1,\dots,x_d \mid y)}{P(x_1,\dots,x_d)} \;\overset{\text{naive}}{\propto}\; P(y)\prod_{j=1}^{d} P(x_j \mid y)`}
          where={[
            [String.raw`y`, "the class, such as spam or normal"],
            [String.raw`x_1,\dots,x_d`, "the d features (here, words)"],
            [String.raw`P(y)`, "prior: how common the class is"],
            [String.raw`P(x_j \mid y)`, "likelihood of feature number j in class y"],
            [String.raw`P(x_1,\dots,x_d)`, "evidence: how common these features are overall"],
            [String.raw`\prod`, "multiply them all together"],
            [String.raw`\propto`, "equal up to a number that is the same for every class"],
          ]}
        >
          <strong>In words:</strong> score of a class = how common it is × how often it shows the first word × how often it shows the next, and so
          on. For “free”, spam scores 4/10 × 3/4 = 0.30 and normal scores 6/10 × 1/6 = 0.10. The evidence is the same for both classes, so you can
          skip it when you only pick a winner.
        </Formula>
        <Trap
          title="“most spam says ‘free’, so an email with ‘free’ is that likely to be spam”"
          wrong="90% of spam says “free”, so an email that says “free” is 90% likely to be spam."
          right="Also ask how common spam is, and how often normal mail says “free”. Say 10 spam (9 say “free”) and 990 normal (99 say it). Then only 9 of 108, about 8%, are spam."
          why="P(word | spam) and P(spam | word) answer different questions. The prior links them."
        />
        <Callout kind="note" title="Going deeper: why the naive step is needed">
          <p>
            Suppose each word is only “present” or “absent”. Without the naive step, you need a number for almost every possible mix of d words:{" "}
            <Tex>{String.raw`2^d - 1`}</Tex> numbers per class. That is hopeless for 50,000 words. With it, you need only d numbers per class, and
            each is a plain share from counting.
          </p>
        </Callout>

        <SubHeading>Counting words, not just emails</SubHeading>
        <p>
          So far we asked “is the word there?”. A long email may say “free” five times. The usual text version counts every word, repeats included. It
          is called <strong>multinomial</strong> Naive Bayes. Here P(word | class) is the share of all the words in that class which are this word.
        </p>
        <p>
          The figure uses a new set of six short emails. A <strong>token</strong> is one word occurrence. The <strong>vocabulary</strong> is the list
          of different words. Step through it and watch what happens to a word that one side never used.
        </p>
        <NaiveBayesByHand />
        <Formula
          label="Word probability with Laplace (additive) smoothing"
          tex={String.raw`\hat P(w \mid y) = \frac{\operatorname{count}(w, y) + \alpha}{N_y + \alpha V}`}
          where={[
            [String.raw`\hat P`, "the hat means “estimated from data”"],
            [String.raw`\operatorname{count}(w,y)`, "times word w appears in class y"],
            [String.raw`N_y`, "total words (tokens) in class y"],
            [String.raw`V`, "vocabulary size: number of different words"],
            [String.raw`\alpha`, "the extra count added to every word"],
          ]}
        >
          <strong>In words:</strong> (times the word appeared + α) ÷ (all words in that class + α × number of different words). In the figure, spam has
          9 words and there are 12 different words. So “today”, never seen in spam, gets (0 + 1) ÷ (9 + 12) = 1/21, not 0.
        </Formula>
        <p>
          α = 1 is <strong>Laplace smoothing</strong>. A value between 0 and 1 is <strong>Lidstone smoothing</strong>. Adding α × V to the bottom of the fraction keeps the
          word probabilities adding up to 1.
        </p>
        <Callout kind="note" title="Going deeper: smoothing in Bayesian words">
          <p>
            The smoothed value is the posterior mean under a symmetric Dirichlet(α) prior on the word probabilities. A Dirichlet prior is a starting
            belief about a whole set of probabilities. “Symmetric” means it treats every word alike.
          </p>
        </Callout>
      </Section>

      <Section id="log-odds" title="Or add up the evidence, word by word" eyebrow="Core">
        <p>
          Think of a weighing scale. Each word drops a weight on the spam side or on the normal side. To get adding instead of multiplying, take the{" "}
          <strong>logarithm</strong> (written ln). The log of a product is the sum of the logs.
        </p>
        <p>
          The <strong>odds</strong> are the spam chance divided by the normal chance. For “free”, the odds are 0.30 ÷ 0.10 = 3, or “3 to 1”. The{" "}
          <strong>log-odds</strong> is the ln of that. Above 0 means spam. Below 0 means normal.
        </p>
        <Formula
          label="Naive Bayes in log-odds form"
          tex={String.raw`\ln\frac{P(\text{spam}\mid x)}{P(\text{normal}\mid x)} \;=\; \underbrace{\ln\frac{\pi}{1-\pi}}_{\text{prior}} \;+\; \sum_{i=1}^{n}\underbrace{\ln\frac{P(w_i\mid \text{spam})}{P(w_i\mid \text{normal})}}_{\text{evidence from word } i}`}
          where={[
            [String.raw`\pi`, "“pi”: the prior chance of spam, here 0.4"],
            [String.raw`w_i`, "word number i in the email"],
            [String.raw`n`, "number of words in the email"],
            [String.raw`\textstyle\sum`, "add them all up"],
          ]}
        >
          <strong>In words:</strong> start with the log-odds of the prior, then add one number for each word. For “free”: ln(0.4/0.6) + ln((3/4) ÷
          (1/6)) = −0.41 + 1.50 = 1.10. That is ln 3, the “3 to 1” from before.
        </Formula>
        <p>
          A word’s number is its <strong>log-likelihood ratio</strong>. It is positive if spam uses the word more, negative if normal mail does, and
          zero if both use it equally. A repeated word counts every time.
        </p>
        <p>
          To get back to a probability, use the <strong>sigmoid</strong> function <Tex>{String.raw`\sigma(z) = 1/(1+e^{-z})`}</Tex>. It squeezes any
          number into the range 0 to 1. Here σ(1.10) = 0.75.
        </p>
        <p>Click words to build an email. Watch the bars add up. Then pick “Word never seen in spam” and switch smoothing off.</p>
        <SpamFilterLab />
        <QuickCheck
          question="Smoothing is off. An email contains 20 very spammy words plus “lunch”. “Lunch” appeared 12 times in old normal mail and never in spam. What does the model say?"
          options={[
            "Spam with high probability: 20 spammy words outweigh one normal word",
            "Exactly P(spam) = 0: one zero wipes out the whole product",
            "P(spam) = 0.5, since the evidence cancels",
            "An error, because “lunch” is a new word",
          ]}
          answer={1}
          explanation={
            <>
              P(lunch | spam) is 0, so the spam score is a product that contains a zero. In log form, that word adds −∞ (minus infinity), which no
              other words can make up. “Lunch” is not a new word, because normal mail used it, so it is not ignored. Smoothing fixes this.
            </>
          }
        />
        <Callout kind="pitfall" title="Always compute with logs">
          <p>
            A computer cannot hold a number that is extremely close to 0. Multiply 1,000 probabilities of about 10⁻⁴ and the true answer is 10⁻⁴⁰⁰⁰.
            The smallest positive number a standard decimal (a “double”) can hold is about 5 × 10⁻³²⁴. So the computer stores 0, for <em>both</em>{" "}
            classes. This is called <strong>underflow</strong>. Add the logs instead: 1,000 × ln(10⁻⁴) is about −9,210, an ordinary number.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: the log-sum-exp trick">
          <p>
            To turn log scores back into percentages, you must add their exponentials. Do it safely by taking out the largest one first:{" "}
            <Tex>{String.raw`\log\sum_k e^{a_k} = m + \log\sum_k e^{a_k - m}`}</Tex>, where <Tex>{String.raw`a_k`}</Tex> is the log score of class k and{" "}
            <Tex>{String.raw`m = \max_k a_k`}</Tex> is the biggest of them.
          </p>
        </Callout>
      </Section>

      <Section id="gaussian-nb" title="When a feature is a number: Gaussian Naive Bayes" eyebrow="Core">
        <p>
          Some features are numbers, not words. Say you count the links in each email. Three normal emails have 1, 2 and 3 links, so their average is
          2. Three spam emails have 6, 7 and 8, so their average is 7. A new email has 4 links. It is closer to 2, so it looks normal.
        </p>
        <p>
          The idea: for each class and each feature, note the average and the spread. Then ask how typical the new number is for each class. A{" "}
          <strong>Gaussian</strong> is the bell curve used to measure “typical”. Its <strong>mean</strong> μ is the average, and its{" "}
          <strong>variance</strong> σ² is the average squared distance from it.
        </p>
        <Formula
          label="Gaussian Naive Bayes"
          tex={String.raw`\log P(y{=}c \mid x) = \log \pi_c \;-\; \sum_{j=1}^{d}\left[\tfrac12\log\!\left(2\pi\sigma_{jc}^2\right) + \frac{(x_j-\mu_{jc})^2}{2\sigma_{jc}^2}\right] + \text{const}`}
          where={[
            [String.raw`c,\ j`, "a class, and a feature number"],
            [String.raw`\mu_{jc}`, "“mu”: the average of feature j in class c"],
            [String.raw`\sigma^2_{jc}`, "“sigma squared”: the variance of feature j in class c"],
            [String.raw`\pi_c`, "prior of class c (the π inside 2π is the number 3.14…)"],
            [String.raw`\text{const}`, "a number that is the same for every class"],
          ]}
        >
          <strong>In words:</strong> start with the prior, then take points away when the number is far from the class average. A wide spread makes
          distance cost less. For the links, both variances are 2/3 and both priors are equal. So only distance matters: (4 − 2)² = 4 for normal and
          (4 − 7)² = 9 for spam. The model gives spam only about 2%.
        </Formula>
        <p>
          In the figure, raise the slider ρ (“rho”). <strong>Correlation</strong> means two features tend to rise and fall together. Watch which panel
          can tilt its ovals.
        </p>
        <GaussianNBLab />
        <QuickCheck
          question="You fit Gaussian Naive Bayes to two features that rise and fall together inside each class. What can the model NOT show?"
          options={[
            "Different averages for the two classes",
            "Different variances for the two features",
            "Tilted ovals, which show correlation inside a class",
            "A curved boundary between the classes",
          ]}
          answer={2}
          explanation={
            <>
              A tilt needs a number for how two features move together, called a <strong>covariance</strong>. The naive step fixes it at 0. Averages and
              variances are exactly what the model stores. With different variances per class, its boundary can already curve.
            </>
          }
        />
        <Callout kind="note" title="Going deeper: the shape of the boundary">
          <p>
            Multiplying separate bell curves gives one many-feature Gaussian with a <em>diagonal</em> covariance matrix (a table of covariances that is
            0 except on the diagonal). Its contour lines are ellipses that stretch along the axes but never tilt. Different variances per class make
            the boundary <strong>quadratic</strong> (curved, with squared terms). Shared variances make it <strong>linear</strong> (straight). QDA
            (quadratic discriminant analysis) keeps the full covariance, so it can tilt. It needs <Tex>{String.raw`d(d+1)/2`}</Tex> variance and
            covariance numbers per class instead of d.
          </p>
        </Callout>
      </Section>

      <Section id="why-it-works" title="Why “naive”, and why it still works" eyebrow="Advanced">
        <p>
          Real words come in groups. “San” often brings “Francisco”. A scam email that says “verify” often says “account” too. It is like asking three
          friends who all heard one rumour, and counting it as three proofs. Naive Bayes counts shared evidence again and again.
        </p>
        <p>
          The surprise is that the winner often stays the same. <strong>To pick a class, you only need the score to land on the correct side of
          50%.</strong> The percentage itself may be badly wrong.
        </p>
        <QuickCheck
          kind="predict"
          question="Every clue is now counted 3 times. The spam and normal clues are repeated alike, and both classes are equally common. What changes?"
          options={[
            "Many emails flip to the wrong class",
            "The same winner, but percentages pushed toward 0% or 100%",
            "Nothing at all changes",
            "Every percentage moves toward 50%",
          ]}
          answer={1}
          explanation="The log-odds is multiplied by 3. Its sign stays the same, so the winner stays the same. Its size grows, so the model sounds far more sure than it should. Move the slider below to see it."
        />
        <DoubleCountingLab />
        <p>
          So Naive Bayes is often a good <strong>classifier</strong> (it picks well) and a poor <strong>probability estimator</strong> (its percentages
          are off). Domingos and Pazzani showed that it can be the best possible chooser even when the naive idea is badly wrong. Here “best” counts
          only right and wrong answers (called <strong>0-1 loss</strong>).
        </p>
        <p>
          Winners can flip when the repeating is lopsided, for example when only one class’s clues are doubled. If you need real probabilities, fix
          them afterwards with <strong>calibration</strong>: a second small model, trained on held-out data (data kept aside), that corrects the
          percentages. Two common choices are <strong>Platt scaling</strong> (fits an S-shaped curve) and <strong>isotonic regression</strong> (fits a
          rising staircase).
        </p>
        <Trap
          title="“it says 99.9%, so it is almost certainly right”"
          wrong="The model gives 99.9% spam, so you can delete the email without looking."
          right="Treat the number as a ranking score. Check on held-out data how often “99.9%” emails really are spam, or calibrate first."
          why="Words that travel together are counted as separate proof, which pushes the score to the ends."
        />

        <SubHeading>Generative vs discriminative</SubHeading>
        <p>
          Naive Bayes learns what each class looks like, then works backwards to the class. That is a <strong>generative</strong> model: it learns{" "}
          <Tex>{String.raw`P(x\mid y)P(y)`}</Tex>. <strong>Logistic regression</strong> learns only how to tell the classes apart. That is a{" "}
          <strong>discriminative</strong> model: it learns <Tex>{String.raw`P(y\mid x)`}</Tex> directly.
        </p>
        <p>
          For word-based Naive Bayes, the log-odds is a fixed starting number plus one weight per word feature. That is a straight-line (linear) rule,
          the same kind as logistic regression. Only the way of finding the weights differs.
        </p>
        <CompareTable
          head={["", "Naive Bayes", "Logistic regression"]}
          rows={[
            ["How it finds weights", "Counts each word on its own", "Adjusts all weights together"],
            ["With very little data", "Often better", "Often worse"],
            ["With lots of data", "Levels off with more error", "Usually ends up better"],
            ["Correlated features", "Counts them twice", "Shares the weight between them"],
          ]}
        />
        <p>Ng and Jordan (2002) studied this trade: Naive Bayes learns faster, logistic regression usually wins in the end.</p>
        <CompareTable
          head={["Variant", "Features it expects", "Use it for", "Note"]}
          rows={[
            ["Multinomial", "Word counts", "Text with counts or TF-IDF", "The default for documents; tune α"],
            ["Bernoulli", "Word present or absent", "Short texts, yes/no features", "Absent words count as evidence too"],
            ["Gaussian", "Numbers, one bell curve per class", "Continuous features", "Transform lopsided (skewed) features first"],
            ["Complement", "Word counts from all the other classes", "Uneven (imbalanced) text classes", "Steadier weights than Multinomial"],
            ["Categorical", "One of several named values", "Features like colour or city", "Needs smoothing, like Multinomial"],
          ]}
          caption="TF-IDF is a word count that gives less weight to words found in almost every document."
        />
      </Section>

      <Section id="in-practice" title="In practice" eyebrow="In practice">
        <p>
          First, the ten emails from the start. Each row is one email, and each column says whether a word is there. To match the hand method, the
          model is given only the columns for words in the new email.
        </p>
        <CodeBlock
          title="The ten emails in scikit-learn"
          code={`import numpy as np
from sklearn.naive_bayes import BernoulliNB

# columns: free, win, lunch
X = np.array([[1,1,0], [1,1,0], [1,0,0], [0,0,0],                    # 4 spam
              [1,0,0], [0,1,0], [0,0,1], [0,0,1], [0,0,1], [0,0,0]]) # 6 normal
y = np.array([1]*4 + [0]*6)                                          # 1 = spam

def p_spam(columns, alpha):
    model = BernoulliNB(alpha=alpha).fit(X[:, :columns], y)
    return model.predict_proba([[1] * columns])[0, 1]

print(round(p_spam(1, 1e-9), 3))   # "free", almost no smoothing
print(round(p_spam(2, 1e-9), 3))   # "free win"
print(round(p_spam(3, 1e-9), 3))   # "free win lunch": the zero
print(round(p_spam(3, 1), 3))      # counts start at 1`}
          output={`0.75
0.9
0.0
0.542`}
        />
        <p>Next, a filter that reads raw text. It counts words for you and uses logs inside.</p>
        <CodeBlock
          title="The six emails from the figure"
          code={`from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

texts = ["win cash now", "free cash offer", "win free prize",
         "team meeting today", "project meeting notes", "free lunch today"]
labels = ["spam"] * 3 + ["normal"] * 3

clf = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))
clf.fit(texts, labels)
print(clf.classes_)
print(clf.predict_proba(["free cash today"]).round(3))`}
          highlightLines={[9]}
          output={`['normal' 'spam']
[[0.4 0.6]]`}
        />
        <CodeBlock
          title="The same model from scratch (NumPy)"
          code={`import numpy as np
from scipy.special import logsumexp

def fit(X, y, alpha=1.0):                 # X: (emails, words) counts, y: 0..K-1
    K = y.max() + 1
    log_prior = np.log(np.bincount(y, minlength=K) / len(y))
    counts = np.stack([X[y == k].sum(axis=0) for k in range(K)]) + alpha
    log_lik = np.log(counts / counts.sum(axis=1, keepdims=True))   # (K, words)
    return log_prior, log_lik

def predict_proba(X, log_prior, log_lik):
    joint = X @ log_lik.T + log_prior     # one log score per class
    return np.exp(joint - logsumexp(joint, axis=1, keepdims=True))

texts = ["win cash now", "free cash offer", "win free prize",
         "team meeting today", "project meeting notes", "free lunch today"]
y = np.array([1, 1, 1, 0, 0, 0])          # 1 = spam
vocab = sorted({w for t in texts for w in t.split()})
count = lambda t: [t.split().count(w) for w in vocab]
X = np.array([count(t) for t in texts])

new = np.array([count("free cash today")])
print(predict_proba(new, *fit(X, y)).round(3))   # [normal, spam]`}
          highlightLines={[8, 12]}
          output={`[[0.4 0.6]]`}
        />
        <p>Last, the link counts, and how to ask for calibrated percentages. Six emails are far too few for real calibration.</p>
        <CodeBlock
          title="Number features and calibration"
          code={`from sklearn.naive_bayes import GaussianNB
from sklearn.calibration import CalibratedClassifierCV

links = [[1], [2], [3], [6], [7], [8]]
is_spam = [0, 0, 0, 1, 1, 1]
gnb = GaussianNB().fit(links, is_spam)    # var_smoothing guards tiny variances
print(gnb.theta_.ravel())                 # average links: normal, spam
print(gnb.predict_proba([[4]]).round(3))

# calibration: the correction is learned on held-out folds (here 3)
cal = CalibratedClassifierCV(GaussianNB(), method="sigmoid", cv=3)
cal.fit(links, is_spam)
print(cal.predict_proba([[4]]).round(3))`}
          output={`[2. 7.]
[[0.977 0.023]]
[[0.603 0.397]]`}
        />
        <Callout kind="tip">
          <p>
            Offer Naive Bayes as the <em>first</em> model for a text problem. It learns in one pass over the data, can keep learning as new data
            arrives (<code>partial_fit</code>), and needs little tuning beyond α. It is hard to beat with very few labelled examples. Then say what you
            would try next: logistic regression on TF-IDF, then a fine-tuned transformer (a large language model adjusted to your task). Calibrate
            before you use its percentages.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How does Naive Bayes score a class?", back: "Prior × the likelihood of each feature in that class. The biggest score wins." },
            { front: "Smoothed word probability in the multinomial version?", back: "(count of the word in the class + α) ÷ (all words in the class + α × vocabulary size)." },
            { front: "How do you turn two scores into a percentage?", back: "Divide one by the sum of both. Spam 0.30 and normal 0.10 give 0.30 ÷ 0.40 = 75% spam." },
            { front: "Why add logs instead of multiplying probabilities?", back: "A long product of small numbers becomes 0 in the computer (underflow). A sum of logs stays an ordinary number." },
            { front: "Why can it pick well but give bad percentages?", back: "Correlated clues are counted again and again. That often keeps the same winner but pushes the score toward 0% or 100%." },
            { front: "A word never seen in spam: does it matter only a little?", back: "Without smoothing, no. One zero makes the whole spam score 0. Start every count at 1 (or α)." },
            { front: "Is P(“free” | spam) the same as P(spam | “free”)?", back: "No. The first is the share of spam that says “free”. The second is the share of “free” mail that is spam. The prior matters." },
            {
              front: "Prior 0.5. Spam has a word 0.2 of the time, normal 0.05. Chance of spam?",
              back: "Scores 0.10 and 0.025. 0.10 ÷ 0.125 = 80% spam.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "Also a weighted sum turned into a probability, but the weights are learned together." },
            { href: "/machine-learning/classification-metrics", title: "Classification metrics", why: "How to measure whether a spam filter is good enough." },
            { href: "/machine-learning/feature-engineering", title: "Feature engineering", why: "How raw text or lopsided numbers become useful features." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The model", body: "P(y | x) ∝ P(y) Πⱼ P(xⱼ | y): features are treated as independent once you know the class." },
            { title: "Training = counting", body: "Priors are class shares. Likelihoods are feature shares in each class (or averages and variances)." },
            { title: "Smoothing", body: "(count + α) / (N_y + αV) for word counts. Without it, one unseen word makes a class probability exactly 0." },
            { title: "Logs", body: "Add log probabilities, and use log-sum-exp to get percentages. Plain products become 0 (underflow)." },
            { title: "A straight-line rule", body: "Multinomial and Bernoulli NB have log-odds that are linear in the features, like logistic regression with weights found by counting." },
            { title: "Good choices, bad percentages", body: "Correlated features are counted twice, so it is too sure of itself. Calibrate if you need probabilities." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is Naive Bayes called 'naive'?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it assumes that features do not influence each other once you know the class.
                </p>
                <p>
                  This is conditional independence: <Tex>{String.raw`P(x_1,\dots,x_d\mid y)=\prod_j P(x_j\mid y)`}</Tex>. Real features (words,
                  pixels, measurements) are correlated. The payoff is that the number of values to estimate grows in step with the number of features d,
                  not exponentially, so each can be estimated well from counts.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What is Laplace smoothing and why do we need it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> add 1 to every count, so that nothing ever has probability 0.
                </p>
                <p>
                  <Tex>{String.raw`\hat P(w\mid y)=(\text{count}(w,y)+\alpha)/(N_y+\alpha V)`}</Tex>, with α = 1 for Laplace. Without it, a word never
                  seen in a class makes that class’s product 0, overriding all other evidence. If one email has a word never seen in spam and another
                  never seen in normal mail, both scores are 0 and the result is 0/0. Choose α on validation data (data kept aside for tuning).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Classify 'free cash today' given these six training emails (spam: 'win cash now', 'free cash offer', 'win free prize'; normal: 'team meeting today', 'project meeting notes', 'free lunch today'), with add-one smoothing.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> spam, with probability 0.6.
                </p>
                <p>
                  Priors are 3/6 each. Each class has 9 words and V = 12, so every denominator is 21. Spam: P(free) = 3/21, P(cash) = 3/21, P(today) =
                  1/21, score = 0.5 · 9/21³. Normal: P(free) = 2/21, P(cash) = 1/21, P(today) = 3/21, score = 0.5 · 6/21³. So P(spam | email) = 9 / (9 +
                  6) = 0.6. Without smoothing both scores are 0, because “today” never occurs in spam and “cash” never occurs in normal mail.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Naive Bayes reports 99.9% spam probability for many emails that turn out to be normal. Is the model broken?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> not necessarily. Its choices may be fine while its percentages are too extreme.
                </p>
                <p>
                  Correlated words are counted as separate evidence, which inflates the log-odds. Measure the choices (accuracy, or AUC: how well it
                  ranks spam above normal) separately from calibration (reliability diagram, log loss, Brier score). If you need true probabilities,
                  fit Platt scaling or isotonic regression on held-out data (<code>CalibratedClassifierCV</code>), or switch to logistic regression.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Naive Bayes vs logistic regression: when would you pick each?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> Naive Bayes for little data or a quick start, logistic regression when you have plenty of data.
                </p>
                <p>
                  NB is generative (fits P(x|y) and P(y)); LR is discriminative (fits P(y|x)). For word counts both give a linear rule, but NB sets each
                  weight on its own by counting, while LR fits them together and so handles correlated features. Pick NB for tiny datasets, very many
                  sparse text features, streaming updates or a baseline. Pick LR with enough data, correlated features, or a need for calibrated
                  probabilities. In experiments NB often wins with few examples and LR with many.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Show that multinomial Naive Bayes is a linear classifier.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the log-odds is a fixed number plus one weight times each word count.
                </p>
                <p>
                  Let <Tex>{String.raw`x_w`}</Tex> be the count of word w and <Tex>{String.raw`\theta_{wy}`}</Tex> its probability in class y. Then{" "}
                  <Tex>{String.raw`P(x\mid y)=\frac{(\sum_w x_w)!}{\prod_w x_w!}\prod_w \theta_{wy}^{x_w}`}</Tex>. The factorial part is the same for
                  both classes and cancels, leaving{" "}
                  <Tex>{String.raw`\ln\frac{P(1\mid x)}{P(0\mid x)}=\ln\frac{\pi_1}{\pi_0}+\sum_w x_w\ln\frac{\theta_{w1}}{\theta_{w0}}`}</Tex>. That is{" "}
                  <Tex>{String.raw`b + \mathbf w^\top \mathbf x`}</Tex>, so the boundary is flat (a hyperplane) in the space of counts.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "When is the Gaussian Naive Bayes decision boundary linear, and when is it quadratic?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> straight if each feature has the same variance in both classes, curved if not.
                </p>
                <p>
                  The log-odds contains <Tex>{String.raw`\sum_j x_j^2\left(\frac{1}{2\sigma_{j0}^2}-\frac{1}{2\sigma_{j1}^2}\right)`}</Tex>. With equal
                  variances every squared term cancels (this is linear discriminant analysis with a diagonal covariance). With unequal variances the
                  boundary is quadratic, but its axes line up with the feature axes, because no cross terms <Tex>{String.raw`x_j x_k`}</Tex> appear.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your features are continuous but clearly not Gaussian (skewed, multimodal). What are your options within Naive Bayes?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> reshape the numbers, group them into bins, or use a more flexible curve.
                </p>
                <p>
                  (1) Transform each feature toward a bell shape (log, Box-Cox, quantile transform) and keep Gaussian NB. (2) Cut values into bins and
                  use categorical or multinomial NB with smoothing. (3) Replace each bell curve with a kernel density estimate (a smooth curve built
                  from the data) per class and feature. All three keep the independence assumption. If correlation is the real problem, remove it first
                  (for example with PCA) or use a model that captures interactions.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
