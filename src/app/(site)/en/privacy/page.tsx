import { PrivacyContent } from "@/components/pages/PrivacyContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Privacy policy and cookie notice",
  description:
    "Vivus keeps your case data in your browser, keeps contact-form details for a limited time and purpose, and uses no advertising cookies. Read the full privacy policy, cookie notice and your rights.",
  path: "/en/privacy",
});

export default function PrivacyPageEn() {
  return <PrivacyContent lang="en" />;
}
