import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = {
  title: "एडमिन",
  description: "Vivus का निजी एडमिन क्षेत्र।",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="site-shell admin-site">
      <SiteHeader variant="admin" />
      <main id="main-content" tabIndex={-1} className="site-main">
        {children}
      </main>
      <footer className="admin-foot">
        <div className="container">
          निजी एडमिन क्षेत्र · यह पेज खोज इंजन में नहीं आता · सत्र 8 घंटे में समाप्त
        </div>
      </footer>
    </div>
  );
}
