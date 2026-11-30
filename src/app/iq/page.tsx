import PlaybookQuiz from "@/components/PlaybookQuiz";
import PlaybookDock from "@/components/PlaybookDock";
import PlaybookHomeLink from "@/components/PlaybookHomeLink";
import { gameStudyLinks } from "@/lib/playbookLinks";

const title = "Basketball IQ Game - BTC Ballers";
const description = "Learn the language of basketball. Play from Rookie to Hall of Fame, then step into the Film Room and make the read.";

export const metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://btcballers.fit/iq",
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
      <section id="quiz" className="scroll-mt-28 max-md:scroll-mt-[3.75rem]">
        <PlaybookQuiz studyLinks={gameStudyLinks} />
      </section>
    </div>
  );
}
