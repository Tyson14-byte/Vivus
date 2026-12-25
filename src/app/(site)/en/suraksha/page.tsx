import { SafetyContent } from "@/components/pages/SafetyContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Safety & trust — where your data lives and the limits of AI",
  description:
    "Vivus keeps your case on your phone, stores contact-form details securely on its own server, and lets AI only listen and understand. See which information leaves when, and how you can remove it.",
  path: "/en/suraksha",
});

export default function SafetyPageEn() {
  return <SafetyContent lang="en" />;
}
