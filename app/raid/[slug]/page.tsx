import type { Metadata } from "next";
import { getRaidSlugs } from "@/app/lib/journal";
import { RaidBody, raidMetadata } from "@/app/components/pages/pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return getRaidSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return raidMetadata(slug, "en");
}

export default async function RaidPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <RaidBody slug={slug} lang="en" />;
}
