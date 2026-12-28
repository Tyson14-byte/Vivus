import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/tiro-devanagari-hindi/devanagari-400.css";
import "@fontsource/tiro-devanagari-hindi/latin-400.css";
import "@fontsource/mukta/devanagari-400.css";
import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/devanagari-500.css";
import "@fontsource/mukta/latin-500.css";
import "@fontsource/mukta/devanagari-600.css";
import "@fontsource/mukta/latin-600.css";
import "@fontsource/mukta/devanagari-700.css";
import "@fontsource/mukta/latin-700.css";
import "../../app/globals.css";
import { Analytics } from "@/components/site/Analytics";
import { CookieNotice } from "@/components/site/CookieNotice";
import { HtmlLang } from "@/components/site/HtmlLang";
import { DeferredPathname } from "@/components/site/PagePathname";
import { SkipLink } from "@/components/site/SkipLink";
import {
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_DESCRIPTION_EN,
  SITE_NAME,
  getSiteUrl,
} from "@/lib/site";

/**
 * Root metadata shared by the two root layouts. Hindi pages live under the
 * `(hi)` route group (`<html lang="hi">`) and English pages under `(en)`
 * (`<html lang="en">`), so the `lang` attribute is correct in the server HTML
 * itself — not only after hydration.
 */
export function rootMetadata(lang: "hi" | "en"): Metadata {
  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default:
        lang === "en"
          ? "Vivus — The record can be wrong. You are not."
          : "Vivus — रिकॉर्ड गलत हो सकता है। आप नहीं।",
      template: "%s | Vivus",
    },
    description: lang === "en" ? SITE_DESCRIPTION_EN : SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
      shortcut: ["/favicon.ico"],
    },
    manifest: "/manifest.webmanifest",
    openGraph: {
      type: "website",
      locale: lang === "en" ? "en_IN" : "hi_IN",
      siteName: SITE_NAME,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      images: [OG_IMAGE.url],
    },
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? {
          verification: {
            google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
          },
        }
      : {}),
  };
}

export function RootDocument({
  lang,
  children,
  deferPathname = false,
}: {
  lang: "hi" | "en";
  children: ReactNode;
  /**
   * Set by the global 404 page (unmatched URLs, where the server does not know
   * the requested path): localized chrome renders in the default language on
   * the server and during hydration, then switches to `/en` after mount.
   */
  deferPathname?: boolean;
}) {
  const body = (
    <>
      {/* Reveal wrappers start blurred when JavaScript is available. Without
          JavaScript (or if the animation chunk fails) keep everything legible. */}
      <noscript>
        <style>{`[data-reveal="motion"]{opacity:1!important;filter:none!important;transform:none!important}`}</style>
      </noscript>
      <SkipLink />
      {children}
      <CookieNotice />
      <Analytics />
      <HtmlLang />
    </>
  );

  return (
    <html lang={lang} data-textsize="100">
      <body>{deferPathname ? <DeferredPathname>{body}</DeferredPathname> : body}</body>
    </html>
  );
}
