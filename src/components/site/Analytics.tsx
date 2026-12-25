"use client";

import { useEffect } from "react";
import { GA_ID } from "@/lib/site";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

const CONSENT_KEY = "vivus.cookieConsent.v1";

/**
 * Google Analytics 4 loads ONLY after the visitor chooses "allow analytics".
 * No gtag script, no _ga cookie and no network call to Google happen before
 * consent. Set NEXT_PUBLIC_GA_ID to enable. Default-deny if unset.
 */
export function Analytics() {
  useEffect(() => {
    if (!GA_ID) return;

    const disableKey = `ga-disable-${GA_ID}` as const;
    window[disableKey] = false;

    const load = () => {
      window[disableKey] = false;
      if (window.gtag) return;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        // gtag.js expects the Arguments object, not a real array.
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", GA_ID, {
        anonymize_ip: true,
        send_page_view: true,
      });
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
      document.head.appendChild(script);
    };

    try {
      if (window.localStorage.getItem(CONSENT_KEY) === "accepted") load();
    } catch {
      // Storage unavailable: stay in default-deny.
    }

    const onConsent = (event: Event) => {
      const detail = (event as CustomEvent<{ analytics?: boolean }>).detail;
      if (detail?.analytics) {
        load();
      } else {
        // Consent revoked: gtag.js stops sending hits immediately, and any
        // future script injection is skipped for the rest of this page view.
        window[disableKey] = true;
      }
    };
    window.addEventListener("vivus:consent", onConsent);
    return () => window.removeEventListener("vivus:consent", onConsent);
  }, []);

  return null;
}
