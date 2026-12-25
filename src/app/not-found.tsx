import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { NotFoundContent } from "@/components/site/NotFoundContent";

export const metadata: Metadata = {
  title: "पेज नहीं मिला (404)",
  description:
    "जो पेज आप ढूँढ रहे हैं वह यहाँ नहीं है। होम पेज, केस शुरू करने या मदद पेज पर जाइए।",
};

export default function NotFound() {
  return (
    <div className="site-shell">
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="site-main">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </div>
  );
}
