"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { htmlLang, langFromPathname } from "@/lib/i18n";

/** Keeps the <html lang> attribute in sync with /en routes (server HTML defaults to hi). */
export function HtmlLang() {
  const pathname = usePathname() || "/";
  const lang = langFromPathname(pathname);

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang);
  }, [lang]);

  return null;
}
