import LabHub from "@/components/LabHub";
import PlaybookDock from "@/components/PlaybookDock";
import PlaybookHomeLink from "@/components/PlaybookHomeLink";

const title = "Pick and Roll Lab - BTC Ballers";
const description = "You have the ball. Read the coverage, tap the court to make your play, and see what happens.";

export const metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://btcballers.fit/lab",
    siteName: "BTC Ballers",
    images: [{ url: "/og-quiz.png", width: 1200, height: 630, alt: "The BTC Ballers Basketball IQ Game" }],
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og-quiz.png"] },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 md:pt-8">
      <PlaybookDock />
      <PlaybookHomeLink />
      <section id="lab" className="scroll-mt-28">
        <LabHub />
      </section>
    </div>
  );
}
