import ThreeOnThreeOpponent from "@/components/ThreeOnThreeOpponent";

export const metadata = {
  title: "Play vs. CPU | 3 on 3",
  description: "Challenge a computer opponent in a six-possession 3 on 3 game. Play ranked or set the level in practice.",
  robots: { index: false },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-3 pb-24 pt-2 sm:px-5 md:pt-7">
      <ThreeOnThreeOpponent />
    </div>
  );
}
