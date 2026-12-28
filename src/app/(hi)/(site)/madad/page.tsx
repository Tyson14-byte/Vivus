import { HelpContent } from "@/components/pages/HelpContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "मदद और संपर्क — हेल्पलाइन, सवाल-जवाब और संदेश भेजिए",
  description:
    "पेंशन रिकॉर्ड सुधार से जुड़े आम सवालों के जवाब, हरियाणा की सार्वजनिक हेल्पलाइन नंबर और Vivus टीम को संदेश भेजने का सुरक्षित फ़ॉर्म। संदेश का संदर्भ नंबर तुरंत मिलता है।",
  path: "/madad",
});

export default function HelpPage() {
  return <HelpContent lang="hi" />;
}
