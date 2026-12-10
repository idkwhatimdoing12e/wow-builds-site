// The translated pages' bodies and metadata, shared by the English routes
// (/, /dungeon/x, /quest/x) and the prefixed ones (/de, /de/dungeon/x, ...).

import Link from "next/link";
import { Fragment } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { chainPageKind, getDungeonSummaries, getQuestBySlug, getTierSets, tier05ChainSlug, type Dungeon, type LootTuple } from "@/app/lib/journal";
import { itemIconSrc, itemPath } from "@/app/lib/items";
import { getItemById } from "@/app/lib/item-index";
import { bandArt, cardArt, cardGradient, themeVars } from "@/app/lib/art";
import { SITE_NAME, SITE_URL } from "@/app/lib/site";
import { LANGS, format, href, type Lang } from "@/app/lib/i18n";
import { bossName, dictFor, dungeonText, getLocalizedChainPage, getLocalizedDungeon, getLocalizedRaid, getLocalizedRaidSummaries, localizeQuest, localizeSummary, questName } from "@/app/lib/i18n-server";
import { I18nProvider } from "@/app/components/i18n/I18n";
import Window from "@/app/components/journal/Window";
import DungeonView from "@/app/components/journal/DungeonView";
import QuestPanel from "@/app/components/journal/QuestPanel";
import PageSlot from "@/app/components/journal/PageSlot";
import { getOverview } from "@/app/lib/overviews";
import { getDungeonNote, getQuestNote, getRaidArticle, getRaidIntro, longDate, questIndexable } from "@/app/lib/notes";
import { DungeonNoteBox, NoteText } from "@/app/components/journal/NoteText";
import { questIsFor } from "@/app/lib/journal-shared";
import Overview from "@/app/components/journal/Overview";
import JournalHome from "@/app/components/journal/JournalHome";
import HomeEmblems, { type EmblemText } from "@/app/components/journal/HomeEmblems";
import TierSetsView, { type TierClassView } from "@/app/components/journal/TierSetsView";
import { BattlegroundView, HonorRanksView, PvpCards } from "@/app/components/journal/PvpViews";
import { getBattleground, getHonor, pvpCards } from "@/app/lib/pvp";
import HomeHero, { DownloadBanner } from "@/app/components/site/HomeHero";
import BluePosts from "@/app/components/site/BluePosts";
import RaidTabs from "@/app/components/site/RaidTabs";
import ItemLink, { ItemIcon } from "@/app/components/journal/ItemLink";
import { PortraitFace } from "@/app/components/journal/BossPortrait";
import { RAIDS_LIVE } from "@/app/lib/release";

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
  if (lang === "en") {
    const title = "Dungeon Journal: every WoW Forever dungeon quest, boss and drop";
    const description =
      "Which quests to pick up before each WoW Forever dungeon, plus every boss and drop.";
    return { ...meta, title: { absolute: title }, description, openGraph: { ...meta.openGraph, title, description } };
  }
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
        <HomeHero english={lang === "en"} />
        <div className="sx-wrap">
          <BluePosts />
          <JournalHome
            dungeons={dungeons}
            emblemText={{ dungeonsTitle: dict.DUNGEONS, raidsTitle: dict.RAIDS_TITLE }}
          />
        </div>
        <PageSlot english={lang === "en"} />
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
        : dungeonDescription(d);
  const url = `${SITE_URL}${href(lang, `/dungeon/${d.slug}`)}`;
  return {
    title,
    description,
    alternates: alternates(lang, `/dungeon/${d.slug}`),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url },
  };
}

/**
 * "Scholomance in WoW Forever: the 9 quests (7 Alliance, 6 Horde) and where
 * they start, 15 bosses and their drops." Counted from what the page shows:
 * its quest list (one faction at a time) and its boss list.
 */
