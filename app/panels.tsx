"use client";

import { docsPath } from "./paths";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Entry = { title: string; slug: string; keywords: string };

export default function Panels({ menu, searches }: {
  menu: ReactNode;
  searches: Record<string, ReactNode>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [isMenu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    function open(panel: string) {
      setMenu(panel === "menu");
      const term = panel.replace("search-", "");
      setQuery(term === "suggestions" ? "" : term[0].toUpperCase() + term.slice(1));
      dialog.current?.showModal();
      if (panel !== "menu") {
        import("./catalog.json").then(data => setEntries(data.default));
        requestAnimationFrame(() => input.current?.focus());
      }
    }
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open("search-suggestions");
      }
    }
    function onClick(event: MouseEvent) {
      const target = event.target as Element;
      const panel = target.closest<HTMLElement>("[data-panel]")?.dataset.panel;
      if (panel) open(panel);
      if (target === dialog.current || target.closest("dialog a")) dialog.current?.close();
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const term = query.trim().toLowerCase();
  const preset = Object.hasOwn(searches, term || "suggestions") ? searches[term || "suggestions"] : null;
  const matches = preset ? [] : entries
    .filter(page => page.title.toLowerCase().includes(term) || page.keywords.includes(term))
    .sort((a,b) => Number(b.title.toLowerCase().includes(term)) - Number(a.title.toLowerCase().includes(term)));

  return (
    <dialog ref={dialog} aria-label={isMenu ? "Navigation" : "Search docs"} className={isMenu ? "menu" : ""}>
      <div>
        <button className="close" aria-label="Close" onClick={() => dialog.current?.close()}>
          <img src={docsPath("/images/x-mark-18-18-616572.svg")} alt="" />
        </button>
        {isMenu ? menu : <>
          <div className="search-input">
            {query ? <button aria-label="Clear search" data-panel="search-suggestions">
              <img src={docsPath("/images/arrow-left-18-18-2555cd.svg")} alt="" />
            </button> : <img src={docsPath("/images/magnifying-glass-18-18-616572.svg")} alt="" />}
            <input ref={input} placeholder="Search docs" aria-label="Search docs"
              value={query} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") dialog.current?.querySelector<HTMLAnchorElement>("a")?.click();
              }} />
          </div>
          {preset ?? <div className="results">
            {matches.map(page => <a href={docsPath("/" + page.slug)} key={page.slug}>{page.title}</a>)}
            {!matches.length && <p>No results for “{query}”</p>}
          </div>}
        </>}
      </div>
    </dialog>
  );
}
