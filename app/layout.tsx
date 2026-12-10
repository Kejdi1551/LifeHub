import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LifeHub — Your life, in sync",
  description: "A calm, unified space to plan your day, understand your money, and build better routines."
};

export const viewport: Viewport = {\n  width: "device-width",\n  initialScale: 1,\n  themeColor: "#0d100f"\n};\n\nexport default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}