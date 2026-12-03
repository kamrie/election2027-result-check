import { Stripe } from "@/components/Stripe";

export function SiteFooter() {
  return (
    <footer className="pb-2">
      <div className="mx-auto max-w-6xl border-t border-line bg-white px-4 py-3 text-xs leading-relaxed text-muted md:border-x md:px-8 md:text-[13px] lg:px-10">
        <div className="max-w-3xl space-y-1.5">
          <p>
            TallyVote is an independent civic election-result verification platform. It is not affiliated with, endorsed by, owned by, or operated by Nigeria&apos;s Independent National Electoral Commission (INEC).
          </p>
          <p>
            TallyVote does not conduct elections, collect votes, or replace INEC&apos;s official election results.
          </p>
          <p>
            <a href="https://www.inecnigeria.org/" className="font-semibold text-brand-dark underline underline-offset-2">
              INEC official website (external)
            </a>
          </p>
        </div>
        <div className="mt-2 flex flex-col gap-y-0.5 sm:flex-row sm:flex-wrap sm:gap-x-4">
          <p>Developed by <span className="font-semibold">Kamdra Digitals</span></p>
          <p>
            Email: <a href="mailto:kamdradigitals@gmail.com" className="wrap-anywhere text-brand-dark underline underline-offset-2">kamdradigitals@gmail.com</a>
          </p>
        </div>
      </div>
      <Stripe />
    </footer>
  );
}
