import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRaidSlugs } from "@/app/lib/journal";
import { isLang, type Lang } from "@/app/lib/i18n";
import { RaidBody, raidMetadata } from "@/app/components/pages/pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return getRaidSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  return isLang(lang) ? raidMetadata(slug, lang) : {};
}

export default async function LangRaid({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  if (!isLang(lang) || lang === "en") notFound();
  return <RaidBody slug={slug} lang={lang as Lang} />;
}
