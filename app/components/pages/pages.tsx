// The translated pages' bodies and metadata, shared by the English routes
// (/, /dungeon/x, /quest/x) and the prefixed ones (/de, /de/dungeon/x, ...).

import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { chainPageKind, getDungeonSummaries, getQuestBySlug, getTierSets, tier05ChainSlug } from "@/app/lib/journal";
import { itemIconSrc, itemPath } from "@/app/lib/items";
import { getItemById } from "@/app/lib/item-index";
import { bandArt, cardArt, cardGradient, themeVars } from "@/app/lib/art";
import { SITE_NAME, SITE_URL } from "@/app/lib/site";
import { LANGS, format, href, type Lang } from "@/app/lib/i18n";
import { bossName, dictFor, dungeonText, getLocalizedChainPage, getLocalizedDungeon, localizeQuest, localizeSummary, questName } from "@/app/lib/i18n-server";
import { I18nProvider } from "@/app/components/i18n/I18n";
import Window from "@/app/components/journal/Window";
import DungeonView from "@/app/components/journal/DungeonView";
import QuestPanel from "@/app/components/journal/QuestPanel";
import AdSlot from "@/app/components/journal/AdSlot";
import { getOverview } from "@/app/lib/overviews";
import Overview from "@/app/components/journal/Overview";
import JournalHome from "@/app/components/journal/JournalHome";
import HomeEmblems, { type EmblemText } from "@/app/components/journal/HomeEmblems";
import TierSetsView, { type TierClassView } from "@/app/components/journal/TierSetsView";
import { BattlegroundView, HonorRanksView, PvpCards } from "@/app/components/journal/PvpViews";
import { getBattleground, getHonor, pvpCards } from "@/app/lib/pvp";
import HomeHero, { DownloadBanner } from "@/app/components/site/HomeHero";
import BluePosts from "@/app/components/site/BluePosts";

/** canonical + hreflang for a path that exists in every language. */
function alternates(lang: Lang, p: string): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of LANGS) languages[l.html] = `${SITE_URL}${href(l.code, p)}`;
  languages["x-default"] = `${SITE_URL}${p}`;
  return { canonical: `${SITE_URL}${href(lang, p)}`, languages };
}

/* ---------- home ---------- */

export function homeMetadata(lang: Lang): Metadata {
  const dict = dictFor(lang);
  const meta: Metadata = { alternates: alternates(lang, "/"), openGraph: { url: `${SITE_URL}${href(lang, "/")}` } };
  if (lang === "en") return meta;
  return {
    ...meta,
    title: { absolute: `${dict.DUNGEON_JOURNAL} - WoW Forever` },
    description: dict.s_hero1_text,
  };
}

export function HomeBody({ lang }: { lang: Lang }) {
  const dict = dictFor(lang);
  const dungeons = getDungeonSummaries().map((d) => ({
    ...localizeSummary(d, lang),
    art: cardArt(d.name),
    gradient: cardGradient(d.name),
  }));
  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="sx-home">
        <HomeHero />
        <div className="sx-wrap">
          <BluePosts />
          <JournalHome
            dungeons={dungeons}
            emblemText={{ dungeonsTitle: dict.DUNGEONS, raidsTitle: dict.RAIDS_TITLE, comingSoon: dict.COMING_SOON }}
          />
        </div>
        <DownloadBanner />
      </div>
    </I18nProvider>
  );
}

/* ---------- dungeon ---------- */

export function dungeonMetadata(slug: string, lang: Lang): Metadata {
  const d = getLocalizedDungeon(slug, lang);
  if (!d) return {};
  const dict = dictFor(lang);
  const title =
    lang === "en" ? `${d.name} quests & loot (${d.level})` : `${d.name} - ${dict.QUESTS}, ${dict.BOSSES} (${d.level})`;
  const description =
    lang !== "en"
      ? `${d.description}`.slice(0, 160)
      : d.previewOnly
        ? `${d.name}, a WoW Forever dungeon in ${d.location}: ${d.description}`
        : `${d.questCount} quests, ${d.bossCount} bosses and every drop in ${d.name} (${d.location}, level ${d.level}) for WoW Forever.`;
  const url = `${SITE_URL}${href(lang, `/dungeon/${d.slug}`)}`;
  return {
    title,
    description,
    alternates: alternates(lang, `/dungeon/${d.slug}`),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url },
  };
}

