import type { Metadata } from "next";
import { cache } from "react";
import { wedding } from "@/lib/db";
import type { Side } from "@/lib/types";

export const getWedding = cache(wedding);

function shortName(name: string): string {
  return name.trim().split(/\s+/).slice(-2).join(" ");
}

export async function getWeddingMetadata(side: Side): Promise<Metadata> {
  const { settings, photos } = await getWedding(side);

  const groom = shortName(settings.groom);
  const bride = shortName(settings.bride);

  const couple =
    side === "bride" ? `${bride} & ${groom}` : `${groom} & ${bride}`;

  const date = new Date(settings.reception_time + "+07:00");

  const dateLabel = Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date);

  const timeLabel = Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date);

  const title = [`Thiệp cưới ${couple}`, dateLabel].filter(Boolean).join(" | ");

  const description = [
    "Trân trọng kính mời bạn đến chung vui cùng chúng mình.",
    [timeLabel, dateLabel].filter(Boolean).join(" - "),
    settings.reception_address,
  ]
    .filter(Boolean)
    .join(" | ");

  const cover = photos.find(p => p.url === settings.cover_url);
  const image = (cover?.thumbnail_url || settings.cover_url)?.trim();

  const images =
    image && /^https:\/\//i.test(image)
      ? [{ url: image, alt: `Ảnh cưới ${couple}` }]
      : [];

  return {
    title,
    description,

    openGraph: {
      title,
      description,
      siteName: `${couple} Wedding`,
      type: "website",
      locale: "vi_VN",
      images,
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.map((item) => item.url),
    },
  };
}
