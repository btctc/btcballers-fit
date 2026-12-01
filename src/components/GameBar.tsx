import type { ReactNode } from "react";

// The one bar every game wears while it is being played: the way out on the left, what you are
// playing in the middle, and the score or progress on the right. Same place, same size, same
// words in the IQ Game, the Film Room, 5 on 5 and the Lab.
// (UI audit finding 10: "each part looks a little different at the top".)
//
// The row is short so the court keeps its room, but the way out is still a full 44px tap
// target: its hit area reaches past what you can see.
export default function GameBar({ exit, onExit, title, right, className = "" }: { exit: string; onExit: () => void; title: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={`game-bar flex min-h-[1.75rem] items-center justify-between gap-3 ${className}`} data-testid="game-bar">
      <button type="button" onClick={onExit} className="label relative shrink-0 whitespace-nowrap text-btc-white/85 transition-colors duration-150 before:absolute before:-inset-x-3 before:-inset-y-4 before:content-[''] hover:text-btc-orange" data-testid="game-exit">
        &larr; {exit}
      </button>
      <div className="label min-w-0 truncate text-center text-btc-orange">{title}</div>
      <div className="mono flex shrink-0 items-center gap-3 whitespace-nowrap text-sm text-btc-white/80">{right}</div>
    </div>
  );
}
