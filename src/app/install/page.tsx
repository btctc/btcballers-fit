import InstallGuide from "@/components/InstallGuide";
import { HELP_EMAIL } from "@/lib/domains";

const title = "Install BTC Ballers IQ";
const description = "Put BTC Ballers IQ on your phone, tablet or computer. Free. No app store. Steps for iPhone, iPad, Android, Mac, Windows and Chromebook.";

// Coach T, 2026-12-02: a shared install link shows the "How well do you know the game?" picture,
// the same one every other page shares. The page itself still opens on the install steps.
export const metadata = {
  title,
  description,
  alternates: { canonical: "https://btcballers.training/install" },
  openGraph: { title, description, url: "https://btcballers.training/install", siteName: "BTC Ballers IQ", images: [{ url: "/og-quiz.png", width: 1200, height: 630, alt: "The BTC Ballers Basketball IQ Game" }], type: "website" },
  twitter: { card: "summary_large_image", title, description, images: ["/og-quiz.png"] },
};

const facts = [
  ["Free", "There is nothing to buy."],
  ["No app store", "It installs straight from this page."],
  ["Opens from your home screen", "One tap and you are at today's training."],
  ["Your progress stays on your device", "There is no account. It does not sync between devices by itself, so use a backup file to move it."],
  ["Needs the internet for now", "Training without a connection is coming later."],
];

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-6 md:pt-8">
      <div className="label text-btc-orange">Install</div>
      <h1 className="display mt-2 text-5xl md:text-7xl">Get BTC Ballers IQ on your device.</h1>
      <p className="mt-4 text-lg leading-relaxed text-btc-white/85">Basketball IQ training from Coach T. Learn the terms, read the play, make the decision.</p>

      <InstallGuide />

      <section className="mt-8">
        <h2 className="label text-btc-orange">Good to know</h2>
        <dl className="mt-2 divide-y divide-white/10 border border-white/15 bg-btc-black">
          {facts.map(([k, v]) => (
            <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[14rem_1fr]">
              <dt className="text-base font-semibold">{k}</dt>
              <dd className="text-base text-btc-white/80">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm leading-relaxed text-btc-white/65">Clearing your browser data or removing the app can erase your progress. Save a backup file from My progress now and then.</p>
      </section>

      <section className="mt-8 border border-white/15 bg-btc-black p-4">
        <h2 className="label text-btc-orange">Something not working?</h2>
        <p className="mt-1 text-base text-btc-white/85">
          Email Coach T at{" "}
          <a href={`mailto:${HELP_EMAIL}?subject=BTC%20Ballers%20IQ%20help`} className="font-semibold text-btc-orange underline underline-offset-4">
            {HELP_EMAIL}
          </a>
          . Say what device you are on and what you tapped.
        </p>
      </section>
    </div>
  );
}
