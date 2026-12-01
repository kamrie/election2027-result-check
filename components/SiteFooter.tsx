import { Stripe } from "@/components/Stripe";

export function SiteFooter() {
  return (
    <footer className="pb-4">
      <div className="mx-auto max-w-6xl border-t border-line bg-white px-4 py-5 text-sm leading-6 text-muted md:border-x md:px-8 lg:px-10">
        <p className="max-w-3xl">
          TallyVote is an independent civic election-result verification platform. It is not affiliated with, endorsed by, owned by, or operated by Nigeria&apos;s Independent National Electoral Commission (INEC).
        </p>
        <p className="mt-2 max-w-3xl">
          TallyVote does not conduct elections, collect votes, or replace INEC&apos;s official election results.
        </p>
        <a href="https://www.inecnigeria.org/" className="mt-2 inline-block font-bold text-brand-dark underline underline-offset-2">
          INEC official website (external)
        </a>
      </div>
      <Stripe />
    </footer>
  );
}
