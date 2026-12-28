import { PrivacyContent } from "@/components/pages/PrivacyContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "प्राइवेसी नीति और कुकी सूचना",
  description:
    "Vivus आपके केस का डेटा आपके ब्राउज़र में रखता है, संपर्क फ़ॉर्म की जानकारी सीमित समय और मक़सद के लिए रखता है, और विज्ञापन कुकी इस्तेमाल नहीं करता। पढ़िए पूरी प्राइवेसी नीति, कुकी सूचना और आपके अधिकार।",
  path: "/privacy",
});

export default function PrivacyPage() {
  return <PrivacyContent lang="hi" />;
}
