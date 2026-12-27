"use client";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { Sparkles, Play, ArrowRight, Link2, Image as ImageIcon, Rocket, Mic, Music, Captions, Zap, ShieldCheck, Star, Check, Wand2, MonitorPlay } from "lucide-react";
import { DEMO_PROJECTS, STYLE_META } from "@/lib/templates";
import { useState } from "react";

const marquee = ["UGC Produit", "Pub Premium HD", "Avant / Après", "Promo SaaS", "Témoignage", "TikTok Shop", "Reels", "YouTube Ads"];

export default function Home() {
  const [url, setUrl] = useState("");
  return (
    <div className="min-h-screen bg-[#07070B]">
      <Navbar />
      {/* HERO */}
      <section className="pt-28 pb-10 px-5 relative overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-violet-600/25 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-20 right-0 w-[400px] h-[300px] bg-[#C6FF3E]/10 blur-[100px] rounded-full pointer-events-none" />
        <div className="max-w-7xl mx-auto relative">
          <div className="text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 glass rounded-full px-3.5 py-1.5 text-xs font-semibold text-zinc-300">
              <Sparkles className="w-3.5 h-3.5 text-[#C6FF3E]" /> Pack 0 € : analyse du site + script IA (Gemini) + vidéos stock (Pexels)
            </span>
            <h1 className="font-display font-bold text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-tight mt-6">
              Crée des pubs vidéo<br /><span className="text-gradient">qui vendent.</span><br />En 60 secondes.
            </h1>
            <p className="text-zinc-400 text-lg mt-5 leading-relaxed">
              Colle l'URL de ton produit, uploade tes captures, ou décris ton SaaS. AdReel analyse ton vrai site, écrit le script, assemble tes visuels et vidéos stock, puis exporte un MP4 HD prêt pour TikTok, Reels et YouTube.
            </p>
          </div>

          {/* Quick generator */}
          <div className="max-w-2xl mx-auto mt-9 glass rounded-3xl p-2 flex flex-col sm:flex-row gap-2 shadow-2xl shadow-violet-900/30">
            <div className="flex items-center gap-2 flex-1 px-3">
              <Link2 className="w-5 h-5 text-zinc-500 shrink-0" />
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Colle ton lien produit… ex: amazon.fr/… ou ton SaaS" className="w-full bg-transparent py-3.5 text-sm placeholder:text-zinc-500 border-0" />
            </div>
            <Link href={url ? `/studio?url=${encodeURIComponent(url)}` : "/studio"} className="bg-[#C6FF3E] text-black font-bold text-sm px-6 py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-white transition shrink-0">
              <Wand2 className="w-4 h-4" /> Générer ma pub
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-4 text-xs text-zinc-500">
            <span className="flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5" /> ou uploade image / vidéo</span>
            <span>•</span><span>🚀 ou décris ton SaaS</span><span>•</span><span>🎙️ voix off au choix</span><span>•</span><span>🎵 musique incluse</span>
          </div>

          {/* Demo cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-12">
            {DEMO_PROJECTS.map((p, i) => (
              <Link key={p.name} href="/studio" className={`group rounded-3xl overflow-hidden border border-white/10 bg-panel hover:border-violet-500/50 transition ${i % 2 ? "lg:translate-y-4" : ""}`}>
                <div className={`h-44 bg-gradient-to-br ${p.gradient} relative grid place-items-center`}>
                  <span className="text-6xl animate-floaty">{p.emoji}</span>
                  <span className="absolute top-3 left-3 text-[10px] font-bold bg-black/60 backdrop-blur px-2 py-1 rounded-full">{STYLE_META[p.style].label}</span>
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-[#C6FF3E] text-black px-2 py-1 rounded-full">{p.format}</span>
                  <span className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition bg-black/30">
                    <span className="w-12 h-12 rounded-full bg-white text-black grid place-items-center"><Play className="w-5 h-5 fill-black ml-0.5" /></span>
                  </span>
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div><p className="font-semibold text-sm">{p.name}</p><p className="text-xs text-zinc-500 mt-0.5">👁 {p.views} vues • CTR {p.ctr}</p></div>
                  <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-[#C6FF3E] group-hover:translate-x-1 transition" />
                </div>
              </Link>
            ))}
          </div>

          {/* Marquee */}
          <div className="mt-14 overflow-hidden border-y border-white/10 py-3.5 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
            <div className="flex gap-8 whitespace-nowrap animate-marquee w-max">
              {[...marquee, ...marquee].map((m, i) => <span key={i} className="text-sm font-semibold text-zinc-500 flex items-center gap-8">{m} <span className="text-[#C6FF3E]">✦</span></span>)}
            </div>
          </div>
        </div>
      </section>

      {/* COMMENT */}
      <section id="comment" className="px-5 py-16">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-xs font-bold tracking-[0.2em] text-[#C6FF3E]">COMMENT ÇA MARCHE</p>
          <h2 className="font-display font-bold text-4xl text-center mt-3">3 étapes. Zéro compétence vidéo.</h2>
          <div className="grid md:grid-cols-3 gap-4 mt-10">
            {[
              { n: "01", icon: Link2, t: "Colle ton produit", d: "URL e-commerce, photo, vidéo, ou description de ton SaaS. L'IA analyse tout en quelques secondes." },
              { n: "02", icon: Mic, t: "Choisis voix & musique", d: "Voix off IA (jeune, pro, cinéma…), musique tendance, sous-titres auto, format 9:16 / 16:9 / 1:1." },
              { n: "03", icon: MonitorPlay, t: "Publie partout", d: "Vidéo haute qualité prête à télécharger. TikTok, Reels, YouTube Ads, Meta — en un clic." },
            ].map((s) => (
              <div key={s.n} className="glass rounded-3xl p-6">
                <div className="flex items-center justify-between"><span className="w-11 h-11 rounded-2xl bg-violet-600/20 border border-violet-500/30 grid place-items-center"><s.icon className="w-5 h-5 text-violet-300" /></span><span className="font-display font-bold text-3xl text-white/10">{s.n}</span></div>
                <h3 className="font-bold text-lg mt-4">{s.t}</h3><p className="text-sm text-zinc-400 mt-2 leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TEMPLATES */}
      <section id="templates" className="px-5 py-16 bg-[#0B0B12] border-y border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-xs font-bold tracking-[0.2em] text-[#C6FF3E]">TEMPLATES IA</p><h2 className="font-display font-bold text-4xl mt-2">Tous les formats qui convertissent</h2></div>
            <Link href="/studio" className="flex items-center gap-2 bg-white text-black font-bold text-sm px-5 py-3 rounded-full hover:bg-[#C6FF3E] transition">Ouvrir le Studio <ArrowRight className="w-4 h-4" /></Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-8">
            {(Object.keys(STYLE_META) as Array<keyof typeof STYLE_META>).map((k) => (
              <Link key={k} href={`/studio?style=${k}`} className="group rounded-3xl overflow-hidden border border-white/10 bg-black hover:border-violet-500/60 transition">
                <div className={`h-36 bg-gradient-to-br ${STYLE_META[k].gradient} grid place-items-center relative`}>
                  <span className="text-5xl group-hover:scale-110 transition">{STYLE_META[k].emoji}</span>
                  <span className="absolute top-3 left-3 text-[10px] font-bold bg-black/60 px-2 py-1 rounded-full">{STYLE_META[k].badge}</span>
                </div>
                <div className="p-4"><p className="font-bold">{STYLE_META[k].label}</p><p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">{STYLE_META[k].desc}</p></div>
              </Link>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-4 mt-10">
            {[
              { icon: Zap, t: "Ultra rapide", d: "Script, voix, visuels et montage en moins de 60 secondes." },
              { icon: Captions, t: "Sous-titres auto", d: "85% des vidéos sont regardées sans son. On s'occupe de tout." },
              { icon: ShieldCheck, t: "Sans watermark", d: "Tes vidéos t'appartiennent. Qualité pro, droits inclus." },
            ].map((f) => (
              <div key={f.t} className="flex gap-3.5 glass rounded-2xl p-5"><span className="w-10 h-10 shrink-0 rounded-xl bg-[#C6FF3E]/15 border border-[#C6FF3E]/30 grid place-items-center"><f.icon className="w-5 h-5 text-[#C6FF3E]" /></span><div><p className="font-bold text-sm">{f.t}</p><p className="text-xs text-zinc-400 mt-1 leading-relaxed">{f.d}</p></div></div>
            ))}
          </div>
        </div>
      </section>

      {/* SOCIAL PROOF + CTA */}
      <section className="px-5 py-16">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { q: "« J'ai généré 12 pubs en une soirée. 3 d'entre elles ont dépassé 100k vues sur TikTok. »", n: "Awa K.", r: "E-commerçante, Abidjan", s: 5 },
              { q: "« On a remplacé notre studio vidéo pour les pubs produit. AdReel fait le job en 1 minute. »", n: "Mehdi R.", r: "Fondateur SaaS, Paris", s: 5 },
              { q: "« La voix off UGC est bluffante. Mes clients pensent que c'est une vraie influenceuse. »", n: "Léa M.", r: "Freelance UGC, Lyon", s: 5 },
            ].map((t) => (
              <div key={t.n} className="glass rounded-3xl p-6">
                <div className="flex gap-1">{Array.from({ length: t.s }).map((_, i) => <Star key={i} className="w-4 h-4 fill-[#C6FF3E] text-[#C6FF3E]" />)}</div>
                <p className="text-sm text-zinc-300 mt-3 leading-relaxed">{t.q}</p>
                <p className="font-bold text-sm mt-4">{t.n}</p><p className="text-xs text-zinc-500">{t.r}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-[2rem] bg-gradient-to-br from-violet-700 via-violet-600 to-fuchsia-600 p-8 sm:p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 1px)", backgroundSize: "22px 22px" }} />
            <div className="relative">
              <Rocket className="w-10 h-10 mx-auto text-[#C6FF3E]" />
              <h2 className="font-display font-bold text-4xl sm:text-5xl mt-4">Ta première pub est gratuite.<br />Sans carte bancaire.</h2>
              <p className="text-violet-100 mt-3">MVP Bêta — vidéos illimitées pour les premiers utilisateurs.</p>
              <Link href="/studio" className="inline-flex items-center gap-2 bg-[#C6FF3E] text-black font-bold px-8 py-4 rounded-full mt-7 hover:bg-white transition text-base">
                <Sparkles className="w-5 h-5" /> Créer ma première vidéo <ArrowRight className="w-5 h-5" />
              </Link>
              <div className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 mt-5 text-xs text-violet-100">
                {["Sans watermark", "Export MP4 HD", "Voix off IA", "Musique incluse"].map((x) => <span key={x} className="flex items-center gap-1"><Check className="w-3.5 h-3.5" /> {x}</span>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
          <p>© 2026 AdReel — Crée des vidéos publicitaires IA haute qualité.</p>
          <p>Fait avec ❤️ pour les e-commerçants & SaaS</p>
        </div>
      </footer>
    </div>
  );
}
