import type { Scene, SiteAnalysis, StudioConfig } from "./types";

function truncateWords(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max).replace(/\s+\S*$/, "").trim();
  return (cut || t.slice(0, max)).trim();
}

/** "Shop — Best product | Brand" -> "Shop — Best product" (first segment) */
function cleanSegment(t: string): string {
  if (!t) return "";
  let s = t.split(/\s+[|•·]\s+/)[0].split(/\s+[–—]\s+/)[0].split(/\s+-\s+/)[0].trim();
  s = s.replace(/^(accueil|home|welcome|bienvenue)\D{0,3}$/i, "").trim();
  if (s.split(/\s+/).length > 7) s = truncateWords(s, 48);
  return truncateWords(s, 48);
}

function analysisName(cfg: StudioConfig, a: SiteAnalysis): string {
  const titleSeg = cleanSegment(a.title);
  const siteSeg = cleanSegment(a.siteName);
  const ordered = cfg.style === "saas" ? [siteSeg, titleSeg] : [titleSeg, siteSeg];
  for (const c of ordered) {
    if (c && c.length >= 2 && !/^(accueil|home|welcome|bienvenue)$/i.test(c)) return c;
  }
  return "";
}

function firstSentence(text: string, max = 180): string {
  if (!text) return "";
  const parts = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30);
  const s = parts[0] || text.trim();
  return truncateWords(s, max);
}

function extractName(cfg: StudioConfig, analysis?: SiteAnalysis | null): string {
  if (analysis) {
    const n = analysisName(cfg, analysis);
    if (n) return n;
  }
  const v = cfg.sourceValue.trim();
  if (!v) return cfg.style === "saas" ? "Mon SaaS" : "Mon Produit";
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
    const first = v.split("\n")[0];
    const seg = cleanSegment(first);
    if (seg && seg.length >= 2 && seg.split(/\s+/).length <= 7) return seg;
    return truncateWords(first.replace(/^https?:\/\/[^\s]+/, "").trim(), 40) || "Mon SaaS";
  }
  return cleanSegment(v.split("\n")[0]) || v.split("\n")[0].slice(0, 50) || "Mon Produit";
}

export interface AiScriptOverride {
  name?: string;
  scenes: { title: string; text: string; caption: string }[];
  provider: string;
}