export function DungeonBody({ slug, lang }: { slug: string; lang: Lang }) {
  const d = getLocalizedDungeon(slug, lang);
  if (!d) notFound();
  const dict = dictFor(lang);
  const all = getDungeonSummaries();
  const idx = all.findIndex((x) => x.slug === slug);
  const english = all[idx].name; // art and themes are keyed by the English name
  const near = (i: number) => (all[i] ? { name: dungeonText(all[i].name, lang).name, slug: all[i].slug } : null);

  // The game's Encounter Journal skin (.ej): --ej-band is the picture behind the header band.
  const band = bandArt(english);
  const overview = getOverview(slug, lang);
  const style = { ...themeVars(english), ...(band ? { "--ej-band": `url("${band}")` } : {}) } as React.CSSProperties;

  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="journal wf-page ej">
        <Window style={style} title={dict.DUNGEON_JOURNAL} homeHref={href(lang, "/")}>
          <DungeonView
            d={d}
            prev={near(idx - 1)}
            next={near(idx + 1)}
            intro={
              // A written briefing under the name: where, who, which quests, what drops.
              // Folded on a phone so the tabs come first.
              overview && <Overview paragraphs={overview} lang={lang} />
            }
          />
        </Window>
        <AdSlot />
      </div>
    </I18nProvider>
  );
}

/* ---------- quest ---------- */

export function questMetadata(slug: string, lang: Lang): Metadata {
  const page = getQuestBySlug(slug);
  if (!page) return {};
  const quest = localizeQuest(page.quest, lang);
  const where = page.dungeons.map((d) => dungeonText(d.name, lang).name).join(" / ");
  const dict = dictFor(lang);
  const title =
    lang === "en" ? `${quest.name} - ${where} quest (level ${quest.level})` : `${quest.name} - ${where} (${format(dict.s_level, quest.level)})`;
  const description =
    lang === "en"
      ? `${quest.objective} Pick up: ${quest.pickup}. Turn in: ${quest.turnin}.`.slice(0, 160)
      : `${quest.objective} ${dict.STARTS_AT}: ${quest.pickup}. ${dict.TURN_IN}: ${quest.turnin}.`.slice(0, 160);
  return {
    title,
    description,
    alternates: alternates(lang, `/quest/${quest.slug}`),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, `/quest/${quest.slug}`)}` },
  };
}

export function QuestBody({ slug, lang }: { slug: string; lang: Lang }) {
  const page = getQuestBySlug(slug);
  if (!page) notFound();
  const dict = dictFor(lang);
  const q = localizeQuest(page.quest, lang);
  const dungeons = page.dungeons.map((d) => ({ ...d, label: dungeonText(d.name, lang).name }));

  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="journal wf-page">
        <Window style={themeVars(dungeons[0].name) as React.CSSProperties} title={dict.DUNGEON_JOURNAL} homeHref={href(lang, "/")}>
          <div className="wf-crumb">
            <Link href={href(lang, "/")} className="wf-btn wf-btn-red wf-btn-sm">{dict.DUNGEONS}</Link>
            <Link href={href(lang, `/dungeon/${dungeons[0].slug}#quest-${q.id}`)} className="wf-btn wf-btn-red wf-btn-sm">{dungeons[0].label}</Link>
            {dungeons.slice(1).map((d) => (
              <Link key={d.slug} href={href(lang, `/dungeon/${d.slug}#quest-${q.id}`)} className="wf-btn wf-btn-dark wf-btn-sm">
                {format(dict.s_also_in, d.label)}
              </Link>
            ))}
          </div>
          <div className="wf-pane wf-pane-single wf-pane-parchment">
            <QuestPanel q={q} full />
          </div>
        </Window>
        <AdSlot />
      </div>
    </I18nProvider>
  );
}

