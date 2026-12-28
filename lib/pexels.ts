import type { StockClip } from "./types";

/**
 * Pexels API — free key required (https://www.pexels.com/api/).
 * Free tier: 200 requests/hour, 20,000/month. Attribution to the
 * videographer is displayed in the app ("Vidéo : Prénom / Pexels").
 * Called directly from the browser with the user's OWN key.
 */

function pickVideoFile(files: any[]): string {
  if (!Array.isArray(files)) return "";
  const mp4s = files.filter((f) => f && typeof f.link === "string" && /mp4/i.test(f.file_type || f.link));
  if (!mp4s.length) return "";
  const hd = mp4s.filter((f) => (f.width || 0) <= 1920);
  const pool = hd.length ? hd : mp4s;
  pool.sort((a, b) => Math.abs((a.width || 0) - 1080) - Math.abs((b.width || 0) - 1080));
  return pool[0].link as string;
}

export async function searchPexelsVideos(args: {
  apiKey: string;
  query: string;
  orientation: "portrait" | "landscape" | "square";
  perPage?: number;
}): Promise<StockClip[]> {
  const { apiKey, query, orientation, perPage = 6 } = args;
  const q = query.trim();
  if (!q) throw new Error("Écris un mot-clé (ex : « boutique paiement mobile ») puis lance la recherche.");
  if (!apiKey.trim()) throw new Error("Ajoute d'abord ta clé Pexels gratuite dans « Mes clés gratuites » (ci-dessus).");

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 20000);
  let res: Response;
  try {
    res = await fetch(
      `https://api.pexels.com/v1/videos/search?query=${encodeURIComponent(q)}&orientation=${orientation}&per_page=${perPage}&size=medium`,
      {
        signal: ctrl.signal,
        headers: { Authorization: apiKey.trim() },
      }
    );
  } catch (e) {
    clearTimeout(timeout);
    throw new Error(
      (e as Error)?.name === "AbortError"
        ? "Pexels a mis trop de temps à répondre. Réessaie."
        : "Impossible de joindre Pexels depuis ce navigateur. Vérifie ta connexion."
    );
  }
  clearTimeout(timeout);

  if (res.status === 401 || res.status === 403) {
    throw new Error("Clé Pexels refusée. Vérifie la clé copiée depuis pexels.com/api (sans espace en trop), puis enregistre à nouveau.");
  }
  if (res.status === 429) {
    throw new Error("Limite gratuite Pexels atteinte (200 recherches/heure). Réessaie un peu plus tard.");
  }
  if (!res.ok) throw new Error(`Pexels indisponible (HTTP ${res.status}). Réessaie dans un instant.`);

  const data = await res.json().catch(() => null);
  const videos: any[] = Array.isArray(data?.videos) ? data.videos : [];
  const clips: StockClip[] = [];
  for (const v of videos) {
    const url = pickVideoFile(v?.video_files || []);
    if (!url || !v?.image) continue;
    clips.push({
      id: Number(v.id) || clips.length,
      videoUrl: url,
      poster: String(v.image),
      duration: Number(v.duration) || 0,
      photographer: String(v?.user?.name || "Pexels"),
      width: Number(v.width) || 0,
      height: Number(v.height) || 0,
      source: "pexels" as const,
    });
    if (clips.length >= perPage) break;
  }
  return clips;
}

/** English-ish search terms work best on Pexels; combine style context + product words. */
export function deriveStockQuery(args: {
  productName: string;
  style: string;
  headings?: string[];
}): string {
  const styleTerms: Record<string, string> = {
    ugc: "person holding product smartphone smiling",
    premium: "luxury product cinematic close up",
    "avant-apres": "transformation result happy",
    saas: "business team laptop dashboard office",
    temoignage: "happy customer portrait smiling",
  };
  const headingWords = (args.headings || [])
    .slice(0, 2)
    .join(" ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 4)
    .join(" ");
  const base = headingWords || args.productName;
  return `${base} ${styleTerms[args.style] || ""}`.replace(/\s+/g, " ").trim().slice(0, 80);
}
