import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ConflictJudge, CyberCards, DisclosureChecklist, EligibilityChecker, GrievancePath, LawCards, NismDrill, RegulatorMap, SurveillanceLab, WindowLab } from "./widgets/ra-regulations";

function FencePicture() {
  return (
    <svg viewBox="0 0 260 96" className="h-auto w-full max-w-sm" role="img" aria-label="A timeline with the report publication day in the middle, a blocked stretch of 30 days before and 5 days after">
      <rect x="20" y="30" width="180" height="26" fill="#fecaca" stroke="#dc2626" />
      <rect x="200" y="30" width="30" height="26" fill="#fecaca" stroke="#dc2626" />
      <line x1="200" y1="22" x2="200" y2="64" stroke="#18181b" strokeWidth="2" />
      <text x="110" y="47" textAnchor="middle" fontSize="12" fill="#7f1d1d">30 days before</text>
      <text x="215" y="47" textAnchor="middle" fontSize="11" fill="#7f1d1d">5</text>
      <text x="200" y="18" textAnchor="middle" fontSize="11" fill="#18181b">Report published</text>
      <text x="10" y="80" fontSize="11" fill="#52525b">Free</text>
      <text x="215" y="80" textAnchor="middle" fontSize="11" fill="#52525b">after: free</text>
      <text x="110" y="80" textAnchor="middle" fontSize="11" fill="#52525b">no trading in the stock you cover</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Investors lean on research analysts for advice, so the rules try to keep that advice honest. They do it in three ways. They say who may be an analyst. They fence off the analyst from their own trading and the firm&apos;s deal fees. And they force everything left over
        into the open as disclosure. This lesson walks through who regulates India&apos;s financial markets, the securities laws that matter, and the SEBI (Research Analysts) Regulations, 2014. This chapter is all facts, so the exact numbers matter.
      </Lead>

      <BigIdea
        hook="The rules put a fence around every research report: no trading around it, no pay tied to deals, no early peeks, and whatever conflict is left must be disclosed."
        because="An analyst whose pay, trades or firm business depend on the stock they cover cannot be unbiased. A fence removes the conflict where it can be removed and a disclosure label covers the rest."
        mnemonic="30 back, 5 forward: the fence around a report. Then count the deal quiet periods 40, 10, 25, 15."
      >
        <FencePicture />
      </BigIdea>

      <Section id="framework" title="Who regulates what" eyebrow="14.1">
        <p>
          Regulators exist so that market participants behave responsibly, the securities market stays a major source of finance for companies and the government, and investors are protected. The aim is a fair and competitive marketplace in which intermediaries give a high standard of service.
          The chapter covers seven bodies.
        </p>
        <p>
          The <b>Ministry of Finance</b> has five departments: Economic Affairs (fiscal policy, the capital market and the Union Budget), Expenditure, Revenue (direct and indirect taxes through CBDT and CBEC), Financial Services (banks, insurance, pension reforms, MSMEs) and Disinvestments.
          The <b>Ministry of Corporate Affairs</b> runs the Companies Act through the Registrar of Companies, the Competition Act, 2002 (which replaced the MRTP Act, 1969) and supervises ICAI, ICSI and ICWAI. The <b>Reserve Bank of India</b> is the central bank: monetary authority, banking supervisor,
          manager of foreign exchange under FEMA 1999, issuer of currency, and banker to the government and the banks.
        </p>
        <p>
          <b>SEBI</b> was set up under Section 3 of the SEBI Act, 1992 to protect investors and to promote and regulate the securities market. Its work includes registering and regulating intermediaries, prohibiting insider trading and unfair trade practices, regulating takeovers, investor education,
          and inspections and inquiries. On 28 September 2015 it merged with the Forward Markets Commission and now also oversees commodity futures: open position limits, circuit filters, margins and physical delivery rules. <b>IRDAI</b> (IRDA Act, 1999) licenses insurers and sets their
          capital and net-worth rules. <b>PFRDA</b> (PFRDA Act, 2013; constituted in October 2003) designs the National Pension System and registers its fund managers, custodians, record keeping agency and trustee banks. <b>IBBI</b> (Insolvency and Bankruptcy Code, 2016) regulates insolvency
          professionals and is also the authority for valuers.
        </p>
        <RegulatorMap />
      </Section>

      <Section id="laws" title="The main securities laws" eyebrow="14.2.1 to 14.2.4, 14.2.6">
        <SubHeading>SC(R)A, 1956 and the SEBI Act, 1992</SubHeading>
        <p>
          The Securities Contracts (Regulation) Act gives SEBI control over instruments, intermediaries, issuers and investors. It covers recognition of stock exchanges, their corporatisation and demutualisation, the power to call for returns, SEBI&apos;s power to make or amend exchange bye-laws, the
          power to supersede an exchange&apos;s governing body or suspend its business, and the power to prohibit undesirable speculation. Under the SEBI Act, <b>Section 11(1)</b> sets the Board&apos;s duty and <b>Section 11(2)</b> lists the measures: regulating exchanges, registering
          intermediaries and funds, promoting self-regulatory organisations, banning fraud and insider trading, regulating takeovers, calling for information, inspecting and auditing, levying fees and doing research. The Act also lets SEBI impose penalties and start adjudication.
        </p>

        <SubHeading>Insider trading: the 2015 Regulations</SubHeading>
        <p>
          These were made under <b>Section 30</b> of the SEBI Act. An <b>insider</b> is a connected person or anyone who has, or can reach, <b>unpublished price sensitive information (UPSI)</b>. A <b>connected person</b> is someone associated with the company in any capacity during the
          <b> six months</b> before the act, with access (or expected access) to UPSI. Some people are deemed connected unless they prove otherwise: relatives, holding, associate and subsidiary companies, intermediaries and their staff, investment or asset management companies,
          exchange and clearing officials, mutual fund trustees and AMC directors, public financial institution staff, SRO officials, the company&apos;s banker, and entities in which a director, a relative or the banker holds more than ten per cent.
        </p>
        <p>
          UPSI (Regulation 2(n)) is information not generally available that would be likely to affect the price materially once it is out. Examples: financial results, dividends, changes in capital structure, mergers and acquisitions, key management changes (other than on
          superannuation or end of term), rating changes (other than ESG ratings), proposed fund raising, fraud or defaults, resolution plans, winding-up or insolvency admissions, forensic audits, regulatory action, litigation outcomes, guarantees outside the normal course, and key licence changes.
        </p>
        <StepsList
          items={[
            { title: "Regulation 3(1): do not leak", body: "An insider may not communicate or give access to UPSI, except for legitimate purposes, performance of duties or legal obligations. Treat it as strictly need-to-know." },
            { title: "Regulation 4: do not trade", body: "No insider may trade while in possession of UPSI. A person who traded is presumed to have acted on it, and may try to prove otherwise." },
            { title: "Disclose holdings", body: "A KMP or director on appointment, or a person becoming a promoter or promoter group member, discloses holdings to the company within seven days. Continuing disclosures follow the form SEBI specifies." },
            { title: "Compliance officer and fair disclosure", body: "The firm appoints a compliance officer to run policies and the code of fair disclosure: prompt, uniform and universal release of UPSI, and nothing given to analysts that is UPSI." },
            { title: "Designated persons and the Chinese Wall", body: "Analysts, law firms, auditors and consultants are designated persons. They do not trade while expected to hold UPSI, and trades above the board's limit need pre-clearance. A Chinese Wall separates insider areas from public areas; anyone brought over the wall needs the compliance officer informed." },
          ]}
        />
        <p>
          The code of conduct text adds two rules aimed squarely at analysts: they disclose shareholdings or interest in client companies to the compliance officer, and an analyst who prepares a report on a listed company does not trade in its securities for <b>thirty days from preparation of the report</b>.
        </p>

        <SubHeading>Fraud and unfair trade practices: the PFUTP Regulations, 2003</SubHeading>
        <p>
          Also made under Section 30. Fraud (Regulation 2(1)(c)) means any act, expression, omission or concealment meant to induce someone to deal in securities. Wrongful gain or avoided loss may or may not be present and does not matter.
          Chapter II bans fraudulent dealing, manipulative or deceptive devices, and schemes to defraud in listed securities. Dealing is deemed manipulative, fraudulent or unfair if it involves, among other things: a false appearance of trading, trades with no change of ownership meant to move the price, manipulating a benchmark price,
          publishing false information, circular trades, front running through advance knowledge of a big order, planting false news, forging records, entering client trades without instruction, <b>mis-selling</b> and running an unregistered collective investment scheme. Mis-selling means a
          false or misleading statement, concealing material facts, concealing the risk, or not taking reasonable care that the product suits the buyer. The list is not exhaustive.
        </p>
        <p>
          Chapter III covers investigation. Under Regulation 8(1) a person under investigation must produce books, accounts and documents and appear in person. SEBI may suspend trading in the security, restrain persons from the market, suspend office-bearers of an exchange or SRO, impound proceeds or securities, and stop the disposal
          of assets. Against an intermediary it may <b>warn or censure, suspend registration, or cancel registration</b>.
        </p>
        <Trap
          title="Fraud needs someone to have gained"
          wrong="No one made money and the investors did not lose, so the false statement was not fraud."
          right="Fraud is judged by the act or concealment meant to induce a deal. Whether anyone gained or avoided a loss does not decide it."
          why="The regulation looks at the inducement, not the outcome. That is why misleading statements, reckless claims and active concealment are caught."
        />

        <SubHeading>Insolvency and Bankruptcy Code, 2016</SubHeading>
        <p>
          One law for the insolvency of companies, partnership firms and individuals. A financial or operational creditor can start proceedings if the undisputed amount in default is more than <b>₹ 1,00,000</b>; the company can start them too. A financial creditor is paid for the time value of money (it earns interest).
          The adjudicating authority appoints an <b>interim resolution professional</b> who runs the company, and the board is treated as dissolved. The committee of creditors is formed from the amounts owed; <b>operational creditors can start proceedings but cannot join the committee</b>. The committee confirms the IRP or picks
          another professional. Every proceeding is meant to finish within <b>180 days</b> (extensions have often been given). Resolution can be a restructuring, a takeover or liquidation, with liquidation preferred only when nothing else works.
        </p>
        <LawCards />
      </Section>

      <Section id="ra-regs" title="Becoming a research analyst" eyebrow="14.2.5: Regulations 3 to 12">
        <p>
          Research analysts study companies and industries and recommend whether to buy, hold or sell. Because their advice is easily distorted by conflicts of interest, regulators worldwide have moved to rules. The IOSCO report of September 2003 asked for mechanisms so analysts&apos; trades and interests do not
          bias research, reporting lines and pay structured to remove conflicts, written procedures, limits on outside pressure, and complete, timely, clear and prominent disclosures. The SEBI (Research Analysts) Regulations, 2014, as amended (the workbook points to the November 2025 amendment), are India&apos;s answer.
          Compliance reporting now goes to a recognised body (RAASB, the Research Analyst Administration and Supervisory Body).
        </p>
        <CompareTable
          head={["Regulation", "What it says"]}
          rows={[
            ["3 Registration", "No one acts as a research analyst, research entity, or holds themselves out as one, without SEBI's certificate. Existing players could carry on for six months, or until their application was decided. Investment advisers, credit rating agencies, AMCs and fund managers (and their staff who appear in public) need not register but must follow Chapter III. Principal officers, associated persons and partners of a registered RA need not register separately but must meet Regulation 7."],
            ["4 Outside India", "A person located abroad who issues research on securities listed or proposed to be listed here must enter into an agreement with a registered research analyst or entity."],
            ["5", "SEBI may ask for more information; the applicant or representative may have to appear in person."],
            ["6 Eligibility", "SEBI looks at the type of applicant (individual, body corporate, partnership or LLP), qualification and certification of all relevant people, the deposit, the fit and proper test (Schedule II, Intermediaries Regulations, 2008), infrastructure, any past refusal or disciplinary action, and enlistment with the recognised body."],
            ["7 Qualification", "A graduate degree (or equivalent, or the CFA Charter) plus the relevant NISM or NISM-accredited certification; or NISM's Post Graduate Program in the Securities Market (Research Analysis). A fresh certification is due before the old one expires, or within three years of the registration certificate."],
            ["8 Deposit", "A deposit as specified by SEBI, marked as lien in favour of the recognised body, usable for dues from arbitration or conciliation under online dispute resolution. It is kept as units of a liquid or overnight mutual fund, or a deposit with a scheduled bank."],
            ["9 Grant", "On satisfaction and payment of fees: Form B for a research analyst, Form C for a part-time research analyst. An individual or partnership registered as an investment adviser may also get an RA certificate."],
            ["10 and 11", "The certificate is valid until suspended or cancelled by SEBI. Earlier registrants were deemed registered, subject to the fee."],
            ["12 Refusal", "SEBI must give a reasonable chance to be heard before rejecting; the decision is communicated within thirty days; the applicant then ceases to act as an RA."],
          ]}
        />
        <EligibilityChecker />
        <Callout kind="note" title="What the workbook does not fix here">
          This chapter gives no fixed deposit amount, fee figure, minimum experience or net-worth number for registration. It says only that SEBI specifies the deposit from time to time and that fees are in the Second Schedule. Do not memorise figures for these from this chapter.
        </Callout>
      </Section>

      <Section id="conduct" title="Code of conduct" eyebrow="14.3">
        <p>The Third Schedule sets eight principles for every research analyst or research entity:</p>
        <StepsList
          items={[
            { title: "Honesty and good faith" },
            { title: "Diligence", body: "Act with due skill, care and diligence; prepare reports after thorough analysis." },
            { title: "Conflict of interest", body: "Address conflicts that could affect impartiality and make appropriate disclosures." },
            { title: "Insider trading or front running", body: "No insider trading, no front running, including front running of the RA's own research report." },
            { title: "Confidentiality", body: "Keep the report confidential until it is made public." },
            { title: "Professional standard", body: "Observe high standards while preparing research." },
            { title: "Compliance", body: "Comply with all regulatory requirements for the business." },
            { title: "Responsibility of senior management", body: "Senior management bears primary responsibility for standards of conduct and proper procedures." },
          ]}
        />
      </Section>

      <Section id="conflicts" title="Conflicts of interest and disclosure" eyebrow="14.4: Chapter III, Regulations 15 to 26C and 32">
        <SubHeading>Policies, trading limits and pay (Regulations 15 to 17)</SubHeading>
        <p>
          <b>Regulation 15:</b> written internal policies and controls on analysts&apos; dealing, to address conflicts with the subject company, promote objective research and prevent a report being used to manipulate the market. Research must be kept independent of other business. Regulation 15A lets an RA charge fees from
          clients, including an accredited investor, as SEBI specifies.
        </p>
        <p>
          <b>Regulation 16:</b> personal trading by employed analysts is monitored, recorded and, where needed, approved. Independent and part-time analysts, employed analysts and their associates must not deal in securities the analyst recommends or follows within <b>thirty days before and five days after</b> publication of a report;
          must not trade against the analyst&apos;s own recommendation; and must not buy or receive pre-IPO shares of an issuer in the same business as the companies the analyst follows. These rules apply to a research entity too, unless it has segregated research and keeps an arm&apos;s-length relationship.
          They may be relaxed for significant news about the subject company or an unanticipated significant change in the analyst&apos;s personal finances, with prior written approval under the internal policy.
        </p>
        <p>
          <b>Regulation 17:</b> no pay based on a specific merchant banking, investment banking or brokerage transaction; pay reviewed, documented and approved <b>annually</b> by a board or committee with no representation from those divisions, which also ignores the analyst&apos;s contribution to them; and no analyst is supervised or controlled by employees of those divisions.
        </p>
        <QuickCheck
          kind="predict"
          question="A research firm publishes a report on day 60. An analyst's spouse buys the stock on day 33 and sells it on day 70. Which trades fall inside the Regulation 16(2) restricted stretch?"
          options={["Only the sale on day 70", "Only the purchase on day 33", "Both trades", "Neither trade"]}
          answer={1}
          explanation="The stretch runs from thirty days before (day 30) to five days after (day 65). Day 33 is inside it. Day 70 is outside it. Slide the day in the figure below to see it."
        />
        <WindowLab />

        <SubHeading>Quiet periods around public offerings (Regulation 18)</SubHeading>
        <CompareTable
          head={["Situation", "Restriction"]}
          rows={[
            ["Manager or co-manager of an IPO", "No research report or public appearance on the company for 40 days immediately after the pricing day"],
            ["Manager or co-manager of a further public offering", "10 days immediately after the pricing day"],
            ["Underwriter of an IPO", "Nothing before 25 days from the date of the offering (the first date the security was offered to the public)"],
            ["Manager or co-manager, around a lock-up", "Nothing in the 15 days before entering the lock-up agreement or in the 15 days after it expires, is waived or ends"],
          ]}
          caption="The 40-day, 10-day and lock-up periods can be lifted by prior written approval of legal or compliance personnel under the internal policy. The underwriter rule has no such proviso."
        />
        <p>
          The rest of Regulation 18: analysts do not join sales pitches or deal road shows, and do not talk to current or prospective clients in the presence of banking or brokerage personnel or company management about a banking deal. Banking staff cannot direct analysts to sell or market a deal. Investor education,
          pre-deal research and briefing sales staff on the analyst&apos;s view are still allowed. Reports need an adequate documentary basis; no promise of a favourable review in exchange for business or benefits; no report that differs from the analyst&apos;s actual views; and research analysts must be kept separate from
          sales trading, dealing and corporate finance staff (though they may receive feedback on the report&apos;s impact from brokerage sales or trading staff).
        </p>

        <SubHeading>Disclosures and report content (Regulations 19 to 22)</SubHeading>
        <p>
          <b>Regulation 19</b> asks for all material information about the RA: business, disciplinary history, terms of service and associates. In a report (and in public appearances) the RA discloses whether it, an associate or a relative has a financial interest in the subject company, whether any of them own <b>one per cent or more</b> at the
          end of the month before publication, and any other material conflict. In a report it also discloses, for the <b>past twelve months</b>, whether it received compensation from the subject company, managed or co-managed a public offering for it, got compensation for investment banking, merchant banking or brokerage, or for other services,
          and whether it got any compensation or benefit from the company or a third party in connection with the report. Public appearances cover compensation and client status for the twelve months. The RA also discloses whether the analyst served as an officer, director or employee of the subject company, whether it has been a market maker, any other
          disclosure SEBI specifies, and <b>the extent of use of AI tools</b>. Some deal-specific disclosures can be withheld where they would reveal non-public information about a possible future banking transaction. Regulation 19A requires a functional website.
        </p>
        <p>
          <b>Regulation 20:</b> facts rest on reliable information; terms used are defined and used consistently; each rating is defined with its <b>time horizon and benchmark</b>; if a rating or price target has been in place for at least a year, the report carries a graph of the daily closing price for the period assigned or three years, whichever is shorter; and recommendations are backed by data and analysis.
          <b> Regulation 21:</b> in public media an RA, its directors and employees disclose registration status and financial interest; others (such as staff of an investment adviser, rating agency, AMC or fund manager) who give a recommendation or opinion in public media are bound by Regulations 16 and 17 and disclose their name, registration status and financial interest.
          <b> Regulation 22:</b> a report cannot go selectively to internal trading staff or a client group before others; an RA who distributes a third-party report reviews it for untrue or misleading statements and discloses that provider&apos;s material conflicts (or gives a web address for them), unless the RA has no direct or indirect business or contractual relationship with the provider.
        </p>
        <Trap
          title="An analyst who owns shares in a company cannot write about it"
          wrong="Owning the stock is a conflict, so the analyst must avoid it altogether."
          right="Owning is not banned. The rules limit trading around the report and against the view, and require disclosure: financial interest always, and ownership of one per cent or more."
          why="The scheme is to remove what can be removed (trading windows, deal-linked pay) and to label the rest."
        />
        <QuickCheck
          kind="predict"
          question="A report says: 'We received no compensation from the company in the last twelve months.' Has the report made the compensation disclosure?"
          options={["No: disclosure means admitting compensation", "Yes: the disclosure is whether compensation was received, and 'no' answers it", "Only if it also names the company's auditor", "Only if SEBI is told separately"]}
          answer={1}
          explanation="Regulation 19 asks the RA to disclose whether it or its associates received compensation. A clear 'no' answers the question; silence does not. Try the checklist below."
        />
        <DisclosureChecklist />
        <ConflictJudge />

        <SubHeading>Proxy advisers (Regulation 23)</SubHeading>
        <p>
          Chapters II to VI apply to proxy advisers as they do to RAs. Their staff need at least a graduate degree and the certification the Board specifies; the capital adequacy compliance period under Regulation 8(3) is three years. A proxy adviser also discloses how much research went into a recommendation and how well its controls ensure
          accurate issuer data, and how it deals with issuers, and it keeps a record of voting recommendations for SEBI. The procedural guidelines: publish voting policies and review them at least once a year, disclose methods, alert clients within <b>24 hours</b> of receiving information about factual errors or coming material revisions (and send the revisions within <b>72 hours</b>),
          share reports with clients and the company at the same time and add company comments as an addendum, explain any higher standard than the law, and disclose conflicts on each document.
        </p>

        <SubHeading>General duties, records, compliance and complaints (Regulations 24 to 26C, 32)</SubHeading>
        <CompareTable
          head={["Regulation", "Point to remember"]}
          rows={[
            ["24", "Arm's-length relationship with other activities. Follow the code of conduct. Prior SEBI approval for a change in control. Furnish information SEBI asks for. Make sure staff and partners meet Regulation 7 at all times. Disclose terms and conditions and take client consent. Using AI tools, of any scale, leaves the RA solely responsible for client data security, confidentiality and integrity, for other data used, for research based on AI output, and for legal compliance. Model portfolios follow SEBI guidelines. Follow the Investor Charter."],
            ["25 Records", "Kept at least five years, physical or electronic (digitally signed where signature is needed): signed and dated reports, recommendations and their rationale, public appearances, KYC of fee-paying clients, a client register with PAN, date, nature of service, securities and fees, communications such as emails and call recordings (including with prospects), and the terms disclosed with client consent. An annual compliance audit by a member of ICAI, ICSI or the Institute of Cost Accountants of India."],
            ["26", "A non-individual RA appoints a compliance officer or an independent professional (ICAI, ICSI, cost accountant or another body SEBI specifies) holding the relevant NISM certification. If it is the independent professional, the principal officer gives SEBI an undertaking that he or she remains responsible for monitoring compliance."],
            ["26A", "Disputes with clients go to mediation, conciliation or arbitration as SEBI specifies."],
            ["26B", "Redress investor grievances promptly and not later than 21 calendar days from receipt."],
            ["26C", "An individual RA cannot provide distribution services; family members cannot distribute to the same RA client; non-individual RAs keep client-level segregation across the group (a client gets either research or distribution, never both) and offer research through a separately identifiable department."],
            ["32", "Contraventions, failure or false information, missing returns, non-cooperation, or unresolved complaints are dealt with under the Act or the Intermediaries Regulations, 2008."],
          ]}
        />
        <Callout kind="note" title="Real-time price data is not for sharing">
          SEBI has barred Market Infrastructure Institutions (MIIs) and registered market intermediaries from sharing real-time price data with third parties. The two exceptions are where sharing is needed for the orderly functioning of the securities market, or to meet a regulatory requirement. For investor education and awareness, price data may be shared only with a <b>30-day lag</b>, with no monetary incentives to participants, and with agreements, due diligence and safeguards against misuse in place.
        </Callout>
      </Section>

      <Section id="surveillance" title="Exchange surveillance and the advertisement code" eyebrow="14.5">
        <p>
          Exchanges give price discovery, but traders can distort prices. SEBI and the exchanges therefore watch stocks against objective criteria and can add restrictions. <b>GSM (graded surveillance measures)</b> targets securities with low market cap or net worth where the valuation does not match fundamentals; investors are told to be extra careful.
          Possible restrictions are trade for trade (delivery only), a surveillance deposit, a narrower price band, a higher margin and freezing the price on the upside. <b>ASM (additional surveillance measures)</b> shortlists by variation in price and volume, including client concentration among the top 25 clients; the first step is a margin of 80%, then tighter bands and 100%.
        </p>
        <SurveillanceLab />
        <SubHeading>Advertisement code for RAs and investment advisers</SubHeading>
        <p>
          An advertisement is any communication, in any form, by or for the RA that may influence an investment decision. A research report counts as an advertisement if anything in it promotes the RA&apos;s products or services. It must carry the registered name, address, SEBI registration number and logo or brand, plus CIN if applicable; accurate, true, complete and concise information;
          and the standard warning, &ldquo;Investment in securities market is subject to market risks. Read all the related documents carefully before investing.&rdquo; in at least font size 10, unchanged. In audio-visual media the warning is spoken as well (for example 20 words running for at least 10 seconds). Other languages carry an accurate translation. Short messages without these details must link to the website that has them.
          Example securities need a note that they are for illustration only and not recommendatory, and communications carry the disclaimer that registration, supervisory body membership and NISM certification do not guarantee performance or assure returns.
        </p>
        <p>
          It must not carry anything illegal, false, misleading, biased or deceptive, misleading testimonials, exaggerated claims, too much jargon, a claim that something is free unless it truly is, promises of assured or risk-free returns or &ldquo;target&rdquo; or percentage accuracy, comparisons that run down others, references to <b>past performance</b>, superlatives such as &ldquo;Best&rdquo; or &ldquo;No. 1&rdquo; (factual awards from independent bodies are fine) or the SEBI logo. Prior approval is taken from the SEBI-recognised supervisory body, a suspended RA issues none,
          there are no games or prize competitions, and a copy is kept for <b>five years</b> (Regulation 25(2)). Certified past performance can be shown only by RAs enrolled with PaRRVA (the Past Risk and Return Verification Agency), within three months of its operationalisation. CARE Ratings Limited is the recognised PaRRVA and NSE acts as the PaRRVA Data Centre (PDC); the recognition holds until SEBI revokes or suspends it. The brand name, logo, registration number, address and compliance and grievance officer details must show prominently on the website, notice boards, KYC forms, agreements and client reports. SEBI has also mandated a structured <b>UPI address mechanism</b> (standardised, validated UPI IDs) through which SEBI-registered, investor-facing intermediaries collect funds from their investors.
        </p>
      </Section>

      <Section id="charter" title="Investor charter, complaints and cyber rules" eyebrow="14.6 and 14.7">
        <p>
          SEBI&apos;s Investor Charter for Research Analysts collects in one place the services, rights, do&apos;s and don&apos;ts, grievance handling and timelines. RAs must show it to existing and new clients: on the website and app, at prominent places in the office, with client onboarding and by email or letter. They must also disclose all complaints, including SCORES complaints, on the website and app in SEBI&apos;s format
          (received, pending, resolved, pending over three months, average resolution time, and the monthly and yearly trends); an RA with no website or app emails the status to investors. A link to lodge a complaint directly, and the SCORES link, should be shown.
        </p>
        <p>
          The charter&apos;s vision is to invest with knowledge and safety. Investor rights include privacy, transparent practices, fair treatment, adequate information, fair and true advertising, timely redressal, the right to exit, clear caution on complex and high-risk products, extra help for vulnerable clients, and protection against one-sided clauses. Investors should deal only with a SEBI registered RA, check its certificate and number, read report disclosures, pay through banking channels (with the option of the RAASB&apos;s CeFCoM fee collection mechanism),
          and never hand funds, or login details for trading and demat accounts, to the RA, or fall for luring ads, rumours or discounts.
        </p>
        <GrievancePath />
        <p>
          <b>Cybersecurity and Cyber Resilience Framework (CSCRF).</b> All RAs must comply. It rests on five goals: anticipate, withstand, contain, recover and evolve. It grades SEBI regulated entities into Market Infrastructure Institutions, Qualified, Mid-size, Small-size and Self-certification REs.
        </p>
        <p>
          Advanced AI tools are now used to hunt for weak points in systems, so SEBI has advised regulated entities to deal with AI-enabled threats before they strike. It has set up a task force, <b>cyber-suraksha.ai</b>, to examine cyber-security threats and share threat intelligence. Every regulated entity must report a cyber incident by email (mkt_incidents@sebi.gov.in) within <b>6 hours</b> and on the SEBI Incident Reporting Portal within <b>24 hours</b>. The portal follows FIRE, the Format for Incident Reporting Exchange developed by the Financial Stability Board (FSB).
        </p>
        <CyberCards />
        <Callout kind="note" title="Annexure 3: case studies in one line each">
          <b>Barings:</b> a trader ran both the trading and back office, hid losses with false reports and bought huge Nikkei futures to prop up his short straddles; the lesson is clear position limits, strict monitoring, separate front and back office, exchanges sharing large positions, and margins for institutions as for anyone. <b>2008 credit event:</b> loosened lending standards, loans sold on to investors,
          and over-reliance on rating agencies. <b>Frauds:</b> Enron (accounting fraud, bankruptcy in 2001), WorldCom (2002), Satyam (cash and bank balances inflated by about ₹ 5,000 crore, confessed in 2009), Madoff (a Ponzi scheme of $65 billion, exposed in December 2008), Milken (insider trading) and Rajaratnam (Galleon insider trading).
        </Callout>
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>This chapter carries about 10 marks, so most questions are straight recall. Numbers and timelines are where marks are lost. The case-let at the end of the mix works like the exam&apos;s case-based questions.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Turn the cards, say the answer out loud first, then check.</p>
        <RecallCards
          cards={[
            { front: "Trading fence for an RA and associates under Regulation 16(2)?", back: "30 days before and 5 days after publication of a report, in stocks the RA recommends or follows. Never trade against your own recommendation." },
            { front: "IPO manager, FPO manager, IPO underwriter: how long is each quiet period?", back: "IPO manager 40 days after pricing. FPO manager 10 days. IPO underwriter 25 days from the offering date. Lock-up: none 15 days before it is signed or 15 days after it ends." },
            { front: "When must a report disclose ownership, and how far back is compensation checked?", back: "Ownership of one per cent or more at the end of the month before publication. Compensation from the subject company: the past twelve months." },
            { front: "Why must analyst pay not depend on a banking deal?", back: "So fees from a deal cannot sway the research. A committee with no banking or brokerage members reviews pay every year, and banking staff do not supervise analysts." },
            { front: "Trap: fraud needs someone to make a gain. True?", back: "No. Under PFUTP, an act, omission or concealment meant to induce a deal is fraud, whether or not anyone gains or avoids a loss." },
            { front: "Trap: a report that says 'no compensation received' has not disclosed anything. True?", back: "No. The rule asks the RA to disclose whether each conflict exists, so a clear 'none' counts. Saying nothing is what breaks the rule." },
            { front: "Three numbers: record keeping, audit, complaints?", back: "Records at least 5 years. Annual compliance audit by a CA, CS or cost accountant. Grievances redressed within 21 calendar days." },
            { front: "A cyber incident hits. What are the two reporting deadlines?", back: "Email to SEBI within 6 hours; the SEBI Incident Reporting Portal within 24 hours. The portal follows the FSB's FIRE format." },
            { front: "GSM versus ASM in one line each?", back: "GSM: small net worth or market cap and valuation out of line (net worth ≤ ₹ 10 cr, fixed assets ≤ ₹ 25 cr, P/E negative or 2x). ASM: price and volume swings; margin 80%, then 100%." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/research-reports", title: "Research reports", why: "The report you write is the thing these disclosure and content rules govern." },
            { href: "/nism-research-analyst/ra-profession-markets", title: "The RA profession and markets", why: "Why independence and ethics matter to the profession in the first place." },
            { href: "/nism-research-analyst/corporate-actions", title: "Corporate actions", why: "IPOs, further offerings and lock-ups drive the quiet periods in Regulation 18." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Regulators", body: "SEBI (SEBI Act 1992, s.3), RBI (FEMA 1999), IRDAI (IRDA Act 1999), PFRDA (PFRDA Act 2013), IBBI (IBC 2016), MCA (Companies Act, Competition Act 2002) and the Ministry of Finance. SEBI merged with the FMC on 28 September 2015." },
            { title: "Securities laws", body: "SC(R)A 1956: exchanges. SEBI Act s.11(1) duty, s.11(2) measures, s.30 regulations. PIT 2015: connected person (six months), Regulation 3(1) no leaking, Regulation 4 no trading, seven days to disclose holdings. PFUTP 2003: fraud needs no gain. IBC: ₹ 1,00,000 default, 180 days." },
            { title: "Becoming an RA", body: "Graduate (or CFA Charter) plus NISM certification, or NISM PG program. Fresh certification within three years of registration. Deposit in liquid or overnight MF units or scheduled bank deposit, lien to RAASB. Form B (RA), Form C (part-time). Valid until suspended or cancelled. Rejection communicated within 30 days." },
            { title: "Conflict numbers", body: "Trading fence 30 before, 5 after. Quiet periods: IPO manager 40 days, FPO manager 10, IPO underwriter 25, lock-up 15 each side. Ownership at 1% or more. Compensation lookback 12 months. Pay approved annually." },
            { title: "Housekeeping numbers", body: "Records 5 years. Annual audit. Complaints within 21 calendar days. Proxy adviser alerts in 24 hours, revisions within 72 hours. Ad warning font at least 10. GSM: net worth ≤ ₹ 10 cr, fixed assets ≤ ₹ 25 cr. ASM margin 80% then 100%." },
            { title: "New in the September 2026 workbook", body: "Real-time price data: no sharing with third parties; investor education only with a 30-day lag and no monetary incentives. PaRRVA is CARE Ratings Limited, with NSE as the data centre. Investor-facing intermediaries collect funds through a structured UPI address mechanism. Cyber incidents: email within 6 hours, portal within 24 hours, FIRE format (FSB); task force cyber-suraksha.ai." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "What is the trading restriction on a research analyst around a report, and who does it cover?",
            a: "Under Regulation 16(2), independent and part-time analysts, employed analysts and their associates must not deal in securities the analyst recommends or follows within thirty days before and five days after publication. A research entity is covered too, unless it has segregated research from other activities and keeps an arm's-length relationship.",
          },
          {
            level: "Easy",
            q: "Name the two routes to the minimum RA qualification.",
            a: "(a) A graduate degree or equivalent (or the CFA Charter) plus the relevant NISM or NISM-accredited certification, or (b) NISM's Post Graduate Program in the Securities Market (Research Analysis). A fresh certification is needed before expiry or within three years of the registration certificate.",
          },
          {
            level: "Medium",
            q: "A report is published on day 60. The analyst's associate buys the stock on day 33, in line with the recommendation. Is it allowed? And what if the purchase is on day 20?",
            a: "The restricted stretch is 30 days before to 5 days after: day 60 − 30 = day 30 to day 60 + 5 = day 65. Day 33 is inside it, so the purchase is not allowed (unless the Regulation 16(6) exception with prior written approval applies). Day 20 is outside the stretch, and consistent with the recommendation, so Regulation 16 does not stop it. Associates are covered either way.",
          },
          {
            level: "Medium",
            q: "A research entity co-managed a further public offering priced on day 100. On which day may it publish a report without special approval? What if it had been an IPO?",
            a: "For a further public offering, the restriction is ten days immediately after the pricing day, so days 101 to 110. The report is free from day 111, or earlier with prior written approval of legal or compliance personnel. For an IPO the period is forty days, days 101 to 140; free from day 141, or with prior written approval. An underwriter's 25-day rule runs from the offering date and has no approval proviso.",
          },
          {
            level: "Medium",
            q: "In one month an RA resolved five complaints in 6, 10, 20, 12 and 7 days. What goes in the average resolution time, and did it meet the 21-day rule for each?",
            a: "Average resolution time = total days ÷ complaints resolved = (6 + 10 + 20 + 12 + 7) ÷ 5 = 55 ÷ 5 = 11 days. Each complaint was resolved within 21 calendar days (Regulation 26B), the longest being 20, so each met the rule.",
          },
          {
            level: "Hard",
            q: "How is a stock's path from normal trading into GSM different from ASM, and which restrictions can each bring?",
            a: "GSM is valuation-based: a stock with low net worth or market cap whose valuation is out of line, for example net worth up to ₹ 10 crore, net fixed assets up to ₹ 25 crore and a negative or 2x benchmark P/E, with listed exemptions. Restrictions: trade for trade, a surveillance deposit, a narrower price band, higher margin and an upside price freeze. ASM is behaviour-based: price and volume variation and client concentration (top 25 clients). It does not apply to stocks already under GSM, in trade for trade, with derivatives, or PSUs. Margin becomes 80%, later narrower bands and 100%, and listed stocks are reviewed and removed if they stop meeting the criteria.",
          },
        ]}
      />
    </>
  );
}