/* ---------- the home tabs' pages: quest chains and Tier Sets ---------- */

function emblemText(dict: Record<string, string>): EmblemText {
  return { dungeonsTitle: dict.DUNGEONS, raidsTitle: dict.RAIDS_TITLE, comingSoon: dict.COMING_SOON };
}

export function chainPageMetadata(slug: string, lang: Lang): Metadata {
  const d = getLocalizedChainPage(slug, lang);
  if (!d) return {};
  const q = d.quests[0];
  const dict = dictFor(lang);
  const title = lang === "en" ? `${d.name}: the full quest chain (WoW Forever)` : `${d.name} - ${dict.QUESTS}`;
  const steps = [...new Set(d.quests.flatMap((x) => [...x.chain.map((c) => c.name), x.name]))];
  const description = (
    lang === "en" ? `Every step of the ${d.name} quest chain on WoW Forever: ${steps.slice(0, 6).join(", ")}.` : `${q?.objective ?? d.name}`
  ).slice(0, 160);
  return {
    title,
    description,
    alternates: alternates(lang, `/${slug}`),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, `/${slug}`)}` },
  };
}

/**
 * The Onyxia Attunement and Cozy Sleeping Bag pages: the dungeon page with its
 * Quests tab only, under the home tabs. Alterac Valley's quests too, under the
 * PvP tab, with "Back to the rewards" to its battleground's page.
 */
export function ChainPageBody({ slug, lang, back, backLabel }: { slug: string; lang: Lang; back?: string; backLabel?: string }) {
  const d = getLocalizedChainPage(slug, lang);
  const kind = chainPageKind(slug);
  if (!d || !kind) notFound();
  const dict = dictFor(lang);
  const tabs = (
    <>
      {back && (
        <Link href={href(lang, back)} className="wf-btn wf-btn-red wf-btn-sm pv-back-rewards">
          {backLabel ?? dict.PVP_BACK_REWARDS ?? "Back to the rewards"}
        </Link>
      )}
      <HomeEmblems text={emblemText(dict)} active={kind} />
    </>
  );
  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="journal wf-page ej">
        <Window title={dict.DUNGEON_JOURNAL} homeHref={href(lang, "/")}>
          <DungeonView d={d} tabs={tabs} />
        </Window>
        <AdSlot />
      </div>
    </I18nProvider>
  );
}

export function tierSetsMetadata(lang: Lang): Metadata {
  const dict = dictFor(lang);
  const title =
    lang === "en" ? "Tier 0 and Tier 0.5 sets for every class (WoW Forever)" : `${dict.TIER_TITLE} - ${dict.TIER_0}, ${dict.TIER_05}`;
  const description =
    lang === "en"
      ? "Every Tier 0 and WoW Forever Tier 0.5 piece for every class: the boss and dungeon each drops in, and the quest that gives each Tier 0.5 piece."
      : dict.TIER_ICON_TIP;
  return {
    title,
    description,
    alternates: alternates(lang, "/tier-sets"),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, "/tier-sets")}` },
  };
}

