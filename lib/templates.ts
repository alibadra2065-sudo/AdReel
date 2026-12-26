import type { AdStyle } from "./types";

export const STYLE_META: Record<AdStyle, { label: string; desc: string; emoji: string; badge: string; gradient: string }> = {
  ugc: { label: "UGC Produit", desc: "Faux avis client face caméra, ultra authentique, parfait TikTok / Reels", emoji: "🤳", badge: "Top conversion", gradient: "from-violet-600 to-fuchsia-500" },
  premium: { label: "Pub Premium", desc: "Style pub TV / Apple : plans cinématiques, voix pro, rendu haut de gamme", emoji: "🎬", badge: "Qualité HD", gradient: "from-zinc-900 to-violet-900" },
  "avant-apres": { label: "Avant / Après", desc: "Problème → solution → transformation visible en 3 secondes", emoji: "✨", badge: "Viral", gradient: "from-emerald-500 to-teal-600" },
  saas: { label: "Promo SaaS", desc: "Démo produit, bénéfices, interface, appel à l'action essai gratuit", emoji: "🚀", badge: "Pour SaaS", gradient: "from-blue-600 to-cyan-500" },
  temoignage: { label: "Témoignage", desc: "Client satisfait qui raconte son expérience et recommande", emoji: "💬", badge: "Confiance", gradient: "from-amber-500 to-orange-600" },
};

export const VOICES = [
  { id: "femme-jeune" as const, label: "Léa — Femme jeune", desc: "Énergique, TikTok, UGC", pitch: 1.15, rate: 1.05 },
  { id: "homme-pro" as const, label: "Hugo — Homme pro", desc: "Clair, vendeur, e-commerce", pitch: 0.95, rate: 1.0 },
  { id: "homme-energetique" as const, label: "Karim — Homme énergique", desc: "Dynamique, sport, promo", pitch: 1.0, rate: 1.12 },
  { id: "femme-premium" as const, label: "Sofia — Femme premium", desc: "Élégante, luxe, beauté", pitch: 1.05, rate: 0.95 },
  { id: "voix-off-cinema" as const, label: "Narrateur Cinéma", desc: "Voix off grave, pub TV", pitch: 0.85, rate: 0.92 },
];

export const MUSICS = [
  { id: "pop" as const, label: "Pop tendance", bpm: "120 BPM" },
  { id: "electro" as const, label: "Électro / Tech", bpm: "128 BPM" },
  { id: "piano" as const, label: "Piano élégant", bpm: "90 BPM" },
  { id: "hiphop" as const, label: "Hip-Hop / Street", bpm: "95 BPM" },
  { id: "aucune" as const, label: "Aucune", bpm: "—" },
];

export const DEMO_PROJECTS = [
  { name: "Sérum Vitamine C — UGC", style: "ugc" as AdStyle, format: "9:16" as const, emoji: "🧴", gradient: "from-amber-400 to-orange-500", views: "48,2k", ctr: "4,8%" },
  { name: "Montre Connectée X2 — Premium", style: "premium" as AdStyle, format: "16:9" as const, emoji: "⌚", gradient: "from-zinc-800 to-violet-900", views: "112k", ctr: "3,9%" },
  { name: "AdReel SaaS — Promo", style: "saas" as AdStyle, format: "9:16" as const, emoji: "🚀", gradient: "from-blue-600 to-cyan-500", views: "23,7k", ctr: "6,1%" },
  { name: "Baskets Runner — Avant/Après", style: "avant-apres" as AdStyle, format: "9:16" as const, emoji: "👟", gradient: "from-emerald-500 to-teal-600", views: "89k", ctr: "5,2%" },
  { name: "Parfum Nuit — Témoignage", style: "temoignage" as AdStyle, format: "1:1" as const, emoji: "🌙", gradient: "from-violet-600 to-indigo-800", views: "31k", ctr: "3,4%" },
  { name: "Lampe Ambiance — UGC", style: "ugc" as AdStyle, format: "9:16" as const, emoji: "💡", gradient: "from-yellow-400 to-amber-600", views: "67k", ctr: "4,1%" },
];
