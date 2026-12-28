"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Languages, Menu, Phone, Type, X } from "lucide-react";
import { Brand } from "./Brand";
import { usePagePathname } from "./PagePathname";
import { HELPLINES } from "@/lib/site";
import { alternateLocalePath, langFromPathname, localePath, type Lang } from "@/lib/i18n";

const NAV_LINKS: { href: string; hi: string; en: string }[] = [
  { href: "/", hi: "होम", en: "Home" },
  { href: "/kaise-kam-karta-hai", hi: "कैसे काम करता है", en: "How it works" },
  { href: "/suraksha", hi: "सुरक्षा और भरोसा", en: "Safety & trust" },
  { href: "/madad", hi: "मदद", en: "Help" },
];

const TEXT_SIZES = [100, 115, 130] as const;

const COPY = {
  hi: {
    navAria: "मुख्य मेन्यू",
    mobileNavAria: "मोबाइल मेन्यू",
    textSizeLabel: "बड़ा अक्षर",
    textSizeAria: (size: number) =>
      `बड़ा अक्षर ${size}% — अक्षरों का आकार बड़ा कीजिए। अभी ${size} प्रतिशत है।`,
    textSizeAnnounce: (size: number) => `अक्षरों का आकार अब ${size} प्रतिशत है।`,
    startCase: "केस शुरू कीजिए",
    help: "मदद",
    backToSite: "साइट पर लौटिए",
    menuOpen: "मेन्यू बंद कीजिए",
    menuClose: "मेन्यू खोलिए",
    helplineSmall: "सरकारी हेल्पलाइन",
    langAria: "EN English — अंग्रेज़ी में देखिए",
    langShort: "EN",
    langLong: "English",
  },
  en: {
    navAria: "Main menu",
    mobileNavAria: "Mobile menu",
    textSizeLabel: "Larger text",
    textSizeAria: (size: number) =>
      `Larger text ${size}% — make text larger. Currently ${size} percent.`,
    textSizeAnnounce: (size: number) => `Text size is now ${size} percent.`,
    startCase: "Start your case",
    help: "Help",
    backToSite: "Back to site",
    menuOpen: "Close menu",
    menuClose: "Open menu",
    helplineSmall: "Government helpline",
    langAria: "हिं हिंदी में देखिए",
    langShort: "हिं",
    langLong: "हिंदी",
  },
} as const;

function isActive(pathname: string, href: string, lang: Lang): boolean {
  const target = localePath(lang, href);
  if (target === "/" || target === "/en") return pathname === target;
  return pathname === target || pathname.startsWith(`${target}/`);
}

export function SiteHeader({
  variant = "site",
}: {
  variant?: "site" | "app" | "admin";
}) {
  const pathname = usePagePathname();
  const lang: Lang = variant === "site" || variant === "app" ? langFromPathname(pathname) : "hi";
  const copy = COPY[lang];
  const switchHref = alternateLocalePath(pathname);
  const switchLang: Lang = lang === "hi" ? "en" : "hi";

  const [menuOpen, setMenuOpen] = useState(false);
  const [textSize, setTextSize] = useState<number>(100);
  const [sizeAnnouncement, setSizeAnnouncement] = useState("");
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem("vivus.textSize") || "100");
    if (TEXT_SIZES.includes(saved as (typeof TEXT_SIZES)[number])) {
      setTextSize(saved);
      document.documentElement.dataset.textsize = String(saved);
    } else {
      document.documentElement.dataset.textsize = "100";
    }
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  const cycleTextSize = useCallback(() => {
    const idx = TEXT_SIZES.indexOf(textSize as (typeof TEXT_SIZES)[number]);
    const next = TEXT_SIZES[(idx + 1) % TEXT_SIZES.length];
    setTextSize(next);
    document.documentElement.dataset.textsize = String(next);
    try {
      window.localStorage.setItem("vivus.textSize", String(next));
    } catch {
      // Text size still applies for this visit if storage is unavailable.
    }
    setSizeAnnouncement(copy.textSizeAnnounce(next));
  }, [textSize, copy]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className={`site-header site-header--${variant}`} lang={lang}>
      <div className="container header-inner">
        <Brand href={variant === "admin" ? "/" : localePath(lang, "/")} />
        {variant === "site" ? (
          <nav className="desktop-nav" aria-label={copy.navAria}>
            {NAV_LINKS.map((link) => {
              const href = localePath(lang, link.href);
              const active = isActive(pathname, link.href, lang);
              return (
                <Link
                  key={link.href}
                  href={href}
                  className={`nav-link${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {link[lang]}
                </Link>
              );
            })}
          </nav>
        ) : null}

        <div className="header-actions">
          {variant === "site" || variant === "app" ? (
            <Link
              href={switchHref}
              className="lang-switch"
              aria-label={copy.langAria}
              lang={switchLang}
              hrefLang={switchLang}
              data-lang-switch
            >
              <Languages size={18} aria-hidden="true" />
              <span className="lang-switch-long" aria-hidden="true">
                {copy.langLong}
              </span>
              <span className="lang-switch-short" aria-hidden="true">
                {copy.langShort}
              </span>
            </Link>
          ) : null}

          <button
            type="button"
            className="textsize-btn"
            onClick={cycleTextSize}
            aria-label={copy.textSizeAria(textSize)}
          >
            <Type size={19} aria-hidden="true" />
            <span className="textsize-label">{copy.textSizeLabel}</span>{" "}
            <span className="textsize-value" aria-hidden="true">
              {textSize}%
            </span>
          </button>

          {variant === "site" ? (
            <Link href={localePath(lang, "/case")} className="btn btn-primary btn-sm header-cta">
              {copy.startCase}
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          ) : null}

          {variant === "app" ? (
            <Link href={localePath(lang, "/madad")} className="btn btn-quiet btn-sm header-cta">
              {copy.help}
            </Link>
          ) : null}

          {variant === "admin" ? (
            <Link href="/" className="btn btn-quiet btn-sm header-cta">
              {copy.backToSite}
            </Link>
          ) : null}

          {variant === "site" ? (
            <button
              ref={menuButtonRef}
              type="button"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? copy.menuOpen : copy.menuClose}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X size={26} aria-hidden="true" /> : <Menu size={26} aria-hidden="true" />}
            </button>
          ) : null}
        </div>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {sizeAnnouncement}
      </span>

      {variant === "site" && menuOpen ? (
        <div id="mobile-menu" className="mobile-menu">
          <nav className="container mobile-nav" aria-label={copy.mobileNavAria}>
            {NAV_LINKS.map((link) => {
              const href = localePath(lang, link.href);
              const active = isActive(pathname, link.href, lang);
              return (
                <Link
                  key={link.href}
                  href={href}
                  className={`mobile-nav-link${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={closeMenu}
                >
                  {link[lang]}
                </Link>
              );
            })}
            <Link
              href={localePath(lang, "/case")}
              className="btn btn-primary btn-block"
              onClick={closeMenu}
            >
              {copy.startCase}
              <ArrowRight size={20} aria-hidden="true" />
            </Link>
            <a href={`tel:${HELPLINES[0].tel}`} className="mobile-helpline">
              <Phone size={20} aria-hidden="true" />
              <span>
                <small>{copy.helplineSmall}</small>
                {HELPLINES[0].number}
              </span>
            </a>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
