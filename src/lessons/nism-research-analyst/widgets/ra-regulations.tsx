"use client";

import { useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";

/* ============================================================ 14.1  who regulates what */

type Reg = { id: string; name: string; law: string; role: string; points: string[]; color: string };

const REGS: Reg[] = [
  {
    id: "mof",
    name: "Ministry of Finance",
    law: "Union Budget, taxation and financial legislation",
    role: "Government ministry with five departments",
    color: C.blue,
    points: [
      "Department of Economic Affairs: fiscal policy, the capital market and stock exchanges, the Union Budget, bank notes and coins design",
      "Department of Expenditure: expenditure management and the financial rules for Central Government employees",
      "Department of Revenue: direct and indirect taxes through CBDT and CBEC",
      "Department of Financial Services: banks, insurance, pension reforms, MSME finance",
      "Department of Disinvestments: disinvestment and privatisation of public sector undertakings",
    ],
  },
  {
    id: "mca",
    name: "Ministry of Corporate Affairs",
    law: "Companies Act and allied Acts",
    role: "Regulates how the corporate sector works",
    color: C.orange,
    points: [
      "Registrar of Companies (ROC) registers companies and checks they follow the law",
      "Administers the Competition Act, 2002, which replaced the MRTP Act, 1969",
      "Supervises ICAI, ICSI and ICWAI (the cost accountants' institute)",
      "Also administers the Partnership Act 1932, the Companies (Donations to National Funds) Act 1951 and the Societies Registration Act 1980",
    ],
  },
  {
    id: "rbi",
    name: "Reserve Bank of India",
    law: "Monetary policy; Foreign Exchange Management Act, 1999",
    role: "The central bank",
    color: C.green,
    points: [
      "Monetary authority: price stability with enough credit for productive sectors",
      "Regulator and supervisor of the banking and financial system",
      "Manager of foreign exchange under FEMA 1999",
      "Issuer of currency and coins",
      "Developmental role, and banker to the Government and to scheduled banks",
    ],
  },
  {
    id: "sebi",
    name: "SEBI",
    law: "SEBI Act, 1992 (set up under Section 3)",
    role: "Regulator of the securities market",
    color: C.violet,
    points: [
      "Protects investors, promotes and regulates the securities market",
      "Registers and regulates stock brokers, intermediaries and other market players, and promotes self-regulatory organisations",
      "Prohibits insider trading and fraudulent and unfair trade practices; regulates takeovers",
      "Can inspect, inquire, audit, adjudicate and penalise",
      "Merged with the Forward Markets Commission on 28 September 2015, so it also oversees commodity futures",
    ],
  },
  {
    id: "irdai",
    name: "IRDAI",
    law: "IRDA Act, 1999",
    role: "Regulator of insurance",
    color: C.magenta,
    points: [
      "Licensing authority for insurance companies; sets their capital and net-worth requirements",
      "Sets the rules for insurance contract terms, and for distributors' qualification, training and commission",
      "Supervises the Tariff Advisory Committee, which fixes general insurance rates",
      "Lays down how insurers may invest their funds",
    ],
  },
  {
    id: "pfrda",
    name: "PFRDA",
    law: "PFRDA Act, 2013 (constituted October 2003)",
    role: "Regulator of pensions",
    color: C.aqua,
    points: [
      "Promotes old-age income security by establishing, developing and regulating pension funds",
      "Protects the interests of subscribers to pension fund schemes",
      "Designs the structure of the National Pension System (NPS)",
      "Registers fund managers, custodians, the Central record keeping agency and trustee banks",
    ],
  },
  {
    id: "ibbi",
    name: "IBBI",
    law: "Insolvency and Bankruptcy Code, 2016",
    role: "Regulator of the insolvency process",
    color: C.red,
    points: [
      "Oversees insolvency professionals, their entities and their agencies",
      "Makes and enforces rules on corporate and individual insolvency and liquidation",
      "Is also the authority for regulation and development of valuers",
    ],
  },
];

const WHO: { q: string; a: string; why: string }[] = [
  { q: "Registers a stock broker and can ban an insider from the market.", a: "sebi", why: "Registering and regulating intermediaries and prohibiting insider trading are SEBI functions." },
  { q: "Fixes the capital and net-worth rules for a new life insurer.", a: "irdai", why: "IRDAI is the licensing authority for insurers and defines their capital and net-worth requirements." },
  { q: "Registers the fund managers and custodians of the National Pension System.", a: "pfrda", why: "PFRDA designs the NPS structure and registers its constituents." },
  { q: "Administers FEMA 1999 and issues currency notes.", a: "rbi", why: "RBI is the manager of foreign exchange and the issuer of currency." },
  { q: "Registers a new company and checks that it follows the Companies Act.", a: "mca", why: "The Ministry of Corporate Affairs does this through the Registrar of Companies." },
  { q: "Regulates insolvency professionals and also valuers.", a: "ibbi", why: "IBBI is set up under the Insolvency and Bankruptcy Code, 2016, and is also the authority for valuers." },
  { q: "Prepares the Union Budget every year.", a: "mof", why: "The Department of Economic Affairs in the Ministry of Finance prepares it." },
  { q: "Oversees futures trading in commodities since the Forward Markets Commission merged in 2015.", a: "sebi", why: "SEBI absorbed the FMC on 28 September 2015." },
];

export function RegulatorMap() {
  const [sel, setSel] = useState("sebi");
  const [qi, setQi] = useState(0);
  const [picks, setPicks] = useState<(string | null)[]>(() => WHO.map(() => null));
  const r = REGS.find((x) => x.id === sel) ?? REGS[0];
  const cur = WHO[qi];
  const picked = picks[qi];
  const score = picks.reduce((s, p, i) => s + (p === WHO[i].a ? 1 : 0), 0);
  const done = picks.filter((p) => p !== null).length;
  return (
    <Figure
      title="Seven regulators, seven jobs"
      tag="Click and test"
      caption="Tap a regulator to see its law and its main jobs. Then match each situation below to the right one."
      controls={
        <div className="space-y-3">
          <div className="text-sm font-semibold text-zinc-800">Who handles it? ({done} of {WHO.length} answered, {score} right)</div>
          <div className="rounded-xl bg-white px-3 py-2 text-[14.5px] ring-1 ring-zinc-200">{cur.q}</div>
          <div className="flex flex-wrap gap-2">
            {REGS.map((x) => {
              const chosen = picked === x.id;
              const right = picked !== null && x.id === cur.a;
              return (
                <button
                  key={x.id}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => setPicks((p) => p.map((v, i) => (i === qi ? x.id : v)))}
                  className="rounded-lg border px-3 py-1.5 text-sm font-medium disabled:cursor-default"
                  style={{
                    borderColor: right ? C.green : chosen ? C.red : "#d4d4d8",
                    backgroundColor: right ? "#dcfce7" : chosen ? "#fee2e2" : "#ffffff",
                  }}
                >
                  {x.name}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="rounded-xl bg-indigo-50/70 px-3 py-2 text-[14px] ring-1 ring-indigo-100">
              {picked === cur.a ? "Right. " : "Not quite. "}
              {cur.why}
            </div>
          )}
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={qi === 0} onClick={() => setQi((v) => Math.max(0, v - 1))}>
              Previous
            </Button>
            <Button variant="primary" size="sm" disabled={qi === WHO.length - 1} onClick={() => setQi((v) => Math.min(WHO.length - 1, v + 1))}>
              Next situation
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setPicks(WHO.map(() => null)); setQi(0); }}>
              Restart
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {REGS.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setSel(x.id)}
            aria-pressed={sel === x.id}
            className="rounded-xl border px-2 py-2 text-left text-[13px] font-semibold leading-tight"
            style={{ borderTopColor: sel === x.id ? x.color : "#e4e4e7", borderRightColor: sel === x.id ? x.color : "#e4e4e7", borderBottomColor: sel === x.id ? x.color : "#e4e4e7", backgroundColor: sel === x.id ? "#f4f4f5" : "#ffffff", borderLeftWidth: 5, borderLeftColor: x.color }}
          >
            {x.name}
          </button>
        ))}
      </div>
      <div className="mt-3 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="text-lg font-semibold" style={{ color: r.color }}>{r.name}</div>
        <div className="text-sm text-zinc-600">{r.role}</div>
        <div className="mt-1 text-sm"><b>Law behind it:</b> {r.law}</div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px] leading-relaxed text-zinc-800">
          {r.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </Figure>
  );
}

const LAWS: { id: string; name: string; short: string; back: string[] }[] = [
  {
    id: "scra",
    name: "Securities Contracts (Regulation) Act, 1956",
    short: "SC(R)A",
    back: [
      "Gives SEBI direct and indirect control over instruments, intermediaries, issuers and investors",
      "Covers recognition of stock exchanges, their corporatisation and demutualisation",
      "SEBI can make or amend bye-laws of recognised exchanges; the Centre (and SEBI) can supersede an exchange's governing body",
      "Includes the power to suspend an exchange's business and to prohibit undesirable speculation",
    ],
  },
  {
    id: "sebiact",
    name: "SEBI Act, 1992",
    short: "SEBI Act",
    back: [
      "Section 11(1): the Board's duty is to protect investors and to promote and regulate the securities market",
      "Section 11(2): the measures it may take, such as registering intermediaries, prohibiting insider trading and unfair practices, regulating takeovers, investor education and research",
      "Empowers SEBI to impose penalties and start adjudication",
      "Section 30 is the section under which the insider-trading and PFUTP regulations were made",
    ],
  },
  {
    id: "pit",
    name: "SEBI (Prohibition of Insider Trading) Regulations, 2015",
    short: "PIT",
    back: [
      "Insider = connected person, or anyone with access to unpublished price sensitive information (UPSI)",
      "Connected person: associated with the company in the six months before the act, plus deemed categories such as relatives",
      "Regulation 3(1): do not pass on UPSI except for legitimate purposes; Regulation 4: do not trade while holding UPSI",
      "Directors, KMP and promoters disclose their holding within seven days of appointment or becoming promoter",
      "Needs a compliance officer, a code of fair disclosure and a Chinese Wall",
    ],
  },
  {
    id: "pfutp",
    name: "SEBI (Prohibition of Fraudulent and Unfair Trade Practices) Regulations, 2003",
    short: "PFUTP",
    back: [
      "Bans fraud, manipulation and unfair practices in securities; made under Section 30 of the SEBI Act",
      "Fraud covers any act or concealment meant to induce a deal; wrongful gain is not needed",
      "Lists practices such as a false appearance of trading, circular trades, planting false news, ordering on non-public knowledge of a big impending deal, and mis-selling",
      "Persons under investigation must produce books and appear when asked (Regulation 8(1))",
      "SEBI can suspend trading, restrain persons, impound proceeds; against an intermediary: warn, suspend or cancel registration",
    ],
  },
  {
    id: "ra",
    name: "SEBI (Research Analysts) Regulations, 2014",
    short: "RA Regulations",
    back: [
      "Registration, qualification, deposit, code of conduct, conflict rules and disclosures for research analysts",
      "Built on the IOSCO principles of 2003 on analyst conflicts of interest",
      "Chapter III handles conflicts and disclosure; Chapter V handles liability for default",
      "The next sections walk through it regulation by regulation",
    ],
  },
  {
    id: "ibc",
    name: "Insolvency and Bankruptcy Code, 2016",
    short: "IBC",
    back: [
      "One law for the insolvency of companies, partnership firms and individuals",
      "A creditor can start proceedings if the undisputed default is more than ₹ 1,00,000; the company can also start it",
      "An interim resolution professional takes over and the board is treated as dissolved; operational creditors cannot sit on the committee of creditors",
      "Target: complete within 180 days (extensions are common); liquidation only if nothing else works",
    ],
  },
];

