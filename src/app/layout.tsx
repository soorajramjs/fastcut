import type { Metadata } from "next";
import { Schibsted_Grotesk, Geist, Geist_Mono, Archivo } from "next/font/google";
import TopBar from "@/components/TopBar";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], weight: ["500", "700", "800", "900"], variable: "--font-schibsted" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Fastcut · ads written for the fast mind · by Sooraj Ram",
  authors: [{ name: "Sooraj Ram", url: "https://github.com/soorajramjs" }],
  description: "Brands need hundreds of ads but can't afford the team, so they use ChatGPT, and every ad starts to sound the same. Fastcut writes second-by-second scripts and messages built on behavioural science, cuts what your category already says, and tests any ad before you spend. By Sooraj Ram.",
  metadataBase: new URL("https://fastcut-beta.vercel.app"),
};

// Tells search engines who made this and which profiles are the same person.
const MADE_BY = {"@context": "https://schema.org", "@type": "WebApplication", "name": "Fastcut", "author": {"@type": "Person", "name": "Sooraj Ram", "url": "https://github.com/soorajramjs", "sameAs": ["https://github.com/soorajramjs", "https://www.linkedin.com/in/sooraj-ram-4a206a162", "https://medium.com/@nytt_liv"]}};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${schibsted.variable} ${geist.variable} ${geistMono.variable} ${archivo.variable}`}>
      <body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(MADE_BY) }} />
        <TopBar />
        <main>{children}</main>
      </body>
    </html>
  );
}
