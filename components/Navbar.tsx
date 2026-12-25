"use client";
import Link from "next/link";
import { Clapperboard, Sparkles, ArrowRight } from "lucide-react";

export default function Navbar() {
  return (
    <header className="fixed top-0 inset-x-0 z-50 border-b border-white/10 bg-[#07070B]/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 grid place-items-center shadow-lg shadow-violet-600/30">
            <Clapperboard className="w-5 h-5 text-white" />
          </span>
          <span className="font-display font-bold text-xl tracking-tight">Ad<span className="text-[#C6FF3E]">Reel</span></span>
          <span className="hidden sm:inline text-[10px] font-bold bg-[#C6FF3E] text-black px-2 py-0.5 rounded-full">MVP</span>
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm text-zinc-400">
          <Link href="/#templates" className="hover:text-white">Templates</Link>
          <Link href="/#comment" className="hover:text-white">Comment ça marche</Link>
          <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
          <Link href="/bibliotheque" className="hover:text-white">Bibliothèque</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="hidden sm:inline text-sm text-zinc-300 hover:text-white px-3 py-2">Se connecter</Link>
          <Link href="/studio" className="flex items-center gap-1.5 bg-[#C6FF3E] text-black text-sm font-bold px-4 py-2.5 rounded-full hover:bg-white transition">
            <Sparkles className="w-4 h-4" /> Créer ma pub <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
