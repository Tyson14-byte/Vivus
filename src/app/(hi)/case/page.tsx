import type { Metadata } from "next";
import { CaseApp } from "@/components/case/CaseApp";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "अपना पेंशन केस शुरू कीजिए",
  description:
    "अपनी बात बोलकर या लिखकर बताइए, काग़ज़ जाँचिए, कार्यालय के लिए हिंदी आवेदन पत्र बनाइए और पेंशन बहाल होने तक हर तारीख़ का हिसाब रखिए। आपका केस आपके ही फ़ोन में सहेजा जाता है।",
  path: "/case",
});

export default function CasePage() {
  return (
    <>
      <section className="case-intro">
        <div className="container">
          <span className="eyebrow">आपका केस · हरियाणा · हिंदी</span>
          <h1>पेंशन रुकी है? यहाँ से आराम से शुरू कीजिए।</h1>
          <p>
            आपकी बात सुनकर आवेदन, काग़ज़ों की सूची और आगे का हिसाब — सब आसान हिंदी
            में। हर कदम पर फ़ैसला आपका है और हर जानकारी आपकी मंज़ूरी से ही आगे बढ़ती है।
          </p>
        </div>
      </section>
      <CaseApp />
    </>
  );
}
