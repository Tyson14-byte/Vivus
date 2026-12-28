"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const DeferredPathnameContext = createContext<string | null>(null);

/**
 * Path for localized chrome (header, footer, 404 body, skip link, cookie
 * notice). On normal routes this is simply `usePathname()`. Inside the global
 * 404 page (`DeferredPathname`), where the server does not know the URL being
 * requested, it stays at the server-safe `"/"` during SSR and hydration and
 * switches to the real path right after mount — so `/en/...` misses render in
 * English without a hydration mismatch.
 */
export function usePagePathname(): string {
  const deferred = useContext(DeferredPathnameContext);
  const real = usePathname() || "/";
  return deferred ?? real;
}

export function DeferredPathname({ children }: { children: ReactNode }) {
  const real = usePathname() || "/";
  const [resolved, setResolved] = useState<string | null>(null);

  useEffect(() => {
    setResolved(real);
  }, [real]);

  return (
    <DeferredPathnameContext.Provider value={resolved ?? "/"}>
      {children}
    </DeferredPathnameContext.Provider>
  );
}
