import PlayerHub from "@/components/PlayerHub";

const title = "My Player - BTC Ballers IQ";
const description = "Choose who is training on this device. Each athlete keeps their own progress.";
export const metadata = { title, description, robots: { index: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-6 md:pt-8">
      <PlayerHub />
    </div>
  );
}
