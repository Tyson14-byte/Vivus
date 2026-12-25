import { describe, expect, it } from "vitest";
import {
  alternateLocalePath,
  htmlLang,
  isEnglishPath,
  langFromPathname,
  localePath,
} from "@/lib/i18n";

describe("path-based language helpers", () => {
  it("detects English paths only under /en", () => {
    expect(isEnglishPath("/en")).toBe(true);
    expect(isEnglishPath("/en/madad")).toBe(true);
    expect(isEnglishPath("/english")).toBe(false);
    expect(isEnglishPath("/")).toBe(false);
    expect(isEnglishPath("/case")).toBe(false);
    expect(langFromPathname("/en/privacy")).toBe("en");
    expect(langFromPathname("/madad")).toBe("hi");
  });

  it("localizes translated public paths and preserves hash fragments", () => {
    expect(localePath("hi", "/madad")).toBe("/madad");
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("en", "/kaise-kam-karta-hai")).toBe("/en/kaise-kam-karta-hai");
    expect(localePath("en", "/suraksha")).toBe("/en/suraksha");
    expect(localePath("en", "/madad")).toBe("/en/madad");
    expect(localePath("en", "/privacy")).toBe("/en/privacy");
    expect(localePath("en", "/privacy#cookies")).toBe("/en/privacy#cookies");
    expect(localePath("en", "/madad#contact")).toBe("/en/madad#contact");
    expect(localePath("en", "/case")).toBe("/en/case");
    expect(localePath("en", "/case#track")).toBe("/en/case#track");
  });

  it("leaves untranslated paths (admin) alone in English", () => {
    expect(localePath("en", "/admin")).toBe("/admin");
    expect(localePath("hi", "/case")).toBe("/case");
    expect(localePath("hi", "/admin")).toBe("/admin");
  });

  it("points the toggle at the same page in the other language", () => {
    expect(alternateLocalePath("/")).toBe("/en");
    expect(alternateLocalePath("/en")).toBe("/");
    expect(alternateLocalePath("/madad")).toBe("/en/madad");
    expect(alternateLocalePath("/en/madad")).toBe("/madad");
    expect(alternateLocalePath("/en/privacy")).toBe("/privacy");
    // Unknown /en paths (English 404) go to the Hindi home page.
    expect(alternateLocalePath("/en/does-not-exist")).toBe("/");
    // Unknown Hindi paths go to the English home page.
    expect(alternateLocalePath("/does-not-exist")).toBe("/en");
    expect(alternateLocalePath("/case")).toBe("/en/case");
    expect(alternateLocalePath("/en/case")).toBe("/case");
    // /admin is Hindi-only, so the toggle would offer the English home page.
    expect(alternateLocalePath("/admin")).toBe("/en");
  });

  it("maps the document language", () => {
    expect(htmlLang("hi")).toBe("hi");
    expect(htmlLang("en")).toBe("en");
  });
});
