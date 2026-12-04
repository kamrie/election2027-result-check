import type { Metadata } from "next";
import Link from "next/link";
import { InecDisclaimer } from "@/components/InecDisclaimer";
import { StatusTag } from "@/components/StatusTag";
import type { StatusKey } from "@/components/StatusTag";
import { brandTagline } from "@/lib/brand";

export const metadata: Metadata = {
  title: "About TallyVote",
  description: "Learn how TallyVote helps citizens document and compare publicly recorded polling-unit election results in Nigeria.",
};

const heading = "text-2xl font-bold tracking-tight text-brand-dark sm:text-3xl";
const link = "font-semibold text-brand-dark underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-dark";

const features = [
  {
    title: "Find your polling unit",
    icon: "M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    description: "Search the directory by state, local government area (LGA), ward and polling unit.",
    href: "/find-unit",
    label: "Search the directory",
  },
  {
    title: "Document the result",
    icon: "M3 6h4l2-3h6l2 3h4v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    description: "Photograph a publicly displayed result sheet. Enter party scores, accredited voters, and valid and rejected votes.",
  },
  {
    title: "Check the evidence",
    icon: "M4 4h16v16H4z m4 8 3 3 5-6",
    description: "TallyVote checks the arithmetic and flags identical or similar photos for the same unit. Admins can review and remove suspicious submissions.",
  },
  {
    title: "Compare submissions",
    icon: "M4 6h16 M4 12h12 M4 18h16 M18 10l2 2-2 2",
    description: "Eligible submissions from different accounts are grouped by matching totals and party scores.",
  },
  {
    title: "Compare with IReV",
    icon: "M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8",
    description: "TallyVote compares confirmed tallies with figures admins manually enter from INEC’s Result Viewing Portal (IReV).",
  },
  {
    title: "Explore public results",
    icon: "M3 3v18h18 M7 17v-5 M12 17V8 M17 17V5",
    description: "See verification statuses for polling units with results and examine how the available tallies compare.",
    href: "/dashboard",
    label: "View the dashboard",
  },
];

const statuses: { key: StatusKey; description: string }[] = [
  { key: "unverified", description: "There is no eligible matching pair yet and no disagreement among eligible tallies." },
  { key: "confirmed", description: "Exactly one tally is supported by at least two eligible submissions from different accounts." },
  { key: "conflicting", description: "Eligible tallies disagree, and either none has a matching pair or more than one tally has a matching pair." },
  { key: "matches", description: "The confirmed tally agrees with the manually entered IReV totals and party scores." },
  { key: "mismatch", description: "A figure differs or a score is missing from the comparison with IReV." },
];

