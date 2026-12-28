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

/**
 * Strings lifted from JS bundles often include library error messages
 * (React DOM invariants: "Cannot convert undefined or null to object",
 * "Transition was aborted because of invalid…"). Those must never be
 * treated as product benefits/headlines in the generated ad script.
 */
const CODE_ERROR_RE =
  /\b(undefined|null|NaN|TypeError|ReferenceError|RangeError|SyntaxError|invariant|hydration|unmounted|is not defined|not a function|cannot convert|was aborted|invalid access|failed to load|failed to fetch|minified react)\b/i;

function isCodeLikeString(s: string): boolean {
  if (CODE_ERROR_RE.test(s)) return true;
  // camelCase identifiers glued together ("getElementById", "classNameIs…")
  const camel = s.match(/\b[a-z]+[A-Z][a-z]+[A-Z]\w*/g) || [];
  if (camel.length >= 2) return true;
  if (/[{}<>()[\]\\]|=>|::|__/.test(s)) return true;
  return false;
}

const FRENCH_WORDS = new Set([
  "le", "la", "les", "de", "des", "du", "un", "une", "et", "est", "sont", "pour", "avec", "sans",
  "votre", "vos", "ton", "ta", "tes", "vous", "nous", "en", "au", "aux", "sur", "plus", "chaque", "tous", "tout",
]);
const ENGLISH_ERROR_WORDS = new Set([
  "was", "were", "because", "cannot", "convert", "undefined", "null", "object", "invalid", "aborted", "failed", "error", "warning", "should", "must",
]);

/** Higher = more likely a real (French) UI/marketing string, lower = library boilerplate. */
function uiStringScore(s: string): number {
  const words = s.toLowerCase().split(/[^a-zà-ÿ']+/).filter(Boolean);
  let score = 0;
  for (const w of words) {
    if (FRENCH_WORDS.has(w)) score += 2;
    if (ENGLISH_ERROR_WORDS.has(w)) score -= 3;
  }
  if (/[àâäéèêëîïôöùûüç]/i.test(s)) score += 3; // accents → likely real French copy
  return score;
}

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
  while ((m = re.exec(html)) && out.length < 14) {
    const t = clean(m[2]);
    if (t.length < 4 || t.length > 140) continue;
    if (isCodeLikeString(t)) continue;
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

/* ------------------------------------------------------------------ */
/* SPA fallback: when the page is rendered by JavaScript (Vite/React */
/* apps), the raw HTML may contain almost no text. In that case we   */
/* fetch the same-origin JS bundles and pull the real UI strings     */
/* (hero sentences, feature titles) and image asset URLs out of them. */
/* ------------------------------------------------------------------ */

function extractScriptUrls(html: string, base: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  let baseOrigin = "";
  try { baseOrigin = new URL(base).origin; } catch { return out; }
  const re = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 4) {
    try {
      const u = new URL(m[1], base);
      if (u.origin !== baseOrigin) continue;
      if (!/\.m?js($|\?)/i.test(u.pathname)) continue;
      if (/(gtag|analytics|hotjar|clarity|intercom|segment)/i.test(u.href)) continue;
      if (!seen.has(u.href)) { seen.add(u.href); out.push(u.href); }
    } catch { /* ignore */ }
  }
  return out;
}

async function fetchText(url: string, timeoutMs = 8000): Promise<string> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        accept: "*/*",
      },
    });
    if (!r.ok) return "";
    return (await r.text()).slice(0, 1_500_000);
  } catch {
    return "";
  } finally {
    clearTimeout(t);
  }
}

const JS_BOILERPLATE = /^(se connecter|connexion|menu|accueil|home|tableau de bord|paramètres|settings|fermer|annuler|suivant|précédent|voir plus|en savoir plus|commencer|démarrer|essayer|inscription|mot de passe|adresse e-mail|nom d'utilisateur)$/i;

function quotedStrings(js: string): string[] {
  const out: string[] = [];
  const re = /"([^"\\\n]{18,320})"|'([^'\\\n]{18,320})'|`([^`\\$\\\n]{18,320})`/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(js)) && out.length < 4000) {
    const s = decodeEntities((m[1] || m[2] || m[3] || "").replace(/\\n/g, " ").replace(/\s+/g, " ").trim());
    if (s) out.push(s);
  }
  return out;
}

function jsSentences(js: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const s of quotedStrings(js)) {
    if (out.length >= 12) break;
    if (!/^[A-ZÀ-Ÿ0-9"«]/.test(s)) continue;
    if (!/[.!?]/.test(s)) continue;
    const words = s.split(/\s+/);
    if (words.length < 7 || words.length > 48) continue;
    if (/(https?:|www\.|function|=>|className|class=|;\s|<\/?[a-z]+[\s>])/i.test(s)) continue;
    if (isCodeLikeString(s)) continue;
    if (/^(import|export|const|let|var|return)\b/.test(s)) continue;
    const k = s.toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push(s); }
  }
  return out;
}

