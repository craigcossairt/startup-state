import { Suspense } from "react";
import type { Metadata } from "next";
import { Mulish, Source_Sans_3, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { claudeEnabled } from "@/lib/claude";
import { GlobalAskPanel } from "@/components/global-ask-panel";
import { Footer } from "@/components/footer";

const mulish = Mulish({
  variable: "--font-mulish",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800", "900"],
  display: "swap",
});

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  weight: ["300", "400", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Startup State — Utah",
  description:
    "Find what you need to build a Utah startup in under two minutes. The investor-ready map of Utah's startup ecosystem.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${mulish.variable} ${sourceSans.variable} ${sourceSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        <Footer />
        <Suspense fallback={null}>
          <GlobalAskPanel enabled={claudeEnabled()} />
        </Suspense>
      </body>
    </html>
  );
}
