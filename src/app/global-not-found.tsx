import type { Metadata } from "next";
import { RootDocument } from "@/components/site/RootDocument";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { NotFoundContent } from "@/components/site/NotFoundContent";

export const metadata: Metadata = {
  title: "पेज नहीं मिला (404)",
  description:
    "जो पेज आप ढूँढ रहे हैं वह यहाँ नहीं है। होम पेज, केस शुरू करने या मदद पेज पर जाइए।",
};

/**
 * Global 404 page. The app has two root layouts (Hindi under `(hi)`, English
 * under `(en)`), so an unmatched URL — which belongs to neither group — is
 * rendered by this file with its own document shell. NotFoundContent and
 * SiteHeader pick Hindi or English from the URL, and HtmlLang keeps
 * `<html lang>` in step for `/en/...` misses.
 */
export default function GlobalNotFound() {
  return (
    <RootDocument lang="hi" deferPathname>
      <div className="site-shell">
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="site-main">
          <NotFoundContent />
        </main>
        <SiteFooter />
      </div>
    </RootDocument>
  );
}
