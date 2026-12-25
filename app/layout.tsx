import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AdReel — Crée des vidéos publicitaires IA en 60 secondes",
  description: "SaaS 100% IA : colle une URL produit, choisis voix off + musique, génère une pub haute qualité prête pour TikTok, Reels et YouTube.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-[#07070B] text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
