import type { StockClip } from "./types";

/**
 * Pixabay API — free key required (https://pixabay.com/api/docs/).
 * When logged in, your personal key is shown in the docs under
 * "Search Videos → Parameters → key". Free tier ≈ 100 requests / 60 s.
 * Called directly from the browser with the user's OWN key.
 * Returns the same StockClip shape as Pexels so the player/engine/export
 * don't care which provider a clip came from.
 */

function pickVideoFile(videos: any): { url: string; width: number; height: number } | null {
  if (!videos || typeof videos !== "object") return null;
  const variants = ["large", "medium", "small", "tiny"]
    .map((k) => videos[k])
    .filter((v) => v && typeof v.url === "string" && v.url);
  if (!variants.length) return null;
  // Prefer a file close to 1080px wide (good quality without huge downloads),
  // never wider than 1920 when a smaller option exists.
  const hd = variants.filter((v) => (Number(v.width) || 0) <= 1920);
  const pool = hd.length ? hd : variants;
  pool.sort(
    (a, b) =>
      Math.abs((Number(a.width) || 0) - 1080) - Math.abs((Number(b.width) || 0) - 1080)
  );
  const best = pool[0];
  return {
    url: String(best.url),
    width: Number(best.width) || 0,
    height: Number(best.height) || 0,
  };
}

export async function searchPixabayVideos(args: {
  apiKey: string;
  query: string;
  orientation: "portrait" | "landscape" | "square";
  perPage?: number;
}): Promise<StockClip[]> {
  const { apiKey, query, orientation, perPage = 6 } = args;
  const q = query.trim();
  if (!q) throw new Error("Écris un mot-clé (ex : « boutique paiement mobile ») puis lance la recherche.");
  if (!apiKey.trim()) throw new Error("Ajoute d'abord ta clé Pixabay gratuite dans « Mes clés gratuites » (ci-dessus).");

  const pixOrientation = orientation === "portrait" ? "vertical" : orientation === "landscape" ? "horizontal" : "all";
  const params = new URLSearchParams({
    key: apiKey.trim(),
    q,
    video_type: "film",
    orientation: pixOrientation,
    per_page: String(Math.min(24, Math.max(3, perPage * 2))),
    safesearch: "true",
  });

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 20000);
  let res: Response;
  try {
    res = await fetch(`https://pixabay.com/api/videos/?${params.toString()}`, { signal: ctrl.signal });
  } catch (e) {
    clearTimeout(timeout);
    throw new Error(
      (e as Error)?.name === "AbortError"
        ? "Pixabay a mis trop de temps à répondre. Réessaie."
        : "Impossible de joindre Pixabay depuis ce navigateur. Vérifie ta connexion."
    );
  }
  clearTimeout(timeout);

  if (res.status === 400 || res.status === 401 || res.status === 403) {
    throw new Error("Clé Pixabay refusée. Vérifie la clé copiée depuis pixabay.com/api/docs (connecté, rubrique « key »), sans espace en trop.");
  }
  if (res.status === 429) {
    throw new Error("Limite gratuite Pixabay atteinte (100 recherches/minute). Réessaie dans un instant.");
  }
  if (!res.ok) throw new Error(`Pixabay indisponible (HTTP ${res.status}). Réessaie dans un instant.`);

  const data = await res.json().catch(() => null);
  const hits: any[] = Array.isArray(data?.hits) ? data.hits : [];
  const clips: StockClip[] = [];
  for (const hit of hits) {
    const file = pickVideoFile(hit?.videos);
    if (!file) continue;
    const poster =
      (typeof hit?.videos?.large?.thumbnail === "string" && hit.videos.large.thumbnail) ||
      (typeof hit?.videos?.medium?.thumbnail === "string" && hit.videos.medium.thumbnail) ||
      (typeof hit?.picture_id === "string" ? "" : "");
    clips.push({
      id: Number(hit.id) || clips.length,
      videoUrl: file.url,
      poster: String(poster || ""),
      duration: Number(hit.duration) || 0,
      photographer: String(hit?.user || "Pixabay"),
      width: file.width,
      height: file.height,
      source: "pixabay",
    });
    if (clips.length >= perPage) break;
  }
  return clips;
}
