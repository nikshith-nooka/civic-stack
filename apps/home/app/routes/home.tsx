import type { Route } from "./+types/home";

const REPO = "https://github.com/nikshith-nooka/civic-stack";
const ISSUES = `${REPO}/issues`;
const SOURCES_DOC = `${REPO}/blob/main/docs/sources.md`;

const DESCRIPTION =
  "Free tools that make Indian government information usable: RTI Saathi writes Right to Information applications that quote the Act, MedPrice finds the Jan Aushadhi generic for your strip.";

export function meta(): Route.MetaDescriptors {
  const title = "Civic Stack: free tools for Indian government information";
  return [
    { title },
    { name: "description", content: DESCRIPTION },
    { property: "og:title", content: title },
    { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" },
  ];
}

/** A product screenshot in public/img: 390 and 780 px wide, AVIF and WebP. */
function Shot({ name, alt, caption }: Record<string, string>) {
  const set = (ext: string) =>
    `/img/${name}-390.${ext} 390w, /img/${name}-780.${ext} 780w`;
  const sizes = "(min-width: 64rem) 14rem, 44vw";
  return (
    <figure className="shot">
      <picture>
        <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
        <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
        <img
          src={`/img/${name}-390.webp`}
          width={390}
          height={700}
          loading="lazy"
          decoding="async"
          alt={alt}
        />
      </picture>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <rect width="32" height="32" rx="6" fill="#17212b" />
      <rect x="7" y="8" width="18" height="3" rx="1.5" fill="#f7f8f6" />
      <rect x="5" y="14" width="22" height="5" rx="1" fill="#ffe14d" />
      <rect x="7" y="21" width="12" height="3" rx="1.5" fill="#f7f8f6" />
    </svg>
  );
}

const SOURCES = [
  {
    name: "Right to Information Act, 2005, as amended",
    href: "https://rti.dopt.gov.in/Writereaddata/RTI%20Act,%202005%20(Amended)-English%20Version.PDF",
    publisher: "Department of Personnel and Training, rti.dopt.gov.in (PDF)",
    usedBy: "RTI Saathi",
    what: "The text of the Act as on 18 November 2025: 31 sections and 2 schedules, quoted in every application.",
    read: "24 December 2026",
  },
  {
    name: "Right to Information Rules, 2012",
    href: "https://cic.gov.in/sites/default/files/RTI/RTIRules2012.pdf",
    publisher:
      "Gazette of India, 31 July 2012; copy on cic.gov.in, Central Information Commission (PDF)",
    usedBy: "RTI Saathi",
    what: "The ₹10 application fee, ₹2 a page for copies, and no fee for people below the poverty line.",
    read: "24 December 2026",
  },
  {
    name: "List of public authorities on RTI Online",
    href: "https://rtionline.gov.in/request/allpa.php",
    publisher: "RTI Online, Department of Personnel and Training",
    usedBy: "RTI Saathi",
    what: "2,922 distinct central public authorities. The page states a total of 2,931; 9 of those are not on it.",
    read: "24 December 2026",
  },
  {
    name: "List of generic medicines under PMBJP till 31.12.2025",
    href: "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/feb/doc202626781701.pdf",
    publisher: "Press Information Bureau, annexure (97-page PDF)",
    usedBy: "MedPrice",
    what: "2,111 rows of drug code, generic name and pack size (the title says 2,110). The list has no prices.",
    read: "23 December 2026",
  },
  {
    name: "Product and MRP list",
    href: "https://www.pmbi.co.in/copyright.aspx",
    publisher: "Pharmaceuticals & Medical Devices Bureau of India, pmbi.co.in",
    usedBy: "MedPrice, not yet",
    what: "Jan Aushadhi prices. Its site allows reuse only after permission by email, so no price is shown until PMBI grants it.",
    read: "Terms read 24 December 2026",
  },
];

const FAQ: [string, React.ReactNode][] = [
  [
    "Is this a government website?",
    "No. Civic Stack is an independent project. It is not run by, or connected to, any government body. It uses documents that the government publishes, and links to each one.",
  ],
  [
    "Is this legal or medical advice?",
    "No. RTI Saathi helps you write an application in the words of the Act; it is not a lawyer. MedPrice shows what is in the official list; ask a doctor or pharmacist before you change a medicine.",
  ],
  [
    "Does RTI Saathi file the application for me?",
    <>
      No. You file it yourself: by post or by hand to the Public Information
      Officer, or online at{" "}
      <a href="https://rtionline.gov.in/">rtionline.gov.in</a>. RTI Saathi then
      counts the days for you.
    </>,
  ],
  [
    "What does it cost?",
    "The tools are free. Under the RTI Rules, 2012, an application to a central public authority costs ₹10, paid to that authority. People below the poverty line pay no fee if they send a copy of their certificate.",
  ],
  [
    "Why doesn’t MedPrice show prices?",
    "The Jan Aushadhi price list is published by PMBI, whose website allows reuse only after permission is asked by email. That permission is pending. Until it is granted, MedPrice shows medicines but no prices.",
  ],
  [
    "Why only central government offices?",
    "RTI Saathi’s list of offices comes from RTI Online, which covers central public authorities. State offices answer to their own information commissions and rules, and are not covered yet.",
  ],
  [
    "Are the tools live?",
    <>
      Yes, all three went live on 25 December 2026:{" "}
      <a href="https://rti.nikshith.cv/">RTI Saathi</a>,{" "}
      <a href="https://medprice.nikshith.cv/">MedPrice</a> and{" "}
      <a href="https://mp-tracker-parliament.nikshithnooka.workers.dev/">
        MP Tracker
      </a>
      . You can follow the work on <a href={REPO}>GitHub</a>.
    </>,
  ],
];

export default function Home() {
  return (
    <>
      <a className="ui-skip-link" href="#main">
        Skip to content
      </a>
      <header className="masthead wrap">
        <a className="wordmark" href="/">
          <Mark />
          Civic Stack
        </a>
        <nav aria-label="On this page">
          <ul>
            <li>
              <a href="#tools">Tools</a>
            </li>
            <li>
              <a href="#sources">Sources</a>
            </li>
            <li>
              <a href="#privacy">Privacy</a>
            </li>
            <li>
              <a href="#faq">Questions</a>
            </li>
          </ul>
        </nav>
      </header>

      <main id="main">
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero__text">
            <h1 id="hero-title">
              Free tools that make Indian government information usable.
            </h1>
            <p className="lede">
              Civic Stack reads the official documents (the RTI Act, the RTI
              Online list of public authorities, the Jan Aushadhi medicine list)
              and turns them into tools for your phone. Every fact links back to
              where it came from.
            </p>
            <p className="actions">
              <a className="ui-button ui-button--primary" href="#tools">
                See the tools
              </a>
              <a className="ui-button ui-button--secondary" href={REPO}>
                Read the code on GitHub
              </a>
            </p>
            <p className="notice">
              Not an official government website. Not legal or medical advice.
            </p>
          </div>
          <figure className="excerpt">
            <blockquote cite="https://rti.dopt.gov.in/Writereaddata/RTI%20Act,%202005%20(Amended)-English%20Version.PDF">
              <p>
                …on receipt of a request under section 6 shall, as expeditiously
                as possible, and in any case{" "}
                <mark>within thirty days of the receipt of the request</mark>,
                either provide the information on payment of such fee as may be
                prescribed or reject the request…
              </p>
            </blockquote>
            <figcaption>
              Right to Information Act, 2005, section 7(1), as on 18 November
              2025. RTI Saathi counts these thirty days for you.
            </figcaption>
          </figure>
        </section>

        <section id="tools" className="band" aria-labelledby="tools-title">
          <div className="wrap">
            <h2 id="tools-title">The tools</h2>
            <p className="section-lede">
              All three tools are live and free to use. Each one opens in your
              browser; there is nothing to install.
            </p>

            <article className="product product--rti" aria-labelledby="rti">
              <div className="product__text">
                <h3 id="rti">RTI Saathi</h3>
                <p>
                  <span className="status">
                    Live at{" "}
                    <a href="https://rti.nikshith.cv/">rti.nikshith.cv</a>
                  </span>
                </p>
                <p>
                  Write a Right to Information application to a central
                  government office without knowing the law first.
                </p>
                <ol className="steps">
                  <li>
                    Describe your problem in your own words, typed or spoken.
                  </li>
                  <li>
                    Get the right central public authority to write to, from the
                    2,922 listed on RTI Online.
                  </li>
                  <li>
                    Get an application in which every legal point quotes the RTI
                    Act, 2005, as amended (as on 18 November 2025).
                  </li>
                  <li>
                    Make the PDF on your phone, then send it by post, by hand,
                    or on rtionline.gov.in.
                  </li>
                  <li>
                    Track the 30-day reply deadline and the first-appeal
                    deadline, with reminders if you want them.
                  </li>
                </ol>
                <p>
                  In English, Hindi and Telugu. Your drafts stay on your device.
                </p>
                <p>
                  <a href={`${REPO}/tree/main/apps/rti`}>
                    RTI Saathi’s source code
                  </a>
                </p>
              </div>
              <div className="shots">
                <Shot
                  name="rti-office"
                  alt="RTI Saathi: the problem “My EPF withdrawal has been pending since March” and the suggested office, Employees Provident Fund Organisation, under the Ministry of Labour & Employment, with a Write my application button."
                  caption="An office suggested for an EPF problem"
                />
                <Shot
                  name="rti-stamped"
                  alt="RTI Saathi: a finished application asking for file notings under section 6(1) of the RTI Act, with the ten-rupee fee line and a violet “Ready to file” stamp, above a Download PDF button."
                  caption="A finished application, ready to file"
                />
                <Shot
                  name="rti-deadline"
                  alt="RTI Saathi: an application filed on 1 December 2026, with a desk calendar showing the reply is due by Thursday 31 December 2026, 7 days left, and the first appeal due by 30 January 2027."
                  caption="The reply deadline of a filed application"
                />
              </div>
            </article>

            <article
              className="product product--medprice"
              aria-labelledby="medprice"
            >
              <div className="product__text">
                <h3 id="medprice">MedPrice</h3>
                <p>
                  <span className="status">
                    Live at{" "}
                    <a href="https://medprice.nikshith.cv/">
                      medprice.nikshith.cv
                    </a>
                  </span>
                </p>
                <p>
                  Find the Jan Aushadhi generic medicine with the same salts and
                  strength as the strip you were given.
                </p>
                <ol className="steps">
                  <li>
                    Type the composition printed on your strip, for example
                    “Paracetamol 650 mg”.
                  </li>
                  <li>
                    See the matching generics from the official list of 2,111
                    rows (PIB annexure, list till 31.12.2025), with the other
                    strengths of the same salt.
                  </li>
                  <li>Open one to see its drug code, form and pack size.</li>
                </ol>
                <p>
                  <span className="honest">
                    Prices are not shown yet. The price list belongs to PMBI,
                    and its permission to reuse it is pending.
                  </span>
                </p>
                <p>
                  <a href="https://github.com/nikshith-nooka/medprice">
                    MedPrice’s source code
                  </a>
                </p>
              </div>
              <div className="shots">
                <Shot
                  name="medprice-results"
                  alt="MedPrice: the search “Paracetamol 650 mg” finds 15 medicines in the list; the 650 mg tablet, pack of 15, is marked “Matches your strip”, next to 500 mg and 1000 mg tablets and a 1 g/100 ml injection."
                  caption="Search by what’s printed on the strip"
                />
                <Shot
                  name="medprice-medicine"
                  alt="MedPrice: Paracetamol Tablets IP 650 mg, drug code 511, tablet, pack of 15, with the note “Prices aren’t shown: the price list needs permission from PMBI before we can publish it.”"
                  caption="One medicine, with the note on prices"
                />
              </div>
            </article>

            <article className="product product--paused" aria-labelledby="mp">
              <div className="product__text">
                <h3 id="mp">MP Tracker</h3>
                <p>
                  <span className="status">
                    Live.{" "}
                    <a href="https://mp-tracker-parliament.nikshithnooka.workers.dev/">
                      Open MP Tracker
                    </a>
                  </span>
                </p>
                <p>
                  It shows what Members of the Rajya Sabha asked in session 267
                  (the Budget Session of 2025) and what the government answered.
                  Answers are reproduced word for word from the official
                  Debates, which allow reuse with a credit line. A few have a
                  clearly labelled AI summary beside the official text. The Lok
                  Sabha website, sansad.in, says its contents may not be
                  reproduced without permission, so Lok Sabha questions appear
                  only as links to sansad.in.
                </p>
                <p>
                  <a href="https://github.com/nikshith-nooka/mp-tracker">
                    MP Tracker’s source code
                  </a>
                </p>
              </div>
            </article>
          </div>
        </section>

        <section id="how" className="wrap section" aria-labelledby="how-title">
          <h2 id="how-title">How it works</h2>
          <ol className="method">
            <li>
              <h3>Read the official document</h3>
              <p>
                We download the government’s own file and keep its address, the
                date it was read, and a SHA-256 fingerprint, so anyone can check
                it is the same file.
              </p>
            </li>
            <li>
              <h3>Check it before using it</h3>
              <p>
                Each list is counted against the total the document states, and
                differences are written down: RTI Online states 2,931
                authorities and lists 2,922; the medicine list’s title says
                2,110 and it has 2,111 rows.
              </p>
            </li>
            <li>
              <h3>Quote it, don’t rewrite it</h3>
              <p>
                The tools show the source next to the fact. RTI applications are
                templates plus quoted sections of the Act; no AI model writes
                legal text.
              </p>
            </li>
          </ol>
        </section>

        <section id="sources" className="band" aria-labelledby="sources-title">
          <div className="wrap">
            <h2 id="sources-title">Where the data comes from</h2>
            <p className="section-lede">
              Each source was read on the date shown. The full record, with the
              reuse terms each site states, is in{" "}
              <a href={SOURCES_DOC}>docs/sources.md</a>.
            </p>
            <ul className="sources">
              {SOURCES.map((s) => (
                <li key={s.name}>
                  <h3>
                    <a href={s.href}>{s.name}</a>
                  </h3>
                  <p className="sources__publisher">{s.publisher}</p>
                  <dl>
                    <div>
                      <dt>Used by</dt>
                      <dd>{s.usedBy}</dd>
                    </div>
                    <div>
                      <dt>What we use</dt>
                      <dd>{s.what}</dd>
                    </div>
                    <div>
                      <dt>Read on</dt>
                      <dd>{s.read}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="privacy"
          className="wrap section split"
          aria-labelledby="privacy-title"
        >
          <div>
            <h2 id="privacy-title">Your privacy</h2>
            <p className="section-lede">
              Your personal details don’t need to leave your phone. The code is
              public, so this can be checked.
            </p>
          </div>
          <ul className="points">
            <li>
              RTI Saathi keeps your drafts and applications in your browser’s
              storage on your device, and makes the PDF there too. A backup file
              moves them to another phone.
            </li>
            <li>
              To suggest an office, the problem you describe is sent to the
              server once and not stored. It travels in the request, not the web
              address, so it stays out of history and logs.
            </li>
            <li>
              Voice input sends your recording to Cloudflare Workers AI to be
              written down as text. Nothing is stored.
            </li>
            <li>
              Reminders are optional. If you turn them on, the server keeps only
              a push subscription (the address your browser gives for
              notifications), the due date and the kind of reminder. No name and
              no application text.
            </li>
            <li>
              MedPrice has no accounts and saves nothing. Your search is part of
              the web address, so it can appear in the hosting provider’s
              request logs.
            </li>
            <li>
              No tool shows ads or uses analytics trackers. This page sets no
              cookies and runs no JavaScript.
            </li>
          </ul>
        </section>

        <section
          id="accessibility"
          className="wrap section split"
          aria-labelledby="a11y-title"
        >
          <div>
            <h2 id="a11y-title">Accessibility</h2>
            <p className="section-lede">
              The target is WCAG 2.2 level AA for every page.
            </p>
          </div>
          <div>
            <h3>What is tested</h3>
            <ul className="points">
              <li>
                Automated axe-core checks run on every change, on each tool’s
                pages at phone (390 px) and desktop (1280 px) widths, in light
                and dark mode.
              </li>
              <li>
                The shared buttons, fields and dialogs are checked with the
                keyboard alone, with a visible focus outline.
              </li>
              <li>Motion is reduced when your device asks for less motion.</li>
              <li>
                RTI Saathi works in English, Hindi and Telugu, and accepts
                speech instead of typing.
              </li>
            </ul>
            <h3>Not tested yet</h3>
            <p>
              The tools have not yet been tested with screen readers by hand, or
              with disabled users. If something is hard to use,{" "}
              <a href={ISSUES}>tell us on GitHub</a>.
            </p>
          </div>
        </section>

        <section id="faq" className="band" aria-labelledby="faq-title">
          <div className="wrap">
            <h2 id="faq-title">Questions</h2>
            <div className="faq">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer wrap">
        <p className="footer__notice">
          Not an official government website. Not legal or medical advice.
        </p>
        <div className="footer__cols">
          <div>
            <h2>Contact</h2>
            <p>
              Questions, mistakes or ideas:{" "}
              <a href={ISSUES}>open an issue on GitHub</a>.
            </p>
            <p className="footer__links">
              <a href="#privacy">Privacy</a>
              <a href="#accessibility">Accessibility</a>
              <a href={REPO}>Source code</a>
            </p>
          </div>
          <div>
            <h2>Terms</h2>
            <p>
              The tools are free and provided as they are, without warranty.
              Laws, lists and deadlines change: check anything important against
              the official source linked next to it.
            </p>
          </div>
          <div>
            <h2>Attribution</h2>
            <p>
              Source: RTI Online, Department of Personnel and Training,
              Government of India (rtionline.gov.in). Medicine list: Press
              Information Bureau, Government of India.
            </p>
            <p>
              Typeface: Atkinson Hyperlegible Next,{" "}
              <a href="/fonts/OFL-AtkinsonHyperlegibleNext.txt">
                SIL Open Font License
              </a>
              . Screenshots are of Civic Stack’s own tools.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
