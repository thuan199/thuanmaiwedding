import type { Metadata } from "next";
import { cache } from "react";
import { db } from "@/lib/db";
import { isSide } from "@/lib/types";
import { notFound } from "next/navigation";

import { getWedding, getWeddingMetadata } from "@/lib/wedding-metadata";

import Invitation from "../../invitation";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{
    token: string;
  }>;
};

const getGuest = cache(async (token: string) => {
  if (!/^(?:[a-f0-9]{48}|[A-Za-z0-9_-]{16})$/.test(token)) {
    notFound();
  }

  const { data, error } = await db()
    .from("wedding_guests")
    .select("guest_name,token,status,attendees,side")
    .eq("token", token)
    .maybeSingle();

  if (error) {
    throw new Error("Không thể tải thiệp");
  }

  if (!data || !isSide(data.side)) {
    notFound();
  }

  return {
    ...data,
    side: data.side,
  };
});

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { token } = await params;

  const guest = await getGuest(token);

  return getWeddingMetadata(guest.side);
}

export default async function Page({ params }: PageProps) {
  const { token } = await params;

  const guest = await getGuest(token);

  const { settings, photos } = await getWedding(guest.side);

  return (
    <Invitation
      settings={settings}
      photos={photos}
      guest={guest}
      side={guest.side}
    />
  );
}
