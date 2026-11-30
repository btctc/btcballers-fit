import ShotTracker from "@/components/ShotTracker";

const title = "Shot tracker - BTC Ballers IQ";
const description = "Count your makes. Five kinds of shot, a daily goal, and 5,000 mid-range and free throw makes to unlock the three-point line.";
export const metadata = { title, description, alternates: { canonical: "https://btcballers.training/shots" } };

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-3 sm:pt-6 md:pt-8">
      <ShotTracker />
    </div>
  );
}
