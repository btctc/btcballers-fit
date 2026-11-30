import PlayBoard from "@/components/PlayBoard";
import PlaybookDock from "@/components/PlaybookDock";
import PlaybookHomeLink from "@/components/PlaybookHomeLink";
import { actionStudyLinks } from "@/lib/playbookLinks";

const title = "The Chalkboard: 5 on 5 plays - BTC Ballers";
const description = "Watch a play run one step at a time with the defense on the floor. Then it freezes and you pick who is open.";

export const metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://btcballers.fit/chalkboard",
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
      <section id="plays" className="scroll-mt-28">
        <PlayBoard studyLinks={actionStudyLinks} />
      </section>
    </div>
  );
}
