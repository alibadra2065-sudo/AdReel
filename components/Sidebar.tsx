"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, LayoutDashboard, Wand2, FolderOpen, LayoutTemplate, Settings, Zap, Home } from "lucide-react";

const items = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/studio", label: "Studio IA", icon: Wand2 },
  { href: "/bibliotheque", label: "Bibliothèque", icon: FolderOpen },
  { href: "/#templates", label: "Templates", icon: LayoutTemplate },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-white/10 bg-[#0B0B12] min-h-screen sticky top-0 h-screen p-4">
      <Link href="/" className="flex items-center gap-2.5 px-2 py-2">
        <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 grid place-items-center"><Clapperboard className="w-5 h-5 text-white" /></span>
        <span className="font-display font-bold text-xl">Ad<span className="text-[#C6FF3E]">Reel</span></span>
      </Link>
      <nav className="mt-6 space-y-1">
        {items.map((it) => {
          const active = path === it.href;
          return (
            <Link key={it.href + it.label} href={it.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${active ? "bg-white text-black" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}>
              <it.icon className="w-4.5 h-4.5 w-5 h-5" /> {it.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto glass rounded-2xl p-4">
        <div className="flex items-center gap-2 text-sm font-bold"><Zap className="w-4 h-4 text-[#C6FF3E]" /> Crédits MVP</div>
        <p className="text-xs text-zinc-400 mt-1">Vidéos illimitées pendant le test bêta</p>
        <div className="mt-3 h-2 bg-white/10 rounded-full overflow-hidden"><div className="h-full w-full bg-[#C6FF3E] rounded-full" /></div>
        <p className="text-[11px] text-zinc-500 mt-2">∞ vidéos • Export MP4 HD • Sans watermark</p>
      </div>
      <div className="flex items-center gap-3 px-2 py-3 mt-2">
        <span className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 grid place-items-center font-bold text-sm">A</span>
        <div className="text-sm"><p className="font-semibold leading-none">Compte Bêta</p><p className="text-xs text-zinc-500 mt-1">abidjan@adreel.app</p></div>
        <Settings className="w-4 h-4 text-zinc-500 ml-auto" />
      </div>
    </aside>
  );
}
