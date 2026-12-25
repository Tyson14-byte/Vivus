import type { Metadata } from "next";
import { CaseApp } from "@/components/case/CaseApp";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Start your pension case",
  description:
    "Tell your story by voice or in writing, check your paper, generate an application letter for the office and keep track of every date until your pension restarts. Your case is saved on your own phone.",
  path: "/en/case",
});

export default function CasePageEn() {
  return (
    <div lang="en">
      <section className="case-intro">
        <div className="container">
          <span className="eyebrow">Your case · Haryana · English</span>
          <h1>Pension stopped? Start here, one step at a time.</h1>
          <p>
            We listen to your story and prepare the application, the list of papers and the
            follow-up dates — all in clear English. Every step is your decision, and nothing moves
            ahead without your approval.
          </p>
        </div>
      </section>
      <CaseApp lang="en" />
    </div>
  );
}
