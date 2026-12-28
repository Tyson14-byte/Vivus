import { HowItWorksContent } from "@/components/pages/HowItWorksContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "कैसे काम करता है — बोलिए, मिलाइए, प्रिंट कीजिए, ट्रैक कीजिए",
  description:
    "Vivus के चार कदम: आवाज़ या लिखकर शिकायत, काग़ज़ से जानकारी का मिलान, कार्यालय के लिए आवेदन पत्र और पेंशन बहाल होने तक ट्रैकिंग। साथ ही साफ़-साफ़ जानिए कि AI, नियम और आप — कौन क्या तय करता है।",
  path: "/kaise-kam-karta-hai",
});

export default function HowItWorksPage() {
  return <HowItWorksContent lang="hi" />;
}
