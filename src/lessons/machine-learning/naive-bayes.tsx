import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DoubleCountingLab, GaussianNBLab, NaiveBayesByHand, SpamFilterLab } from "./widgets/naive-bayes";

export default function NaiveBayes() {
  return (
    <>
      <Lead>
        <p>
          Naive Bayes turns Bayes&apos; rule into a classifier with one bold assumption: given the class, the features are independent. That
          assumption is almost always false, yet the model trains by counting, predicts with one multiplication per feature, and is still a strong
          baseline for text. Interviewers use it to check that you can apply Bayes&apos; rule by hand, know why smoothing and log space are
          mandatory, and can explain why a wrong assumption still gives good decisions but bad probabilities.
        </p>
      </Lead>

      <Section id="bayes-rule" title="Bayes' rule, turned into a classifier" eyebrow="Basics">
        <p>
          We want <Tex>{String.raw`P(y \mid x_1,\dots,x_d)`}</Tex>: the probability of a class given the features (for an email, its words). Bayes&apos;
          rule flips it into things we can count, and the naive assumption factorizes the likelihood into one term per feature:
        </p>
        <Formula
          label="Naive Bayes"
          tex={String.raw`P(y \mid x_1,\dots,x_d) \;=\; \frac{P(y)\,P(x_1,\dots,x_d \mid y)}{P(x_1,\dots,x_d)} \;\overset{\text{naive}}{\propto}\; P(y)\prod_{j=1}^{d} P(x_j \mid y)`}
          where={[
            [String.raw`P(y)`, "prior: how common the class is"],
            [String.raw`P(x_j \mid y)`, "likelihood of feature j within class y"],
            [String.raw`P(x_1,\dots,x_d)`, "evidence: identical for every class, so it can be dropped for the argmax"],
            [String.raw`\propto`, "equal up to a factor that does not depend on y"],
          ]}
        >
          Without the assumption, the joint <Tex>{String.raw`P(x_1,\dots,x_d \mid y)`}</Tex> over d binary words needs <Tex>{String.raw`2^d - 1`}</Tex>{" "}
          numbers per class, which is hopeless for a 50,000-word vocabulary. With it, we need just d per class, and each one is a simple frequency.
        </Formula>
        <p>
          For text, the standard version is <strong>multinomial</strong> Naive Bayes: an email is a bag of word tokens, and{" "}
          <Tex>{String.raw`P(w \mid y)`}</Tex> is the share of class-y tokens that are the word w. Training is literally counting. Walk through it once
          by hand, because &quot;classify this email from these six training emails&quot; is a common whiteboard question:
        </p>
        <NaiveBayesByHand />
        <Formula
          label="Multinomial likelihood with Laplace (additive) smoothing"
          tex={String.raw`\hat P(w \mid y) = \frac{\operatorname{count}(w, y) + \alpha}{N_y + \alpha V}`}
          where={[
            [String.raw`\operatorname{count}(w,y)`, "times word w appears in class-y training emails"],
            [String.raw`N_y`, "total word tokens in class y"],
            [String.raw`V`, "vocabulary size"],
            [String.raw`\alpha`, "pseudo-count: 1 is Laplace, 0 < α < 1 is Lidstone"],
          ]}
        >
          Adding α to every count (and αV to the denominator so the probabilities still sum to 1) guarantees no word ever has probability 0. In
          Bayesian terms it is the posterior mean under a symmetric Dirichlet(α) prior on the word distribution.
        </Formula>
      </Section>

      <Section id="log-odds" title="Evidence adds up in log space" eyebrow="Core">
        <p>
          With two classes, divide the spam score by the ham score and take logs. The product becomes a sum, and the whole model becomes a running
          tally of evidence:
        </p>
        <Formula
          label="Naive Bayes in log-odds form"
          tex={String.raw`\ln\frac{P(\text{spam}\mid x)}{P(\text{ham}\mid x)} \;=\; \underbrace{\ln\frac{\pi}{1-\pi}}_{\text{prior}} \;+\; \sum_{i=1}^{n}\underbrace{\ln\frac{P(w_i\mid \text{spam})}{P(w_i\mid \text{ham})}}_{\text{evidence from word } i},\qquad P(\text{spam}\mid x) = \sigma(\text{log-odds})`}
        >
          Each word contributes its log-likelihood ratio: positive if it is more common in spam, negative if more common in ham, zero if it is
          equally common. A repeated word contributes once per occurrence. The sigmoid <Tex>{String.raw`\sigma(z) = 1/(1+e^{-z})`}</Tex> turns the
          total back into a probability.
        </Formula>
        <SpamFilterLab />
        <QuickCheck
          question="Smoothing is off. An email contains 20 very spammy words plus 'lunch', which appeared 12 times in ham training emails and never in spam. What does the model output?"
          options={[
            "Spam with high probability: 20 spammy words outweigh one hammy word",
            "Exactly P(spam) = 0: one zero likelihood wipes out the product",
            "P(spam) = 0.5, since the evidence cancels",
            "An error, because 'lunch' is out of vocabulary",
          ]}
          answer={1}
          explanation={
            <>
              P(lunch | spam) = 0/N, so the spam score is a product containing a zero: the log-likelihood ratio is −∞ and no finite amount of other
              evidence can beat it. &quot;lunch&quot; is in the vocabulary (it was seen in ham), so it is not ignored. Additive smoothing fixes this
              by giving every word a small non-zero probability in every class.
            </>
          }
        />
        <Callout kind="pitfall" title="Always compute in log space">
          <p>
            Multiplying a thousand probabilities of about 10⁻⁴ gives 10⁻⁴⁰⁰⁰, far below the smallest positive double (about 10⁻³⁰⁸), so the product
            underflows to 0 for <em>both</em> classes. Sum log-probabilities instead, and when you need normalized probabilities use the log-sum-exp
            trick: <Tex>{String.raw`\log\sum_k e^{a_k} = m + \log\sum_k e^{a_k - m}`}</Tex> with <Tex>{String.raw`m = \max_k a_k`}</Tex>.
          </p>
        </Callout>
      </Section>

      <Section id="gaussian-nb" title="Continuous features: Gaussian Naive Bayes" eyebrow="Core">
        <p>
          For real-valued features, model each one inside each class as a 1-D Gaussian with its own mean and variance, estimated by the sample
          mean and variance of that feature in that class:
        </p>
        <Formula
          label="Gaussian Naive Bayes"
          tex={String.raw`\log P(y{=}c \mid x) = \log \pi_c \;-\; \sum_{j=1}^{d}\left[\tfrac12\log\!\left(2\pi\sigma_{jc}^2\right) + \frac{(x_j-\mu_{jc})^2}{2\sigma_{jc}^2}\right] + \text{const}`}
          where={[
            [String.raw`\mu_{jc},\ \sigma^2_{jc}`, "mean and variance of feature j in class c"],
            [String.raw`\pi_c`, "class prior"],
          ]}
        >
          A product of independent 1-D Gaussians is a multivariate Gaussian with a <em>diagonal</em> covariance matrix. Its contours are ellipses
          that can stretch along the axes but cannot tilt. Different variances per class make the boundary quadratic; variances shared across
          classes make it linear.
        </Formula>
        <GaussianNBLab />
        <QuickCheck
          question="You fit Gaussian Naive Bayes to two features that are strongly correlated within each class. What can the model NOT represent?"
          options={[
            "Different means for the two classes",
            "Different variances for the two features",
            "Tilted (rotated) density ellipses, i.e. within-class correlation",
            "A curved decision boundary",
          ]}
          answer={2}
          explanation={
            <>
              Tilt needs an off-diagonal covariance term, and the independence assumption fixes it at zero. Means and per-feature variances are
              exactly its parameters, and with class-specific variances the boundary is already quadratic (curved). Full-covariance QDA captures the
              tilt at the cost of <Tex>{String.raw`d(d+1)/2`}</Tex> covariance parameters per class instead of d.
            </>
          }
        />
      </Section>

      <Section id="why-it-works" title="Why 'naive', and why it still works" eyebrow="Advanced">
        <p>
          Words are never independent given the class: &quot;San&quot; predicts &quot;Francisco&quot;, and a phishing email that says
          &quot;verify&quot; usually also says &quot;account&quot;. Naive Bayes counts that shared evidence twice. The key insight is that{" "}
          <strong>classification only needs the right side of 50%</strong>, not the right probability. Double counting inflates the log-odds, but
          if it inflates them roughly symmetrically, the sign (the decision) survives.
        </p>
        <DoubleCountingLab />
        <p>
          That is the theory behind the folk wisdom: Naive Bayes is often a good <em>classifier</em> and a poor <em>probability estimator</em>{" "}
          (Domingos and Pazzani showed it can be optimal under 0-1 loss even when independence is badly violated). Decisions do flip when the
          redundancy is lopsided, for example when one class&apos;s evidence is duplicated and the other&apos;s isn&apos;t. If you need real
          probabilities (ranking by risk, expected-cost thresholds, combining with other models), recalibrate with Platt scaling or isotonic
          regression on held-out data.
        </p>
        <SubHeading>Generative vs discriminative</SubHeading>
        <p>
          Naive Bayes is <strong>generative</strong>: it models <Tex>{String.raw`P(x\mid y)P(y)`}</Tex> and derives the posterior. Logistic
          regression is <strong>discriminative</strong>: it models <Tex>{String.raw`P(y\mid x)`}</Tex> directly. For multinomial and Bernoulli NB,
          the log-odds above is linear in the word counts, so both models draw the same family of boundaries; they just fit the weights
          differently. NB estimates each weight independently from counts, so it reaches its (higher) asymptotic error with very little data;
          logistic regression fits the weights jointly, so it needs more data but ends up better when features are correlated (Ng and Jordan,
          2002).
        </p>
        <CompareTable
          head={["Variant", "Feature model", "Use it for", "Note"]}
          rows={[
            ["Multinomial", "Word counts ~ multinomial", "Text with counts or TF-IDF", "The default for documents; tune α"],
            ["Bernoulli", "Binary presence/absence per word", "Short texts, binary features", "Absent words count as evidence too"],
            ["Gaussian", "Each feature ~ 1-D normal per class", "Continuous features", "Transform skewed features first"],
            ["Complement", "Multinomial fit on the complement of each class", "Imbalanced text classes", "More stable weights than Multinomial"],
            ["Categorical", "Each feature ~ categorical per class", "Discrete non-count features", "Needs smoothing like Multinomial"],
          ]}
        />
      </Section>

      <Section id="in-practice" title="In practice" eyebrow="In practice">
        <CodeBlock
          title="Spam filter baseline in scikit-learn"
          code={`from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB, GaussianNB
from sklearn.pipeline import make_pipeline
from sklearn.calibration import CalibratedClassifierCV

clf = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))
clf.fit(train_texts, train_labels)
clf.predict_proba(["free cash today"])        # computed in log space internally

# Continuous features: per-class mean and variance of each feature.
gnb = GaussianNB().fit(X_train, y_train)      # var_smoothing guards tiny variances

# Need trustworthy probabilities? Calibrate on held-out folds.
cal = CalibratedClassifierCV(MultinomialNB(), method="isotonic", cv=5)`}
          highlightLines={[6]}
        />
        <CodeBlock
          title="Multinomial NB from scratch (NumPy)"
          code={`import numpy as np
from scipy.special import logsumexp

def fit(X, y, alpha=1.0):                 # X: (n, V) word counts, y in {0..K-1}
    K = y.max() + 1
    log_prior = np.log(np.bincount(y, minlength=K) / len(y))
    counts = np.stack([X[y == k].sum(axis=0) for k in range(K)]) + alpha
    log_lik = np.log(counts / counts.sum(axis=1, keepdims=True))   # (K, V)
    return log_prior, log_lik

def predict_proba(X, log_prior, log_lik):
    joint = X @ log_lik.T + log_prior     # (n, K) unnormalized log posteriors
    return np.exp(joint - logsumexp(joint, axis=1, keepdims=True))`}
          highlightLines={[7, 12]}
        />
        <Callout kind="tip">
          <p>
            Pitch Naive Bayes as the <em>first</em> model for a text problem: it trains in one pass (O(n·d)), supports online updates
            (<code>partial_fit</code>), needs almost no tuning beyond α, and is hard to beat with tiny labeled sets. Then say what you would try next
            (logistic regression on TF-IDF, then a fine-tuned transformer) and that you would calibrate it before using its probabilities.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The model", body: "P(y | x) ∝ P(y) Πⱼ P(xⱼ | y): features assumed independent given the class." },
            { title: "Training = counting", body: "Priors are class frequencies; likelihoods are per-class feature frequencies (or means and variances)." },
            { title: "Smoothing", body: "(count + α) / (N_y + αV). Without it, one unseen word forces a class probability to exactly 0." },
            { title: "Log space", body: "Sum log-probabilities and normalize with log-sum-exp; raw products underflow." },
            { title: "Linear in disguise", body: "Multinomial/Bernoulli NB has log-odds linear in the features, like logistic regression with weights fit by counting." },
            { title: "Good decisions, bad probabilities", body: "Correlated features are double-counted, so probabilities are overconfident. Calibrate if you need them." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is Naive Bayes called 'naive'?",
            a: (
              <p>
                Because it assumes all features are conditionally independent given the class:{" "}
                <Tex>{String.raw`P(x_1,\dots,x_d\mid y)=\prod_j P(x_j\mid y)`}</Tex>. It is &quot;naive&quot; since real features (words in an email,
                pixels, measurements) are correlated. The payoff is that the number of parameters drops from exponential in d to linear in d, so each
                one can be estimated reliably from counts.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is Laplace smoothing and why do we need it?",
            a: (
              <p>
                Add a pseudo-count α (1 for Laplace) to every word count:{" "}
                <Tex>{String.raw`\hat P(w\mid y)=(\text{count}(w,y)+\alpha)/(N_y+\alpha V)`}</Tex>. Without it, a word never seen in a class gets
                probability 0, the product of likelihoods becomes 0, and that single word overrides all other evidence. With words missing from both
                classes in a single email, both scores become 0 and the posterior is 0/0. α is a hyperparameter: tune it on validation data.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Classify 'free cash today' given these six training emails (spam: 'win cash now', 'free cash offer', 'win free prize'; ham: 'team meeting today', 'project meeting notes', 'free lunch today'), with add-one smoothing.",
            a: (
              <p>
                Priors 3/6 each. Each class has 9 tokens and V = 12, so the denominators are 21. Spam: P(free) = 3/21, P(cash) = 3/21, P(today) = 1/21,
                score ∝ 0.5 · 9/21³. Ham: P(free) = 2/21, P(cash) = 1/21, P(today) = 3/21, score ∝ 0.5 · 6/21³. Normalizing gives P(spam | email) = 9 /
                (9 + 6) = 0.6, so spam. Without smoothing both scores are 0, because &quot;today&quot; never occurs in spam and &quot;cash&quot; never
                occurs in ham.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Naive Bayes reports 99.9% spam probability for many emails that turn out to be ham. Is the model broken?",
            a: (
              <p>
                Not necessarily. Correlated features (repeated or co-occurring words) are counted as independent evidence, which multiplies the
                log-odds and pushes probabilities toward 0 and 1. The ranking and the decisions can still be good. Check accuracy or AUC separately from
                calibration (reliability diagram, log loss, Brier score). If you need calibrated probabilities, fit Platt scaling or isotonic
                regression on held-out data (<code>CalibratedClassifierCV</code>), or switch to logistic regression.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Naive Bayes vs logistic regression: when would you pick each?",
            a: (
              <p>
                NB is generative (fits P(x|y) and P(y)); LR is discriminative (fits P(y|x)). For count features both give linear log-odds, but NB fits
                each weight independently by counting, so it needs very little data and trains in one pass; LR fits weights jointly and accounts for
                correlated features. Pick NB for tiny datasets, very high-dimensional sparse text, streaming updates or a quick baseline. Pick LR when
                you have enough data, correlated features, or need calibrated probabilities. Empirically NB wins at small n and LR at large n.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Show that multinomial Naive Bayes is a linear classifier.",
            a: (
              <p>
                For counts <Tex>{String.raw`x_w`}</Tex>, the class-conditional likelihood is{" "}
                <Tex>{String.raw`P(x\mid y)=\frac{(\sum_w x_w)!}{\prod_w x_w!}\prod_w \theta_{wy}^{x_w}`}</Tex>. The multinomial coefficient is the same
                for both classes and cancels in the ratio, leaving{" "}
                <Tex>{String.raw`\ln\frac{P(1\mid x)}{P(0\mid x)}=\ln\frac{\pi_1}{\pi_0}+\sum_w x_w\ln\frac{\theta_{w1}}{\theta_{w0}}`}</Tex>: a bias
                plus a weighted sum of counts, i.e. <Tex>{String.raw`b + \mathbf w^\top \mathbf x`}</Tex>. The decision boundary is a hyperplane in
                count space.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "When is the Gaussian Naive Bayes decision boundary linear, and when is it quadratic?",
            a: (
              <p>
                The log-odds contains <Tex>{String.raw`\sum_j x_j^2\left(\frac{1}{2\sigma_{j0}^2}-\frac{1}{2\sigma_{j1}^2}\right)`}</Tex>. If each
                feature&apos;s variance is the same in both classes, every quadratic term cancels and the boundary is linear (it is then LDA with a
                diagonal covariance). If variances differ by class, the boundary is a quadratic curve, but still one whose axes align with the feature
                axes, because no cross terms <Tex>{String.raw`x_j x_k`}</Tex> can appear.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Your features are continuous but clearly not Gaussian (skewed, multimodal). What are your options within Naive Bayes?",
            a: (
              <p>
                (1) Transform each feature toward normality (log, Box-Cox, quantile transform) and keep Gaussian NB. (2) Discretize into bins and use
                categorical/multinomial NB with smoothing. (3) Replace each 1-D Gaussian with a kernel density estimate per class and feature: still
                naive, but flexible marginals. The independence assumption is unaffected by any of these; if correlation is the real problem, decorrelate
                first (e.g. PCA) or move to a model that captures interactions.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
