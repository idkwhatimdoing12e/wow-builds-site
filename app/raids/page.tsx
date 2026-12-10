import type { Metadata } from "next";
import { RaidsBody, raidsMetadata } from "@/app/components/pages/pages";

export const metadata: Metadata = raidsMetadata("en");

export default function Page() {
  return <RaidsBody lang="en" />;
}