export function LawCards() {
  const [open, setOpen] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  return (
    <Figure
      title="Six laws, flip each one"
      tag="Flip cards"
      caption={`Tap a card to flip it. Flipped so far: ${seen.length} of ${LAWS.length}.`}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {LAWS.map((l) => {
          const isOpen = open === l.id;
          return (
            <button
              key={l.id}
              type="button"
              aria-expanded={isOpen}
              onClick={() => {
                setOpen(isOpen ? null : l.id);
                setSeen((s) => (s.includes(l.id) ? s : [...s, l.id]));
              }}
              className="rounded-xl border p-3 text-left"
              style={{ borderColor: isOpen ? C.violet : "#e4e4e7", backgroundColor: isOpen ? "#faf5ff" : "#ffffff" }}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{l.short}</div>
              <div className="text-[14px] font-semibold leading-snug text-zinc-900">{l.name}</div>
              {isOpen ? (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-zinc-800">
                  {l.back.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              ) : (
                <div className="mt-2 text-[12.5px] text-zinc-500">Tap to see what it is for</div>
              )}
            </button>
          );
        })}
      </div>
    </Figure>
  );
}

/* ============================================================ 14.2.5  becoming a research analyst */

type Ent = "individual" | "company" | "partnership" | "ia" | "exempt" | "abroad";
type Dep = "liquid" | "overnight" | "bank" | "cash" | "none";
type Qual = "grad" | "cfa" | "pgp" | "below";
type Check = { label: string; ok: boolean; note: string };

export function EligibilityChecker() {
  const [ent, setEnt] = useState<Ent>("individual");
  const [qual, setQual] = useState<Qual>("grad");
  const [cert, setCert] = useState(true);
  const [staff, setStaff] = useState(true);
  const [yrs, setYrs] = useState(1);
  const [fresh, setFresh] = useState(false);
  const [dep, setDep] = useState<Dep>("liquid");
  const [lien, setLien] = useState(true);
  const [fit, setFit] = useState(true);
  const [infra, setInfra] = useState(true);
  const [enlisted, setEnlisted] = useState(true);
  const [compl, setCompl] = useState(true);
  const [agree, setAgree] = useState(false);

  const nonInd = ent === "company" || ent === "partnership";
  const checks: Check[] = [];
  if (ent === "abroad") {
    checks.push({
      label: "Agreement with a registered RA or research entity (Regulation 4)",
      ok: agree,
      note: agree ? "A person outside India may issue research on securities listed or proposed to be listed here only through such an agreement." : "Without the agreement, research on such securities cannot be issued from outside India.",
    });
  } else if (ent === "exempt") {
    checks.push({
      label: "Registration under Regulation 3",
      ok: true,
      note: "An investment adviser, credit rating agency, asset management company or fund manager that issues or circulates research (or its director or employee who appears in public) need not register, but must follow Chapter III: the conflict and disclosure rules.",
    });
  } else {
    const qualOk = qual === "pgp" || ((qual === "grad" || qual === "cfa") && cert);
    checks.push({
      label: "Qualification (Regulation 7(1))",
      ok: qualOk,
      note: qualOk
        ? "Meets one of the two routes: a graduate degree (or equivalent, or the CFA Charter) plus a relevant NISM certification, or NISM's Post Graduate Program in the Securities Market (Research Analysis)."
        : qual === "below"
          ? "Below graduate level fails both routes."
          : "A degree alone is not enough: the relevant NISM (or NISM-accredited) certification is also required, unless the person holds the NISM post graduate program.",
    });
    checks.push({
      label: nonInd ? "Principal officer, analysts, partners and associated persons all qualified and certified" : "Persons associated with research services qualified and certified",
      ok: staff,
      note: staff ? "Regulation 6 asks SEBI to check this for every relevant person, not only the applicant." : "Everyone engaged in research services needs the Regulation 7 qualification and certification at all times.",
    });
    const recertOk = yrs <= 3 || fresh;
    checks.push({
      label: "Fresh NISM certification (Regulation 7(2))",
      ok: recertOk,
      note: recertOk ? "A fresh certification is due before the existing one expires, or within three years of the registration certificate." : "More than three years since the registration certificate and no fresh certification: renewal of the certification is overdue.",
    });
    const depOk = (dep === "liquid" || dep === "overnight" || dep === "bank") && lien;
    checks.push({
      label: "Deposit (Regulation 8)",
      ok: depOk,
      note: depOk
        ? "Kept as liquid or overnight mutual fund units, or a scheduled bank deposit, marked as lien in favour of the supervisory body (RAASB)."
        : dep === "cash" || dep === "none"
          ? "The accepted forms are units of liquid or overnight mutual funds, or a deposit with a scheduled bank."
          : "The deposit must be marked as lien in favour of RAASB.",
    });
    checks.push({ label: "Fit and proper person (Schedule II, Intermediaries Regulations, 2008)", ok: fit, note: fit ? "Applicant, analysts, associated persons and partners pass the test." : "SEBI weighs this for the applicant and every relevant person." });
    checks.push({ label: "Necessary infrastructure", ok: infra, note: infra ? "Can effectively carry out research analyst activity." : "SEBI looks for the infrastructure to do the work properly." });
    checks.push({ label: "Enlisted with the recognised body (RAASB)", ok: enlisted, note: enlisted ? "Regulation 6(xi) is met." : "Enlistment with the recognised body is one of the matters SEBI considers." });
    if (nonInd) {
      checks.push({
        label: "Compliance officer or independent professional (Regulation 26)",
        ok: compl,
        note: compl ? "A compliance officer, or an independent professional (ICAI, ICSI or cost accountant member) with the relevant NISM certification, monitors compliance." : "A non-individual RA must appoint one or the other.",
      });
    }
  }
  const fails = checks.filter((c) => !c.ok).length;
  const verdict = ent === "exempt" ? "No registration under Regulation 3" : ent === "abroad" ? (agree ? "Can issue research via the agreement" : "Cannot issue research yet") : fails === 0 ? "Looks ready for SEBI to grant registration" : `${fails} gap${fails > 1 ? "s" : ""} to fix`;
  return (
    <Figure
      title="Can this applicant become a research analyst?"
      tag="Checker"
      layout="side"
      caption="Change the applicant and watch each check turn on or off. The workbook sets no fixed deposit amount, fee or experience requirement in this chapter, so none is checked: SEBI specifies the deposit from time to time."
      controls={
        <ControlGrid cols={1}>
          <Segmented<Ent>
            label="Applicant"
            value={ent}
            onChange={setEnt}
            options={[
              { value: "individual", label: "Individual" },
              { value: "company", label: "Company" },
              { value: "partnership", label: "Partnership / LLP" },
              { value: "ia", label: "Investment adviser" },
              { value: "exempt", label: "IA, CRA, AMC or fund manager issuing research" },
              { value: "abroad", label: "Person outside India" },
            ]}
          />
          {ent === "abroad" && <Toggle label="Has an agreement with a registered RA" checked={agree} onChange={setAgree} />}
          {ent !== "abroad" && ent !== "exempt" && (
            <>
              <Segmented<Qual>
                label="Qualification"
                value={qual}
                onChange={setQual}
                options={[
                  { value: "grad", label: "Graduate" },
                  { value: "cfa", label: "CFA Charter" },
                  { value: "pgp", label: "NISM PG program" },
                  { value: "below", label: "Below graduate" },
                ]}
              />
              <Toggle label="Holds relevant NISM certification" checked={cert} onChange={setCert} />
              <Toggle label={nonInd ? "Principal officer, analysts and associated persons qualified" : "Associated persons qualified"} checked={staff} onChange={setStaff} />
              <Slider label="Years since the registration certificate" value={yrs} onChange={setYrs} min={0} max={5} step={1} />
              <Toggle label="Fresh NISM certification obtained" checked={fresh} onChange={setFresh} />
              <Segmented<Dep>
                label="Deposit kept as"
                value={dep}
                onChange={setDep}
                options={[
                  { value: "liquid", label: "Liquid MF units" },
                  { value: "overnight", label: "Overnight MF units" },
                  { value: "bank", label: "Scheduled bank deposit" },
                  { value: "cash", label: "Cash in hand" },
                  { value: "none", label: "None" },
                ]}
              />
              <Toggle label="Deposit marked lien to RAASB" checked={lien} onChange={setLien} />
              <Toggle label="Fit and proper" checked={fit} onChange={setFit} />
              <Toggle label="Has infrastructure" checked={infra} onChange={setInfra} />
              <Toggle label="Enlisted with RAASB" checked={enlisted} onChange={setEnlisted} />
              {nonInd && <Toggle label="Compliance officer or certified professional appointed" checked={compl} onChange={setCompl} />}
            </>
          )}
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        <div className="rounded-xl px-4 py-3 text-[15px] font-semibold" style={{ backgroundColor: fails === 0 ? "#dcfce7" : "#fee2e2", color: fails === 0 ? "#14532d" : "#7f1d1d" }}>
          {verdict}
        </div>
        {checks.map((c) => (
          <div key={c.label} className="flex gap-3 rounded-xl border border-zinc-200 bg-white p-3">
            <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: c.ok ? C.green : C.red }}>
              {c.ok ? "✓" : "✗"}
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-zinc-900">{c.label}</div>
              <div className="text-[13px] leading-relaxed text-zinc-600">{c.note}</div>
            </div>
          </div>
        ))}
        {ent === "ia" && <div className="rounded-xl bg-amber-50 px-3 py-2 text-[13px] ring-1 ring-amber-200">An individual or partnership firm registered as an investment adviser may also be granted an RA certificate (Regulation 9 proviso), on SEBI&apos;s terms. The same checks apply.</div>}
        {fails === 0 && !(ent === "exempt" || ent === "abroad" || ent === "ia") && <div className="text-[13px] text-zinc-600">Once SEBI is satisfied it tells the applicant; the certificate follows on payment of the registration fee: Form B for a research analyst, Form C for a part-time research analyst. It stays valid until SEBI suspends or cancels it.</div>}
      </div>
    </Figure>
  );
}

