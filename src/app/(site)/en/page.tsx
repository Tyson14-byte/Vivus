import { HomeContent, SITE_DESCRIPTION_EN } from "@/components/pages/HomeContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Vivus — The record can be wrong. You are not.",
  description: SITE_DESCRIPTION_EN,
  path: "/en",
});

export default function HomePageEn() {
  return <HomeContent lang="en" />;
}
