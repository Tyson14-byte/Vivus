import type { Metadata } from "next";

export const SITE_NAME = "Vivus";
export const SITE_DESCRIPTION =
  "पेंशन रुक गई? रिकॉर्ड में गलत 'मृत' दर्ज है? Vivus आपकी बात सुनकर कार्यालय के लिए आवेदन, काग़ज़ों की सूची और पेंशन बहाल होने तक का हिसाब — सब आसान हिंदी में तैयार करता है।";
export const SITE_DESCRIPTION_EN =
  "Pension stopped? Record wrongly marked as ‘deceased’? Vivus listens to you and prepares an application for the office, a list of papers and a record until the pension restarts — in plain language.";
export const SITE_TAGLINE = "रीकॉर्ड गलत हो सकता है। आप नहीं।";
export const LAST_REVIEWED = "24 दिसंबर 2026";
export const LAST_REVIEWED_EN = "24 December 2026";
export const LAST_REVIEWED_ISO = "2026-12-24";

export function getSiteUrl(): string {
  const explicit = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  // Vercel: production uses the project's production domain; preview and
  // temporary deployments use their own immutable deployment URL so canonical,
  // OG and sitemap URLs point at the deployment that is actually serving.
  const vercelHost =
    process.env.VERCEL_ENV === "production"
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
      : process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelHost) return `https://${vercelHost}`.replace(/\/+$/, "");

  // Render injects RENDER_EXTERNAL_URL at build and runtime.
  const renderUrl = (process.env.RENDER_EXTERNAL_URL ?? "").trim();
  if (renderUrl) return renderUrl.replace(/\/+$/, "");

  return "http://localhost:3000";
}

export const SITE_URL = getSiteUrl();

export const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "Vivus — रीकॉर्ड गलत हो सकता है। आप नहीं। हिंदी में पेंशन रिकॉर्ड सुधार साथी।",
};

export const SUPPORT_EMAIL = (() => {
  const value = (process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : "";
})();

export const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();
export const GA_ID = (process.env.NEXT_PUBLIC_GA_ID ?? "").trim();

export interface Helpline {
  label: string;
  number: string;
  tel: string;
  note: string;
}

/**
 * Public numbers taken from Haryana's published pension FAQ and the national
 * emergency number. Office hours/IVR options are intentionally not claimed.
 */
export const HELPLINES: Helpline[] = [
  {
    label: "हरियाणा समाज कल्याण हेल्पलाइन",
    number: "0172-2715090",
    tel: "+911722715090",
    note: "सार्वजनिक सरकारी स्रोत से। समय और सेवा की पुष्टि फ़ोन पर कर लें।",
  },
  {
    label: "टोल-फ़्री हेल्पलाइन",
    number: "1800-2000-023",
    tel: "18002000023",
    note: "सार्वजनिक सरकारी स्रोत से। कार्यालय जाने से पहले पुष्टि कर लें।",
  },
];

export const EMERGENCY_NUMBER = {
  label: "आपातकालीन मदद",
  number: "112",
  tel: "112",
  note: "सिर्फ़ तुरंत ख़तरे या आपात स्थिति में।",
};

interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}

/** Consistent per-page metadata: title, description, canonical, OG and Twitter. */
export function pageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: PageMetaInput): Metadata {
  const isEn = path === "/en" || path.startsWith("/en/");
  const isHome = path === "/" || path === "/en";
  const url = `${getSiteUrl()}${isHome ? (isEn ? "/en" : "") : path}`;
  const fullTitle = isHome ? title : `${title} | Vivus`;
  // hreflang pair for the pages that have both a Hindi and an English route.
  const hiPath = isEn ? path.replace(/^\/en(?=\/|$)/, "") || "/" : path;
  const enPath = isEn ? path : path === "/" ? "/en" : `/en${path}`;
  const pair = ["/", "/kaise-kam-karta-hai", "/suraksha", "/madad", "/privacy", "/case"].includes(
    hiPath,
  );
  return {
    title: isHome ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
      ...(pair
        ? {
            languages: {
              "hi-IN": hiPath === "/" ? "/" : hiPath,
              "en-IN": enPath,
              "x-default": hiPath === "/" ? "/" : hiPath,
            },
          }
        : {}),
    },
    openGraph: {
      type: "website",
      locale: isEn ? "en_IN" : "hi_IN",
      siteName: SITE_NAME,
      url,
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE.url],
    },
    ...(noIndex
      ? { robots: { index: false, follow: false, googleBot: { index: false, follow: false } } }
      : {}),
  };
}
