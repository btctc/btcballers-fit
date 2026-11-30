import Link from "next/link";

// Every part of the Playbook has one line at the top that leads back to the Playbook home,
// where Today's Training starts. It works on every screen size, including short phones where
// the bottom bar is hidden.
export default function PlaybookHomeLink() {
  return (
    <Link href="/playbook" className="label mb-3 inline-flex items-center gap-2 text-btc-white/75 transition hover:text-btc-orange">
      <span aria-hidden="true">←</span> The Playbook <span className="text-btc-orange">Today&apos;s training</span>
    </Link>
  );
}
