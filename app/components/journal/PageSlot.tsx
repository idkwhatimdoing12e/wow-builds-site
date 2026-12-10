import { LINKS } from "@/app/lib/site";
import { MONETIZATION_LIVE, SHOW_SUPPORT_SLOTS } from "@/app/lib/release";
import { PatreonIcon } from "@/app/components/site/icons";
import AdSlot from "./AdSlot";

/**
 * The one slot on a home or dungeon page, below the content, with a fixed
 * height so nothing jumps when it fills. An AdSense unit once ads are live and
 * a unit ID is set; until then Exehn's Patreon and Buy Me a Coffee banner.
 * Off on the live site until SUPPORT_SLOTS_LIVE (app/lib/release.ts).
 */
export default function PageSlot({ english }: { english: boolean }) {
  if (MONETIZATION_LIVE && process.env.NEXT_PUBLIC_ADSENSE_SLOT_CONTENT) {
    return (
      <div className="pg-slot">
        <AdSlot className="pg-slot-ad" />
      </div>
    );
  }
  if (!SHOW_SUPPORT_SLOTS) return null;
  return (
    <aside className="pg-slot pg-support" aria-label="Support Dungeon Journal">
      {english && (
        <p className="pg-support-text">
          The addon and the site are free. Patreon and Buy Me a Coffee help keep them current.
        </p>
      )}
      <div className="pg-support-links">
        <a href={LINKS.patreon} target="_blank" rel="noreferrer noopener" className="pg-support-btn pg-patreon">
          <PatreonIcon size={18} />
          Patreon
        </a>
        <a href={LINKS.donate} target="_blank" rel="noreferrer noopener" className="pg-support-btn pg-coffee">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              fill="currentColor"
              d="M4 7h13v3h1.5a2.5 2.5 0 0 1 0 5H17a6 6 0 0 1-6 5H9a5 5 0 0 1-5-5V7Zm13 5v1h1.5a.5.5 0 0 0 0-1H17ZM7 2c.6.6.6 1.4 0 2s-.6 1.4 0 2H5.6c-.6-.6-.6-1.4 0-2s.6-1.4 0-2H7Zm4 0c.6.6.6 1.4 0 2s-.6 1.4 0 2H9.6c-.6-.6-.6-1.4 0-2s.6-1.4 0-2H11Z"
            />
          </svg>
          Buy Me a Coffee
        </a>
      </div>
    </aside>
  );
}
