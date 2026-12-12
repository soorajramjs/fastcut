import type { Metadata } from "next";
import { Schibsted_Grotesk, Geist, Geist_Mono, Archivo } from "next/font/google";
import TopBar from "@/components/TopBar";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], weight: ["500", "700", "800", "900"], variable: "--font-schibsted" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Fastcut · ads written for the fast mind",
  description: "Writes second-by-second ad scripts and messages built on behavioural science, leaves out what your category already says, and tests any ad before you spend on it. By Sooraj Ram.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${schibsted.variable} ${geist.variable} ${geistMono.variable} ${archivo.variable}`}>
      <body>
        <TopBar />
        <main>{children}</main>
      </body>
    </html>
  );
}
