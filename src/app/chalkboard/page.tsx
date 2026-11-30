import PlayBoard from "@/components/PlayBoard";
import { actionStudyLinks } from "@/lib/playbookLinks";

const title = "The Chalkboard: 5 on 5 plays - BTC Ballers IQ";
const description = "Watch a play run one step at a time with the defense on the floor. Then it freezes and you pick who is open.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "https://btcballers.training/chalkboard" },
  openGraph: {
    title,
    description,
    url: "https://btcballers.training/chalkboard",
    siteName: "BTC Ballers IQ",
    images: [{ url: "/og-quiz.png", width: 1200, height: 630, alt: "The BTC Ballers Basketball IQ Game" }],
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og-quiz.png"] },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 md:pt-8">
      <section id="plays" className="scroll-mt-28">
        <PlayBoard studyLinks={actionStudyLinks} />
      </section>
    </div>
  );
}
