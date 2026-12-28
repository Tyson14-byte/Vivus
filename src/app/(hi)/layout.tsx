import type { Metadata, Viewport } from "next";
import { RootDocument, rootMetadata } from "@/components/site/RootDocument";

export const metadata: Metadata = rootMetadata("hi");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF6EC",
  colorScheme: "light",
};

export default function RootLayoutHi({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="hi">{children}</RootDocument>;
}
