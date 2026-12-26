"use client";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import { Wand2, Eye, MousePointerClick, TrendingUp, Play, Plus, Clock, Sparkles, ArrowUpRight } from "lucide-react";
import { DEMO_PROJECTS, STYLE_META } from "@/lib/templates";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/types";

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => {
    try { const raw = localStorage.getItem("adreel-projects"); if (raw) setProjects(JSON.parse(raw)); } catch {}
  }, []);

  const stats = [
    { label: "Vidéos créées", value: String(projects.length + 12), sub: "+3 cette semaine", icon: Play },
    { label: "Vues totales", value: "284,6k", sub: "+18% vs mois dernier", icon: Eye },
    { label: "CTR moyen", value: "4,7%", sub: "Objectif : 5%", icon: MousePointerClick },
    { label: "Conversions", value: "1 284", sub: "via pubs AdReel", icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen flex bg-[#07070B]">
      <Sidebar />
      <main className="flex-1 min-w-0 px-5 sm:px-8 py-8 max-w-6xl mx-auto w-full">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#C6FF3E]">DASHBOARD</p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl mt-1.5">Bonjour, créateur 👋</h1>
            <p className="text-sm text-zinc-400 mt-1">Voici l'état de tes pubs vidéo IA.</p>
          </div>
          <Link href="/studio" className="flex items-center gap-2 bg-[#C6FF3E] text-black font-bold text-sm px-5 py-3 rounded-full hover:bg-white transition"><Plus className="w-4 h-4" /> Nouvelle vidéo</Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-7">
          {stats.map((s) => (
            <div key={s.label} className="glass rounded-2xl p-4">
              <div className="flex items-center justify-between"><p className="text-xs text-zinc-500 font-medium">{s.label}</p><s.icon className="w-4 h-4 text-violet-400" /></div>
              <p className="font-display font-bold text-2xl mt-2">{s.value}</p>
              <p className="text-[11px] text-[#C6FF3E] mt-1 flex items-center gap-1"><ArrowUpRight className="w-3 h-3" /> {s.sub}</p>
            </div>
          ))}
        </div>

        {/* Quick create */}
        <Link href="/studio" className="mt-5 rounded-3xl bg-gradient-to-r from-violet-700 to-fuchsia-600 p-6 flex flex-wrap items-center gap-5 group">
          <span className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 grid place-items-center shrink-0"><Wand2 className="w-7 h-7" /></span>
          <div className="flex-1 min-w-[200px]">
            <p className="font-display font-bold text-xl">Créer une vidéo publicitaire</p>
            <p className="text-sm text-violet-100 mt-0.5">URL produit, photo, vidéo ou description SaaS → vidéo prête en 60s</p>
          </div>
          <span className="bg-[#C6FF3E] text-black font-bold text-sm px-5 py-3 rounded-full flex items-center gap-2 group-hover:bg-white transition"><Sparkles className="w-4 h-4" /> Ouvrir le Studio</span>
        </Link>

        {/* My projects */}
        <div className="flex items-center justify-between mt-9">
          <h2 className="font-display font-bold text-xl">Mes projets récents</h2>
          <Link href="/bibliotheque" className="text-sm text-zinc-400 hover:text-white flex items-center gap-1">Tout voir <ArrowUpRight className="w-4 h-4" /></Link>
        </div>

        {projects.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {projects.slice(0, 6).map((p) => (
              <Link key={p.id} href="/bibliotheque" className="rounded-3xl overflow-hidden border border-white/10 bg-panel hover:border-violet-500/50 transition">
                <div className={`h-36 bg-gradient-to-br ${STYLE_META[p.style].gradient} grid place-items-center relative`}>
                  {p.imageUrl || p.scenes?.[0]?.imageUrl ? <img src={p.imageUrl || p.scenes[0].imageUrl} referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover" alt="" /> : <span className="text-5xl">🎬</span>}
                  <span className="absolute top-3 left-3 text-[10px] font-bold bg-black/60 px-2 py-1 rounded-full">{STYLE_META[p.style].label}</span>
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-[#C6FF3E] text-black px-2 py-1 rounded-full">{p.format}</span>
                </div>
                <div className="p-4"><p className="font-semibold text-sm truncate">{p.name}</p><p className="text-xs text-zinc-500 mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(p.createdAt).toLocaleDateString("fr-FR")} • {p.duration}s</p></div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {DEMO_PROJECTS.slice(0, 3).map((p) => (
              <Link key={p.name} href="/studio" className="rounded-3xl overflow-hidden border border-white/10 bg-panel hover:border-violet-500/50 transition">
                <div className={`h-36 bg-gradient-to-br ${p.gradient} grid place-items-center relative`}>
                  <span className="text-5xl">{p.emoji}</span>
                  <span className="absolute top-3 left-3 text-[10px] font-bold bg-black/60 px-2 py-1 rounded-full">{STYLE_META[p.style].label}</span>
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-[#C6FF3E] text-black px-2 py-1 rounded-full">{p.format}</span>
                </div>
                <div className="p-4"><p className="font-semibold text-sm">{p.name}</p><p className="text-xs text-zinc-500 mt-1">👁 {p.views} vues • CTR {p.ctr} • Exemple</p></div>
              </Link>
            ))}
          </div>
        )}

        <div className="glass rounded-2xl p-4 mt-6 flex items-center gap-3 text-sm text-zinc-400">
          <Sparkles className="w-5 h-5 text-[#C6FF3E] shrink-0" />
          <p><span className="text-white font-semibold">Astuce :</span> les vidéos UGC 9:16 avec voix off femme jeune obtiennent en moyenne <span className="text-[#C6FF3E] font-semibold">+32% de CTR</span> sur TikTok Shop.</p>
        </div>
      </main>
    </div>
  );
}