/* ============================================================ 14.4  windows and quiet periods */

type WMode = "trade" | "ipo" | "fpo" | "uw" | "lock";

export function WindowLab() {
  const [mode, setMode] = useState<WMode>("trade");
  const [day, setDay] = useState(-10);
  const [who, setWho] = useState<"person" | "seg" | "notseg">("person");
  const [contrary, setContrary] = useState(false);
  const [approved, setApproved] = useState(false);

  const lo = mode === "trade" ? -45 : mode === "ipo" || mode === "fpo" ? 1 : 0;
  const hi = mode === "trade" ? 12 : mode === "ipo" ? 55 : mode === "fpo" ? 25 : mode === "uw" ? 40 : 30;
  const d = Math.min(hi, Math.max(lo, day));
  let barred = false;
  const lines: string[] = [];
  let band: [number, number] = [-30, 5];
  if (mode === "trade") {
    const inWin = d >= -30 && d <= 5;
    if (who === "seg") {
      lines.push("Regulation 16(5): sub-regulations (2) to (4) do not bind a research entity that has segregated research from other activities and keeps an arm's-length relationship.");
    } else {
      if (inWin) lines.push("The trade falls within thirty days before to five days after publication (Regulation 16(2)).");
      if (contrary) lines.push("The trade is contrary to the recommendation (Regulation 16(3)).");
      barred = inWin || contrary;
      if (barred && approved) {
        barred = false;
        lines.push("Regulation 16(6) lets the restriction lapse for significant news about the subject company, or an unanticipated significant change in the analyst's personal finances, with prior written approval under the firm's policy.");
      }
      if (!inWin && !contrary) lines.push("Outside the window and not against the recommendation, so nothing in Regulation 16 stops it.");
    }
  } else if (mode === "ipo") {
    band = [1, 40];
    barred = d >= 1 && d <= 40;
    lines.push("A manager or co-manager of an IPO may not publish research or make a public appearance on the company for forty days immediately after the pricing day.");
  } else if (mode === "fpo") {
    band = [1, 10];
    barred = d >= 1 && d <= 10;
    lines.push("For a further public offering the period is ten days immediately after the pricing day.");
  } else if (mode === "uw") {
    band = [0, 24];
    barred = d < 25;
    lines.push("An underwriter of an issuer's IPO may not publish or appear publicly on the issuer before twenty five days from the date of the offering (the first date the security was offered to the public). The provisos for prior written approval do not cover this rule.");
  } else {
    band = [0, 15];
    barred = d <= 15;
    lines.push("A manager or co-manager of a public offering stays silent for fifteen days before entering into a lock-up agreement and fifteen days after it expires, is waived or ends. Here the slider counts days after the lock-up ends.");
  }
  if (mode === "ipo" || mode === "fpo" || mode === "lock") {
    if (barred && approved) {
      barred = false;
      lines.push("Prior written approval of legal or compliance personnel, as set out in the internal policy, allows publication within this period.");
    }
  }
  const pctOf = (v: number) => (((v - lo) / (hi - lo)) * 100).toFixed(2) + "%";
  const bandL = Math.max(lo, band[0]);
  const bandR = Math.min(hi, band[1]);
  const unit = mode === "trade" ? "days from publication" : mode === "uw" ? "days after the offering date" : mode === "lock" ? "days after the lock-up ends" : "days after pricing";
  return (
    <Figure
      title="The restriction calendar"
      tag="Slide the day"
      caption="Pick a rule, slide the day, and see whether the restriction bites. The red band is the restricted stretch."
      controls={
        <ControlGrid cols={2}>
          <Segmented<WMode>
            label="Rule"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setDay(m === "trade" ? -10 : 5);
            }}
            options={[
              { value: "trade", label: "Own trading (Reg 16)" },
              { value: "ipo", label: "IPO manager" },
              { value: "fpo", label: "FPO manager" },
              { value: "uw", label: "IPO underwriter" },
              { value: "lock", label: "Lock-up" },
            ]}
          />
          <Slider label={`Day (${unit})`} value={d} onChange={setDay} min={lo} max={hi} step={1} />
          {mode === "trade" ? (
            <>
              <Segmented<"person" | "seg" | "notseg">
                label="Who trades"
                value={who}
                onChange={setWho}
                options={[
                  { value: "person", label: "Analyst or associate" },
                  { value: "notseg", label: "Entity, not segregated" },
                  { value: "seg", label: "Entity, segregated" },
                ]}
              />
              <Toggle label="Trade is against the recommendation" checked={contrary} onChange={setContrary} />
              <Toggle label="Exception with prior written approval (big news or personal change)" checked={approved} onChange={setApproved} />
            </>
          ) : (
            mode !== "uw" && <Toggle label="Prior written approval from legal or compliance" checked={approved} onChange={setApproved} />
          )}
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        <div className="relative h-10 overflow-hidden rounded-lg bg-emerald-100 ring-1 ring-zinc-200">
          <div className="absolute inset-y-0" style={{ left: pctOf(bandL), width: `${(((bandR - bandL) / (hi - lo)) * 100).toFixed(2)}%`, backgroundColor: "#fecaca" }} />
          {mode === "trade" && <div className="absolute inset-y-0 w-0.5 bg-zinc-700" style={{ left: pctOf(0) }} />}
          <div className="absolute top-0 flex h-10 w-3 -translate-x-1/2 items-center justify-center rounded bg-zinc-900 text-[9px] text-white" style={{ left: pctOf(d) }}>
            ▼
          </div>
        </div>
        <div className="flex justify-between text-[11px] text-zinc-500">
          <span>{lo}</span>
          {mode === "trade" && <span>0 = report published</span>}
          <span>{hi}</span>
        </div>
        <Readouts cols={2}>
          <Readout label="Day chosen" value={String(d)} sub={unit} />
          <Readout label="Verdict" value={barred ? "Barred" : "Allowed"} color={barred ? C.red : C.green} />
        </Readouts>
        <Narration>
          {lines.map((l) => (
            <p key={l} className="mb-1 last:mb-0">
              {l}
            </p>
          ))}
        </Narration>
      </div>
    </Figure>
  );
}

/* ============================================================ 14.4  conflict judge */

type Verdict = "ok" | "no" | "cond";
const SCEN: { t: string; a: Verdict; why: string }[] = [
  { t: "Meera, an analyst at Kaveri Research LLP, buys shares of a stock she follows twelve days before her firm publishes a report on it.", a: "no", why: "Regulation 16(2): no dealing in securities the analyst recommends or follows within thirty days before and five days after publication. The same holds for her associates." },
  { t: "Arjun publishes a Buy report on Sahyadri Cement Ltd. Three days later he sells his own shares in it.", a: "no", why: "It falls inside the five days after publication, and a sale is also contrary to a Buy view. Regulation 16(2) and 16(3) both bite." },
  { t: "At the end of the month before publication, an associate of the research entity holds 1.4% of the subject company.", a: "cond", why: "Holding is not banned, but Regulation 19(i)(b) requires the report to say whether the RA, entity, associates or relatives own one per cent or more at the end of the month before publication." },
  { t: "In the past twelve months the research entity's associate earned consulting fees from the subject company for services that are not investment banking.", a: "cond", why: "Allowed, but it must be disclosed: compensation from the subject company in the past twelve months, including for products or services other than investment banking, merchant banking or brokerage (Regulation 19(ii))." },
  { t: "A research entity pays its analyst a bonus calculated from the fees the firm earned on an investment banking deal.", a: "no", why: "Regulation 17(1): no bonus, salary or other compensation determined by or based on a specific merchant banking, investment banking or brokerage transaction." },
  { t: "An analyst joins the investment banking team's road show to pitch an upcoming deal to investors.", a: "no", why: "Regulation 18(4): analysts may not take part in business activities designed to solicit investment banking, merchant banking or brokerage business, such as sales pitches and deal road shows. Investor education and pre-deal research are still allowed." },
  { t: "A research entity co-managed an IPO. It wants to publish a report on the company thirty days after the pricing day.", a: "cond", why: "Forty days after pricing are off limits for an IPO manager or co-manager, but the entity may publish within that period with prior written approval of legal or compliance personnel under its internal policy (Regulation 18(1))." },
  { t: "Before becoming an analyst, Dev served as a director of the company he now covers.", a: "cond", why: "Regulation 19(iv): the report must disclose whether the research analyst has served as an officer, director or employee of the subject company." },
  { t: "A research analyst uses an AI tool to help draft client research.", a: "cond", why: "Allowed. The RA must disclose the extent of AI use to the client (Regulation 19(vii)) and stays solely responsible for client data security, confidentiality, integrity and the output (Regulation 24(7))." },
  { t: "A research analyst's advertisement calls the firm 'India's No. 1 research analyst'.", a: "no", why: "The advertisement code bans superlatives such as 'Best' or 'No. 1' as a claim of standing. Only factual details of awards from independent organisations may appear." },
  { t: "A research entity emails a new report to its own trading desk a day before clients get it.", a: "no", why: "Regulation 22(1): a report may not be given selectively to internal trading personnel or a particular client or class of clients in advance of the others." },
  { t: "Because her family's finances changed unexpectedly and sharply, an analyst wants to sell a followed stock inside the window. She gets prior written approval under the firm's policy first.", a: "cond", why: "Regulation 16(6): the restrictions in (2) to (4) may not apply to significant news about the subject company or an unanticipated significant change in the analyst's personal finances, subject to prior written approval as per the approved internal policies." },
];

export function ConflictJudge() {
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<(Verdict | null)[]>(() => SCEN.map(() => null));
  const cur = SCEN[i];
  const got = ans[i];
  const score = ans.reduce((s, a, k) => s + (a === SCEN[k].a ? 1 : 0), 0);
  const answered = ans.filter((a) => a !== null).length;
  const OPT: { v: Verdict; label: string }[] = [
    { v: "ok", label: "Allowed" },
    { v: "cond", label: "Allowed with a condition" },
    { v: "no", label: "Not allowed" },
  ];
  return (
    <Figure
      title="Rule on the conflict"
      tag="Judge it"
      caption="Read the case and rule on it. 'Allowed with a condition' means the rules let it happen only with a disclosure or a prior written approval."
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" disabled={i === 0} onClick={() => setI((v) => Math.max(0, v - 1))}>
            Previous
          </Button>
          <Button variant="primary" size="sm" disabled={i === SCEN.length - 1} onClick={() => setI((v) => Math.min(SCEN.length - 1, v + 1))}>
            Next case
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { setAns(SCEN.map(() => null)); setI(0); }}>
            Restart
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Readouts cols={3}>
          <Readout label="Case" value={`${i + 1} of ${SCEN.length}`} />
          <Readout label="Answered" value={String(answered)} />
          <Readout label="Right" value={String(score)} color={C.green} />
        </Readouts>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 text-[15px] leading-relaxed">{cur.t}</div>
        <div className="grid gap-2 sm:grid-cols-3">
          {OPT.map((o) => {
            const chosen = got === o.v;
            const right = got !== null && o.v === cur.a;
            return (
              <button
                key={o.v}
                type="button"
                disabled={got !== null}
                onClick={() => setAns((a) => a.map((x, k) => (k === i ? o.v : x)))}
                className="rounded-xl border px-3 py-2 text-sm font-semibold disabled:cursor-default"
                style={{ borderColor: right ? C.green : chosen ? C.red : "#d4d4d8", backgroundColor: right ? "#dcfce7" : chosen ? "#fee2e2" : "#ffffff" }}
              >
                {o.label}
              </button>
            );
          })}
        </div>
        {got !== null && (
          <Narration>
            <b>{got === cur.a ? "Correct. " : "Not this time. "}</b>
            {cur.why}
          </Narration>
        )}
      </div>
    </Figure>
  );
}