function dungeonDescription(d: NonNullable<ReturnType<typeof getLocalizedDungeon>>): string {
  const n = d.quests.length;
  const a = d.quests.filter((q) => questIsFor(q.faction, "Alliance")).length;
  const h = d.quests.filter((q) => questIsFor(q.faction, "Horde")).length;
  const split = a === n && h === n ? "" : a === 0 ? " (Horde only)" : h === 0 ? " (Alliance only)" : ` (${a} Alliance, ${h} Horde)`;
  const quests = n === 1 ? `the 1 quest${split} and where it starts` : `the ${n} quests${split} and where they start`;
  const b = d.bosses.length;
  const bosses = b === 1 ? "1 boss and its drops" : `${b} bosses and their drops`;
  return n > 0 ? `${d.name} in WoW Forever: ${quests}, ${bosses}.` : `${d.name} in WoW Forever: ${bosses}.`;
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
  const note = lang === "en" ? getDungeonNote(slug) : null;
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
            // Exehn's "Before you go in" note: English pages only.
            note={note && <DungeonNoteBox note={note} />}
          />
        </Window>
        <PageSlot english={lang === "en"} />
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
    // Indexed only once the quest has Exehn's note (lib/notes.ts).
    ...(questIndexable(page.quest, page.dungeons) ? {} : { robots: { index: false, follow: true } }),
    alternates: alternates(lang, `/quest/${quest.slug}`),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, `/quest/${quest.slug}`)}` },
  };
}

/**
 * The quest page's answer, first under the title, from the data:
 * "Starts: Earthseer Farsen, Dun Morogh. Needs: Underground Map. Dungeon: Hall of Thanes."
 * Then Exehn's note, when he has written one (English only).
 */
function QuestAnswer({
  q,
  dungeons,
  lang,
  dict,
}: {
  q: ReturnType<typeof localizeQuest>;
  dungeons: { slug: string; label: string }[];
  lang: Lang;
  dict: Record<string, string>;
}) {
  const en = lang === "en";
  const steps = [...new Set(q.chain.map((s) => s.name))];
  const needs = steps.length > 3 ? `${steps.slice(0, 3).join(", ")} and ${steps.length - 3} more` : steps.join(", ");
  const note = en ? getQuestNote(q.id) : null;
  return (
    <div className="wq-answer">
      <p className="wq-answer-line">
        {q.pickup && (
          <>
            <strong>{en ? "Starts" : dict.STARTS_AT}:</strong> {q.pickup.replace(/\.$/, "")}.{" "}
          </>
        )}
        {(en || steps.length > 0) && (
          <>
            <strong>{en ? "Needs" : dict.REQUIRED_QUESTS}:</strong> {needs || "nothing"}.{" "}
          </>
        )}
        <strong>{en ? "Dungeon" : dict.s_dungeon}:</strong>{" "}
        {dungeons.map((d, i) => (
          <Fragment key={d.slug}>
            {i > 0 && ", "}
            <Link href={href(lang, `/dungeon/${d.slug}`)} className="wp-link">{d.label}</Link>
          </Fragment>
        ))}
        .
      </p>
      {note && (
        <div className="wq-answer-note">
          <NoteText text={note} />
        </div>
      )}
    </div>
  );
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
            <QuestPanel q={q} full lead={<QuestAnswer q={q} dungeons={dungeons} lang={lang} dict={dict} />} />
          </div>
        </Window>
      </div>
    </I18nProvider>
  );
}

/* ---------- the home tabs' pages: quest chains and Tier Sets ---------- */

function emblemText(dict: Record<string, string>): EmblemText {
  return { dungeonsTitle: dict.DUNGEONS, raidsTitle: dict.RAIDS_TITLE };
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
          <DungeonView
            d={d}
            tabs={tabs}
            intro={
              lang === "en" && kind === "onyxia" && (
                <section className="wf-overview">
                  <p>
                    Every raider needs a Drakefire Amulet in their bags to enter Onyxia&apos;s Lair. It does not have to be
                    equipped. The chain can be started at level 48, and the last step sends a group to General Drakkisath in
                    Upper Blackrock Spire.
                  </p>
                </section>
              )
            }
          />
        </Window>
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
              intro={
                lang === "en" && (
                  <p className="wf-page-intro">
                    Tier 0 pieces drop from bosses and trash across several dungeons. Tier 0.5 is the upgraded set, unlocked
                    piece by piece through quests. Pick your class to see where each piece comes from.
                  </p>
                )
              }
              {...(chainHref ? { chain: { href: chainHref, label: dict.TIER05_CHAIN ?? "Tier 0.5 Quest Chain", tip: dict.TIER05_CHAIN_TIP ?? "" } } : {})}
            />
          </div>
        </Window>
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

/* ---------- raids (the addon's Raids tab) ---------- */

// Until RAIDS_LIVE the raid pages are built but kept out of search (and linked from nowhere).
const RAIDS_ROBOTS: Metadata["robots"] = RAIDS_LIVE ? undefined : { index: false, follow: true };

export function raidsMetadata(lang: Lang): Metadata {
  const dict = dictFor(lang);
  const names = getLocalizedRaidSummaries(lang).map((r) => r.name);
  const title = lang === "en" ? "WoW Forever raids: Barrow Deeps, Hyjal Summit and Onyxia's Lair" : `${dict.RAIDS_TITLE} - ${dict.DUNGEON_JOURNAL}`;
  // English: the introduction's first paragraph; other languages: the raids' names.
  const intro = lang === "en" ? getRaidIntro()?.text.split(/\n\s*\n/)[0] : undefined;
  const description = intro ? intro.slice(0, 160) : names.join(", ");
  return {
    title,
    description,
    robots: RAIDS_ROBOTS,
    alternates: alternates(lang, "/raids"),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, "/raids")}` },
  };
}

