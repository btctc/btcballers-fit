import { device, onProfileChange } from "@/lib/device";
import { levels, nextRating, startingRating, type Level } from "@/lib/threeOnThreeOpponent";

const rankChanged = "btc-3on3-rank-changed";
const prefix = "btc-3on3-rank-v1:";
const matchKey = /^btc-3on3-rank-v1:[a-f0-9-]{36}$/;

export type RankedMatch = { id: string; at: number; level: Level; you: number; cpu: number };
export const emptyRank = { rating: startingRating, wins: 0, losses: 0, draws: 0, recent: [] as RankedMatch[] };

function valid(raw: string | null, id: string): RankedMatch | null {
  if (!raw) return null;
  try {
    const result = JSON.parse(raw);
    const score = (n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) <= 6;
    return result?.id === id && Number.isSafeInteger(result.at) && result.at >= 0
      && levels.includes(result.level) && score(result.you) && score(result.cpu) ? result : null;
  } catch {
    return null;
  }
}

export function onRankChange(refresh: () => void) {
  const unsubscribe = onProfileChange(refresh);
  window.addEventListener(rankChanged, refresh);
  return () => {
    unsubscribe();
    window.removeEventListener(rankChanged, refresh);
  };
}

export function loadRank(profileId: string) {
  const games = device.names(matchKey, profileId)
    .flatMap((key) => {
      const result = valid(device.get(key, profileId), key.slice(prefix.length));
      return result ? [result] : [];
    })
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));

  const rank = games.reduce((old, game) => {
    const won = game.you > game.cpu;
    const tied = game.you === game.cpu;
    return {
      rating: nextRating(old.rating, game.level, won ? 1 : tied ? .5 : 0),
      wins: old.wins + Number(won),
      losses: old.losses + Number(!won && !tied),
      draws: old.draws + Number(tied),
      recent: old.recent,
    };
  }, emptyRank);
  return { ...rank, recent: games.slice(-5).reverse() };
}

// A match owns one key. Two tabs can finish different matches without overwriting
// one another, and a second attempt to save the same recap cannot award credit again.
export function saveRankedMatch(profileId: string, game: RankedMatch) {
  const key = prefix + game.id;
  if (!matchKey.test(key)) return false;
  if (device.get(key, profileId)) return true;
  const saved = device.set(key, JSON.stringify(game), profileId);
  if (saved && typeof window !== "undefined") window.dispatchEvent(new Event(rankChanged));
  return saved;
}