export function TierSetsBody({ lang }: { lang: Lang }) {
  const sets = getTierSets();
  if (!sets) notFound();
  const dict = dictFor(lang);
  const quests = sets.quests.map((q) => questName(q.id, q.name, lang));
  const chainHref = tier05ChainSlug() ? href(lang, TIER05_CHAIN_PATH) : undefined;
  const classes: TierClassView[] = sets.classes.map((c) => {
    const piece = (p: (typeof c.tier0.pieces)[number]) => ({
      id: p.id,
      name: p.name,
      quality: p.quality,
      icon: itemIconSrc(p.id),
      ...(getItemById(p.id) ? { href: itemPath(p.id, p.name) } : {}),
      sources: p.sources.map((s) => ({
        boss: s.trash ? (dict.s_trash ?? s.boss) : bossName(s.boss, lang),
        dungeon: dungeonText(s.dungeon, lang).name,
        href: href(lang, `/dungeon/${s.dungeonSlug}#${s.trash ? "trash" : `boss-${s.bossIndex}`}`),
      })),
      ...(p.quest !== undefined ? { quest: quests[p.quest], ...(chainHref ? { questHref: chainHref } : {}) } : {}),
    });
    return {
      token: c.token,
      className: dict[`CLASS_${c.token}`] ?? c.token,
      classIcon: `/journal/icons/classicon_${c.token.toLowerCase()}.webp`,
      tier0: { name: c.tier0.name, pieces: c.tier0.pieces.map(piece) },
      tier05: c.tier05
        ? {
            name: c.tier05.name,
            versions: c.tier05.versions.map((v) => ({
              ...(v.specIcon ? { specIcon: `/journal/icons/${v.specIcon}.webp` } : {}),
              ...(v.role ? { specName: dict[`TIER05_SPEC_${c.token}_${v.role}`] ?? v.role } : {}),
              pieces: v.pieces.map(piece),
            })),
          }
        : null,
    };
  });
  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="journal wf-page ej">
        <Window title={dict.DUNGEON_JOURNAL} homeHref={href(lang, "/")}>
          <div className="wf-dview">
            <div className="wf-crumb wf-crumb-tabs">
              <HomeEmblems text={emblemText(dict)} active="tier" />
            </div>
            <TierSetsView
              title={dict.TIER_TITLE ?? "Tier Sets"}
              classes={classes}
              {...(chainHref ? { chain: { href: chainHref, label: dict.TIER05_CHAIN ?? "Tier 0.5 Quest Chain", tip: dict.TIER05_CHAIN_TIP ?? "" } } : {})}
            />
          </div>
        </Window>
        <AdSlot />
      </div>
    </I18nProvider>
  );
}

/* ---------- the Tier 0.5 questline (the addon's Systems/Tier05Chain.lua) ---------- */

/** Where the Tier 0.5 questline lives: under Tier Sets, as the addon opens it from there. */
export const TIER05_CHAIN_PATH = "/tier-sets/quest-chain";

export function tier05ChainMetadata(lang: Lang): Metadata {
  const slug = tier05ChainSlug();
  const d = slug ? getLocalizedChainPage(slug, lang) : null;
  if (!slug || !d) return {};
  const meta = chainPageMetadata(slug, lang);
  const dict = dictFor(lang);
  const title = lang === "en" ? "Tier 0.5 quest chain: every step for every class (WoW Forever)" : d.name;
  const description =
    lang === "en"
      ? "The whole Dungeon Set 2 (Tier 0.5) questline on WoW Forever, step by step: An Earnest Proposition to Saving the Best for Last, for every class and both factions."
      : (dict.TIER05_CHAIN_TIP ?? d.name);
  return {
    ...meta,
    title,
    description,
    alternates: alternates(lang, TIER05_CHAIN_PATH),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, TIER05_CHAIN_PATH)}` },
  };
}

/** The Tier 0.5 questline: its quest-chain page, with Back to Tiers in the Dungeons button's place. */
export function Tier05ChainBody({ lang }: { lang: Lang }) {
  const slug = tier05ChainSlug();
  if (!slug) notFound();
  const dict = dictFor(lang);
  return <ChainPageBody slug={slug} lang={lang} back="/tier-sets" backLabel={dict.BACK_TO_TIERS ?? "Back to Tiers"} />;
}

/* ---------- PvP (the addon's PvP tab) ---------- */

export function pvpMetadata(lang: Lang): Metadata {
  const dict = dictFor(lang);
  const title = lang === "en" ? "PvP rewards: battlegrounds, Honor and ranks (WoW Forever)" : `${dict.PVP_TITLE} - ${dict.PVP_BATTLEGROUNDS}`;
  const description = dict.s_pvp_meta;
  return {
    title,
    description,
    alternates: alternates(lang, "/pvp"),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, "/pvp")}` },
  };
}

