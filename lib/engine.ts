import type { Scene, StudioConfig } from "./types";

function extractName(cfg: StudioConfig): string {
  const v = cfg.sourceValue.trim();
  if (!v) return "Mon Produit";
  if (cfg.sourceType === "url") {
    try {
      const u = new URL(v.startsWith("http") ? v : "https://" + v);
      const host = u.hostname.replace("www.", "").split(".")[0];
      const path = u.pathname.split("/").filter(Boolean)[0];
      const raw = path || host;
      return raw.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 40) || "Mon Produit";
    } catch {
      return v.slice(0, 40);
    }
  }
  if (cfg.sourceType === "saas") {
    const first = v.split("\n")[0].slice(0, 50);
    return first || "Mon SaaS";
  }
  return v.split("\n")[0].slice(0, 50) || "Mon Produit";
}

export function generateProject(cfg: StudioConfig): { name: string; scenes: Scene[]; script: string } {
  const name = extractName(cfg);
  const cta = cfg.cta || "Découvrir maintenant";
  const total = cfg.duration;
  const per = Math.max(3, Math.round(total / 4));

  const scripts: Record<string, Scene[]> = {
    ugc: [
      { id: 1, title: "Hook 3 secondes", text: `Attends, tu dois voir ça… J'ai testé ${name} et je suis choquée du résultat !`, caption: "Attends, tu dois voir ça 😱", duration: per, visual: "🤳 Face caméra", gradient: "from-violet-600 to-fuchsia-500" },
      { id: 2, title: "Le problème", text: `Avant, j'avais le même problème que toi. Rien ne marchait, j'en avais marre.`, caption: "Avant, j'en avais marre…", duration: per, visual: "😩 Avant", gradient: "from-zinc-700 to-zinc-900" },
      { id: 3, title: "La découverte", text: `Puis j'ai découvert ${name}. Dès la première utilisation, j'ai vu la différence.`, caption: "Puis j'ai découvert ça ✨", duration: per, visual: "✨ Découverte", gradient: "from-amber-500 to-orange-600" },
      { id: 4, title: "Résultat + CTA", text: `Regarde le résultat ! Si tu hésites encore, fonce. ${cta} — lien en bio !`, caption: `${cta} 👇`, duration: per, visual: "🔥 Résultat", gradient: "from-emerald-500 to-teal-600" },
    ],
    premium: [
      { id: 1, title: "Ouverture cinématique", text: `${name}. Une nouvelle expérience.`, caption: name.toUpperCase(), duration: per, visual: "🎬 Plan large", gradient: "from-zinc-900 to-violet-900" },
      { id: 2, title: "Détail produit", text: `Chaque détail a été pensé pour vous. Qualité, performance, élégance.`, caption: "Qualité • Performance • Élégance", duration: per, visual: "🔍 Macro", gradient: "from-zinc-800 to-zinc-950" },
      { id: 3, title: "Usage réel", text: `Dans votre quotidien, ${name} devient indispensable.`, caption: "Votre quotidien, sublimé", duration: per, visual: "🌆 Lifestyle", gradient: "from-indigo-600 to-violet-800" },
      { id: 4, title: "Signature + CTA", text: `${name}. ${cta}.`, caption: `${cta} →`, duration: per, visual: "🏆 Signature", gradient: "from-violet-600 to-fuchsia-600" },
    ],
    "avant-apres": [
      { id: 1, title: "Avant", text: `Avant ${name}… c'était compliqué, lent, frustrant.`, caption: "AVANT 😩", duration: per, visual: "😩 Avant", gradient: "from-red-500 to-zinc-800" },
      { id: 2, title: "Pendant", text: `Avec ${name}, tout change en quelques secondes.`, caption: "PENDANT ⚡", duration: per, visual: "⚡ Pendant", gradient: "from-amber-500 to-orange-600" },
      { id: 3, title: "Après", text: `Après ? Regarde toi-même. Le résultat parle de lui-même.`, caption: "APRÈS ✨", duration: per, visual: "✨ Après", gradient: "from-emerald-500 to-teal-600" },
      { id: 4, title: "Preuve + CTA", text: `Des milliers de clients ont déjà choisi ${name}. ${cta} !`, caption: `${cta} 🔥`, duration: per, visual: "✅ Preuve", gradient: "from-blue-600 to-cyan-500" },
    ],
    saas: [
      { id: 1, title: "Hook SaaS", text: `Et si vous pouviez tout faire 10x plus vite ? Découvrez ${name}.`, caption: "10x plus vite 🚀", duration: per, visual: "🚀 Dashboard", gradient: "from-blue-600 to-cyan-500" },
      { id: 2, title: "Le problème", text: `Perdre des heures sur des tâches répétitives, c'est fini.`, caption: "Fini les tâches répétitives", duration: per, visual: "⏰ Gain de temps", gradient: "from-zinc-700 to-zinc-900" },
      { id: 3, title: "La solution", text: `${name} automatise, simplifie et booste votre productivité dès le premier jour.`, caption: "Automatisez tout ⚡", duration: per, visual: "⚙️ Automatisation", gradient: "from-violet-600 to-indigo-600" },
      { id: 4, title: "CTA Essai gratuit", text: `Essai gratuit, sans carte bancaire. ${cta} !`, caption: `Essai gratuit → ${cta}`, duration: per, visual: "🎁 Essai gratuit", gradient: "from-emerald-500 to-teal-600" },
    ],
    temoignage: [
      { id: 1, title: "Accroche témoignage", text: `Je m'appelle Sarah, et je voulais partager mon expérience avec ${name}.`, caption: "Mon expérience avec " + name, duration: per, visual: "💬 Témoignage", gradient: "from-amber-500 to-orange-600" },
      { id: 2, title: "L'histoire", text: `Au début, j'étais sceptique. Mais après quelques jours, j'ai été bluffée.`, caption: "Au début, j'étais sceptique…", duration: per, visual: "🤔 Sceptique", gradient: "from-zinc-700 to-zinc-900" },
      { id: 3, title: "Le résultat", text: `Aujourd'hui, je ne peux plus m'en passer. La qualité est incroyable.`, caption: "Je ne peux plus m'en passer ❤️", duration: per, visual: "❤️ Satisfait", gradient: "from-pink-500 to-rose-600" },
      { id: 4, title: "Recommandation + CTA", text: `Si vous hésitez, essayez. ${cta} — vous ne serez pas déçu !`, caption: `${cta} 💯`, duration: per, visual: "👍 Recommande", gradient: "from-emerald-500 to-teal-600" },
    ],
  };

  const scenes = scripts[cfg.style] || scripts.ugc;
  const script = scenes.map((s, i) => `[Scène ${i + 1} — ${s.title}]\n${s.text}`).join("\n\n");
  return { name, scenes, script };
}

export const GENERATION_STEPS = [
  { label: "Analyse du produit / URL", icon: "🔍" },
  { label: "Écriture du script publicitaire", icon: "✍️" },
  { label: "Génération de la voix off IA", icon: "🎙️" },
  { label: "Création des visuels IA", icon: "🎨" },
  { label: "Montage & sous-titres auto", icon: "✂️" },
  { label: "Ajout de la musique", icon: "🎵" },
  { label: "Rendu haute qualité 4K", icon: "🎬" },
];
