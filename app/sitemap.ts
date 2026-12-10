import type { MetadataRoute } from "next";
import { getChainPageSlugs, getDungeonSlugs, getQuestBySlug, getQuestSlugs, getRaidSlugs } from "@/app/lib/journal";
import { RAIDS_LIVE } from "@/app/lib/release";
import { SITE_URL } from "@/app/lib/site";
import { LANGS, href } from "@/app/lib/i18n";
import { pvpSlugs, questPageSlugs } from "@/app/lib/pvp";
import { questIndexable } from "@/app/lib/notes";

// The PvP tab: /pvp, each battleground's page and Honor & Ranks, and Alterac Valley's quests.
const PVP_PATHS = ["pvp", ...pvpSlugs().map((s) => `pvp/${s}`), ...questPageSlugs().map((s) => `pvp/${s}/quests`)];

export const dynamic = "force-static";

/**
 * Every indexable page, in every language, each with its hreflang
 * alternates. Item and blue-post pages are noindex, so they stay out, and so
 * do quest pages until they have Exehn's note (lib/notes.ts). Each page's
 * <lastmod> is the day its text last changed: scripts/lastmod.mjs adds it to
 * the built sitemap after the build (data/lastmod.json keeps the dates).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const quests = getQuestSlugs().filter((slug) => {
    const page = getQuestBySlug(slug);
    return !!page && questIndexable(page.quest, page.dungeons);
  });
  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" }[] = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    // The home tabs' pages: the quest chains (Sleeping Bag, Onyxia), Tier Sets and PvP.
    ...[...getChainPageSlugs(), "tier-sets", "tier-sets/quest-chain", ...PVP_PATHS].map((slug) => ({
      path: `/${slug}`,
      priority: 0.8,
      changeFrequency: "weekly" as const,
    })),
    ...getDungeonSlugs().map((slug) => ({ path: `/dungeon/${slug}`, priority: 0.8, changeFrequency: "weekly" as const })),
    // The raids, once they are switched on (RAIDS_LIVE in app/lib/release.ts).
    ...(RAIDS_LIVE ? ["raids", ...getRaidSlugs().map((s) => `raid/${s}`)] : []).map((slug) => ({
      path: `/${slug}`,
      priority: 0.8,
      changeFrequency: "weekly" as const,
    })),
    ...quests.map((slug) => ({ path: `/quest/${slug}`, priority: 0.6, changeFrequency: "monthly" as const })),
  ];
  return pages.flatMap((p) => {
    const languages: Record<string, string> = {};
    for (const l of LANGS) languages[l.html] = `${SITE_URL}${href(l.code, p.path)}`;
    languages["x-default"] = `${SITE_URL}${p.path}`;
    return LANGS.map((l) => ({
      url: `${SITE_URL}${href(l.code, p.path)}`,
      changeFrequency: p.changeFrequency,
      priority: l.code === "en" ? p.priority : Math.round((p.priority - 0.2) * 10) / 10,
      alternates: { languages },
    }));
  });
}
