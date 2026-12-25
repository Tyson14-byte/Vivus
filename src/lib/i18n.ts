export type Lang = "hi" | "en";

/** English pages live under /en; everything else (including /admin) is Hindi. */
export function isEnglishPath(pathname: string): boolean {
  return pathname === "/en" || pathname.startsWith("/en/");
}

export function langFromPathname(pathname: string): Lang {
  return isEnglishPath(pathname) ? "en" : "hi";
}

/**
 * Pages that have an English counterpart. /admin is Hindi-only and is
 * intentionally left out.
 */
const TRANSLATED_PATHS = new Set([
  "/",
  "/kaise-kam-karta-hai",
  "/suraksha",
  "/madad",
  "/privacy",
  "/case",
]);

/**
 * Path of a public page in the given language (e.g. "/suraksha" → "/en/suraksha").
 * A hash fragment ("/privacy#cookies") is preserved and not treated as part of the path.
 */
export function localePath(lang: Lang, path: string): string {
  if (lang === "hi") return path;
  const hashIndex = path.indexOf("#");
  const base = hashIndex === -1 ? path : path.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : path.slice(hashIndex);
  if (!TRANSLATED_PATHS.has(base)) return path;
  return (base === "/" ? "/en" : `/en${base}`) + hash;
}

/**
 * Where the language toggle should go from the current (English or Hindi) path.
 * Unknown /en/... paths (the 404 page) fall back to the Hindi home page so the
 * link always matches the language it promises.
 */
export function alternateLocalePath(pathname: string): string {
  if (isEnglishPath(pathname)) {
    const stripped = pathname.replace(/^\/en(?=\/|$)/, "") || "/";
    return TRANSLATED_PATHS.has(stripped) ? stripped : "/";
  }
  return TRANSLATED_PATHS.has(pathname) ? localePath("en", pathname) : "/en";
}

export const htmlLang = (lang: Lang): string => (lang === "en" ? "en" : "hi");
