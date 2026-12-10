import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LINKS, SITE_URL } from "@/app/lib/site";
import Window from "@/app/components/journal/Window";

const TITLE = "About Dungeon Journal";
const DESCRIPTION = "Dungeon Journal is a free WoW Forever addon and website made by Exehn. How the data is checked and how to get in touch.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}/about` },
};

const ext = { target: "_blank", rel: "noreferrer noopener" } as const;

export default function AboutPage() {
  return (
    <div className="journal wf-page">
      <Window>
        <div className="wf-crumb">
          <Link href="/" className="wf-btn wf-btn-red wf-btn-sm">Dungeons</Link>
        </div>
        <div className="wf-pane wf-pane-single wf-pane-parchment">
          <div className="wp">
            <h1 className="wp-title">About</h1>
            <p className="wp-text">
              I&apos;m Exehn. I make Dungeon Journal, a free addon for World of Warcraft: Forever that shows every dungeon&apos;s
              quests, bosses, drops and maps in one window. This site is the same journal in your browser.
            </p>
            <p className="wp-text">
              The idea is simple: before you walk into a dungeon, you should know which quests to bring, without opening five
              tabs.
            </p>

            <h2 className="wp-sub">How the data is checked</h2>
            <ul className="wp-list">
              <li>Quests, quest givers and rewards are checked in game.</li>
              <li>Loot is listed once it has been confirmed, not before.</li>
              <li>Players report missing quests and drops on Discord with a screenshot, and each report is checked.</li>
              <li>The notes on each dungeon page are written by me.</li>
            </ul>

            <h2 className="wp-sub">Contact</h2>
            <p className="wp-text">
              Email <a href={`mailto:${CONTACT_EMAIL}`} className="wp-link">{CONTACT_EMAIL}</a>. Bugs and missing quests are
              fastest on{" "}
              <a href={LINKS.discord} {...ext} className="wp-link">Discord</a>, with a screenshot.
            </p>

            <h2 className="wp-sub">Support</h2>
            <p className="wp-text">
              The addon and the site are free.{" "}
              <a href={LINKS.patreon} {...ext} className="wp-link">Patreon</a> and{" "}
              <a href={LINKS.donate} {...ext} className="wp-link">Buy Me a Coffee</a> help keep them current.
            </p>

            <p className="wp-note">
              Dungeon Journal is a fan project and is not affiliated with or endorsed by Blizzard Entertainment.
            </p>
          </div>
        </div>
      </Window>
    </div>
  );
}
