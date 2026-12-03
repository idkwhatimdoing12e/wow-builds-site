import type { Metadata } from "next";
import { Tier05ChainBody, tier05ChainMetadata } from "@/app/components/pages/pages";

export function generateMetadata(): Metadata {
  return tier05ChainMetadata("en");
}

export default function Page() {
  return <Tier05ChainBody lang="en" />;
}