export default function AboutPage() {
  return (
    <main className="text-sm leading-relaxed text-muted">
      <header className="about-hero border-b border-line bg-page px-4 sm:px-8 lg:px-10">
        <div className="grid items-center gap-5 md:grid-cols-[minmax(0,3fr)_minmax(0,1fr)] md:gap-8 lg:gap-12">
          <div>
            <p className="about-hero-eyebrow">
              About TallyVote
            </p>
            <h1 className="about-hero-headline">
              Making election results easier to examine.
            </h1>
            <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-ink">
              TallyVote is an independent Nigerian civic technology platform that helps citizens document publicly recorded polling-unit results, compare figures and examine discrepancies. Keeping result sheets and tallies accessible supports transparency, accountability and independent verification.
            </p>
          </div>
          <div className="flex items-center gap-3 border-l-2 border-brand bg-brand/5 px-4 py-3 md:block md:px-5 md:py-4">
            <p className="text-2xl leading-none font-extrabold tracking-tight text-brand-dark md:text-3xl">176,846</p>
            <p className="text-sm font-semibold text-ink md:mt-2">Polling units in the Nigerian directory</p>
          </div>
        </div>
      </header>

      <div className="space-y-8 px-4 py-8 sm:px-8 md:space-y-10 md:py-10 lg:px-10">
        <div className="grid gap-4 md:grid-cols-2">
          <section className="border border-line p-4 sm:p-5">
            <h2 className={`flex items-center gap-2 ${heading}`}>
              <AboutIcon path="M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z M8 12l3 3 5-6" size={22} />
              Our mission
            </h2>
            <p className="mt-3">Make publicly recorded polling-unit results easier to document, compare and scrutinize, and encourage responsible civic participation.</p>
            <p className="mt-2 font-bold text-brand-dark">{brandTagline}</p>
          </section>
          <section className="border border-line p-4 sm:p-5">
            <h2 className={`flex items-center gap-2 ${heading}`}>
              <AboutIcon path="M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" size={22} />
              Our vision
            </h2>
            <p className="mt-3">Support credible citizen participation, transparent election documentation and responsible cooperation with election-observation organizations as we improve TallyVote ahead of the 2027 Nigerian general elections.</p>
          </section>
        </div>

        <section aria-labelledby="how-it-works">
          <h2 id="how-it-works" className={heading}>How TallyVote works</h2>
          <ol className="mt-4 grid gap-3 md:mt-5 md:auto-rows-fr min-[768px]:grid-cols-2 min-[1200px]:grid-cols-3">
            {features.map(({ title, icon, description, href, label }) => (
              <li key={title} className="flex min-w-0 flex-col items-start border border-line bg-white p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-[44px] w-[44px] shrink-0 place-items-center bg-brand/10 text-brand-dark">
                    <AboutIcon path={icon} size={24} />
                  </span>
                  <h3 className="font-bold text-ink">{title}</h3>
                </div>
                <p className="mt-3">{description}</p>
                {href && <Link href={href} className={`mt-auto pt-2 ${link}`}>{label}</Link>}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="verification-status" className="grid gap-4 border-y border-line py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.5fr)] lg:gap-8">
          <div>
            <h2 id="verification-status" className={heading}>Verification statuses</h2>
            <p className="mt-3">Matching submissions alone cannot establish that a result is authentic.</p>
          </div>
          <dl className="divide-y divide-line">
            {statuses.map(({ key, description }) => (
              <div key={key} className="grid gap-1.5 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
                <dt><StatusTag status={key} /></dt>
                <dd className="text-sm">{description}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="founder" className="grid gap-4 border border-line border-l-2 border-l-brand p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] md:gap-6">
          <div>
            <p className="text-xs font-bold tracking-wide text-brand-dark uppercase">Meet the founder</p>
            <h2 id="founder" className={`mt-2 ${heading}`}>Chibuzor Ezeokoli</h2>
            <p className="mt-1 font-semibold text-ink">Founder &amp; Developer, TallyVote</p>
          </div>
          <div className="min-w-0 space-y-2">
            <p>Chibuzor Ezeokoli independently conceived and developed TallyVote through Kamdra Digitals.</p>
            <p>Election observers, civil society organizations, researchers and other stakeholders interested in responsible collaboration are welcome to get in touch.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-3 text-sm">
              <a href="mailto:kamdradigitals@gmail.com" className={`inline-flex min-w-0 items-center gap-2 ${link}`}>
                <AboutIcon path="M3 5h18v14H3z M3 6l9 7 9-7" size={16} />
                <span className="min-w-0 wrap-anywhere">kamdradigitals@gmail.com</span>
              </a>
              <a href="https://www.linkedin.com/in/chibuzor-ezeokoli-a76364223" target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${link}`}>
                <AboutIcon path="M13 4h7v7 M20 4l-9 9 M10 4H4v16h16v-6" size={16} />
                LinkedIn
              </a>
            </div>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,2.5fr)_minmax(0,1fr)] lg:gap-8">
          <section className="space-y-3 text-sm">
            <h2 className={heading}>Independence and transparency</h2>
            <InecDisclaimer />
            <p>TallyVote&apos;s verification indicators reflect the available submitted evidence and do not constitute official election certification.</p>
          </section>
          <section className="self-start border-t border-line pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
            <h2 className="text-lg font-bold text-brand-dark">Project status</h2>
            <p className="mt-2 text-sm">TallyVote is operational and is still undergoing security improvements and pre-launch testing.</p>
          </section>
        </div>
      </div>
    </main>
  );
}

function AboutIcon({ path, size }: { path: string; size: 16 | 22 | 24 }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      className="shrink-0"
      style={{ width: size, height: size, maxWidth: size, maxHeight: size }}
    >
      <path d={path} />
    </svg>
  );
}
