// Search for Study hall. Type a term, another name for it, or a few words of what it means.
// It forgives small typos, so "pindwn" still finds Pindown.

import Fuse from "fuse.js";

export type SearchItem = {
  id: string; // the Study hall entry's id on the page
  term: string; // how the entry is titled
  names: string[]; // every name the concept goes by
  definition: string;
};

export function makeSearch(items: SearchItem[]) {
  const fuse = new Fuse(items, {
    keys: [
      { name: "names", weight: 3 },
      { name: "definition", weight: 1 },
    ],
    threshold: 0.3, // how forgiving it is: 0 is exact, 1 matches anything
    ignoreLocation: true,
    minMatchCharLength: 2,
  });
  return (query: string, limit = 8): SearchItem[] => {
    const q = query.trim();
    if (q.length < 2) return [];
    const exact = q.toLowerCase();
    // a name that matches outright always comes first
    const first = items.filter((it) => it.names.some((n) => n.toLowerCase() === exact));
    const rest = fuse.search(q, { limit: limit + first.length }).map((r) => r.item).filter((it) => !first.includes(it));
    return [...first, ...rest].slice(0, limit);
  };
}