/**
 * The Raids page: a website page, not the journal window. The three raid
 * paintings side by side under the title, the introduction, then one tab
 * per raid with its picture, size, article, bosses and a link to its
 * journal page. The introduction and the articles are English only
 * (data/notes/raids.json).
 */
export function RaidsBody({ lang }: { lang: Lang }) {
  const dict = dictFor(lang);
  const en = lang === "en";
  const english = getLocalizedRaidSummaries("en");
  const intro = en ? getRaidIntro() : null;
  const raids = getLocalizedRaidSummaries(lang).map((r, i) => ({
    slug: r.slug,
    name: r.name,
    sizeText: r.raid.sizeText,
    art: cardArt(english[i].name),
    raid: getLocalizedRaid(r.slug, lang),
    article: en ? getRaidArticle(r.slug) : null,
  }));
  // Open on the first raid that has an article, else the first raid.
  const initial = (raids.find((r) => r.article) ?? raids[0])?.slug ?? "";
  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="rd">
        <header className="rd-hero">
          <div className="rd-hero-copy">
            {intro?.date && (
              <p className="rd-date">
                <time dateTime={intro.date}>{longDate(intro.date)}</time>
              </p>
            )}
            <h1 className="rd-title">{dict.RAIDS_TITLE}</h1>
          </div>
        </header>
        {intro && (
          <div className="rd-intro">
            <NoteText text={intro.text} />
          </div>
        )}
        <RaidTabs
          tabs={raids.map(({ slug, name, sizeText, art }) => ({ slug, name, sizeText, art }))}
          initial={initial}
          panels={raids.map((r) => (
            <article key={r.slug} className="rd-panel">
              {/* The introduction on top (Exehn's article), the loot below, per boss. */}
              <div className="rd-panel-top">
                {r.art && <div className="rd-panel-art" style={{ backgroundImage: `url(${r.art})` }} aria-hidden="true" />}
                <div className="rd-panel-body">
                  <h2 className="rd-panel-title">{r.name}</h2>
                  <p className="rd-panel-meta">
                    {r.sizeText} · {r.raid?.bosses.length ?? 0} {r.raid?.bosses.length === 1 ? dict.s_boss_one : dict.BOSSES}
                  </p>
                  {r.article && (
                    <div className="rd-article">
                      <NoteText text={r.article} />
                    </div>
                  )}
                </div>
              </div>
              {r.raid && <RaidLoot raid={r.raid} lang={lang} dict={dict} />}
              <Link href={href(lang, `/raid/${r.slug}`)} className="rd-link">
                {dict.DUNGEON_JOURNAL}: {r.name} →
              </Link>
            </article>
          ))}
        />
      </div>
    </I18nProvider>
  );
}

/**
 * A raid's loot on the Raids page: one table per boss (item, slot, type),
 * then the trash drops. The slot is the loot list's "Feet, Mail" split in two.
 */