/** The PvP tab: the battlegrounds' cards and Honor & Ranks. */
export function PvpBody({ lang }: { lang: Lang }) {
  const dict = dictFor(lang);
  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="journal wf-page ej">
        <Window title={dict.DUNGEON_JOURNAL} homeHref={href(lang, "/")}>
          <div className="wf-dview">
            <div className="wf-crumb wf-crumb-tabs">
              <HomeEmblems text={emblemText(dict)} active="pvp" />
            </div>
            <PvpCards cards={pvpCards(lang)} />
          </div>
        </Window>
        <AdSlot />
      </div>
    </I18nProvider>
  );
}

export function pvpPageMetadata(slug: string, lang: Lang): Metadata {
  const dict = dictFor(lang);
  const path = `/pvp/${slug}`;
  let title: string;
  let description: string;
  if (slug === "honor-and-ranks") {
    title = lang === "en" ? "Honor & Ranks: Premier gear and rank rewards (WoW Forever)" : `${dict.PVP_HONOR_TITLE} - ${dict.PVP_HONOR_META}`;
    description = lang === "en"
      ? "Every class's Premier PvP gear for both factions, the seals that make it epic, what each PvP rank unlocks, Marks of Honor and Field of Honor on WoW Forever."
      : dict.PVP_PREMIER_TEXT ?? dict.PVP_HONOR_META;
  } else {
    const bg = getBattleground(slug, lang, (p) => p);
    if (!bg) return {};
    title = lang === "en" ? `${bg.name} rewards and reputation (WoW Forever)` : `${bg.name} - ${dict.PVP_TITLE}`;
    const a = bg.sides.Alliance;
    const h = bg.sides.Horde;
    description = lang === "en"
      ? `Everything ${a.factionName} (${a.vendor.name}) and ${h.factionName} (${h.vendor.name}) sell for ${bg.name} on WoW Forever, by the reputation it needs, with every level version.`
      : `${bg.name}: ${a.factionName}, ${h.factionName}. ${dict.s_pvp_tip}.`;
  }
  return {
    title,
    description: description.slice(0, 160),
    alternates: alternates(lang, path),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, path)}` },
  };
}

/** A battleground's rewards page, or Honor & Ranks. */
export function PvpPageBody({ slug, lang }: { slug: string; lang: Lang }) {
  const dict = dictFor(lang);
  const cards = pvpCards(lang);
  const honor = slug === "honor-and-ranks" ? getHonor(lang) : null;
  const bg = honor ? null : getBattleground(slug, lang, (p) => href(lang, p));
  if (!honor && !bg) notFound();
  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="journal wf-page ej">
        <Window title={dict.DUNGEON_JOURNAL} homeHref={href(lang, "/")}>
          <div className="wf-dview">
            <div className="wf-crumb wf-crumb-tabs">
              <HomeEmblems text={emblemText(dict)} active="pvp" />
            </div>
            {honor ? <HonorRanksView honor={honor} cards={cards} /> : <BattlegroundView bg={bg!} cards={cards} />}
          </div>
        </Window>
        <AdSlot />
      </div>
    </I18nProvider>
  );
}

/** A battleground's quests page (Alterac Valley), at /pvp/<slug>/quests. */
export function pvpQuestsMetadata(slug: string, lang: Lang, page: string): Metadata {
  const meta = chainPageMetadata(page, lang);
  const path = `/pvp/${slug}/quests`;
  const dict = dictFor(lang);
  const d = getLocalizedChainPage(page, lang);
  const title = lang === "en" ? `${d?.name ?? ""} quests: insignia ranks and battle quests (WoW Forever)` : `${d?.name ?? ""} - ${dict.QUESTS}`;
  return {
    ...meta,
    title,
    alternates: alternates(lang, path),
    openGraph: { ...meta.openGraph, title: `${title} - ${SITE_NAME}`, url: `${SITE_URL}${href(lang, path)}` },
  };
}

