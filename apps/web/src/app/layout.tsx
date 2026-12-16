import type { Metadata } from "next";
import {
  Familjen_Grotesk,
  IBM_Plex_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import React from "react";
import { AppNav } from "@/components/AppNav";

const familjen = Familjen_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-display",
});

const ibmPlex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-body",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-outlier",
});

export const metadata: Metadata = {
  title: "LLM Gateway & Eval Studio",
  description:
    "AI API Gateway with Redis caching, rate limiting, JSON auto-retry, and Prompt A/B Evaluation.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${familjen.variable} ${ibmPlex.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen flex flex-col">
        <AppNav />
        <main className="container py-8 flex-1">{children}</main>
      </body>
    </html>
  );
}
