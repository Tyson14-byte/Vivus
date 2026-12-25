import { cacheLife } from "next/cache";
import { SiteFooterContent } from "./SiteFooterContent";

/**
 * The copyright year is cached for a day so the static pages stay prerendered
 * under Cache Components, yet the footer still rolls over on 1 January without
 * a redeploy. The visible footer is a client component so it can follow the
 * language of the current page (/en routes are English).
 */
async function copyrightYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await copyrightYear();
  return <SiteFooterContent year={year} />;
}
