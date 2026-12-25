import { HomeContent } from "@/components/pages/HomeContent";
import { SITE_DESCRIPTION, pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Vivus — रिकॉर्ड गलत हो सकता है। आप नहीं।",
  description: SITE_DESCRIPTION,
  path: "/",
});

export default function HomePage() {
  return <HomeContent lang="hi" />;
}