/* ============================================================ 14.4  disclosure checklist */

type Item = { id: string; need: string; basis: string; yes: [string, string]; };
const ITEMS: Item[] = [
  { id: "fin", need: "Financial interest of the RA, entity, associate or relative in the subject company", basis: "Reg 19(i)(a)", yes: ["Neither we nor our associates have any financial interest in the company.", "A relative of the analyst owns shares in the company (a financial interest)."] },
  { id: "own", need: "Ownership of 1% or more at the end of the month before publication", basis: "Reg 19(i)(b)", yes: ["At month-end before publication, we and our associates held less than 1% of the company.", "At month-end before publication, our associates held 1.4% of the company."] },
  { id: "conf", need: "Any other material conflict of interest at the time of publication", basis: "Reg 19(i)(c)", yes: ["We know of no other material conflict of interest.", "The analyst's brother sits on the board of a key customer of the company."] },
  { id: "comp", need: "Compensation from the subject company in the past twelve months", basis: "Reg 19(ii)(d)", yes: ["We received no compensation from the company in the past twelve months.", "We received compensation from the company in the past twelve months."] },
  { id: "pub", need: "Managed or co-managed a public offering for the company in the past twelve months", basis: "Reg 19(ii)(e)", yes: ["We did not manage or co-manage any public offering for the company in the past twelve months.", "We co-managed a public offering for the company in the past twelve months."] },
  { id: "ib", need: "Compensation for investment banking, merchant banking or brokerage services in the past twelve months", basis: "Reg 19(ii)(f)", yes: ["No compensation for investment banking, merchant banking or brokerage services in the past twelve months.", "Our associate earned brokerage from the company in the past twelve months."] },
  { id: "oth", need: "Compensation for other products or services in the past twelve months", basis: "Reg 19(ii)(g)", yes: ["No compensation for other products or services in the past twelve months.", "Our associate received fees for non-banking services from the company in the past twelve months."] },
  { id: "third", need: "Compensation or benefits from the company or a third party in connection with the report", basis: "Reg 19(ii)(h)", yes: ["No compensation or benefit was received from the company or a third party for this report.", "A third party paid for the travel used in preparing this report."] },
  { id: "off", need: "Whether the analyst served as officer, director or employee of the company", basis: "Reg 19(iv)", yes: ["The analyst has never been an officer, director or employee of the company.", "The analyst was an employee of the company earlier in her career."] },
  { id: "mm", need: "Whether the RA or entity has been a market maker in the company", basis: "Reg 19(v)", yes: ["We have not engaged in market making for the company.", "We have engaged in market making for the company."] },
  { id: "ai", need: "The extent of use of AI tools in the research service", basis: "Reg 19(vii)", yes: ["AI tools were used only to summarise filings; all numbers were checked by the analyst.", "No AI tools were used in preparing this report."] },
  { id: "rate", need: "Meaning of each rating, with its time horizon and benchmark", basis: "Reg 20(2)", yes: ["Buy means we expect to beat the benchmark index over twelve months; the benchmark is the Nifty 50.", "Hold means we expect to match the benchmark index over twelve months; the benchmark is the Nifty 50."] },
  { id: "graph", need: "Graph of daily closing prices (when a rating or target has been in place for a year or more)", basis: "Reg 20(3)", yes: ["[chart]", "[chart]"] },
];

type Rep = { present: boolean[]; variant: number[]; age: number };
function genReport(seed: number): Rep {
  const r = mulberry32(seed);
  const present = ITEMS.map(() => r() < 0.6);
  if (present.every(Boolean)) present[Math.floor(r() * ITEMS.length)] = false;
  if (present.every((p) => !p)) present[0] = true;
  const variant = ITEMS.map(() => (r() < 0.5 ? 0 : 1));
  const age = ri(r, 1, 5);
  return { present, variant, age };
}

