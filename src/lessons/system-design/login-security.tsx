import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { GluedOrPlaceholder, SignInElsewhere, StolenList, TicketOrCard } from "./widgets/login-security";

function SaltPicture() {
  return (
    <svg
      viewBox="0 0 260 130"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="The same code 27 is scrambled with salt 5 into 24 and with salt 8 into 45."
    >
      <path d="M46 36H68M63 31L68 36L63 41M184 36H206M201 31L206 36L201 41M46 96H68M63 91L68 96L63 101M184 96H206M201 91L206 96L201 101" fill="none" stroke="#71717a" />
      <rect x={70} y={20} width={112} height={32} rx={6} fill="#eef2ff" stroke="#4f46e5" />
      <rect x={70} y={80} width={112} height={32} rx={6} fill="#eef2ff" stroke="#4f46e5" />
      <rect x={208} y={20} width={44} height={32} rx={6} fill="#ffedd5" stroke="#ea580c" />
      <rect x={208} y={80} width={44} height={32} rx={6} fill="#ffedd5" stroke="#ea580c" />
      <g fontSize={11} fill="#18181b">
        <text x={8} y={14}>Asha</text>
        <text x={8} y={74}>Ben</text>
        <text x={26} y={41} textAnchor="middle" fontSize={14}>27</text>
        <text x={26} y={101} textAnchor="middle" fontSize={14}>27</text>
        <text x={126} y={40} textAnchor="middle">scramble + 5</text>
        <text x={126} y={100} textAnchor="middle">scramble + 8</text>
        <text x={230} y={41} textAnchor="middle" fontSize={14}>24</text>
        <text x={230} y={101} textAnchor="middle" fontSize={14}>45</text>
      </g>
    </svg>
  );
}

const SCRYPT = `import hashlib, hmac, os

def scramble(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt,
                          n=2**17, r=8, p=1, maxmem=2**28, dklen=32)

def register(password):
    salt = os.urandom(16)          # fresh random salt
    return salt, scramble(password, salt)

def check(password, salt, stored):
    return hmac.compare_digest(scramble(password, salt), stored)

salt_a, asha = register("mango-train-47")
salt_b, ben = register("mango-train-47")
print("same stored hash?", asha == ben)
print("salt bytes:", len(salt_a), "hash bytes:", len(asha))
print("right password:", check("mango-train-47", salt_a, asha))
print("wrong password:", check("mango-train-46", salt_a, asha))`;

