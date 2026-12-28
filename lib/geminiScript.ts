import type { SiteAnalysis, StudioConfig } from "./types";
import { STYLE_META } from "./templates";

export interface AiSceneText {
  title: string;
  text: string;
  caption: string;
}

export interface AiScriptResult {
  name?: string;
  scenes: AiSceneText[];
}

// Models tried in order, most reliable free-tier Flash models first
// (see https://aistudio.google.com/docs/pricing). We fall through to the
// next one on 404 (model unavailable), timeouts and network errors —
// but NOT on quota/auth errors, where every model would fail the same way.
const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-flash-lite", "gemini-3.8-flash"];

const PER_MODEL_TIMEOUT_MS = 20000;

/** Dev/library error strings must never reach the prompt as product "benefits" (mirrors analyzeSite/engine). */
const CODE_LIKE_RE =
  /\b(undefined|null|NaN|TypeError|ReferenceError|RangeError|SyntaxError|invariant|hydration|unmounted|is not defined|not a function|cannot convert|was aborted|invalid access|failed to load|failed to fetch|minified react)\b/i;

/** Upload file names / "3 images importées…" labels must never reach the prompt as product facts. */
function isUploadLabel(v: string): boolean {
  const t = v.trim();
  if (!t) return true;
  if (/^\d+\s+images?\s+importées?\b/i.test(t)) return true;
  if (/capture\s*d['’]écran/i.test(t)) return true;
  if (/\.(png|jpe?g|webp|gif|avif|mp4|mov|webm)$/i.test(t)) return true;
  return false;
}

function truncate(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : t.slice(0, max - 1).trim() + "…";
}

function buildPrompt(cfg: StudioConfig, analysis: SiteAnalysis | null, fallbackName: string): string {
  const styleLabel = STYLE_META[cfg.style]?.label || cfg.style;
  const facts: string[] = [];
  if (analysis) {
    if (analysis.title) facts.push(`Titre réel de la page : ${analysis.title}`);
    if (analysis.siteName) facts.push(`Nom du site/marque : ${analysis.siteName}`);
    if (analysis.description && !CODE_LIKE_RE.test(analysis.description)) facts.push(`Description réelle : ${analysis.description}`);
    const cleanHeadings = analysis.headings.filter((h) => !CODE_LIKE_RE.test(h));
    if (cleanHeadings.length) facts.push(`Titres et bénéfices trouvés sur le site : ${cleanHeadings.slice(0, 8).join(" | ")}`);
    if (analysis.textPreview) facts.push(`Extrait du texte de la page : ${analysis.textPreview.slice(0, 900)}`);
    facts.push(`URL source : ${analysis.url}`);
  } else if (!isUploadLabel(cfg.sourceValue)) {
    facts.push(`Source de l'utilisateur : ${cfg.sourceValue.slice(0, 1200)}`);
  } else {
    facts.push(`L'utilisateur a importé des captures de son produit ou SaaS (aucun texte ni URL fournis). Écris un script adapté à un produit importé, en utilisant "${fallbackName}" comme nom.`);
  }
  const targetChars = Math.round(cfg.duration * 14); // ~840 chars/min spoken → ~14 chars/sec

  return [
    `Tu es un directeur de création publicitaire expert. Écris le script d'une publicité ${styleLabel} de ${cfg.duration} secondes, en ${cfg.language}, pour le produit/SaaS ci-dessous.`,
    ``,
    `FAITS RÉELS (utilise uniquement ces informations, n'invente aucun prix, chiffre ou fonctionnalité qui n'y figure pas) :`,
    ...facts.map((f) => `- ${f}`),
    ``,
    `Nom du produit à utiliser si tu n'en trouves pas de meilleur dans les faits : ${fallbackName}`,
    `Style demandé : ${styleLabel} — ${STYLE_META[cfg.style]?.desc || ""}`,
    `Appel à l'action (CTA) à intégrer dans la dernière scène : ${cfg.cta}`,
    ``,
    `Réponds UNIQUEMENT avec un objet JSON valide, sans markdown, sous cette forme exacte :`,
    `{"name":"nom court du produit","scenes":[{"title":"Hook 3 secondes","text":"texte prononcé par la voix off","caption":"texte court affiché à l'écran"},{"title":"Le problème","text":"...","caption":"..."},{"title":"La découverte","text":"...","caption":"..."},{"title":"Résultat + CTA","text":"...","caption":"..."}]}`,
    ``,
    `Règles : exactement 4 scènes. La somme des textes prononcés doit faire environ ${targetChars} caractères (ni trop long ni trop court). Scene 1 = accroche forte dans les 3 premières secondes. Chaque caption fait 8 mots maximum. Ton adapté au style ${styleLabel}. N'utilise pas de markdown dans les textes.`,
  ].join("\n");
}

function parseGeminiJson(raw: string): { name?: string; scenes: AiSceneText[] } | null {
  let text = raw.trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const obj = JSON.parse(text.slice(start, end + 1));
    if (!obj || !Array.isArray(obj.scenes)) return null;
    const scenes: AiSceneText[] = obj.scenes
      .filter((s: any) => s && typeof s.text === "string" && s.text.trim())
      .slice(0, 4)
      .map((s: any) => ({
        title: truncate(String(s.title || "Scène"), 60),
        text: truncate(String(s.text), 360),
        caption: truncate(String(s.caption || s.title || ""), 90),
      }));
    if (scenes.length < 2) return null;
    return {
      name: typeof obj.name === "string" && obj.name.trim() ? truncate(obj.name, 48) : undefined,
      scenes,
    };
  } catch {
    return null;
  }
}

function friendlyError(status: number, bodyText: string): string {
  if (status === 400) return "Gemini a refusé la demande (clé invalide ou modèle indisponible). Vérifie ta clé dans « Mes clés gratuites ».";
  if (status === 401 || status === 403) return "Clé Gemini refusée (403). Vérifie que la clé est bien copiée depuis Google AI Studio, sans espace en trop.";
  if (status === 429) return "Quota gratuit Gemini atteint pour aujourd'hui. Les modèles pré-écrits gratuits sont utilisés à la place — réessaie demain ou change de modèle.";
  if (status === 404) return "Modèle Gemini introuvable.";
  return `Gemini indisponible (HTTP ${status})${bodyText ? " : " + bodyText.slice(0, 120) : ""}. Modèles pré-écrits utilisés à la place.`;
}

export async function generateScriptWithGemini(args: {
  apiKey: string;
  cfg: StudioConfig;
  analysis: SiteAnalysis | null;
  fallbackName: string;
}): Promise<AiScriptResult> {
  const { apiKey, cfg, analysis, fallbackName } = args;
  const prompt = buildPrompt(cfg, analysis, fallbackName);
  let lastError = "Gemini indisponible.";

  for (const model of MODELS) {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), PER_MODEL_TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.85,
              responseMimeType: "application/json",
            },
          }),
        }
      );
    } catch (e) {
      clearTimeout(timeout);
      lastError = (e as Error)?.name === "AbortError"
        ? "Gemini a mis trop de temps à répondre (plusieurs modèles essayés). Modèles pré-écrits utilisés à la place."
        : "Impossible de joindre Gemini (plusieurs modèles essayés). Modèles pré-écrits utilisés à la place.";
      continue; // try the next model instead of giving up on the first timeout
    }
    clearTimeout(timeout);

    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      lastError = friendlyError(res.status, bodyText);
      if (res.status === 404) continue; // try next model
      throw new Error(lastError);
    }

    const data = await res.json().catch(() => null);
    const rawText: string = data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text || "").join("") || "";
    const parsed = parseGeminiJson(rawText);
    if (parsed && parsed.scenes.length >= 2) return parsed;
    lastError = "Gemini a répondu dans un format illisible. Modèles pré-écrits utilisés à la place.";
    break;
  }
  throw new Error(lastError);
}
