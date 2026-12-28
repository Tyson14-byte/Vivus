import { SafetyContent } from "@/components/pages/SafetyContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "सुरक्षा और भरोसा — आपका डेटा कहाँ रहता है और AI की हदें",
  description:
    "Vivus आपका केस आपके फ़ोन में रखता है, संपर्क फ़ॉर्म की जानकारी अपने सर्वर पर सुरक्षित रखता है, और AI को सिर्फ़ सुनने-समझने की इजाज़त देता है। जानिए कौन-सी जानकारी कब-कब बाहर जाती है और आप उसे कैसे हटा सकते हैं।",
  path: "/suraksha",
});

export default function SafetyPage() {
  return <SafetyContent lang="hi" />;
}
