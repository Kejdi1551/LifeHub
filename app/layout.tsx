import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LifeHub — Your life, in sync",
  description: "A calm, unified space to plan your day, understand your money, and build better routines."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}