export function DisclosureChecklist() {
  const [seed, setSeed] = useState(2024);
  const [marks, setMarks] = useState<(boolean | null)[]>(() => ITEMS.map(() => null));
  const [checked, setChecked] = useState(false);
  const rep = genReport(seed);
  const years = Math.min(rep.age, 3);
  const score = marks.reduce<number>((s, m, i) => s + (m === rep.present[i] ? 1 : 0), 0);
  const filled = marks.filter((m) => m !== null).length;
  const reset = (s: number) => {
    setSeed(s);
    setMarks(ITEMS.map(() => null));
    setChecked(false);
  };
  return (
    <Figure
      title="Audit this research report"
      tag="Tick and score"
      caption={`Read the disclosures printed in the report below. For each required item, mark whether the report covers it. A clear 'no' statement counts as covered. This report has had its rating for ${rep.age} year${rep.age > 1 ? "s" : ""}.`}
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" disabled={filled < ITEMS.length || checked} onClick={() => setChecked(true)}>
            Check my answers
          </Button>
          <Button variant="secondary" size="sm" onClick={() => reset(newSeed())}>
            New report
          </Button>
          <span className="text-sm text-zinc-600">{checked ? `Score: ${score} of ${ITEMS.length}` : `Marked ${filled} of ${ITEMS.length}`}</span>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="rounded-xl border border-zinc-300 bg-white p-4 text-[13.5px] leading-relaxed">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Fictional report</div>
          <div className="text-base font-semibold">Sahyadri Cement Ltd: initiating coverage</div>
          <div className="text-zinc-600">Kaveri Research LLP, SEBI registered research analyst</div>
          <div className="mt-2 border-t border-dashed border-zinc-300 pt-2 text-zinc-800">
            <div className="font-semibold">Disclosures and disclaimers</div>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {ITEMS.map((it, i) =>
                rep.present[i] ? (
                  <li key={it.id}>{it.id === "graph" ? `Chart: daily closing price of the share for the last ${years} year${years > 1 ? "s" : ""}.` : it.yes[rep.variant[i]]}</li>
                ) : null,
              )}
            </ul>
          </div>
        </div>
        <div className="space-y-1.5">
          {ITEMS.map((it, i) => {
            const m = marks[i];
            const bad = checked && m !== rep.present[i];
            const good = checked && m === rep.present[i];
            return (
              <div key={it.id} className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2" style={{ borderColor: bad ? C.red : good ? C.green : "#e4e4e7", backgroundColor: bad ? "#fef2f2" : good ? "#f0fdf4" : "#ffffff" }}>
                <div className="min-w-0 flex-1 basis-60 text-[13px] leading-snug">
                  {it.need} <span className="text-zinc-500">({it.basis})</span>
                  {checked && <div className="mt-0.5 font-medium">{rep.present[i] ? "It was in the report." : "It was missing."}</div>}
                </div>
                <div className="flex gap-1.5">
                  {[true, false].map((v) => (
                    <button
                      key={String(v)}
                      type="button"
                      disabled={checked}
                      onClick={() => setMarks((a) => a.map((x, k) => (k === i ? v : x)))}
                      className="rounded-md border px-2.5 py-1 text-[12.5px] font-medium disabled:cursor-default"
                      style={{ borderColor: m === v ? C.violet : "#d4d4d8", backgroundColor: m === v ? "#ede9fe" : "#ffffff" }}
                    >
                      {v ? "Covered" : "Missing"}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Figure>
  );
}

/* ============================================================ 14.5  GSM and ASM */

type Cls = "neg" | "lt" | "gt";
const CLS_OPT = (a: string, b: string, c: string) => [
  { value: "neg" as Cls, label: a },
  { value: "lt" as Cls, label: b },
  { value: "gt" as Cls, label: c },
];

export function SurveillanceLab() {
  const [tab, setTab] = useState<"gsm" | "asm">("gsm");
  const [nw, setNw] = useState(8);
  const [nfa, setNfa] = useState(20);
  const [mcap, setMcap] = useState(18);
  const [pe, setPe] = useState<Cls>("gt");
  const [pb, setPb] = useState<Cls>("lt");
  const [exempt, setExempt] = useState(false);
  const [stage, setStage] = useState<0 | 1 | 2>(1);
  const [inGsm, setInGsm] = useState(false);
  const [tft, setTft] = useState(false);
  const [deriv, setDeriv] = useState(false);
  const [psu, setPsu] = useState(false);

  const c1 = nw <= 10 && nfa <= 25 && (pe === "neg" || pe === "gt") && !exempt;
  const c2 = mcap < 25 && (pe === "gt" || (pe === "neg" && (pb === "neg" || pb === "gt")));
  const gsm = c1 || c2;
  const asmBlocked = inGsm || tft || deriv || psu;
  return (
    <Figure
      title="Exchange surveillance: GSM and ASM"
      tag="Test a stock"
      caption="GSM looks at valuation versus fundamentals; ASM looks at price and volume behaviour. Change the numbers and see which net catches the stock."
      controls={
        <ControlGrid cols={2}>
          <Segmented<"gsm" | "asm"> label="Measure" value={tab} onChange={setTab} options={[{ value: "gsm", label: "GSM (valuation)" }, { value: "asm", label: "ASM (price and volume)" }]} />
          {tab === "gsm" ? (
            <>
              <Slider label="Net worth (₹ crore)" value={nw} onChange={setNw} min={1} max={40} step={1} />
              <Slider label="Net fixed assets (₹ crore)" value={nfa} onChange={setNfa} min={5} max={60} step={1} />
              <Slider label="Market cap (₹ crore)" value={mcap} onChange={setMcap} min={5} max={100} step={1} />
              <Segmented<Cls> label="P/E versus benchmark index" value={pe} onChange={setPe} options={CLS_OPT("Negative", "Under 2x", "Over 2x")} />
              <Segmented<Cls> label="P/B versus benchmark index" value={pb} onChange={setPb} options={CLS_OPT("Negative", "Under 2x", "Over 2x")} />
              <Toggle label="Exempt category (PSU, index stock, derivatives, etc.)" checked={exempt} onChange={setExempt} />
            </>
          ) : (
            <>
              <Segmented<0 | 1 | 2>
                label="Where is the stock?"
                value={stage}
                onChange={setStage}
                options={[
                  { value: 0, label: "Not shortlisted" },
                  { value: 1, label: "Shortlisted" },
                  { value: 2, label: "Further tightened" },
                ]}
              />
              <Toggle label="Already under GSM" checked={inGsm} onChange={setInGsm} />
              <Toggle label="In trade for trade" checked={tft} onChange={setTft} />
              <Toggle label="Has derivatives" checked={deriv} onChange={setDeriv} />
              <Toggle label="Public sector unit" checked={psu} onChange={setPsu} />
            </>
          )}
        </ControlGrid>
      }
    >
      {tab === "gsm" ? (
        <div className="space-y-3">
          <Readouts cols={3}>
            <Readout label="Criterion 1" value={c1 ? "Met" : "Not met"} color={c1 ? C.red : C.green} sub="net worth ≤ 10, fixed assets ≤ 25, odd P/E" />
            <Readout label="Criterion 2" value={c2 ? "Met" : "Not met"} color={c2 ? C.red : C.green} sub="market cap under 25 crore plus odd P/E or P/B" />
            <Readout label="GSM list" value={gsm ? "Shortlisted" : "Not listed"} color={gsm ? C.red : C.green} />
          </Readouts>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 text-[13.5px] leading-relaxed">
            <b>Criterion 1</b>: net worth of ₹ 10 crore or less and net fixed assets of ₹ 25 crore or less, trading at a negative P/E or at 2x the benchmark index P/E. Exempt: suspended securities, PSUs, index members, dividend payers in the previous three years, IPOs within the last year, derivatives stocks, significant institutional holding, and companies in a merger or demerger.
            <br />
            <b>Criterion 2</b>: market cap below ₹ 25 crore with a P/E above 2x the benchmark, or a negative P/E together with a negative P/B or a P/B of 2x the benchmark.
          </div>
          {gsm && (
            <Narration>
              Restrictions the exchanges and SEBI may place: <b>trade for trade</b> (delivery-based only), a <b>surveillance deposit</b>, a <b>narrower price band</b>, a <b>higher margin</b>, or <b>freezing the price on the upside</b>. Members and trades in such stocks are watched closely.
            </Narration>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <Readouts cols={2}>
            <Readout label="ASM can apply?" value={asmBlocked ? "No" : "Yes"} color={asmBlocked ? C.green : C.red} sub={asmBlocked ? "an exclusion applies" : "none of the four exclusions"} />
            <Readout label="Margin" value={asmBlocked || stage === 0 ? "Normal" : stage === 1 ? "80%" : "100%"} color={asmBlocked || stage === 0 ? C.green : C.red} />
          </Readouts>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 text-[13.5px] leading-relaxed">
            ASM short-lists stocks by <b>price and volume behaviour</b>: the gap between the high and low price over the previous three months, closing-price changes over 1 month, 60 days and 365 days, client concentration (share of volume traded by the top 25 clients), and volume changes over different periods. Thresholds vary partly with market cap and P/E.
          </div>
          <Narration>
            {asmBlocked
              ? "ASM does not apply to securities already under GSM, in the trade-for-trade segment, with derivative products, or to public sector units."
              : stage === 0
                ? "Not shortlisted: normal trading rules. A stock enters ASM when it meets the criteria."
                : stage === 1
                  ? "Shortlisted: the applicable margin goes up to 80%."
                  : "Further criteria met: restrictions tighten, with narrower price bands and margin raised to 100%. Listed stocks are reviewed after a minimum period and removed if they stop meeting the criteria."}
          </Narration>
        </div>
      )}
    </Figure>
  );
}

/* ============================================================ 14.6  investor charter and complaints */

const PATH: { title: string; body: string }[] = [
  { title: "Complaint arises", body: "An investor is unhappy with a research analyst. Every RA must redress grievances promptly, within a maximum of twenty-one calendar days (Regulation 26B)." },
  { title: "Go to the RA first", body: "The investor approaches the RA, who should try to fix it immediately and in any case not later than 21 days from receipt. RAs show a link to lodge complaints on their website and app." },
  { title: "SCORES 2.0 or e-mail to RAASB", body: "If not resolved, file on SCORES 2.0 (SEBI's web-based grievance system) or e-mail the designated ID of the Research Analyst Administration and Supervisory Body (RAASB)." },
  { title: "Two-level review", body: "On SCORES, the first review is by the designated body (RAASB). The second review is by SEBI." },
  { title: "Still unhappy: SMARTODR", body: "The investor can file on the SMARTODR platform for online conciliation or arbitration. Physical complaints go to SEBI's Office of Investor Assistance and Education, Bandra-Kurla Complex, Mumbai." },
];

export function GrievancePath() {
  const st = useStepper(PATH.length, { initial: 0 });
  const [days, setDays] = useState([4, 9, 14, 24]);
  const total = days.reduce((a, b) => a + b, 0);
  const avg = total / days.length;
  const late = days.filter((d) => d > 21).length;
  return (
    <Figure
      title="From complaint to resolution"
      tag="Step through"
      caption="Step through the grievance path, then try the monthly complaint table: average resolution time is the total days taken divided by the complaints resolved in the month."
      controls={
        <div className="space-y-3">
          <StepControls stepper={st} />
          <ControlGrid cols={2}>
            {days.map((d, i) => (
              <Slider key={i} label={`Complaint ${i + 1}: days to resolve`} value={d} onChange={(v) => setDays((a) => a.map((x, k) => (k === i ? v : x)))} min={1} max={40} step={1} />
            ))}
          </ControlGrid>
        </div>
      }
    >
      <div className="space-y-2">
        {PATH.map((p, i) => (
          <div key={p.title} className="flex gap-3 rounded-xl border p-3" style={{ borderColor: i === st.i ? C.violet : "#e4e4e7", backgroundColor: i === st.i ? "#faf5ff" : i < st.i ? "#f4f4f5" : "#ffffff", opacity: i > st.i ? 0.55 : 1 }}>
            <div className="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: i <= st.i ? C.violet : "#a1a1aa" }}>
              {i + 1}
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold">{p.title}</div>
              {i === st.i && <div className="text-[13.5px] leading-relaxed text-zinc-700">{p.body}</div>}
            </div>
          </div>
        ))}
        <Readouts cols={3}>
          <Readout label="Resolved this month" value={String(days.length)} />
          <Readout label="Average resolution time" value={`${(Math.round(avg * 100) / 100).toString()} days`} sub={`${total} days ÷ ${days.length}`} color={C.blue} />
          <Readout label="Slower than 21 days" value={String(late)} color={late > 0 ? C.red : C.green} />
        </Readouts>
        <div className="text-[12.5px] text-zinc-600">Each RA also posts the monthly table (received, pending, resolved, pending over 3 months, average resolution time) plus month-wise and year-wise trends on its website and app.</div>
      </div>
    </Figure>
  );
}

/* ============================================================ 14.7  CSCRF */

const GOALS: { n: string; d: string }[] = [
  { n: "Anticipate", d: "Stay informed and prepared so that attacks cannot compromise the business functions." },
  { n: "Withstand", d: "Keep the essential functions running even after an attack has succeeded." },
  { n: "Contain", d: "Localise the crisis and isolate trusted systems from untrusted ones so essential operations continue." },
  { n: "Recover", d: "Restore business functions as far as possible after a successful attack." },
  { n: "Evolve", d: "Change the business functions or the supporting cyber capabilities to cut the damage from actual or predicted attacks." },
];

export function CyberCards() {
  const [g, setG] = useState(0);
  const [other, setOther] = useState(false);
  return (
    <Figure
      title="CSCRF: five goals and where an RA fits"
      tag="Click through"
      caption="Tap a goal to read it. Then flip the switch to see how an RA is treated under the framework's categories. The last box gives the two deadlines for reporting a cyber incident."
      controls={<Toggle label="The RA is also registered with SEBI in another category (institutional RA)" checked={other} onChange={setOther} />}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {GOALS.map((x, i) => (
            <button key={x.n} type="button" onClick={() => setG(i)} aria-pressed={g === i} className="rounded-xl border px-2 py-2 text-sm font-semibold" style={{ borderColor: g === i ? C.aqua : "#e4e4e7", backgroundColor: g === i ? "#ecfeff" : "#ffffff" }}>
              {i + 1}. {x.n}
            </button>
          ))}
        </div>
        <Narration>
          <b>{GOALS[g].n}.</b> {GOALS[g].d}
        </Narration>
        <div className="rounded-xl border border-zinc-200 bg-white p-3 text-[13.5px] leading-relaxed">
          CSCRF grades regulated entities into five categories: Market Infrastructure Institutions, Qualified REs, Mid-size REs, Small-size REs and Self-certification REs.
          <div className="mt-2 rounded-lg px-3 py-2 font-medium" style={{ backgroundColor: other ? "#fef3c7" : "#dcfce7" }}>
            {other
              ? "Institutional RAs registered in another RE category are classified as Qualified, Mid-size or Small-size REs according to their category as that other RE or group entity."
              : "RAs not registered in any other RE category are excluded from submitting CSCRF compliance. They still have to give a declaration under SEBI's SaaS advisory of 3 November 2020 for any SaaS used for governance, risk and compliance functions."}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-3 text-[13.5px] leading-relaxed">
          <b>If a cyber incident happens:</b> every regulated entity reports it by email within <b>6 hours</b> and on the SEBI Incident Reporting Portal within <b>24 hours</b>. The portal follows FIRE, the incident reporting format of the Financial Stability Board. A SEBI task force, cyber-suraksha.ai, studies threats, including AI-enabled ones.
        </div>
      </div>
    </Figure>
  );
}

/* ============================================================ drill */

type Fact = [q: string, a: string, wrong: string[], why: string];

const FACTS: Fact[] = [
  ["Which department of the Ministry of Finance is the nodal agency for fiscal policy and the working of the capital market, including stock exchanges?", "Department of Economic Affairs", ["Department of Expenditure", "Department of Revenue", "Department of Financial Services", "Department of Disinvestments"], "The Department of Economic Affairs also prepares the Union Budget."],
  ["Direct and indirect taxes are handled through two statutory boards by which department?", "Department of Revenue", ["Department of Economic Affairs", "Department of Expenditure", "Department of Financial Services", "Department of Disinvestments"], "CBDT and CBEC sit under the Department of Revenue."],
  ["Which department covers banks, insurance, pension reforms and MSME finance?", "Department of Financial Services", ["Department of Economic Affairs", "Department of Revenue", "Department of Expenditure", "Department of Disinvestments"], "The Department of Financial Services covers these areas."],
  ["The Registrar of Companies works under which body?", "Ministry of Corporate Affairs", ["Ministry of Finance", "Reserve Bank of India", "SEBI", "Insolvency and Bankruptcy Board of India"], "The Ministry administers the Companies Act through the ROC."],
  ["The Competition Act, 2002 replaced which earlier law?", "Monopolies and Restrictive Trade Practices Act, 1969", ["Partnership Act, 1932", "Securities Contracts (Regulation) Act, 1956", "Societies Registration Act, 1980", "Companies (Donations to National Funds) Act, 1951"], "The MRTP Act, 1969 was replaced by the Competition Act, 2002."],
  ["Which Act does the Reserve Bank administer as the manager of foreign exchange?", "Foreign Exchange Management Act, 1999", ["SEBI Act, 1992", "IRDA Act, 1999", "PFRDA Act, 2013", "Insolvency and Bankruptcy Code, 2016"], "FEMA 1999 is the RBI's foreign exchange law."],
  ["SEBI was established under which section of the SEBI Act, 1992?", "Section 3", ["Section 11", "Section 12", "Section 30", "Section 2"], "Section 3 establishes the Board; Section 11 sets its duties."],
  ["On which date did SEBI merge with the Forward Markets Commission?", "28 September 2015", ["28 September 2012", "1 April 2015", "30 January 1992", "12 March 2025"], "After the merger SEBI also regulates commodity derivatives."],
  ["Under which Act does IRDAI regulate the insurance sector?", "IRDA Act, 1999", ["SEBI Act, 1992", "PFRDA Act, 2013", "Companies Act", "Securities Contracts (Regulation) Act, 1956"], "IRDAI is the licensing authority for insurers."],
  ["PFRDA acts as the regulator of the pension sector under which Act?", "PFRDA Act, 2013", ["IRDA Act, 1999", "SEBI Act, 1992", "Insolvency and Bankruptcy Code, 2016", "FEMA, 1999"], "PFRDA also designs the structure of the National Pension System."],
  ["Which regulator oversees insolvency professionals and is also the authority for regulating valuers?", "Insolvency and Bankruptcy Board of India", ["Reserve Bank of India", "Ministry of Corporate Affairs", "PFRDA", "IRDAI"], "IBBI was set up under the Insolvency and Bankruptcy Code, 2016."],
  ["Which Act covers recognition of stock exchanges and their demutualisation?", "Securities Contracts (Regulation) Act, 1956", ["SEBI Act, 1992", "Companies Act", "Competition Act, 2002", "IRDA Act, 1999"], "SC(R)A also covers the power to suspend an exchange's business."],
  ["Which section of the SEBI Act sets the Board's duty to protect investors and to promote and regulate the securities market?", "Section 11(1)", ["Section 3", "Section 30", "Section 12", "Section 2"], "Section 11(2) then lists the measures SEBI may adopt."],
  ["The Prohibition of Insider Trading Regulations, 2015 were made under which section of the SEBI Act?", "Section 30", ["Section 3", "Section 11(1)", "Section 12", "Section 11(2)"], "The PFUTP Regulations were also made under Section 30."],
  ["For the definition of a 'connected person' under the insider trading rules, how far back does the association period run?", "Six months before the act", ["Three months before the act", "One year before the act", "Thirty days before the act", "Two years before the act"], "Association during the six months prior to the act can make someone a connected person."],
  ["Within how many days of appointment must a director or KMP disclose their holdings under the insider trading regulations?", "Seven days", ["Two days", "Fifteen days", "Thirty days", "Forty-eight hours"], "The disclosure is made to the company within seven days."],
  ["Which of these is listed as unpublished price sensitive information?", "Fund raising proposed to be undertaken", ["A change in the company's ESG rating", "Exit of a key managerial person on superannuation", "Information already available on the exchange website", "A change in the colour of the company logo"], "ESG rating changes and exits due to superannuation or end of term are carved out of the list."],
  ["Which provision of the insider trading regulations bars an insider from trading while holding UPSI?", "Regulation 4", ["Regulation 3(1)", "Regulation 2(n)", "Regulation 8", "Regulation 19"], "Regulation 3(1) restricts communication; Regulation 2(n) defines UPSI."],
  ["Which provision defines unpublished price sensitive information?", "Regulation 2(n)", ["Regulation 3(1)", "Regulation 4", "Regulation 8(1)", "Regulation 19"], "Regulation 2(n) lists areas such as results, dividends and capital structure."],
  ["Under the insider trading code text, how long after preparing a report on a listed company may the analyst not trade in its securities?", "Thirty days from preparation of the report", ["Seven days", "Sixty days", "Ninety days", "Six months"], "Analysts also disclose their holdings or interest to the compliance officer."],
  ["Who must be told when an employee from the public area is brought across the Chinese Wall?", "The Compliance Officer", ["The SEBI chairman", "The stock exchange", "The Registrar of Companies", "The company's auditors only"], "Crossing the wall is allowed only on a need-to-know basis."],
  ["Under the PFUTP definition of fraud, is wrongful gain by the person needed?", "No: gain or avoided loss is inconsequential", ["Yes: wrongful gain must always be proved", "Yes: the loss must exceed ₹ 1 lakh", "Only for intermediaries", "Only for unlisted securities"], "Fraud is about acts, omissions or concealment meant to induce a deal."],
  ["Which of these is one of the four limbs of 'mis-selling' under PFUTP?", "Not taking reasonable care to ensure suitability for the buyer", ["Selling a security below the price paid", "Recommending a security that later falls", "Selling through a stock broker", "Issuing a contract note a day late"], "The others are false or misleading statements, concealing material facts and concealing risk."],
  ["Which action can SEBI take against an intermediary under the PFUTP regulations?", "Issue a warning or censure, or suspend or cancel its registration", ["Order the intermediary's directors to be arrested", "Merge the intermediary with another one", "Change its registration to another category", "Transfer its clients to the exchange"], "Warning, suspension and cancellation are the listed actions."],
  ["For PFUTP, a 'market participant' includes whom?", "Any person registered under Section 12 of the Act, and its employees and agents", ["Only stock exchange members", "Only listed companies", "Only SEBI officials", "Only retail investors"], "The definition is clarified at the end of the list of practices."],
  ["An RA that was acting before the RA Regulations commenced could continue for how long without a certificate?", "Six months from commencement (or until its application is decided)", ["Three months", "One year", "Thirty days", "Two years"], "This is the first proviso to Regulation 3."],
  ["Which regulation requires a person outside India issuing research on Indian-listed securities to have an agreement with a registered RA?", "Regulation 4", ["Regulation 3", "Regulation 7", "Regulation 8", "Regulation 12"], "No separate registration route is described for the foreign person."],
  ["Which combination meets the minimum qualification for an RA under Regulation 7(1)?", "A graduate degree (or equivalent) plus the relevant NISM certification", ["A graduate degree with five years' experience", "A diploma plus brokerage experience", "A postgraduate degree in any subject with no certification", "The NISM certification alone without any degree"], "The other route is NISM's Post Graduate Program in the Securities Market (Research Analysis)."],
  ["A fresh NISM certification is due before the existing one expires or within how many years of the registration certificate?", "Three years", ["One year", "Two years", "Five years", "Ten years"], "This is Regulation 7(2)."],
  ["Which is an accepted form of RA deposit?", "Units of a liquid or an overnight mutual fund", ["Equity shares of a listed company", "Cash kept by the analyst", "Units of an equity mutual fund", "Gold bars"], "A scheduled bank deposit also works, marked as lien in favour of RAASB."],
  ["How long is an RA certificate of registration valid?", "Until it is suspended or cancelled by SEBI", ["Three years, renewable", "Five years", "One year, renewable", "Ten years"], "Regulation 10."],
  ["Within how many days must SEBI communicate its decision to reject an RA application?", "Thirty days", ["Seven days", "Fifteen days", "Forty-five days", "Sixty days"], "Regulation 12(2); the applicant must stop acting as an RA when rejected."],
  ["A part-time research analyst is granted a certificate in which form?", "Form C", ["Form A", "Form B", "Form D", "Form E"], "Form B is for a research analyst."],
  ["Under which Schedule of the RA Regulations is the code of conduct set out?", "Third Schedule", ["First Schedule", "Second Schedule", "Fourth Schedule", "Fifth Schedule"], "The First Schedule holds the forms and the Second Schedule the fees."],
  ["Who bears primary responsibility for maintaining standards of conduct under the code of conduct?", "The senior management", ["SEBI", "The compliance officer alone", "The clients", "The stock exchanges"], "Principle 8 of the code."],
  ["Under Regulation 16(2), when may an RA or associate not trade in a stock the RA follows?", "Thirty days before and five days after publication of a report", ["Five days before and thirty days after publication", "Fifteen days before and fifteen days after", "Ten days before and forty days after", "Seven days before and seven days after"], "Regulation 16(2)."],
  ["How often must the compensation of analysts be reviewed, documented and approved by a board or committee free of banking or brokerage representation?", "Annually", ["Quarterly", "Half-yearly", "Every three years", "Only at appointment"], "Regulation 17(2)."],
  ["After an IPO, how long may a manager or co-manager not publish research on the company?", "Forty days after the pricing day", ["Ten days", "Twenty-five days", "Fifteen days", "Ninety days"], "Regulation 18(1)(a); prior written approval from legal or compliance can allow it."],
  ["After a further public offering, how long are managers and co-managers restricted from publishing research?", "Ten days after the pricing day", ["Forty days", "Twenty-five days", "Fifteen days", "Thirty days"], "Regulation 18(1)(b)."],
  ["An underwriter of an issuer's IPO may not publish research on the issuer before expiry of how many days from the date of the offering?", "Twenty five days", ["Ten days", "Forty days", "Fifteen days", "Thirty days"], "Regulation 18(2)."],
  ["A manager or co-manager of a public offering must stay quiet for how many days before and after a lock-up agreement?", "Fifteen days", ["Five days", "Ten days", "Thirty days", "Forty days"], "Regulation 18(3): before entering into it, and after expiry, waiver or termination."],
  ["The ownership disclosure in a research report is triggered at what stake?", "One per cent or more at the end of the month before publication", ["Five per cent or more at publication", "Ten per cent or more at year-end", "Any stake above ₹ 1 lakh", "Two per cent or more at the end of the year"], "Regulation 19(i)(b)."],
  ["Over what period must a report disclose compensation received from the subject company?", "The past twelve months", ["The past three months", "The past six months", "The past twenty-four months", "The past five years"], "Regulation 19(ii)."],
  ["What does Regulation 19(vii) require about artificial intelligence?", "Disclose to the client the extent of use of AI tools in providing research services", ["Never use AI tools", "Obtain SEBI approval before using AI tools", "Disclose only if the tool is built abroad", "Disclose only for reports above ₹ 10 lakh in fees"], "Regulation 24(7) keeps the RA solely responsible for the output."],
  ["A report with a rating assigned for six years must carry a price graph covering what period?", "Three years", ["One year", "Six years", "Five years", "Ten years"], "It covers the period assigned or three years, whichever is shorter."],
  ["Which statement about a rating system is correct under Regulation 20(2)?", "Each rating must be defined, with its time horizon and benchmark", ["Ratings need not be defined", "Only the time horizon must be defined", "Only the benchmark must be defined", "Ratings must be defined only if they are Sell"], "Terms used must also be used consistently."],
  ["Under Regulation 22(1), who may get a research report in advance of other clients?", "No one: it cannot be given selectively in advance", ["Internal trading personnel", "The largest client", "Institutional clients", "Clients paying premium fees"], "Selective early release to trading personnel or a class of clients is barred."],
  ["For distributing a third-party research report, what must the RA do (if it has a business or contract relationship with the provider)?", "Review it for untrue statements and disclose the provider's material conflicts or give a web address for them", ["Nothing, since it is not the RA's own report", "File it with SEBI before distribution", "Charge no fee for it", "Translate it into the client's language"], "Regulation 22(2) to (4): the duty does not apply if there is no relationship with the provider."],
  ["What does Regulation 24(3) require on a change in control of an RA?", "Prior approval from SEBI", ["Intimation after thirty days", "No approval", "Approval from the stock exchange", "Approval from the clients"], "Regulation 24(3)."],
  ["For how long must an RA keep its records at minimum?", "Five years", ["Two years", "Three years", "Seven years", "Ten years"], "Regulation 25(2); electronic records that need a signature must be digitally signed."],
  ["Who may carry out the annual compliance audit of an RA?", "A member of ICAI, ICSI or the Institute of Cost Accountants of India", ["Any graduate", "A SEBI officer only", "A stock exchange official", "The RA's own principal officer"], "Regulation 25(3)."],
  ["A non-individual RA must appoint a compliance officer or whom?", "An independent professional (ICAI, ICSI or cost accountant member) with the relevant NISM certification", ["Any retired bank manager", "A SEBI board member", "A registered stock broker", "The largest client"], "Regulation 26."],
  ["Within how many calendar days must an RA redress an investor grievance?", "Twenty-one calendar days", ["Seven days", "Fourteen days", "Thirty days", "Forty-five days"], "Regulation 26B."],
  ["Under Regulation 26C, may an individual RA provide distribution services?", "No", ["Yes, to any client", "Yes, but only to family members", "Yes, with SEBI approval each year", "Yes, if fees are below ₹ 1 lakh"], "Non-individual RAs need client-level segregation at group level."],
  ["For a proxy adviser, within what time must clients be alerted to factual errors in its reports?", "24 hours of receiving the information", ["Immediately, in writing", "72 hours", "Seven days", "At the next annual review"], "Material revisions go to clients within 72 hours."],
  ["How often must a proxy adviser review its voting recommendation policies at least?", "Once annually", ["Every quarter", "Every three years", "Only when SEBI asks", "Every month"], "The policies also state when no recommendation is given."],
  ["GSM targets securities with what kind of problem?", "Low market cap or net worth with valuation not matching fundamentals", ["Sudden volume spikes only", "Delayed trade settlement", "Poor dividend history only", "Large foreign holding"], "ASM, in contrast, works from price and volume variation."],
  ["Which restriction can be placed on a GSM security?", "Moving it to trade for trade (delivery-based trading only)", ["Delisting it at once", "Allowing day-trading with higher leverage", "Removing its price band", "Dropping its margin requirement"], "Others: surveillance deposit, narrower price band, higher margin, price freeze on the upside."],
  ["Net worth and net fixed assets limits for the first GSM criterion are:", "Net worth up to ₹ 10 crore and net fixed assets up to ₹ 25 crore", ["Net worth up to ₹ 25 crore and net fixed assets up to ₹ 10 crore", "Net worth up to ₹ 100 crore and net fixed assets up to ₹ 50 crore", "Net worth above ₹ 10 crore and net fixed assets above ₹ 25 crore", "Net worth up to ₹ 5 crore and net fixed assets up to ₹ 10 crore"], "The P/E test applies too: negative, or 2x the benchmark."],
  ["Once a stock is short-listed under ASM, the applicable margin goes up to:", "80%", ["50%", "60%", "100% straight away", "20%"], "It rises to 100% as it meets further criteria."],
  ["ASM does not apply to which of these?", "A security already under GSM", ["A stock with a wide three-month high-low price variation", "A stock whose volume is concentrated in its top 25 clients", "A stock with large volume changes over different periods", "A stock with a big 365-day change in closing price"], "ASM is also not applicable to trade-for-trade securities, derivatives stocks and PSUs."],
  ["ASM looks at client concentration, defined as the share of volume traded by:", "The top 25 clients in the stock", ["The top 5 clients", "The top 10 clients", "The top 100 clients", "All foreign clients"], "It is one of the ASM factors."],
  ["What is the minimum font size for the standard warning in an RA advertisement?", "10", ["6", "8", "12", "14"], "The warning text must not have words added or deleted."],
  ["In audio-visual advertisements, the example of a clear standard warning is 20 words running for at least:", "10 seconds", ["2 seconds", "5 seconds", "20 seconds", "30 seconds"], "Both the visual and the voice-over should be clear."],
  ["Who must give prior approval of an RA's advertisement before it is issued?", "A SEBI-recognised supervisory body", ["The stock exchange", "The RA's clients", "No approval is required", "The Ministry of Finance"], "The advertisement copy is kept for five years."],
  ["Which of these may an RA advertisement carry?", "Factual details of awards from independent organisations", ["A superlative such as 'No. 1'", "The SEBI logo", "Past performance claims", "A guarantee of assured returns"], "Superlatives, the SEBI logo, assured returns and past-performance references are all barred."],
  ["On SCORES 2.0, a complaint against an RA gets how many review levels?", "Two: RAASB first, then SEBI", ["One: SEBI only", "Two: SEBI first, then the stock exchange", "Three: RA, RAASB, SEBI", "None, it goes straight to arbitration"], "From the Investor Charter."],
  ["An investor unhappy with the grievance outcome can file on which platform for online conciliation or arbitration?", "SMARTODR", ["SCORES 1.0", "NSE Connect", "CeFCoM", "BSE StAR"], "CeFCoM is the fee collection mechanism, not a dispute platform."],
  ["How many cyber resiliency goals does CSCRF rest on?", "Five: anticipate, withstand, contain, recover, evolve", ["Three: detect, respond, recover", "Four: identify, protect, detect, respond", "Six: plan, build, test, run, monitor, retire", "Seven"], "CSCRF also grades REs into five categories."],
  ["Under the CSCRF, RAs not registered in other categories of regulated entities are:", "Excluded from submitting CSCRF compliance, but they still give a SaaS declaration", ["Classified as Mid-size REs", "Classified as Market Infrastructure Institutions", "Required to file quarterly cyber audits", "Exempt from every cyber advisory"], "The SaaS advisory is dated 3 November 2020."],
  ["SEBI allows price data to be shared for investor education and awareness only with a lag of:", "30 days", ["1 day", "7 days", "15 minutes", "90 days"], "Otherwise MIIs and registered intermediaries may share real-time price data with third parties only for the orderly functioning of the market or to meet a regulatory requirement."],
  ["When price data is shared for investor education and awareness, which condition applies?", "No monetary incentives to participants", ["Participants must be paid a fee", "The data must be real-time", "No agreement is needed", "Only listed companies may take part"], "A 30-day lag, agreements, due diligence and safeguards against misuse apply as well."],
  ["Which entity has been recognised as the Past Risk and Return Verification Agency (PaRRVA)?", "CARE Ratings Limited, with NSE as the PaRRVA Data Centre", ["NSE, with CARE Ratings Limited as the data centre", "BSE Ltd., with NSDL as the data centre", "NISM, with CDSL as the data centre", "SEBI itself, with BSE Ltd. as the data centre"], "RAs who want to show certified past performance must enrol with PaRRVA within three months of its operationalisation."],
  ["Which mechanism has SEBI mandated for SEBI-registered investor-facing intermediaries to collect funds from investors?", "A structured UPI address mechanism", ["A cash counter at the stock exchange", "A cheque-only mechanism", "A common wallet held by the depository", "Payment in units of liquid mutual funds"], "The UPI IDs are standardised, validated and exclusive to SEBI-registered intermediaries."],
  ["A regulated entity must report a cyber incident to SEBI by email within:", "6 hours", ["1 hour", "24 hours", "48 hours", "7 days"], "The report on the SEBI Incident Reporting Portal is due within 24 hours."],
  ["A cyber incident must be reported on the SEBI Incident Reporting Portal within:", "24 hours", ["6 hours", "72 hours", "7 days", "21 days"], "The email report is due earlier, within 6 hours."],
  ["SEBI's Incident Reporting Portal is aligned with FIRE, the Format for Incident Reporting Exchange, which was developed by:", "The Financial Stability Board (FSB)", ["The Reserve Bank of India", "IOSCO", "The Bank for International Settlements", "NISM"], "The alignment standardises how cyber incidents are reported."],
  ["The SEBI task force set up to examine cyber-security threats and share threat intelligence is called:", "cyber-suraksha.ai", ["CSCRF-AI", "SCORES 2.0", "SMARTODR", "CeFCoM"], "SEBI has also advised regulated entities to address AI-enabled threats proactively."],
  ["Under the Insolvency and Bankruptcy Code, a creditor can start proceedings if the undisputed default is more than:", "₹ 1,00,000", ["₹ 10,000", "₹ 10 lakh", "₹ 1 crore", "₹ 25,000"], "Time-bound target: 180 days."],
  ["Which of these cannot be part of the committee of creditors?", "Operational creditors", ["Financial creditors", "Secured lenders", "Banks lending to the company", "Debenture holders lending money"], "They can start proceedings but do not sit on the committee."],
];

function facts(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f[1], f[2]);
  return { prompt: f[0], options, answer, solution: `${f[1]}. ${f[3]}` };
}

function windowQ(rng: Rng): DrillQuestion {
  const p = ri(rng, 40, 80);
  const correctDay = rng() < 0.5 ? p - 35 : p + 9;
  const { options, answer } = choices(rng, `Day ${correctDay}`, [`Day ${p - 25}`, `Day ${p - 12}`, `Day ${p - 3}`, `Day ${p + 4}`]);
  return {
    prompt: `A research analyst's report on a stock she follows is published on day ${p}. The analyst will not trade against her recommendation. On which day may she (or an associate) trade without breaching Regulation 16(2)?`,
    options,
    answer,
    solution: `The blocked stretch is thirty days before to five days after publication: day ${p - 30} to day ${p + 5}. Day ${correctDay} lies outside it. The other days are inside.`,
  };
}

function holdingQ(rng: Rng): DrillQuestion {
  const h = pick(rng, [0.4, 0.7, 0.9, 1.0, 1.6, 2.3]);
  const trig = h >= 1;
  const A = "Triggered: the stake is one per cent or more";
  const B = "Not triggered: the stake is below one per cent";
  const D1 = "Triggered only if the stake is above 5%";
  const D2 = "Triggered only if the stake is above 10%";
  const correct = trig ? A : B;
  const pool = [A, B, D1, D2].filter((x) => x !== correct);
  const { options, answer } = choices(rng, correct, pool.concat(["Triggered only if the stake is above ₹ 1 crore"]));
  return {
    prompt: `At the end of the month before publication, an associate of a research entity holds ${h}% of the subject company. Is the one-per-cent ownership disclosure in Regulation 19(i)(b) triggered?`,
    options,
    answer,
    solution: `The test is one per cent or more at the end of the month immediately before publication. ${h}% is ${trig ? "at or above" : "below"} 1%. (Any financial interest still has to be disclosed under Regulation 19(i)(a).)`,
  };
}

function recordsQ(rng: Rng): DrillQuestion {
  const y = ri(rng, 2019, 2024);
  const { options, answer } = choices(rng, y + 5, [y + 1, y + 3, y + 7, y + 10]);
  return {
    prompt: `An RA signs and dates a research report in March ${y}. In which year at the earliest may the record be discarded (March of that year)?`,
    options: options.map((o) => `March ${o}`),
    answer,
    solution: `Regulation 25(2): records are preserved for a minimum of five years. ${y} + 5 = ${y + 5}.`,
  };
}

function avgQ(rng: Rng): DrillQuestion {
  const d = [ri(rng, 2, 18), ri(rng, 2, 18), ri(rng, 2, 18), ri(rng, 2, 18)];
  const s0 = d.reduce((a, b) => a + b, 0);
  d[3] += (4 - (s0 % 4)) % 4;
  const sum = d.reduce((a, b) => a + b, 0);
  const avg = sum / 4;
  const { options, answer } = choices(rng, avg, [Math.max(...d), sum, avg + 3, avg - 3]);
  return {
    prompt: `In a month an RA resolved four complaints, taking ${d.join(", ")} days. What average resolution time goes in the monthly complaint table?`,
    options: options.map((o) => `${o} days`),
    answer,
    solution: `Average resolution time = total days ÷ complaints resolved = ${d.join(" + ")} = ${sum}; ${sum} ÷ 4 = ${avg}.`,
  };
}

function gsmQ(rng: Rng): DrillQuestion {
  const kind = ri(rng, 0, 3);
  let nw = pick(rng, [4, 6, 8]);
  let nfa = pick(rng, [10, 15, 20]);
  let pe = pick(rng, [-5, 45, 52]);
  if (kind === 1) nw = pick(rng, [14, 18]);
  if (kind === 2) nfa = pick(rng, [30, 40]);
  if (kind === 3) pe = pick(rng, [15, 22, 30]);
  const T = ["Yes: it meets the criterion", "No: net worth is too high", "No: net fixed assets are too high", "No: the P/E is neither negative nor 2x the benchmark"];
  const { options, answer } = choices(rng, T[kind], T.filter((_, i) => i !== kind).concat(["No: market cap is too low"]));
  return {
    prompt: `The benchmark index P/E is 20. A company has net worth ₹ ${nw} crore, net fixed assets ₹ ${nfa} crore and a P/E of ${pe}. It is not in any exempt category. Does it meet the first GSM criterion (net worth ≤ ₹ 10 crore, net fixed assets ≤ ₹ 25 crore, negative P/E or P/E at 2x the benchmark)?`,
    options,
    answer,
    solution: `Net worth ${nw} ${nw <= 10 ? "≤" : ">"} 10; net fixed assets ${nfa} ${nfa <= 25 ? "≤" : ">"} 25; P/E ${pe} against 2 × 20 = 40 is ${pe < 0 || pe >= 40 ? "negative or at least 40" : "positive and under 40"}. So: ${T[kind]}.`,
  };
}

function graphQ(rng: Rng): DrillQuestion {
  const n = pick(rng, [1, 2, 3, 4, 5, 7]);
  const m = Math.min(n, 3);
  const lab = (k: number) => `${k} year${k > 1 ? "s" : ""}`;
  const { options, answer } = choices(rng, lab(m), [lab(n === 1 ? 5 : n), lab(m === 1 ? 2 : 1), lab(10), lab(m === 3 ? 4 : 3)]);
  return {
    prompt: `An RA has held the same rating on a stock for ${lab(n)}. What period must the daily closing price graph in the report cover?`,
    options,
    answer,
    solution: `Regulation 20(3): the period assigned or a three-year period, whichever is shorter. min(${n}, 3) = ${m}.`,
  };
}

function caselet(rng: Rng, force?: number): DrillQuestion {
  return { ...caseletPart(rng, force), caselet: true };
}

function caseletPart(rng: Rng, force?: number): DrillQuestion {
  const P = ri(rng, 40, 80);
  const inWin = rng() < 0.5;
  const x = inWin ? pick(rng, [-25, -12, -2, 2, 4]) : pick(rng, [-45, -38, 9, 14]);
  const y = pick(rng, [4, 7, 15, 22]);
  const h = pick(rng, [0.6, 0.8, 1.3, 1.9]);
  const c = ri(rng, 3, 20);
  const g = pick(rng, [9, 14, 24, 30]);
  const T = P + x;
  const data = (
    <div className="space-y-1">
      <div><b>Case:</b> Narmada Equity Research LLP is a registered research analyst. Its analyst Rohan Iyer follows Tapti Cables Ltd and the LLP will publish a report on it on day {P}.</div>
      <ul className="list-disc space-y-0.5 pl-5">
        <li>Rohan&apos;s spouse sells shares of Tapti on day {T}. The sale is not against any recommendation.</li>
        <li>The LLP co-managed Tapti&apos;s further public offering, priced on day {P - y}.</li>
        <li>At the end of the month before publication, the spouse holds {h}% of Tapti.</li>
        <li>A client complaint about the LLP arrived on day {c} and was resolved on day {c + g}.</li>
      </ul>
    </div>
  );
  const kind = force ?? ri(rng, 0, 3);
  if (kind === 0) {
    const A = inWin ? "Barred: the sale lies within thirty days before to five days after publication" : "Allowed: the sale lies outside the thirty-days-before to five-days-after window";
    const wr = inWin
      ? ["Allowed: only the analyst herself is restricted, not associates", "Allowed: the restriction applies only to research entities, not to individuals", "Allowed: the window is five days after publication only", "Allowed: the restriction lapses once the report is drafted"]
      : ["Barred: associates may never trade in a stock the analyst follows", "Barred: the window is thirty days before and thirty days after", "Barred: relatives are barred until the report is a year old", "Barred: the window is forty days from publication"];
    const { options, answer } = choices(rng, A, wr);
    return { prompt: <div className="space-y-2">{data}<div><b>Q:</b> Is the spouse&apos;s sale permitted under Regulation 16?</div></div>, options, answer, solution: `The window runs from day ${P - 30} to day ${P + 5}. The sale on day ${T} is ${inWin ? "inside" : "outside"} it. Regulation 16(2) covers associates too.` };
  }
  if (kind === 1) {
    const barred = y <= 10;
    const A = barred ? "Barred for ten days after pricing, unless legal or compliance gives prior written approval" : "Free to publish: more than ten days have passed since pricing";
    const wr = barred
      ? ["Free to publish: only underwriters are restricted", "Free to publish: a co-manager is exempt", "Free to publish: segregated research arms are exempt from this rule", "Free to publish: the restriction applies only to IPOs"]
      : ["Barred: a further offering needs forty days after pricing", "Barred: the rule needs twenty five days from the offering date", "Barred: a co-manager can never publish", "Barred: fifteen days before and after a lock-up always apply"];
    const { options, answer } = choices(rng, A, wr);
    return { prompt: <div className="space-y-2">{data}<div><b>Q:</b> Can the LLP publish on day {P}?</div></div>, options, answer, solution: `Regulation 18(1)(b): ten days after pricing for a further public offering. The report comes ${y} days after pricing, so it is ${barred ? "within" : "outside"} the period.` };
  }
  if (kind === 2) {
    const trig = h >= 1;
    const A = trig ? "Triggered: the spouse's stake is one per cent or more" : "Not triggered: the stake is below one per cent";
    const wr = trig
      ? ["Not triggered: only stakes above 5% count", "Not triggered: only stakes above 10% count", "Not triggered: associates' holdings are excluded", "Not triggered: only the analyst's own holdings count"]
      : ["Triggered: any stake above 0.5% counts", "Triggered: any stake above ₹ 1 lakh counts", "Triggered: associates' holdings of any size count", "Triggered: any stake above 0.25% counts"];
    const { options, answer } = choices(rng, A, wr);
    return { prompt: <div className="space-y-2">{data}<div><b>Q:</b> Is the one-per-cent ownership disclosure in Regulation 19(i)(b) triggered?</div></div>, options, answer, solution: `The test is one per cent or more at month-end before publication; ${h}% is ${trig ? "at or above" : "below"} that. A spouse is a relative/associate, so the holding counts.` };
  }
  const within = g <= 21;
  const A = within ? "Within the limit: resolved inside twenty-one calendar days" : "Beyond the limit: the RA must resolve within twenty-one calendar days";
  const wr = within
    ? ["Beyond the limit: RAs must resolve within seven days", "Beyond the limit: RAs must resolve within three days", "Beyond the limit: RAs must resolve within twenty-four hours", "Beyond the limit: RAs must resolve within five days"]
    : ["Within the limit: RAs have thirty calendar days", "Within the limit: RAs have forty-five days", "Within the limit: RAs have three months", "Within the limit: RAs have sixty days"];
  const { options, answer } = choices(rng, A, wr);
  return { prompt: <div className="space-y-2">{data}<div><b>Q:</b> Judge the handling of the complaint against the redressal rule in Regulation 26B.</div></div>, options, answer, solution: `The complaint took ${g} days (day ${c} to day ${c + g}). The limit is twenty-one calendar days from receipt, so it was ${within ? "within" : "beyond"} it.` };
}

export function genNism(rng: Rng): DrillQuestion {
  const k = ri(rng, 0, 17);
  if (k <= 9) return facts(rng);
  if (k === 10) return windowQ(rng);
  if (k === 11) return holdingQ(rng);
  if (k === 12) return recordsQ(rng);
  if (k === 13) return avgQ(rng);
  if (k === 14) return gsmQ(rng);
  if (k === 15) return graphQ(rng);
  return caselet(rng);
}

export function NismDrill(): ReactNode {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caselet(mulberry32(seed), k));
}
