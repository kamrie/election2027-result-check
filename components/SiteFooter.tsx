import Link from "next/link";
import { InecDisclaimer } from "@/components/InecDisclaimer";
import { Logo } from "@/components/Logo";
import { Stripe } from "@/components/Stripe";
import { brandTagline } from "@/lib/brand";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/find-unit", label: "Find your polling unit" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/about", label: "About TallyVote" },
];

const link = "inline-block py-1 text-brand-dark hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark";

export function SiteFooter() {
  return (
    <footer className="pb-2">
      <div className="mx-auto max-w-6xl border-t border-line bg-page px-4 text-[13px] leading-relaxed text-muted md:border-x md:px-8 lg:px-10">
        <div className="grid gap-y-4 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,1fr)] lg:py-7">
          <div>
            <Logo />
            <p className="mt-2 font-semibold text-brand-dark">{brandTagline}</p>
            <p className="mt-2 max-w-xs">Independent civic verification of publicly recorded Nigerian polling-unit election results.</p>
          </div>
          <nav aria-labelledby="footer-quick-links" className="border-t border-line pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5 lg:pl-7">
            <h2 id="footer-quick-links" className="mb-1 text-sm font-bold text-ink">Quick links</h2>
            <ul className="space-y-0.5">
              {quickLinks.map(({ href, label }) => (
                <li key={href}><Link href={href} className={link}>{label}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0 border-t border-line pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5 lg:pl-7">
            <h2 className="mb-1 text-sm font-bold text-ink">Founder and contact</h2>
            <p className="font-semibold text-ink">Chibuzor Ezeokoli</p>
            <p>Founder &amp; Developer</p>
            <p>Kamdra Digitals</p>
            <ul className="mt-1 space-y-0.5">
              <li><a href="mailto:kamdradigitals@gmail.com" className={`wrap-anywhere ${link}`}>kamdradigitals@gmail.com</a></li>
              <li><a href="https://www.linkedin.com/in/chibuzor-ezeokoli-a76364223" target="_blank" rel="noopener noreferrer" className={link}>LinkedIn profile</a></li>
            </ul>
          </div>
        </div>
        <div className="space-y-1.5 border-t border-line py-3 text-xs leading-relaxed">
          <InecDisclaimer />
        </div>
      </div>
      <Stripe />
    </footer>
  );
}