const PLACEHOLDER = `import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (name TEXT)")
for name in ["Asha", "Ben", "O'Brien"]:
    db.execute("INSERT INTO users VALUES (?)", (name,))

def find(name):
    sql = "SELECT name FROM users WHERE name = ?"
    return [row[0] for row in db.execute(sql, (name,))]

print(find("Asha"))
print(find("O'Brien"))
print(find("' OR '1'='1"))

try:
    db.execute("SELECT name FROM users WHERE name = '" + "O'Brien" + "'")
except sqlite3.OperationalError as error:
    print("glued text fails:", error)`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A shop lets people sign in with a secret code. One night a thief copies the shop&apos;s whole list of users. Can the shop check codes without ever keeping them?
        </p>
        <p>
          It can. You will protect passwords, keep people logged in and decide what each person may do.
        </p>
      </Lead>

      <BigIdea
        hook="Keep a scramble of each password, never the password, and mix a different extra number into each one."
        because="To check a login you scramble what was typed and compare. A thief gets scrambles that must be guessed one person at a time."
      >
        <SaltPicture />
      </BigIdea>

      <Section id="by-hand" title="Two people, one code" eyebrow="Start here">
        <p>
          Use toy codes of two digits. Asha and Ben both chose <strong>27</strong>. The shop must not keep 27. So it keeps a scramble. Take the code, times 7, and keep the last two digits: 27 × 7 = 189, so keep <strong>89</strong>.
        </p>
        <CompareTable
          head={["Name", "Stored"]}
          rows={[
            ["Asha", "89"],
            ["Ben", "89"],
          ]}
          caption="The same code gives the same scramble."
        />
        <p>
          A thief sees that these two share a code. There are only 100 codes. So the thief can write all 100 scrambles in one table and look up every user.
        </p>
        <QuickCheck
          kind="predict"
          question="The shop gives each person a small extra number and writes it openly beside the name. The thief can read it. Does it still help?"
          options={["No, a number that is not secret is useless", "Yes, equal codes now look different", "Only if the shop hides the number"]}
          answer={1}
          explanation="The extra number does not need to be secret. It makes each person’s scramble different. The table below shows this."
        />
        <p>Give Asha the number 5 and Ben the number 8. Add it before you scramble.</p>
        <CompareTable
          head={["Name", "Extra", "Sum × 7", "Stored"]}
          rows={[
            ["Asha", "5", "32 × 7 = 224", "24"],
            ["Ben", "8", "35 × 7 = 245", "45"],
          ]}
          caption="Stored = the last two digits of (code + extra) × 7."
        />
        <p>
          Now Asha types 27 again. The shop reads her number 5, works out 24, and compares. Equal, so come in. Somebody else types 26: (26 + 5) × 7 = 217, so 17. That is not 24.
        </p>
        <p>
          Be honest about the toy. School maths can run it backwards, and two digits are far too few. A real scramble cannot be run backwards in practice. It is also slow on purpose.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The one-way scramble", "hash"],
            ["The open extra number", "salt"],
            ["Checking who you are", "authentication"],
            ["Deciding what you may do", "authorization"],
          ]}
        />
        <Callout kind="note" title="Going deeper: why the toy is weak">
          7 × 43 = 301, which ends in 01. So the thief multiplies by 43: 89 × 43 = 3,827, which ends in 27. In this toy the thief can also subtract the salt again. A real hash cannot be run backwards, so its salt cannot be peeled off.
        </Callout>
      </Section>

      <Section id="passwords" title="Keeping passwords" eyebrow="The stolen list">
        <p>
          Plan for the day the list is stolen. The thief then works on their own machines. Your login page cannot slow them down. They guess a password, hash it, and compare.
        </p>
        <p>
          A <strong>fast hash</strong> (made for speed, such as SHA-256) lets a strong graphics card try billions of guesses a second. A <strong>password hash</strong> is slow on purpose. Your server pays a fraction of a second once per login. The thief pays that price for every guess.
        </p>
        <Formula tex={String.raw`t = \frac{G \times U}{S}`} label="Time to try every guess on every salted user"
          where={[
            ["t", "seconds needed"],
            ["G", "guesses in the thief’s list"],
            ["U", "users, each with their own salt"],
            ["S", "guesses per second"],
          ]}
        >
          <strong>In words:</strong> take 1 billion guesses and 1 million users. At a rough 10 billion a second (fast hash), that is 100,000 seconds, about 28 hours. At a rough 10,000 a second (slow hash), it is about 3,200 years.
        </Formula>
        <p>
          These are the figure&apos;s numbers, not the toy codes. Choose a way of keeping passwords, move the sliders and compare.
        </p>
        <StolenList />
        <p>
          Without a salt, one pass over the guesses serves every user. With a salt, the thief starts again for each one. A ready table of hashes, made before the theft, becomes useless too.
        </p>
        <Trap
          title="“Salt and a slow hash make any password safe”"
          wrong="Asha’s password is 123456, hashed slowly with a salt. So it is safe."
          right="It sits near the top of every thief’s list. A few slow guesses find it."
          why="Salt and slowness make each guess cost more. They cannot fix a password that is guessed first."
        />
        <p>
          So refuse passwords that are on lists of leaked ones. Ask for length, and allow long phrases.
        </p>
        <p>
          Never invent your own hash. Use a tested library. The OWASP project (a public security group) recommends <strong>Argon2id</strong> first. <strong>scrypt</strong> and <strong>bcrypt</strong> are the usual other choices.
        </p>
        <p>This code registers two people with one password, using scrypt from Python&apos;s standard library.</p>
        <CodeBlock
          lang="python"
          title="passwords.py"
          code={SCRYPT}
          output={`same stored hash? False
salt bytes: 16 hash bytes: 32
right password: True
wrong password: False`}
        />
        <p>
          <strong>In words:</strong> Asha and Ben both use <code>mango-train-47</code>, yet the hashes differ. <code>os.urandom</code> makes 16 random bytes of salt. The three settings <code>n</code>, <code>r</code> and <code>p</code> set the cost. <code>compare_digest</code> takes the same time wherever two hashes differ, so timing leaks nothing.
        </p>
        <Callout kind="note" title="Going deeper: settings">
          OWASP&apos;s minimums include Argon2id with 19 MiB of memory, 2 passes and 1 lane. For scrypt it gives n = 2^17, r = 8, p = 1, as above. bcrypt reads only the first 72 bytes of a password. Store the settings with each hash, so you can raise them later.
        </Callout>
      </Section>

      <Section id="logged-in" title="Staying logged in" eyebrow="After the password">
        <p>
          HTTP forgets you after each request. You should not type your password on every page. So after login the site hands your browser something to show next time. It usually travels in a <strong>cookie</strong>, a small note the browser sends back.
        </p>
        <p>
          The first way is a cloakroom ticket. The server makes a long random number and keeps a list: number → Asha. This is a <strong>session</strong>. Every server must be able to read that list.
        </p>
        <p>
          The second way is a signed pass. The facts (“Asha, ends 10:15”) are written on it, then signed with a secret key. This is a <strong>signed token</strong>. The common format is the <strong>JWT</strong> (JSON Web Token). Anybody who holds it can read it. Nobody can change it without breaking the signature.
        </p>
        <QuickCheck
          kind="predict"
          question="A site uses signed tokens that last 15 minutes. A thief copied yours. One minute later you press “Log out”. What can the thief do?"
          options={["Nothing, the token died at log out", "Keep using it until it ends", "Use it on one server only"]}
          answer={1}
          explanation="The servers keep no list, so log out changes nothing on them. The copy stays valid until its end time. Try it in the figure below."
        />
        <p>Log in, change a letter, log out and ask again. Do it with both kinds.</p>
        <TicketOrCard />
        <CompareTable
          head={["Question", "Session", "Signed token"]}
          rows={[
            ["What the browser holds", "A random number", "Facts plus signature"],
            ["What each check needs", "A look in the shared list", "The key to check with"],
            ["Log out", "Cross out the line: works at once", "Usually works until it ends"],
          ]}
        />
        <p>
          So make tokens short-lived, in minutes. Give a second, longer <strong>refresh token</strong> that fetches a new one. The server keeps a record of refresh tokens, so it can cancel them at log out. A server must also check the end time and accept only the signing method it expects.
        </p>
        <p>Set three marks on the login cookie.</p>
        <StepsList
          items={[
            { title: "HttpOnly", body: "Scripts in the page cannot read the cookie." },
            { title: "Secure", body: "The browser sends it only over HTTPS, the encrypted form of HTTP." },
            { title: "SameSite (Lax or Strict)", body: "The browser holds it back on most requests that another site starts." },
          ]}
        />
        <Callout kind="note" title="Going deeper: signed is not secret">
          A normal JWT is only encoded, which anybody can undo. Never put a password or private data in it. A signature can use one shared key (HMAC). It can also use a key pair, where servers that check hold only the public half.
        </Callout>
      </Section>

      <Section id="sign-in-with" title="“Sign in with …”" eyebrow="Another site vouches">
        <p>
          Sometimes you sign in to an app with an account from another site. You should not give the app that password. Instead the other site tells the app who you are.
        </p>
        <p>
          <strong>OAuth 2.0</strong> is a standard for letting an app act for you with limited rights. <strong>OpenID Connect</strong> (OIDC) is a thin layer on top that says who you are. The usual path is the <strong>authorization code flow</strong> with <strong>PKCE</strong> (Proof Key for Code Exchange, said “pixie”).
        </p>
        <p>Three words first. The <strong>ID token</strong> says who signed in. The <strong>access token</strong> lets the app call the other site. The <strong>state</strong> is a random mark that ties the answer to your own request.</p>
        <p>Step through the flow and watch who knows what.</p>
        <SignInElsewhere />
        <p>
          Why two trips? The code passes through your browser&apos;s address bar, where it might leak. It is worth little alone. To swap it for tokens, the sender must show the verifier, which never went through the browser.
        </p>
        <Callout kind="note" title="Going deeper: what else to check">
          The login site accepts only return addresses registered before. The app checks the ID token&apos;s signature, who issued it, whom it is for and its end time. OIDC also has a <strong>nonce</strong>, a random value that stops an old ID token being replayed.
        </Callout>
      </Section>

      <Section id="allowed" title="What may you do?" eyebrow="Authorization">
        <p>
          Login answers who you are. It does not say what you may touch. A common method is <strong>roles</strong>: each user has a role, such as customer or admin, and each role has permissions.
        </p>
        <p>
          Roles are not enough. Say Asha opens <code>/orders/1001</code>, her own order. She changes the number to <code>/orders/1002</code>. That is Ben&apos;s order. If the server only checks “is somebody logged in?”, she sees it.
        </p>
        <p>
          The server must ask on every request: <strong>is this order yours?</strong> Hiding the button in the page does not count, because anybody can send a request by hand. OWASP&apos;s top-10 list of web risks puts broken access control first.
        </p>
        <CompareTable
          head={["Answer", "Meaning"]}
          rows={[
            ["401 Unauthorized", "I do not know who you are. Log in."],
            ["403 Forbidden", "I know you, but you may not do this."],
          ]}
          caption="These are HTTP status codes. Some sites answer 404 to hide that a thing exists."
        />
        <p>
          Give every person and program only the rights it needs. This rule is called <strong>least privilege</strong>. The shop&apos;s report job may read orders, but it may not delete them.
        </p>
        <QuickCheck
          question="Ben is logged in and asks to delete Asha’s order. Which answer fits best?"
          options={["200, he is logged in", "401, he is not logged in", "403, he is known but not allowed"]}
          answer={2}
          explanation="The server knows Ben, so it is not 401. The order is not his, so the answer is 403 (or 404 to hide it)."
        />
      </Section>

      <Section id="attacks" title="Four classic attacks and their fixes" eyebrow="Defence">
        <p>
          The first one hides in a login or search box. The site glues your text into a database command. Then your text can become part of the command. This is <strong>SQL injection</strong>. Try it on the toy table.
        </p>
        <GluedOrPlaceholder />
        <p>
          The fix is a <strong>placeholder</strong>, also called a parameterized query. You send the command with a <code>?</code> and send the value separately. The database never reads the value as command words.
        </p>
        <p>This code searches a small table in memory with a placeholder, then shows glued text breaking.</p>
        <CodeBlock
          lang="python"
          title="placeholder.py"
          code={PLACEHOLDER}
          output={`['Asha']
["O'Brien"]
[]
glued text fails: near "Brien": syntax error`}
        />
        <p>
          <strong>In words:</strong> <code>O&apos;Brien</code> is found, quote and all. The odd text <code>&apos; OR &apos;1&apos;=&apos;1</code> matches nobody, because it is only a strange name. Glued in, the quote in O&apos;Brien ends the text too early.
        </p>
        <p>The other three:</p>
        <CompareTable
          head={["Attack", "What happens", "Fix"]}
          rows={[
            ["XSS (cross-site scripting)", "Somebody’s text, such as a comment, runs as a script in your visitors’ browsers.", "Escape output, so text shows as text. Add a Content Security Policy, a list of allowed script sources."],
            ["CSRF (cross-site request forgery)", "Another site makes your browser send a request, and your cookie goes along.", "SameSite cookies, and a secret token in each form that the other site cannot read. Never change data on a GET."],
            ["Guessing and stolen passwords", "Programs try common passwords, or ones leaked from other sites.", "Rate limit, a second factor, passkeys."],
          ]}
        />
        <p>
          A <Link href="/system-design/rate-limiting" className="text-indigo-700 underline">rate limit</Link> caps the tries per account and per network address. A <strong>second factor</strong> is another proof, such as a code from an app or a security key. A <strong>passkey</strong> replaces the password with a key pair. The site keeps only the public half. It works only on the real site&apos;s address, so a fake copy cannot use it.
        </p>
        <Trap
          title="“We removed quote marks, so SQL injection is solved”"
          wrong="Delete every quote from the input. O’Brien is now OBrien, and number fields need no quotes anyway."
          right="Use placeholders for every value. O’Brien stays O’Brien."
          why="Filtering tries to guess every bad input. A placeholder never treats input as a command."
        />
      </Section>

      <Section id="around" title="Around the login" eyebrow="The rest of the wall">
        <p>A strong password store does not help if another door is open.</p>
        <StepsList
          items={[
            { title: "HTTPS everywhere", body: <>It encrypts what travels. See <Link href="/os-networking/http-https" className="text-indigo-700 underline">HTTP and HTTPS</Link>.</> },
            { title: "No secrets in the code", body: "Keep database passwords and keys in a secret store or in settings outside the code. Change them if they leak." },
            { title: "Update", body: "Libraries get security fixes. Apply them soon." },
            { title: "Clean logs", body: "Never log passwords, session numbers or tokens." },
            { title: "Safe reset links", body: "Make them random, single use and short-lived. Store only their hash." },
            { title: "Same answer", body: "Say “wrong name or password”, so strangers cannot learn who has an account." },
            { title: "A plan for a leak", body: "Know how you will end all sessions, change keys, force resets and tell users." },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Toy: code 27, salt 5, times 7, last two digits. What is stored?", back: "(27 + 5) × 7 = 224, so 24. With salt 8 the same code gives 45." },
            { front: "Is a salt secret?", back: "No. It sits beside the hash. It makes equal passwords look different and forces a separate attack per user." },
            { front: "Why should a password hash be slow?", back: "A login pays the delay once. A thief pays it for every guess." },
            { front: "Why can a signed token survive log out?", back: "Servers keep no list. They check the signature and end time, so a copy works until it ends." },
            { front: "Can you hide data inside a normal JWT?", back: "No. Anybody can read it. The signature only stops changes." },
            { front: "401 or 403?", back: "401: who are you? 403: I know you, but you may not." },
            { front: "Asha changes /orders/1001 to 1002. What stops her?", back: "A server check on every request: does this order belong to this user?" },
            { front: "Is removing quotes enough against SQL injection?", back: "No. Use placeholders, so values are never read as command words." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/rate-limiting", title: "Rate limiting", why: "Slowing down password guessing." },
            { href: "/os-networking/http-https", title: "HTTP and HTTPS", why: "Cookies and tokens travel on these." },
            { href: "/system-design/api-design", title: "API design", why: "Status codes and who may call what." },
            { href: "/system-design/microservices", title: "Microservices", why: "Where many services must check the same person." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Passwords", body: "Store a slow, salted hash (Argon2id first) from a tested library. Never the password." },
            { title: "Sessions and tokens", body: "Session: a list, easy to cancel. Signed token: no list, so keep it short-lived." },
            { title: "Cookies", body: "HttpOnly, Secure, SameSite." },
            { title: "Sign in with …", body: "OIDC code flow with PKCE. Your app never sees the other password." },
            { title: "Permissions", body: "Check on the server, every request, including whose thing it is. Give the least rights." },
            { title: "Attacks", body: "Placeholders, escaped output, CSRF tokens, rate limits, second factor or passkeys." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How do you store passwords?",
            a: (
              <p>
                <strong>In short:</strong> never store the password, only a slow, salted hash of it. Use Argon2id (or scrypt or bcrypt) through a tested library, with a random salt per user. At login, hash the typed password with that salt and settings, then compare.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Is the salt secret?",
            a: (
              <p>
                <strong>In short:</strong> no, it is stored next to the hash. It stops ready-made tables and hides equal passwords. It forces the thief to attack each user separately. A <strong>pepper</strong> is different: an extra secret kept outside the database.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is the difference between 401 and 403?",
            a: (
              <p>
                <strong>In short:</strong> 401 means you are not authenticated, and 403 means you are not allowed. Logging in can fix a 401. Logging in again as the same user does not fix a 403.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Session or JWT?",
            a: (
              <p>
                <strong>In short:</strong> a session is easier to cancel, and a signed token is easier to check across many services. A session needs a shared store that every server reads. A token needs only a key, but its facts can go stale and it is hard to cancel. For one web app, sessions are a sensible default.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What problem does OAuth solve?",
            a: (
              <p>
                <strong>In short:</strong> it lets an app get limited access to your account on another site without your password. You can cancel that access later. OAuth alone is about permission. Use OpenID Connect when you want to know who the user is.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is SQL injection and how do you stop it?",
            a: (
              <p>
                <strong>In short:</strong> it is user input being read as part of a database command. Use parameterized queries everywhere. A placeholder cannot stand for a table or column name, so pick those from a fixed allowed list. Also give the database account few rights.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How do you log out a user who holds a JWT?",
            a: (
              <p>
                <strong>In short:</strong> you usually cannot take back the token itself, so limit its life. Keep access tokens to minutes and cancel the refresh token at log out. If log out must work at once, keep a list of blocked token IDs until they end, or check a version number stored for the user. Both bring back a look-up on each request.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