export function generateProject(
  cfg: StudioConfig,
  analysis?: SiteAnalysis | null,
  aiScript?: AiScriptOverride | null
): { name: string; scenes: Scene[]; script: string } {
  const aiName = aiScript?.name ? truncateWords(aiScript.name, 48) : "";
  const name = aiName || extractName(cfg, analysis);
  const cta = cfg.cta || "Découvrir maintenant";
  const total = cfg.duration;
  const per = Math.max(3, Math.round(total / 4));

  // Real content pulled from the user's website (when available)
  let descSentence = analysis ? firstSentence(analysis.description || analysis.textPreview) : "";
  // Avoid "Découvrez AdReel. AdReel transforme…" repetitions
  if (descSentence && name && descSentence.toLowerCase().startsWith(name.toLowerCase())) {
    const stripped = descSentence.slice(name.length).replace(/^[\s:—\-–]+/, "").trim();
    if (stripped.length >= 20) descSentence = stripped.charAt(0).toUpperCase() + stripped.slice(1);
  }
  const GENERIC_HEADING = /^(tout ce dont|fonctionnalités|features|tarifs?|pricing|comment ça marche|how it works|faq|questions|notre|nos |votre |vos |bienvenue|welcome|accueil|home)\b/i;
  const cleanedHeadings = (analysis?.headings || [])
    .map((h) => h.replace(/^\d+\.\s*/, "").replace(/\s+/g, " ").trim())
    .filter((h) => h.length >= 4 && h.toLowerCase() !== name.toLowerCase() && !GENERIC_HEADING.test(h));
  // Prefer short, concrete feature headings (the real benefits) over long hero titles
  const preferred = cleanedHeadings.filter((h) => h.length >= 15 && h.length <= 85);
  const rest = cleanedHeadings.filter((h) => !(h.length >= 15 && h.length <= 85));
  const benefits = [...preferred, ...rest].filter((h, i, arr) => arr.findIndex((x) => x.toLowerCase() === h.toLowerCase()) === i);
  const benefitSpoken = benefits.slice(0, 3).join(", ");
  const benefitLine = benefitSpoken ? ` Concrètement : ${benefitSpoken}.` : "";
  const cap = (i: number, fallback: string) => truncateWords(benefits[i] || fallback, 46);

  const scripts: Record<string, Scene[]> = {
    ugc: [
      { id: 1, title: "Hook 3 secondes", text: `Attends, tu dois voir ça… J'ai testé ${name} et je suis choquée du résultat !`, caption: cap(0, `J'ai testé ${name} 😱`), duration: per, visual: "🤳 Face caméra", gradient: "from-violet-600 to-fuchsia-500" },
      { id: 2, title: "Le problème", text: descSentence ? `Avant, je cherchais une vraie solution. ${descSentence}` : `Avant, j'avais le même problème que toi. Rien ne marchait, j'en avais marre.`, caption: "Avant, j'en avais marre…", duration: per, visual: "😩 Avant", gradient: "from-zinc-700 to-zinc-900" },
      { id: 3, title: "La découverte", text: `Puis j'ai découvert ${name}.${benefitLine || " Dès la première utilisation, j'ai vu la différence."}`, caption: cap(1, "Puis j'ai découvert ça ✨"), duration: per, visual: "✨ Découverte", gradient: "from-amber-500 to-orange-600" },
      { id: 4, title: "Résultat + CTA", text: `Regarde le résultat ! Si tu hésites encore, fonce. ${cta} — lien en bio !`, caption: `${cta} 👇`, duration: per, visual: "🔥 Résultat", gradient: "from-emerald-500 to-teal-600" },
    ],
    premium: [
      { id: 1, title: "Ouverture cinématique", text: `${name}. Une nouvelle expérience.`, caption: name.toUpperCase(), duration: per, visual: "🎬 Plan large", gradient: "from-zinc-900 to-violet-900" },
      { id: 2, title: "Détail produit", text: descSentence || `Chaque détail a été pensé pour vous. Qualité, performance, élégance.`, caption: cap(0, "Qualité • Performance • Élégance"), duration: per, visual: "🔍 Macro", gradient: "from-zinc-800 to-zinc-950" },
      { id: 3, title: "Usage réel", text: benefitSpoken ? `Au quotidien, ce qui change tout : ${benefitSpoken}.` : `Dans votre quotidien, ${name} devient indispensable.`, caption: cap(1, "Votre quotidien, sublimé"), duration: per, visual: "🌆 Lifestyle", gradient: "from-indigo-600 to-violet-800" },
      { id: 4, title: "Signature + CTA", text: `${name}. ${cta}.`, caption: `${cta} →`, duration: per, visual: "🏆 Signature", gradient: "from-violet-600 to-fuchsia-600" },
    ],
    "avant-apres": [
      { id: 1, title: "Avant", text: `Avant ${name}… c'était compliqué, lent, frustrant.`, caption: "AVANT 😩", duration: per, visual: "😩 Avant", gradient: "from-red-500 to-zinc-800" },
      { id: 2, title: "Pendant", text: descSentence ? `Avec ${name}, tout change : ${descSentence}` : `Avec ${name}, tout change en quelques secondes.`, caption: cap(0, "PENDANT ⚡"), duration: per, visual: "⚡ Pendant", gradient: "from-amber-500 to-orange-600" },
      { id: 3, title: "Après", text: benefitSpoken ? `Après ? ${benefitSpoken}. Le résultat parle de lui-même.` : `Après ? Regarde toi-même. Le résultat parle de lui-même.`, caption: cap(1, "APRÈS ✨"), duration: per, visual: "✨ Après", gradient: "from-emerald-500 to-teal-600" },
      { id: 4, title: "Preuve + CTA", text: `Des milliers de clients ont déjà choisi ${name}. ${cta} !`, caption: `${cta} 🔥`, duration: per, visual: "✅ Preuve", gradient: "from-blue-600 to-cyan-500" },
    ],
    saas: [
      { id: 1, title: "Hook SaaS", text: descSentence ? `Découvrez ${name}. ${descSentence}` : `Et si vous pouviez tout faire 10x plus vite ? Découvrez ${name}.`, caption: cap(0, "10x plus vite 🚀"), duration: per, visual: "🚀 Dashboard", gradient: "from-blue-600 to-cyan-500" },
      { id: 2, title: "Le problème", text: `Gérer son activité à la main, avec des calculs, des oublis et des relances jamais envoyées… c'est fini.`, caption: "Fini les oublis et les calculs à la main", duration: per, visual: "⏰ Gain de temps", gradient: "from-zinc-700 to-zinc-900" },
      { id: 3, title: "La solution", text: benefitSpoken ? `${name} réunit l'essentiel : ${benefitSpoken}.` : `${name} automatise, simplifie et booste votre productivité dès le premier jour.`, caption: cap(1, "Automatisez tout ⚡"), duration: per, visual: "⚙️ Automatisation", gradient: "from-violet-600 to-indigo-600" },
      { id: 4, title: "CTA Essai gratuit", text: `Essai gratuit, sans carte bancaire. ${cta} !`, caption: `Essai gratuit → ${cta}`, duration: per, visual: "🎁 Essai gratuit", gradient: "from-emerald-500 to-teal-600" },
    ],
    temoignage: [
      { id: 1, title: "Accroche témoignage", text: `Je m'appelle Sarah, et je voulais partager mon expérience avec ${name}.`, caption: cap(0, "Mon expérience avec " + name), duration: per, visual: "💬 Témoignage", gradient: "from-amber-500 to-orange-600" },
      { id: 2, title: "L'histoire", text: descSentence ? `Au début, j'étais sceptique. Puis j'ai compris ce que ${name} fait vraiment : ${descSentence}` : `Au début, j'étais sceptique. Mais après quelques jours, j'ai été bluffée.`, caption: "Au début, j'étais sceptique…", duration: per, visual: "🤔 Sceptique", gradient: "from-zinc-700 to-zinc-900" },
      { id: 3, title: "Le résultat", text: benefitSpoken ? `Aujourd'hui, je ne peux plus m'en passer : ${benefitSpoken}.` : `Aujourd'hui, je ne peux plus m'en passer. La qualité est incroyable.`, caption: cap(1, "Je ne peux plus m'en passer ❤️"), duration: per, visual: "❤️ Satisfait", gradient: "from-pink-500 to-rose-600" },
      { id: 4, title: "Recommandation + CTA", text: `Si vous hésitez, essayez. ${cta} — vous ne serez pas déçu !`, caption: `${cta} 💯`, duration: per, visual: "👍 Recommande", gradient: "from-emerald-500 to-teal-600" },
    ],
  };

  const base = scripts[cfg.style] || scripts.ugc;
  const siteImgs = cfg.useSiteImages === false ? [] : analysis?.images || [];
  const uploadedImgs = cfg.images?.length
    ? cfg.images
    : cfg.imageUrl && /^data:image\//i.test(cfg.imageUrl)
      ? [cfg.imageUrl]
      : [];
  const stock = cfg.stockVideos || [];
  const scenes: Scene[] = base.map((s, i) => {
    const ai = aiScript?.scenes?.[i];
    const withText: Scene = ai
      ? { ...s, title: ai.title || s.title, text: ai.text || s.text, caption: ai.caption || s.caption }
      : s;
    // Priority: user's uploaded captures > stock video (poster+video) > site images
    if (uploadedImgs.length) {
      return { ...withText, imageUrl: uploadedImgs[i % uploadedImgs.length] };
    }
    if (stock.length) {
      const clip = stock[i % stock.length];
      return { ...withText, imageUrl: clip.poster || undefined, videoUrl: clip.videoUrl || undefined };
    }
    return { ...withText, imageUrl: siteImgs.length ? siteImgs[i % siteImgs.length] : undefined };
  });

  const visuelsCount = scenes.filter((s) => s.imageUrl || s.videoUrl).length;
  const sourceHeader = analysis
    ? `Source analysée : ${analysis.url}\nProduit / SaaS : ${name}${analysis.title ? `\nTitre réel de la page : ${analysis.title}` : ""}${descSentence ? `\nDescription réelle : ${descSentence}` : ""}\n`
    : `Produit / SaaS : ${name}\n`;
  const header =
    sourceHeader +
    `${aiScript ? `Script : généré par ${aiScript.provider} à partir du contenu réel ci-dessus\n` : ""}` +
    `Visuels utilisés dans le montage : ${visuelsCount}/${scenes.length} scènes (${uploadedImgs.length} capture${uploadedImgs.length > 1 ? "s" : ""} uploadée${uploadedImgs.length > 1 ? "s" : ""}, ${stock.length} vidéo${stock.length > 1 ? "s" : ""} stock Pexels, ${siteImgs.length} image${siteImgs.length > 1 ? "s" : ""} du site)\n\n`;
  const script =
    header +
    scenes
      .map((s, i) => `[Scène ${i + 1} — ${s.title}]${s.videoUrl ? " (vidéo stock Pexels)" : s.imageUrl ? " (image)" : ""}\n${s.text}`)
      .join("\n\n");
  return { name, scenes, script };
}

export const GENERATION_STEPS = [
  { label: "Analyse du site : titre, texte et images réels", icon: "🔍" },
  { label: "Écriture du script publicitaire", icon: "✍️" },
  { label: "Génération de la voix off IA", icon: "🎙️" },
  { label: "Création des visuels IA", icon: "🎨" },
  { label: "Montage & sous-titres auto", icon: "✂️" },
  { label: "Ajout de la musique", icon: "🎵" },
  { label: "Export MP4 HD", icon: "🎬" },
];
