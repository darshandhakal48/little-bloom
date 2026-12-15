import type { Metadata, Viewport } from "next";
import type { JSX, ReactNode } from "react";

import {
  BRAND_CONFIG,
  isSearchIndexingEnabled,
  resolveSiteOrigin,
  SENDER_CONFIG,
  SEO_CONFIG,
} from "@/features/bouquet/config/brand";
import { fontSans, fontSerif } from "@/shared/lib/fonts";

import "./globals.css";

export function generateMetadata(): Metadata {
  const siteOrigin = resolveSiteOrigin();
  const allowIndexing = isSearchIndexingEnabled();
  const metadataBase = siteOrigin ? new URL(siteOrigin) : undefined;

  return {
    ...(metadataBase ? { metadataBase } : {}),
    title: SEO_CONFIG.title,
    description: SEO_CONFIG.description,
    applicationName: SEO_CONFIG.siteName,
    authors: [{ name: SENDER_CONFIG.name }],
    creator: SENDER_CONFIG.name,
    ...(siteOrigin ? { alternates: { canonical: "/" } } : {}),
    robots: allowIndexing
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        }
      : {
          index: false,
          follow: false,
          googleBot: {
            index: false,
            follow: false,
          },
        },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icons/favicon.svg", type: "image/svg+xml" },
        { url: "/icons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      ],
      shortcut: ["/favicon.ico"],
      apple: [
        {
          url: "/icons/apple-touch-icon.png",
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },
    manifest: "/manifest.webmanifest",
    openGraph: {
      type: "website",
      locale: SEO_CONFIG.locale,
      siteName: SEO_CONFIG.siteName,
      title: SEO_CONFIG.title,
      description: SEO_CONFIG.description,
      ...(siteOrigin ? { url: siteOrigin } : {}),
      images: [
        {
          url: BRAND_CONFIG.ogImagePath,
          width: BRAND_CONFIG.ogImageWidth,
          height: BRAND_CONFIG.ogImageHeight,
          alt: BRAND_CONFIG.ogImageAlt,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: SEO_CONFIG.title,
      description: SEO_CONFIG.description,
      images: [BRAND_CONFIG.ogImagePath],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: BRAND_CONFIG.themeColor,
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const siteOrigin = resolveSiteOrigin();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: SEO_CONFIG.siteName,
    headline: SEO_CONFIG.title,
    description: SEO_CONFIG.description,
    creator: {
      "@type": "Person",
      name: SENDER_CONFIG.name,
    },
    ...(siteOrigin ? { url: siteOrigin } : {}),
    image: siteOrigin
      ? `${siteOrigin}${BRAND_CONFIG.ogImagePath}`
      : BRAND_CONFIG.ogImagePath,
    inLanguage: "en",
  };

  return (
    <html lang="en" className={`${fontSans.variable} ${fontSerif.variable}`}>
      <head>
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger -- JSON-LD structured data requires inline script content
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-[#F6F1E9] font-sans text-[#2E2622] antialiased selection:bg-[#E8B8C0]/30"
      >
        {children}
      </body>
    </html>
  );
}
