import type { Metadata, Viewport } from "next";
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
import "./globals.css";
import { Analytics } from "@/components/site/Analytics";
import { CookieNotice } from "@/components/site/CookieNotice";
import { HtmlLang } from "@/components/site/HtmlLang";
import { SkipLink } from "@/components/site/SkipLink";
import {
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  getSiteUrl,
} from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Vivus — रिकॉर्ड गलत हो सकता है। आप नहीं।",
    template: "%s | Vivus",
  },
  description: SITE_DESCRIPTION,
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
    locale: "hi_IN",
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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF6EC",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hi" data-textsize="100">
      <body>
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
      </body>
    </html>
  );
}
