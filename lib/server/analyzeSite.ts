import type { SiteAnalysis } from "../types";

/**
 * Server-side website analyser.
 * Fetches a product / SaaS page and extracts the REAL content:
 * title, Open Graph data, meta description, headings, body text and images.
 * Used by POST /api/analyze so the browser never hits CORS problems.
 */

export class AnalyzeError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function clean(s: string): string {
  return decodeEntities(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function getMeta(html: string, keys: string[]): string {
  for (const key of keys) {
    const esc = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m =
      html.match(new RegExp(`<meta[^>]+(?:property|name)\\s*=\\s*["']${esc}["'][^>]*content\\s*=\\s*["']([^"']*)["']`, "i")) ||
      html.match(new RegExp(`<meta[^>]+content\\s*=\\s*["']([^"']*)["'][^>]*?(?:property|name)\\s*=\\s*["']${esc}["']`, "i"));
    if (m?.[1]) return clean(m[1]);
  }
  return "";
}

function getAttr(tag: string, name: string): string {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "i"));
  return m?.[1] ? decodeEntities(m[1].trim()) : "";
}

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return true;
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [parseInt(m[1], 10), parseInt(m[2], 10)];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

export function normalizeUrl(raw: string): URL {
  const v = raw.trim();
  if (!v || /\s/.test(v)) throw new AnalyzeError("Colle une URL valide, sans espace (ex : https://ton-site.com).", 400);
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  } catch {
    throw new AnalyzeError("Cette URL est invalide. Vérifie le lien puis réessaie.", 400);
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new AnalyzeError("Seules les URL http/https sont acceptées.", 400);
  }
  if (isPrivateHost(u.hostname)) {
    throw new AnalyzeError("Les adresses locales/privées ne peuvent pas être analysées. Utilise l'URL publique de ton site, ou uploade tes images.", 400);
  }
  return u;
}

const BAD_IMAGE_RE = /(logo|icon|sprite|avatar|emoji|placeholder|spinner|tracking|pixel|1x1|blank|loader|facebook|twitter|instagram|linkedin|youtube|tiktok)/i;
const GOOD_IMAGE_RE = /(product|gallery|hero|main|banner|cdn|images?|media|upload|photo|shop|store|item)/i;

function extractImages(html: string, base: string, ogImage: string): string[] {
  const found: { url: string; score: number }[] = [];
  const push = (src: string, context = "") => {
    if (!src || src.startsWith("data:") || src.startsWith("blob:")) return;
    let abs: string;
    try {
      abs = new URL(src, base).href;
    } catch {
      return;
    }
    const cleanAbs = abs.split("#")[0];
    if (BAD_IMAGE_RE.test(cleanAbs) || BAD_IMAGE_RE.test(context)) return;
    if (!/\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(cleanAbs) && cleanAbs !== ogImage) {
      // Many CDNs serve extension-less image URLs; keep them only if they look like images
      if (!/\/(image|images|media|cdn|photo)/i.test(cleanAbs)) return;
    }
    let score = 0;
    if (GOOD_IMAGE_RE.test(cleanAbs)) score += 3;
    if (GOOD_IMAGE_RE.test(context)) score += 2;
    if (cleanAbs === ogImage) score += 10;
    found.push({ url: cleanAbs, score });
  };

  if (ogImage) push(ogImage);

  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  for (const tag of imgTags) {
    const w = parseInt(getAttr(tag, "width"), 10);
    const h = parseInt(getAttr(tag, "height"), 10);
    if ((w > 0 && w < 80) || (h > 0 && h < 80)) continue;
    let src =
      getAttr(tag, "src") ||
      getAttr(tag, "data-src") ||
      getAttr(tag, "data-lazy-src") ||
      getAttr(tag, "data-original");
    if (!src) {
      const srcset = getAttr(tag, "srcset") || getAttr(tag, "data-srcset");
      if (srcset) src = srcset.split(",").map((p) => p.trim().split(/\s+/)[0]).filter(Boolean).pop() || "";
    }
    if (src) push(src, `${tag.slice(0, 300)}`);
  }

  // Background / link rel=image_src hints
  const hrefs = html.match(/<link[^>]+rel\s*=\s*["']image_src["'][^>]*>/gi) || [];
  for (const t of hrefs) push(getAttr(t, "href"));

  const seen = new Set<string>();
  return found
    .sort((a, b) => b.score - a.score)
    .filter((f) => (seen.has(f.url) ? false : (seen.add(f.url), true)))
    .slice(0, 10)
    .map((f) => f.url);
}

function extractHeadings(html: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const re = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 8) {
    const t = clean(m[2]);
    if (t.length < 4 || t.length > 140) continue;
    if (/^(menu|accueil|home|skip|se connecter|login|sign up|panier|cart)$/i.test(t)) continue;
    const k = t.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(t);
    }
  }
  return out;
}

