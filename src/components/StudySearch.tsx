"use client";

import { useId, useMemo, useState } from "react";
import { makeSearch, type SearchItem } from "@/lib/studySearch";

// Search box at the top of Study hall. Results are links that jump to the entry on this page.
export default function StudySearch({ items }: { items: SearchItem[] }) {
  const [query, setQuery] = useState("");
  const search = useMemo(() => makeSearch(items), [items]);
  const results = useMemo(() => search(query), [search, query]);
  const id = useId();
  const asked = query.trim().length >= 2;

  return (
    <div className="border border-white/10 bg-btc-dim p-4 sm:p-5">
      <label htmlFor={id} className="label text-btc-orange">
        Search the terms
      </label>
      <form
        role="search"
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          // Enter goes to the top result
          if (results[0]) window.location.hash = `term-${results[0].id}`;
        }}
      >
        <input
          id={id}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try pindown, 77, or trap"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          className="min-w-0 flex-1 border border-white/20 bg-btc-black px-4 py-3 text-base text-btc-white placeholder:text-btc-white/40 focus:border-btc-orange focus:outline-none"
        />
        {query ? (
          <button type="button" onClick={() => setQuery("")} className="shrink-0 border border-white/20 px-4 text-sm font-semibold transition hover:border-btc-orange hover:text-btc-orange">
            Clear
          </button>
        ) : null}
      </form>

      <div aria-live="polite">
        {asked && results.length === 0 ? <p className="mt-3 text-sm text-btc-white/70">No term matches that. Try another name for it, or fewer letters.</p> : null}
        {results.length ? (
          <ul className="mt-3 grid gap-px border border-white/10 bg-white/10">
            {results.map((r) => (
              <li key={r.id}>
                <a href={`#term-${r.id}`} className="block bg-btc-black px-4 py-3 transition hover:bg-btc-orange/10">
                  <span className="mono text-[0.95rem] text-btc-orange">{r.term}</span>
                  <span className="mt-1 block text-sm leading-snug text-btc-white/75">{r.definition}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
