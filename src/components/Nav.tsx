import Link from "next/link";
import Image from "next/image";
import { site } from "@/lib/siteConfig";

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-btc-black/85 backdrop-blur">
      <div className="site-nav-inner max-w-6xl mx-auto px-3 sm:px-5 py-2 flex items-center justify-between gap-3 md:gap-5">
        <Link href="/" className="flex min-h-[2.75rem] items-center gap-3 logo-sway shrink-0">
          <Image src="/logo.png" alt="BTC Ballers" width={140} height={56} priority className="site-logo h-auto w-20 sm:w-28 md:w-[140px]" />
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3 md:gap-5 lg:gap-7 text-[11px] sm:text-xs md:text-sm lg:text-base">
          <Link href="/programs" className="inline-flex min-h-[2.75rem] items-center whitespace-nowrap hover:text-btc-orange transition">Programs</Link>
          {/* the one way into the training app */}
          <Link href="/playbook" className="inline-flex min-h-[2.75rem] items-center whitespace-nowrap border border-btc-orange px-2.5 font-semibold text-btc-orange transition-colors duration-150 hover:bg-btc-orange hover:text-btc-black sm:px-3.5">
            <span className="sm:hidden">Playbook</span>
            <span className="hidden sm:inline">Basketball IQ Playbook</span>
          </Link>
          <Link href="/about" className="inline-flex min-h-[2.75rem] items-center whitespace-nowrap hover:text-btc-orange transition">
            <span className="sm:hidden">Coach</span>
            <span className="hidden sm:inline">Coach T</span>
          </Link>
          <a href={site.storeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[2.75rem] items-center whitespace-nowrap hover:text-btc-orange transition max-[359px]:hidden">Shop</a>
          <Link href="/contact" className="inline-flex min-h-[2.75rem] items-center whitespace-nowrap hover:text-btc-orange transition">Contact</Link>
        </nav>

        <Link href="/programs" className="site-nav-status hidden xl:flex min-h-[2.75rem] shrink-0 items-center gap-2 whitespace-nowrap hover:text-btc-orange transition" aria-label="Spring 2027 registration">
          <div className="w-2 h-2 bg-emerald-400 rounded-full status-pulse" aria-hidden="true"></div>
          <span className="label">Spring 2027 - Registering</span>
        </Link>
      </div>
    </header>
  );
}
