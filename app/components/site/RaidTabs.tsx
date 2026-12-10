"use client";

import { useRef, useState } from "react";

export interface RaidTab {
  slug: string;
  name: string;
  /** "40 players", in the page's language. */
  sizeText: string;
  art: string | null;
}

/**
 * The Raids page's raid picker: one painted tab per raid, and its panel
 * below. Every panel is in the page (readers without JavaScript and search
 * engines see them all); only the picked one shows. Arrow keys move along
 * the tabs, as tabs do.
 */
export default function RaidTabs({ tabs, panels, initial }: { tabs: RaidTab[]; panels: React.ReactNode[]; initial: string }) {
  const [picked, setPicked] = useState(initial);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + tabs.length) % tabs.length;
    setPicked(tabs[next].slug);
    refs.current[next]?.focus();
  };

  return (
    <>
      <div className="rd-tabs" role="tablist">
        {tabs.map((t, i) => {
          const on = t.slug === picked;
          return (
            <button
              key={t.slug}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`rd-tab-${t.slug}`}
              aria-selected={on}
              aria-controls={`rd-panel-${t.slug}`}
              tabIndex={on ? 0 : -1}
              className={`rd-tab ${on ? "on" : ""}`}
              style={t.art ? { backgroundImage: `url(${t.art})` } : undefined}
              onClick={() => setPicked(t.slug)}
              onKeyDown={(e) => onKey(e, i)}
            >
              <span className="rd-tab-name">{t.name}</span>
              <span className="rd-tab-size">{t.sizeText}</span>
            </button>
          );
        })}
      </div>
      {tabs.map((t, i) => (
        <div
          key={t.slug}
          role="tabpanel"
          id={`rd-panel-${t.slug}`}
          aria-labelledby={`rd-tab-${t.slug}`}
          className="rd-panel-wrap"
          hidden={t.slug !== picked}
        >
          {panels[i]}
        </div>
      ))}
    </>
  );
}