function extractText(html: string): string {
  let h = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<form[\s\S]*?<\/form>/gi, " ");
  // Prefer <main> / <article> content when present
  const main = h.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || h.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  if (main) h = main[1];
  h = h
    .replace(/<\/(p|div|section|li|h1|h2|h3|h4|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, " ");
  return decodeEntities(h)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 30)
    .join("\n")
    .slice(0, 6000);
}

function firstSentences(text: string, max = 3): string {
  const parts = text
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40 && s.length <= 320);
  return parts.slice(0, max).join(" ").trim();
}

export async function analyzeSite(rawUrl: string): Promise<SiteAnalysis> {
  const requested = normalizeUrl(rawUrl);

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  let res: Response;
  try {
    res = await fetch(requested.href, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.6",
        "accept-language": "fr-FR,fr;q=0.9,en;q=0.7",
      },
    });
  } catch (e) {
    clearTimeout(timeout);
    if ((e as Error)?.name === "AbortError") {
      throw new AnalyzeError("Ton site met trop de temps à répondre. Réessaie, ou décris ton produit et uploade tes images.", 504);
    }
    throw new AnalyzeError("Impossible de visiter ce site pour le moment (il bloque peut-être les robots). Décris ton produit et uploade tes images : AdReel utilisera ça à la place.", 502);
  }
  clearTimeout(timeout);

  if (!res.ok) {
    throw new AnalyzeError(`Ton site a répondu « ${res.status} ». Vérifie le lien, ou décris ton produit et uploade tes images.`, res.status >= 400 && res.status < 500 ? 422 : 502);
  }
  const ct = res.headers.get("content-type") || "";
  if (!/html|text\/plain/i.test(ct)) {
    throw new AnalyzeError("Ce lien ne pointe pas vers une page web lisible. Colle la page produit ou la page d'accueil de ton site.", 415);
  }

  const rawHtml = await res.text();
  const html = rawHtml.slice(0, 1_500_000);
  const finalUrl = res.url || requested.href;

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? clean(titleMatch[1]) : "";
  const siteName = getMeta(html, ["og:site_name"]);
  const ogTitle = getMeta(html, ["og:title", "twitter:title"]);
  const metaDesc = getMeta(html, ["description", "og:description", "twitter:description"]);
  const ogImageRaw = getMeta(html, ["og:image", "twitter:image"]);
  let ogImage = "";
  if (ogImageRaw) {
    try {
      ogImage = new URL(ogImageRaw, finalUrl).href.split("#")[0];
    } catch {
      ogImage = "";
    }
  }

  const headings = extractHeadings(html);
  const bodyText = extractText(html);
  const description = metaDesc || firstSentences(bodyText) || headings[0] || "";
  const images = extractImages(html, finalUrl, ogImage);

  return {
    url: finalUrl,
    requestedUrl: requested.href,
    title: ogTitle || title,
    siteName,
    description: description.slice(0, 600),
    ogImage,
    headings,
    images,
    textPreview: bodyText.slice(0, 800),
    analyzedAt: new Date().toISOString(),
  };
}