function RaidLoot({ raid, lang, dict }: { raid: Dungeon; lang: Lang; dict: Record<string, string> }) {
  const table = (items: LootTuple[]) => (
    <table className="rd-table">
      <thead>
        <tr>
          <th scope="col">{dict.s_col_item}</th>
          <th scope="col">{dict.s_col_slot}</th>
          <th scope="col">{dict.s_col_type}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((it) => {
          const [slot, ...type] = it[2].split(", ");
          return (
            <tr key={`${it[0]}-${it[1]}`}>
              <td>
                <span className="rd-item">
                  <ItemIcon id={it[0]} name={it[1]} quality={it[3]} />
                  <ItemLink id={it[0]} name={it[1]} quality={it[3]} tip={it[6]} />
                </span>
              </td>
              <td>{slot}</td>
              <td>{type.join(", ")}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
  return (
    <section className="rd-loot" aria-label={dict.LOOT}>
      <h3 className="rd-loot-head">{dict.LOOT}</h3>
      {raid.bosses.map((b, i) => (
        <div key={b.name} className="rd-boss">
          <h4 className="rd-boss-name">
            <span className="wf-portrait rd-boss-face" aria-hidden>
              <PortraitFace name={b.name} displayId={b.displayId} custom={b.customPortrait} />
            </span>
            <Link href={href(lang, `/raid/${raid.slug}#boss-${i}`)}>{b.name}</Link>
          </h4>
          {b.loot.length > 0 ? table(b.loot) : <p className="rd-none">{dict.s_no_loot}</p>}
        </div>
      ))}
      {raid.trash.length > 0 && (
        <div className="rd-boss">
          <h4 className="rd-boss-name">{dict.s_trash}</h4>
          {table(raid.trash.map((t) => t.item))}
        </div>
      )}
    </section>
  );
}

export function raidMetadata(slug: string, lang: Lang): Metadata {
  const d = getLocalizedRaid(slug, lang);
  if (!d?.raid) return {};
  const dict = dictFor(lang);
  const title = lang === "en" ? `${d.name} raid: bosses and loot (WoW Forever)` : `${d.name} - ${dict.RAIDS_TITLE}, ${dict.BOSSES}`;
  const description = `${d.name}: ${d.raid.sizeText}, ${d.bosses.length} ${dict.BOSSES}: ${d.bosses.map((b) => b.name).join(", ")}.`.slice(0, 160);
  const path = `/raid/${d.slug}`;
  return {
    title,
    description,
    robots: RAIDS_ROBOTS,
    alternates: alternates(lang, path),
    openGraph: { title: `${title} - ${SITE_NAME}`, description, url: `${SITE_URL}${href(lang, path)}` },
  };
}

/** A raid's page: the dungeon page's layout, its picture in the header band. */
export function RaidBody({ slug, lang }: { slug: string; lang: Lang }) {
  const d = getLocalizedRaid(slug, lang);
  if (!d) notFound();
  const dict = dictFor(lang);
  const all = getLocalizedRaidSummaries(lang);
  const idx = all.findIndex((x) => x.slug === slug);
  const near = (i: number) => (all[i] ? { name: all[i].name, slug: all[i].slug } : null);
  const english = getLocalizedRaidSummaries("en")[idx].name; // art is keyed by the English name
  const band = cardArt(english);
  const style = { ...themeVars(english), ...(band ? { "--ej-band": `url("${band}")` } : {}) } as React.CSSProperties;
  return (
    <I18nProvider lang={lang} dict={dict}>
      <div className="journal wf-page ej">
        <Window style={style} title={dict.DUNGEON_JOURNAL} homeHref={href(lang, "/")}>
          <DungeonView d={d} prev={near(idx - 1)} next={near(idx + 1)} />
        </Window>
      </div>
    </I18nProvider>
  );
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
            <PvpCards
              cards={pvpCards(lang)}
              intro={
                lang === "en" && (
                  <p className="wf-page-intro">
                    Rewards for the four battlegrounds, Warsong Gulch, Arathi Basin, Alterac Valley and Darkspear Islands, plus
                    the Honor rank rewards.
                  </p>
                )
              }
            />
          </div>
        </Window>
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

