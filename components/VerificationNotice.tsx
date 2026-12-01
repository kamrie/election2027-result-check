import { StatusTag, type StatusKey } from "@/components/StatusTag";

type VerificationStatus = "unverified" | "confirmed" | "conflicting" | "matches" | "mismatch";

const descriptions: Record<VerificationStatus, string> = {
  unverified: "Only one eligible submission is available, or none has passed the eligibility checks yet.",
  confirmed: "At least two eligible users submitted matching scores and vote totals, subject to duplicate-evidence checks.",
  conflicting: "Eligible submissions disagree and there is no single tally with matching submissions from at least two eligible users.",
  matches: "Independently confirmed scores and totals match the figures manually entered from INEC’s IReV portal.",
  mismatch: "Independently confirmed scores or totals differ from the figures manually entered from INEC’s IReV portal.",
};

const statuses = Object.keys(descriptions) as VerificationStatus[];

export function VerificationNotice({ status }: { status?: StatusKey }) {
  const current = statuses.find((key) => key === status);
  return (
    <div className="mt-3 max-w-[650px] text-sm leading-6 text-muted">
      {current && <p>{descriptions[current]}</p>}
      {status === "no-results" && <p>No submissions have been made for this polling unit.</p>}
      <p className={status ? "mt-2" : undefined}>
        Results are submitted by volunteers. Confirmation means eligible submissions agree. It does not constitute official INEC certification. Authorized TallyVote administrators manually enter figures from INEC’s IReV portal.
      </p>
      <details className="mt-3 border border-line bg-white px-3 py-2">
        <summary className="cursor-pointer font-bold text-brand-dark">
          {current ? "Other verification statuses" : "What verification statuses mean"}
        </summary>
        <dl className="mt-3 space-y-3">
          {statuses.filter((key) => key !== current).map((key) => (
            <div key={key}>
              <dt><StatusTag status={key} /></dt>
              <dd className="mt-1">{descriptions[key]}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
