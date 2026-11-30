import type { Metadata } from "next";
import { env } from "@/config/env";

interface BuildMetadataOptions {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
}

export function buildMetadata({
  title,
  description = "Wedding, commercial and studio photography and film — House of ANBAVA.",
  path = "",
  image = "/opengraph-image",
}: BuildMetadataOptions = {}): Metadata {
  const siteName = env.NEXT_PUBLIC_SITE_NAME;
  const url = `${env.NEXT_PUBLIC_APP_URL}${path}`;
  const pageTitle = title ? `${title} — ${siteName}` : siteName;

  return {
    title: pageTitle,
    description,
    openGraph: {
      title: pageTitle,
      description,
      url,
      siteName,
      images: [{ url: image, width: 1200, height: 630 }],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
      images: [image],
    },
  };
}
