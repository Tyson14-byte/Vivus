import { HowItWorksContent } from "@/components/pages/HowItWorksContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "How it works — speak, match, print, track",
  description:
    "Vivus in four steps: a complaint by voice or in writing, matching the details against your papers, an application letter for the office, and tracking until the pension restarts. Plus a clear look at who decides what — AI, rules or you.",
  path: "/en/kaise-kam-karta-hai",
});

export default function HowItWorksPageEn() {
  return <HowItWorksContent lang="en" />;
}
