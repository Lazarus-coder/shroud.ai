import type { Metadata } from "next";
import { Cormorant_Garamond, Geist_Mono, Literata } from "next/font/google";

import { Providers } from "@/components/layout/providers";

import "./globals.css";

const bodyFont = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const headingFont = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Shroud Fiction Studio",
  description:
    "A continuity-first long-form fiction workspace for planning novels, generating chapters, and preserving canon.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bodyFont.variable} ${geistMono.variable} ${headingFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
