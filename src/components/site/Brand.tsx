import Link from "next/link";
import type { Lang } from "@/lib/i18n";

const MARK_LABEL: Record<Lang, string> = {
  hi: "Vivus का निशान — एक फ़ाइल फ़ोल्डर जिस पर धड़कन की लकीर बनी है",
  en: "Vivus mark — a file folder with a heartbeat line",
};

export function BrandMark({ size = 40, lang = "hi" }: { size?: number; lang?: Lang }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role="img"
      aria-label={MARK_LABEL[lang]}
    >
      <rect width="40" height="40" rx="11" fill="var(--ink)" />
      <path
        d="M8.5 13.2c0-1.2 1-2.2 2.2-2.2h6.1c.7 0 1.3.3 1.8.9l1.5 1.8h9.2c1.2 0 2.2 1 2.2 2.2v11.3c0 1.2-1 2.2-2.2 2.2H10.7c-1.2 0-2.2-1-2.2-2.2V13.2Z"
        fill="var(--paper)"
      />
      <path
        d="M8.5 18.6h23"
        stroke="var(--ink)"
        strokeOpacity=".16"
        strokeWidth="1.4"
      />
      <path
        d="M11.6 24.5h4.6l2.4-4.4 3.1 8 2.5-5.1 1.4 1.5h3.2"
        fill="none"
        stroke="var(--marigold)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Brand({
  href = "/",
  className = "",
}: {
  href?: string;
  className?: string;
}) {
  const english = href === "/en" || href.startsWith("/en/");
  const lang: Lang = english ? "en" : "hi";
  const homeLabel = english
    ? "Vivus — go to the home page"
    : "Vivus — होम पेज पर जाइए";
  return (
    <Link href={href} className={`brand ${className}`.trim()} aria-label={homeLabel}>
      <BrandMark lang={lang} />
      <span className="brand-word" lang="en">
        Vivus
      </span>
    </Link>
  );
}
