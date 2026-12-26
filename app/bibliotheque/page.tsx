"use client";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import VideoPlayer from "@/components/VideoPlayer";
import ExportMp4Button from "@/components/ExportMp4Button";
import { FolderOpen, Trash2, Download, RefreshCw, Play, Search, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/types";
import { STYLE_META } from "@/lib/templates";

export default function Bibliotheque() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selected, setSelected] = useState<Project | null>(null);
  const [query, setQuery] = useState("");

  const load = () => { try { const raw = localStorage.getItem("adreel-projects"); const arr = raw ? JSON.parse(raw) : []; setProjects(arr); if (arr[0]) setSelected(arr[0]); } catch {} };
  useEffect(() => { load(); }, []);

  const remove = (id: string) => {
    const next = projects.filter((p) => p.id !== id);
    localStorage.setItem("adreel-projects", JSON.stringify(next));
    setProjects(next);
    if (selected?.id === id) setSelected(next[0] || null);
  };

  const filtered = projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));

  const downloadScript = (p: Project) => {
    const blob = new Blob([`ADREEL — ${p.name}\nStyle: ${STYLE_META[p.style].label} | Format: ${p.format} | Durée: ${p.duration}s\n\n${p.script}\n\nCTA: ${p.cta}`], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${p.name.replace(/\s+/g, "-")}-script.txt`; a.click();
  };

  return (
    <div className="min-h-screen flex bg-[#07070B]">
      <Sidebar />
      <main className="flex-1 min-w-0 px-5 sm:px-8 py-8 max-w-6xl mx-auto w-full">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#C6FF3E]">BIBLIOTHÈQUE</p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl mt-1.5 flex items-center gap-3"><FolderOpen className="w-8 h-8 text-violet-400" /> Mes vidéos</h1>
            <p className="text-sm text-zinc-400 mt-1">{projects.length} vidéo{projects.length > 1 ? "s" : ""} générée{projects.length > 1 ? "s" : ""} avec AdReel</p>
          </div>
          <Link href="/studio" className="bg-[#C6FF3E] text-black font-bold text-sm px-5 py-3 rounded-full hover:bg-white transition">+ Nouvelle vidéo</Link>
        </div>

        {projects.length === 0 ? (
          <div className="glass rounded-3xl p-12 text-center mt-8">
            <p className="text-5xl">🎬</p>
            <h2 className="font-display font-bold text-2xl mt-4">Aucune vidéo pour l'instant</h2>
            <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto">Crée ta première pub IA depuis le Studio : colle une URL produit, choisis voix + musique, et regarde la magie opérer.</p>
            <Link href="/studio" className="inline-flex items-center gap-2 bg-[#C6FF3E] text-black font-bold text-sm px-6 py-3.5 rounded-full mt-6 hover:bg-white transition"><Play className="w-4 h-4 fill-black" /> Créer ma première vidéo</Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_340px] gap-6 mt-7">
            {/* Player */}
            <div>
              {selected ? (
                <div className="glass rounded-3xl p-4 sm:p-5">
                  <VideoPlayer scenes={selected.scenes} format={selected.format} voiceOn={selected.voiceOn} voiceId={selected.voice} musicOn={selected.musicOn} subtitles imageUrl={selected.imageUrl} productName={selected.name} cta={selected.cta} />
                  <div className="flex flex-wrap gap-2 mt-4">
                    <button onClick={() => downloadScript(selected)} className="flex items-center gap-2 bg-white text-black text-sm font-bold px-4 py-2.5 rounded-full hover:bg-[#C6FF3E] transition"><Download className="w-4 h-4" /> Télécharger le script</button>
                    <ExportMp4Button scenes={selected.scenes} format={selected.format} productName={selected.name} cta={selected.cta} className="bg-[#C6FF3E] text-black hover:bg-white" />
                    <Link href="/studio" className="flex items-center gap-2 glass text-sm font-semibold px-4 py-2.5 rounded-full hover:bg-white/10"><RefreshCw className="w-4 h-4" /> Régénérer une variation</Link>
                  </div>
                  <div className="mt-5">
                    <p className="text-xs font-bold tracking-widest text-zinc-500">SCRIPT GÉNÉRÉ</p>
                    <pre className="whitespace-pre-wrap text-sm text-zinc-300 mt-2 leading-relaxed font-sans">{selected.script}</pre>
                  </div>
                </div>
              ) : <p className="text-zinc-500 text-sm">Sélectionne une vidéo à gauche.</p>}
            </div>

            {/* List */}
            <div>
              <div className="flex items-center gap-2 glass rounded-full px-4 py-2.5">
                <Search className="w-4 h-4 text-zinc-500" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher…" className="bg-transparent text-sm w-full border-0" />
              </div>
              <div className="space-y-2.5 mt-4 max-h-[560px] overflow-y-auto pr-1">
                {filtered.map((p) => (
                  <div key={p.id} onClick={() => setSelected(p)} className={`rounded-2xl border p-3 flex gap-3 cursor-pointer transition ${selected?.id === p.id ? "border-violet-500 bg-violet-500/10" : "border-white/10 bg-panel hover:border-white/25"}`}>
                    <div className={`w-16 h-20 rounded-xl bg-gradient-to-br ${STYLE_META[p.style].gradient} grid place-items-center shrink-0 overflow-hidden relative`}>
                      {p.imageUrl || p.scenes?.[0]?.imageUrl ? <img src={p.imageUrl || p.scenes[0].imageUrl} referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover" alt="" /> : <span className="text-2xl">🎬</span>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">{p.name}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{STYLE_META[p.style].label} • {p.format}</p>
                      <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-1"><Clock className="w-3 h-3" /> {p.duration}s • {new Date(p.createdAt).toLocaleDateString("fr-FR")}</p>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); remove(p.id); }} className="self-start text-zinc-500 hover:text-red-400 p-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
