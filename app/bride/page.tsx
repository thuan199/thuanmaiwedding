import type { Metadata } from "next";
import { getWedding, getWeddingMetadata } from "@/lib/wedding-metadata";

import Invitation from "../invitation";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return getWeddingMetadata("bride");
}

export default async function Page() {
  const { settings, photos } = await getWedding("bride");

  return <Invitation settings={settings} photos={photos} side="bride" />;
}
