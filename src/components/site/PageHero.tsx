import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { localePath, type Lang } from "@/lib/i18n";

export function PageHero({
  eyebrow,
  title,
  lead,
  breadcrumb,
  lang = "hi",
  children,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  breadcrumb?: { href: string; label: string }[];
  lang?: Lang;
  children?: React.ReactNode;
}) {
  return (
    <section className="page-hero" lang={lang}>
      <div className="container page-hero-inner">
        {breadcrumb && breadcrumb.length > 0 ? (
          <nav
            aria-label={lang === "en" ? "Breadcrumb" : "ब्रेडक्रंब"}
            className="breadcrumb"
          >
            <Link href={localePath(lang, "/")}>{lang === "en" ? "Home" : "होम"}</Link>
            {breadcrumb.map((item) => (
              <span key={item.href} className="breadcrumb-item">
                <ChevronRight size={16} aria-hidden="true" />
                <Link href={item.href}>{item.label}</Link>
              </span>
            ))}
          </nav>
        ) : null}
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="page-hero-lead">{lead}</p>
        {children}
      </div>
    </section>
  );
}
