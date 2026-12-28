import { HelpContent } from "@/components/pages/HelpContent";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Help & contact — helplines, questions and send a message",
  description:
    "Answers to common questions about correcting pension records, public Haryana helpline numbers, and a secure form to message the Vivus team. You get a reference number for your message right away.",
  path: "/en/madad",
});

export default function HelpPageEn() {
  return <HelpContent lang="en" />;
}