function jsHeadings(js: string): string[] {
  // Collect candidates, drop code/error strings, then rank real UI copy.
  // Bundle order alone is NOT used: library code comes first in bundles,
  // which previously put React error messages atop the benefits list.
  const candidates: { s: string; score: number; idx: number }[] = [];
  const seen = new Set<string>();
  let idx = 0;
  for (const s of quotedStrings(js)) {
    const myIdx = idx++;
    if (candidates.length >= 120) break;
    if (s.length < 18 || s.length > 90) continue;
    const words = s.split(/\s+/);
    if (words.length < 3 || words.length > 12) continue;
    if (/[.!?;{}<>()[\]\\/=_+]/.test(s)) continue;
    if (!/^[A-ZÀ-Ÿ0-9]/.test(s)) continue;
    if (/(https?:|className|function|\b(const|let|var|return|flex|grid)\b|px-|mt-|mb-|text-|bg-)/i.test(s)) continue;
    if (JS_BOILERPLATE.test(s)) continue;
    if (isCodeLikeString(s)) continue;
    const k = s.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    candidates.push({ s, score: uiStringScore(s), idx: myIdx });
  }
  candidates.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return candidates.slice(0, 10).map((c) => c.s);
}

function jsImages(js: string, base: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const re = /["'`]([^"'`\s]+(?:\.(?:jpe?g|png|webp|avif|gif))[^"'`\s]*)["'`]/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(js)) && out.length < 10) {
    const raw = m[1];
    if (BAD_IMAGE_RE.test(raw)) continue;
    try {
      const abs = new URL(raw, base).href.split("#")[0];
      if (!seen.has(abs)) { seen.add(abs); out.push(abs); }
    } catch { /* ignore */ }
  }
  return out;
}

/** Screenshot of the rendered page via Microlink (free tier, no key). Returns "" on any failure. */
async function fetchScreenshot(pageUrl: string): Promise<string> {
  try {
    const api = `https://api.microlink.io?url=${encodeURIComponent(pageUrl)}&screenshot=true&waitForTimeout=2000`;
    const txt = await fetchText(api, 15000);
    if (!txt) return "";
    const json = JSON.parse(txt);
    const shot = json?.data?.screenshot?.url;
    if (typeof shot === "string" && /^https:\/\//i.test(shot)) return shot.split("#")[0];
    return "";
  } catch {
    return "";
  }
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

  let headings = extractHeadings(html);
  let bodyText = extractText(html);
  let images = extractImages(html, finalUrl, ogImage);
  let screenshotUrl = "";
  let description = metaDesc || firstSentences(bodyText) || headings[0] || "";

  // SPA fallback: raw HTML contains little/no rendered text → read the JS bundles
  if (headings.length < 3 || bodyText.length < 300 || images.length === 0) {
    const scriptUrls = extractScriptUrls(html, finalUrl);
    const extraSentences: string[] = [];
    const extraHeadings: string[] = [];
    const extraImages: string[] = [];
    for (const url of scriptUrls) {
      const js = await fetchText(url);
      if (!js) continue;
      extraSentences.push(...jsSentences(js));
      extraHeadings.push(...jsHeadings(js));
      extraImages.push(...jsImages(js, finalUrl));
      if (extraSentences.length >= 6 && extraHeadings.length >= 3) break;
    }
    if (extraSentences.length && bodyText.length < 300) {
      bodyText = [...extraSentences, bodyText].filter(Boolean).join("\n").slice(0, 6000);
    }
    if (extraHeadings.length) {
      const seen = new Set(headings.map((h) => h.toLowerCase()));
      headings = [...headings, ...extraHeadings.filter((h) => !seen.has(h.toLowerCase()))].slice(0, 14);
    }
    if (extraImages.length) {
      const seen = new Set(images);
      images = [...images, ...extraImages.filter((u) => !seen.has(u))].slice(0, 10);
    }
    if (!description) description = firstSentences(bodyText) || headings[0] || "";
  }

  // Screenshot fallback: many SaaS landing pages have no <img> product shots
  // (UI built with CSS). Capture the rendered page so scenes get a real visual.
  if (images.length === 0) {
    screenshotUrl = await fetchScreenshot(finalUrl);
    if (screenshotUrl) images = [screenshotUrl];
  } else if (images.length === 1) {
    screenshotUrl = await fetchScreenshot(finalUrl);
    if (screenshotUrl && screenshotUrl !== images[0]) images = [images[0], screenshotUrl];
  }

  return {
    url: finalUrl,
    requestedUrl: requested.href,
    title: ogTitle || title,
    siteName,
    description: description.slice(0, 600),
    ogImage,
    headings,
    images,
    screenshotUrl: screenshotUrl || undefined,
    textPreview: bodyText.slice(0, 800),
    analyzedAt: new Date().toISOString(),
  };
}
