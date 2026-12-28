"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { langFromPathname, localePath } from "@/lib/i18n";

const COPY = {
  hi: {
    eyebrow: "कुछ गड़बड़ हो गई",
    title: "यह पेज अभी नहीं खुल पाया।",
    body: "कोई तकनीकी दिक्कत आई है। आपका केस डेटा इससे नहीं हटता — वह आपके ब्राउज़र में सुरक्षित रहता है। एक बार फिर कोशिश कीजिए।",
    retry: "फिर कोशिश कीजिए",
    home: "होम पेज",
  },
  en: {
    eyebrow: "Something went wrong",
    title: "This page could not open right now.",
    body: "There was a technical problem. Your case data is not lost — it stays safe in your browser. Please try once more.",
    retry: "Try again",
    home: "Home page",
  },
} as const;

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const lang = langFromPathname(usePathname() || "/");
  const t = COPY[lang];

  useEffect(() => {
    // Only the error name is logged client-side; never the message (it may contain user data).
    console.error(`[vivus] page error: ${error.name}`);
  }, [error]);

  return (
    <main id="main-content" className="site-main" tabIndex={-1} lang={lang}>
      <div className="container">
        <div className="error-panel" role="alert">
          <span className="eyebrow">
            <AlertTriangle size={17} aria-hidden="true" />
            {t.eyebrow}
          </span>
          <h1>{t.title}</h1>
          <p>{t.body}</p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => reset()}>
              <RefreshCw size={20} aria-hidden="true" />
              {t.retry}
            </button>
            <Link href={localePath(lang, "/")} className="btn btn-secondary btn-lg">
              <Home size={20} aria-hidden="true" />
              {t.home}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
