import StudyHall from "@/components/StudyHall";

const title = "Study hall: basketball terms - BTC Ballers IQ";
const description = "Every basketball term in one place, with the other names coaches use and a diagram to watch. Search by name or by meaning.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "https://btcballers.training/study" },
  openGraph: {
    title,
    description,
    url: "https://btcballers.training/study",
    siteName: "BTC Ballers IQ",
    images: [{ url: "/og-quiz.png", width: 1200, height: 630, alt: "The BTC Ballers Basketball IQ Game" }],
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og-quiz.png"] },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 md:pt-8">
      <StudyHall />
    </div>
  );
}
