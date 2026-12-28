"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import VideoPlayer from "@/components/VideoPlayer";
import ExportMp4Button from "@/components/ExportMp4Button";
import UserKeysPanel from "@/components/UserKeysPanel";
import { loadUserKeys, saveUserKeys, type UserKeys } from "@/lib/userKeys";
import { generateScriptWithGemini } from "@/lib/geminiScript";
import { searchPexelsVideos, deriveStockQuery } from "@/lib/pexels";
import { searchPixabayVideos } from "@/lib/pixabay";
import { Link2, Upload, Rocket, Type, Wand2, Mic, Music, Captions, Smartphone, Monitor, Square, Check, Loader2, Download, RefreshCw, Save, Sparkles, X, Image as ImageIcon, Film, Search, Globe } from "lucide-react";
import { STYLE_META, VOICES, MUSICS } from "@/lib/templates";
import { generateProject, GENERATION_STEPS } from "@/lib/engine";
import type { AdStyle, Format, Project, SiteAnalysis, StockClip, StudioConfig, VoiceId, MusicId } from "@/lib/types";

function StudioInner() {
  const params = useSearchParams();
  const [cfg, setCfg] = useState<StudioConfig>({
    sourceType: "url",
    sourceValue: params.get("url") || "",
    imageUrl: undefined,
    style: (params.get("style") as AdStyle) || "ugc",
    format: "9:16",
    voice: "femme-jeune",
    voiceOn: true,
    music: "pop",
    musicOn: true,
    cta: "Découvrir maintenant",
    duration: 30,
    language: "Français",
    subtitles: true,
  });
  const [step, setStep] = useState(0); // 0 config, 1 generating, 2 result
  const [genStep, setGenStep] = useState(0);
  const [result, setResult] = useState<{ name: string; scenes: Project["scenes"]; script: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [siteUrl, setSiteUrl] = useState("");
  const [analysis, setAnalysis] = useState<SiteAnalysis | null>(null);
  const [analyzedFor, setAnalyzedFor] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [useSiteImages, setUseSiteImages] = useState(true);
  const [userKeys, setUserKeys] = useState<UserKeys>({});
  const [aiProvider, setAiProvider] = useState("");
  const [scriptError, setScriptError] = useState("");
  const [stockClips, setStockClips] = useState<StockClip[]>([]);
  const [stockQuery, setStockQuery] = useState("");
  const [stockBusy, setStockBusy] = useState(false);
  const [stockError, setStockError] = useState("");
  const [chosenStockId, setChosenStockId] = useState<number | null>(null);
  const [uploadLabel, setUploadLabel] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setUserKeys(loadUserKeys()); }, []);
  const persistKeys = (next: UserKeys) => { setUserKeys(next); saveUserKeys(next); };

  const set = <K extends keyof StudioConfig>(k: K, v: StudioConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));

  const fileToResizedDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = 1280;
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        URL.revokeObjectURL(url);
        if (!ctx) return reject(new Error("Canvas indisponible"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image illisible")); };
      img.src = url;
    });

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    const images = list.filter((f) => f.type.startsWith("image/")).slice(0, 6);
    const video = list.find((f) => f.type.startsWith("video/"));
    // IMPORTANT: uploads must NOT overwrite sourceType/sourceValue. The URL (or
    // SaaS description) the user entered/analysed stays intact, so generation
    // combines "real site analysis + uploaded captures" instead of losing the site.
    if (images.length) {
      try {
        const resized = await Promise.all(images.map(fileToResizedDataUrl));
        set("images", resized);
        set("imageUrl", resized[0]);
        setUploadLabel(`${resized.length} image${resized.length > 1 ? "s" : ""} importée${resized.length > 1 ? "s" : ""} (${list[0].name}${resized.length > 1 ? "…" : ""})`);
        return;
      } catch { /* fall through to single-file handling */ }
    }
    if (video) {
      set("imageUrl", URL.createObjectURL(video));
      set("images", undefined);
      setUploadLabel(video.name);
      return;
    }
    const f = list[0];
    const reader = new FileReader();
    reader.onload = () => set("imageUrl", reader.result as string);
    reader.readAsDataURL(f);
    setUploadLabel(f.name);
  };

  const looksLikeUrl = (v: string) => {
    const t = v.trim();
    return !!t && !/\s/.test(t) && (/^https?:\/\//i.test(t) || /^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(t));
  };

  // The analysed/decoded site URL survives tab switches and uploads: switching
  // to "Mes captures" must not throw away the analysis. Priority: what's typed
  // in the current source, then the dedicated SaaS URL field, then the last
  // successfully analysed URL.
  const siteTarget = () => {
    if (cfg.sourceType === "url") return cfg.sourceValue.trim();
    if (cfg.sourceType === "saas") return siteUrl.trim() || (looksLikeUrl(cfg.sourceValue) ? cfg.sourceValue.trim() : "");
    if (cfg.sourceType === "upload") {
      return (looksLikeUrl(cfg.sourceValue) ? cfg.sourceValue.trim() : "") || siteUrl.trim() || analyzedFor || "";
    }
    // texte: free description only (unchanged behaviour)
    return "";
  };

  const runAnalysis = async (raw: string): Promise<SiteAnalysis | null> => {
    setAnalyzing(true);
    setAnalysisError("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: raw }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !data.analysis) {
        throw new Error(data?.error || "Analyse impossible pour le moment. Décris ton produit et uploade tes images : AdReel utilisera ça à la place.");
      }
      setAnalysis(data.analysis as SiteAnalysis);
      setAnalyzedFor(raw.trim());
      return data.analysis as SiteAnalysis;
    } catch (e) {
      setAnalysis(null);
      setAnalyzedFor("");
      setAnalysisError(e instanceof Error ? e.message : "Analyse impossible pour le moment.");
      return null;
    } finally {
      setAnalyzing(false);
    }
  };

  const textAnalysis = (): SiteAnalysis | null => {
    if (cfg.sourceType !== "saas" && cfg.sourceType !== "texte") return null;
    const v = cfg.sourceValue.trim();
    if (!v || looksLikeUrl(v)) return null;
    return {
      url: "",
      requestedUrl: "",
      title: v.split("\n")[0],
      siteName: "",
      description: v,
      ogImage: "",
      headings: [],
      images: [],
      textPreview: v,
      analyzedAt: new Date().toISOString(),
    };
  };

  const orientationForFormat = (): "portrait" | "landscape" | "square" =>
    cfg.format === "16:9" ? "landscape" : cfg.format === "1:1" ? "square" : "portrait";

  const derivedQuery = (effective?: SiteAnalysis | null) =>
    deriveStockQuery({
      productName: effective?.siteName || effective?.title || cfg.sourceValue.split("\n")[0].slice(0, 40),
      style: cfg.style,
      headings: effective?.headings,
    });

  /** Pexels first if a key exists, otherwise (or on failure) Pixabay. Both return the same StockClip shape. */
  const searchStock = async (parts: { query: string; orientation: "portrait" | "landscape" | "square"; perPage?: number }): Promise<StockClip[]> => {
    if (userKeys.pexels) {
      try {
        const clips = await searchPexelsVideos({ apiKey: userKeys.pexels, query: parts.query, orientation: parts.orientation, perPage: parts.perPage });
        if (clips.length) return clips;
      } catch { /* fall through to Pixabay if available */ }
    }
    if (userKeys.pixabay) {
      return searchPixabayVideos({ apiKey: userKeys.pixabay, query: parts.query, orientation: parts.orientation, perPage: parts.perPage });
    }
    if (userKeys.pexels) {
      // No Pixabay fallback available: surface the Pexels error honestly.
      return searchPexelsVideos({ apiKey: userKeys.pexels, query: parts.query, orientation: parts.orientation, perPage: parts.perPage });
    }
    throw new Error("Ajoute d'abord ta clé Pixabay (ou Pexels) gratuite dans « Mes clés gratuites ».");
  };

  const runStockSearch = async (presetQuery?: string): Promise<StockClip[]> => {
    if (!userKeys.pexels && !userKeys.pixabay) {
      setStockError("Ajoute d'abord ta clé Pixabay gratuite (ou Pexels si tu en as déjà une) dans « Mes clés gratuites ».");
      return [];
    }
    const q = (presetQuery ?? stockQuery).trim() || derivedQuery(analysis);
    if (presetQuery) setStockQuery(presetQuery);
    setStockBusy(true);
    setStockError("");
    try {
      const clips = await searchStock({ query: q, orientation: orientationForFormat(), perPage: 6 });
      setStockClips(clips);
      setChosenStockId(clips[0]?.id ?? null);
      if (!clips.length) setStockError("Aucun clip trouvé pour cette recherche. Essaie d'autres mots-clés (en anglais si possible).");
      return clips;
    } catch (e) {
      setStockError(e instanceof Error ? e.message : "Recherche stock impossible.");
      return [];
    } finally {
      setStockBusy(false);
    }
  };

  const generate = async () => {
    setSaved(false);
    setAiProvider("");
    setScriptError("");
    let effective: SiteAnalysis | null = null;
    const target = siteTarget();
    if (target) {
      effective = analysis && analyzedFor === target ? analysis : await runAnalysis(target);
    } else {
      effective = textAnalysis();
      if (effective) setAnalysis(effective);
    }

    // --- Pack 0 € : stock Pexels (si clé) puis script Gemini (si clé), sinon modèles intégrés ---
    setAnalyzing(true);
    let stockForGen: StockClip[] = [];
    try {
      const chosen = stockClips.find((c) => c.id === chosenStockId);
      let stockFirst = false;
      if (chosen) {
        // Explicit user choice: the picked clip drives the scenes, even over uploads.
        stockForGen = [chosen];
        stockFirst = true;
      } else if (!cfg.images?.length) {
        if (stockClips.length) stockForGen = stockClips.slice(0, 3);
        else if (userKeys.pexels || userKeys.pixabay) {
          const clips = await searchStock({
            query: derivedQuery(effective),
            orientation: orientationForFormat(),
            perPage: 6,
          }).catch((e) => {
            setStockError(e instanceof Error ? e.message : "Recherche stock impossible.");
            return [] as StockClip[];
          });
          if (clips.length) {
            setStockClips(clips);
            setChosenStockId(clips[0].id);
            stockForGen = clips.slice(0, 3);
          }
        }
      }

      const cfgEff: StudioConfig = { ...cfg, useSiteImages, stockVideos: stockForGen, stockFirst };
      let res = generateProject(cfgEff, effective);
      if (userKeys.gemini) {
        try {
          const ai = await generateScriptWithGemini({
            apiKey: userKeys.gemini,
            cfg: cfgEff,
            analysis: effective,
            fallbackName: res.name,
          });
          res = generateProject(cfgEff, effective, {
            name: ai.name,
            scenes: ai.scenes,
            provider: "Gemini (ta clé gratuite)",
          });
          setAiProvider("Gemini (ta clé gratuite)");
        } catch (e) {
          setScriptError(e instanceof Error ? e.message : "Gemini indisponible, modèles pré-écrits utilisés.");
        }
      }
      setAnalyzing(false);
      setStep(1); setGenStep(0);
      setResult(res);
      let i = 0;
      const iv = setInterval(() => {
        i++;
        setGenStep(i);
        if (i >= GENERATION_STEPS.length) {
          clearInterval(iv);
          setTimeout(() => setStep(2), 400);
        }
      }, 650);
    } catch (e) {
      setAnalyzing(false);
      setScriptError(e instanceof Error ? e.message : "Préparation impossible, génération avec les modèles intégrés.");
      setStep(1); setGenStep(0);
      const res = generateProject({ ...cfg, useSiteImages }, effective);
      setResult(res);
      setTimeout(() => setStep(2), 1200);
    }
  };

  const saveProject = () => {
    if (!result) return;
    const p: Project = {
      id: Math.random().toString(36).slice(2, 9),
      name: result.name,
      sourceType: cfg.sourceType,
      sourceValue: cfg.sourceValue,
      imageUrl: cfg.imageUrl,
      images: cfg.images?.length ? cfg.images : undefined,
      style: cfg.style,
      format: cfg.format,
      voice: cfg.voice,
      voiceOn: cfg.voiceOn,
      music: cfg.music,
      musicOn: cfg.musicOn,
      cta: cfg.cta,
      duration: cfg.duration,
      language: cfg.language,
      scenes: result.scenes,
      script: result.script,
      sourceUrl: siteTarget() || (cfg.sourceType === "url" ? cfg.sourceValue.trim() : "") || undefined,
      analysis: analysis && analyzedFor === siteTarget() ? analysis : undefined,
      aiProvider: aiProvider || undefined,
      createdAt: new Date().toISOString(),
      status: "pret",
    };
    try {
      const raw = localStorage.getItem("adreel-projects");
      const arr = raw ? JSON.parse(raw) : [];
      arr.unshift(p);
      localStorage.setItem("adreel-projects", JSON.stringify(arr));
    } catch {}
    setSaved(true);
  };

  const downloadScript = () => {
    if (!result) return;
    const blob = new Blob([`ADREEL — ${result.name}\n\n${result.script}\n\nCTA: ${cfg.cta}`], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${result.name.replace(/\s+/g, "-")}-script.txt`; a.click();
  };

  const sourceTabs = [
    { id: "url" as const, label: "URL Produit", icon: Link2, hint: "Amazon, Shopify, TikTok Shop, ton site…" },
    { id: "upload" as const, label: "Mes captures", icon: Upload, hint: "Captures de ton app/produit (plusieurs images)" },
    { id: "saas" as const, label: "Mon SaaS", icon: Rocket, hint: "Décris ton SaaS, on fait la pub" },
    { id: "texte" as const, label: "Description", icon: Type, hint: "Nom + description libre" },
  ];

  const stockCredits = result
    ? Array.from(
        new Set(
          result.scenes
            .filter((s) => s.videoUrl)
            .map((s) => stockClips.find((c) => c.videoUrl === s.videoUrl)?.photographer)
            .filter((x): x is string => !!x)
        )
      )
    : [];

  const analysisCard =
    analysis && analyzedFor === siteTarget() && siteTarget() ? (
      <div className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
        <p className="text-sm font-bold text-emerald-300 flex items-center gap-2"><Globe className="w-4 h-4" /> Site analysé : {analysis.siteName || analysis.title || analysis.url}</p>
        {analysis.description && <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed line-clamp-3">{analysis.description}</p>}
        {analysis.headings.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {analysis.headings.slice(0, 4).map((h) => (
              <span key={h} className="text-[11px] bg-black/40 border border-white/10 px-2 py-1 rounded-full text-zinc-300">{h}</span>
            ))}
          </div>
        )}
        {analysis.images.length > 0 && (
          <>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-3">
              {analysis.images.slice(0, 6).map((src) => (
                <img key={src} src={src} alt="" referrerPolicy="no-referrer" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} className="w-full h-16 object-cover rounded-xl border border-white/10 bg-black/40" />
              ))}
            </div>
            <label className="flex items-center gap-2.5 mt-3 text-sm cursor-pointer">
              <input type="checkbox" checked={useSiteImages} onChange={(e) => setUseSiteImages(e.target.checked)} className="accent-[#C6FF3E] w-4 h-4" />
              Utiliser ces {analysis.images.length} image{analysis.images.length > 1 ? "s" : ""} de ton site dans le montage
            </label>
          </>
        )}
        <p className="text-[11px] text-zinc-500 mt-2 truncate">Source : {analysis.url}</p>
      </div>
    ) : null;

  return (
    <div className="min-h-screen flex bg-[#07070B]">
      <Sidebar />
      <main className="flex-1 min-w-0 px-5 sm:px-8 py-8 max-w-6xl mx-auto w-full">
        <p className="text-xs font-bold tracking-[0.2em] text-[#C6FF3E]">STUDIO IA</p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl mt-1.5">Crée ta vidéo publicitaire</h1>
        <p className="text-sm text-zinc-400 mt-1">100% IA : script, voix off, visuels, musique, montage. Tu choisis, l'IA exécute.</p>

        {/* Stepper */}
        <div className="flex items-center gap-2 mt-6">
          {["1. Source & options", "2. Génération IA", "3. Résultat"].map((l, i) => (
            <div key={l} className="flex items-center gap-2">
              <span className={`text-xs font-bold px-3.5 py-2 rounded-full border ${step === i ? "bg-[#C6FF3E] text-black border-[#C6FF3E]" : step > i ? "bg-white/10 border-white/20 text-white" : "border-white/10 text-zinc-500"}`}>{l}</span>
              {i < 2 && <span className="w-6 h-px bg-white/15" />}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="grid lg:grid-cols-[1fr_360px] gap-6 mt-7">
            <div className="space-y-6">
              {/* Source */}
              <section className="glass rounded-3xl p-5">
                <h2 className="font-bold flex items-center gap-2"><Sparkles className="w-4 h-4 text-[#C6FF3E]" /> Ta source produit</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                  {sourceTabs.map((t) => (
                    <button key={t.id} onClick={() => set("sourceType", t.id)} className={`rounded-2xl border p-3.5 text-left transition ${cfg.sourceType === t.id ? "border-violet-500 bg-violet-500/15" : "border-white/10 hover:border-white/25"}`}>
                      <t.icon className={`w-5 h-5 ${cfg.sourceType === t.id ? "text-violet-300" : "text-zinc-500"}`} />
                      <p className="text-sm font-semibold mt-2">{t.label}</p>
                    </button>
                  ))}
                </div>

                {cfg.sourceType === "url" && (
                  <div className="mt-4">
                    <div className="flex items-stretch gap-2">
                      <div className="flex items-center gap-2 glass rounded-2xl px-4 flex-1 min-w-0">
                        <Link2 className="w-4 h-4 text-zinc-500 shrink-0" />
                        <input value={cfg.sourceValue} onChange={(e) => set("sourceValue", e.target.value)} placeholder="https://ton-produit.com/produit" className="w-full bg-transparent py-3.5 text-sm border-0" />
                      </div>
                      <button onClick={() => void runAnalysis(cfg.sourceValue)} disabled={analyzing || !cfg.sourceValue.trim()} className="shrink-0 flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-sm font-bold px-4 rounded-2xl transition">
                        {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Analyser
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 mt-2">{sourceTabs[0].hint} — AdReel visite la page et récupère le titre, la description et les images du produit.</p>
                  </div>
                )}
                {cfg.sourceType === "upload" && (
                  <div className="mt-4">
                    <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => void onFiles(e.target.files)} />
                    <button onClick={() => fileRef.current?.click()} className="w-full border-2 border-dashed border-white/15 hover:border-violet-500/60 rounded-2xl py-6 text-center transition">
                      {cfg.images?.length ? (
                        <span className="flex flex-col items-center gap-3 px-4">
                          <span className="grid grid-cols-3 sm:grid-cols-6 gap-2 w-full max-w-md">
                            {cfg.images.map((src, i) => (
                              <img key={i} src={src} className="w-full h-20 rounded-xl object-cover border border-white/15" alt={`capture ${i + 1}`} />
                            ))}
                          </span>
                          <span className="text-xs text-zinc-400">{cfg.images.length} image{cfg.images.length > 1 ? "s" : ""} — elles seront utilisées dans les scènes, dans l'ordre. Clique pour changer.</span>
                          <span className="text-[11px] text-violet-300">💡 Combine les deux : colle aussi l'URL de ton site dans l'onglet « URL Produit » — AdReel écrira la pub avec le contenu réel du site ET tes captures dans la vidéo.</span>
                        </span>
                      ) : cfg.imageUrl ? (
                        <span className="flex flex-col items-center gap-2"><img src={cfg.imageUrl} className="h-28 rounded-xl object-cover" alt="upload" /><span className="text-xs text-zinc-400">{uploadLabel || "Image importée"} — clique pour changer</span></span>
                      ) : (
                        <span className="flex flex-col items-center gap-2"><ImageIcon className="w-8 h-8 text-zinc-500" /><span className="text-sm font-semibold">Importer tes captures / images produit</span><span className="text-xs text-zinc-500">Jusqu'à 6 images : captures de ton SaaS/produit, elles passeront dans le montage. Ou 1 vidéo.</span></span>
                      )}
                    </button>
                  </div>
                )}
                {cfg.sourceType === "saas" && (
                  <div className="mt-4 space-y-3">
                    <div className="flex items-stretch gap-2">
                      <div className="flex items-center gap-2 glass rounded-2xl px-4 flex-1 min-w-0">
                        <Globe className="w-4 h-4 text-zinc-500 shrink-0" />
                        <input value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} placeholder="https://ton-saas.com (page d'accueil)" className="w-full bg-transparent py-3.5 text-sm border-0" />
                      </div>
                      <button onClick={() => void runAnalysis(siteUrl)} disabled={analyzing || !siteUrl.trim()} className="shrink-0 flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-sm font-bold px-4 rounded-2xl transition">
                        {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Analyser
                      </button>
                    </div>
                    <textarea value={cfg.sourceValue} onChange={(e) => set("sourceValue", e.target.value)} rows={3} placeholder={"En complément (optionnel) : décris ton SaaS — Ex: AdReel — SaaS qui crée des vidéos publicitaires IA en 60 secondes. Essai gratuit."} className="w-full glass rounded-2xl p-4 text-sm border border-white/10 resize-none" />
                    <p className="text-xs text-zinc-500 mt-2">Colle l'URL de ton SaaS : AdReel lit ton vrai titre, ta description et tes captures/images, puis écrit la pub avec. La description manuelle sert de complément ou de secours.</p>
                  </div>
                )}
                {cfg.sourceType === "texte" && (
                  <div className="mt-4">
                    <textarea value={cfg.sourceValue} onChange={(e) => set("sourceValue", e.target.value)} rows={3} placeholder="Ex: Sérum Vitamine C — éclat en 7 jours, peau douce, 100% naturel" className="w-full glass rounded-2xl p-4 text-sm border border-white/10 resize-none" />
                  </div>
                )}
                {analysisCard}
                {analysisError && (
                  <div className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200 leading-relaxed">
                    ⚠️ {analysisError}
                  </div>
                )}
              </section>

              <UserKeysPanel value={userKeys} onChange={persistKeys} />

              {/* Style */}
              <section className="glass rounded-3xl p-5">
                <h2 className="font-bold">Style de la vidéo</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-4">
                  {(Object.keys(STYLE_META) as AdStyle[]).map((k) => (
                    <button key={k} onClick={() => set("style", k)} className={`rounded-2xl border p-4 text-left transition ${cfg.style === k ? "border-violet-500 bg-violet-500/15" : "border-white/10 hover:border-white/25"}`}>
                      <div className="flex items-center justify-between"><span className="text-2xl">{STYLE_META[k].emoji}</span><span className="text-[10px] font-bold bg-white/10 px-2 py-0.5 rounded-full">{STYLE_META[k].badge}</span></div>
                      <p className="font-bold text-sm mt-2.5">{STYLE_META[k].label}</p>
                      <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">{STYLE_META[k].desc}</p>
                    </button>
                  ))}
                </div>
              </section>

              {/* Format + durée */}
              <section className="glass rounded-3xl p-5">
                <h2 className="font-bold">Format & durée</h2>
                <div className="flex flex-wrap gap-2 mt-4">
                  {([["9:16", Smartphone, "TikTok / Reels"], ["16:9", Monitor, "YouTube"], ["1:1", Square, "Feed / Meta"]] as [Format, typeof Smartphone, string][]).map(([f, Icon, l]) => (
                    <button key={f} onClick={() => set("format", f)} className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition ${cfg.format === f ? "bg-white text-black border-white" : "border-white/15 text-zinc-300 hover:border-white/40"}`}>
                      <Icon className="w-4 h-4" /> {f} <span className="text-[11px] opacity-60 font-normal">{l}</span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {[15, 30, 60].map((d) => (
                    <button key={d} onClick={() => set("duration", d)} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${cfg.duration === d ? "bg-[#C6FF3E] text-black border-[#C6FF3E]" : "border-white/15 text-zinc-300 hover:border-white/40"}`}>{d} secondes</button>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-3 mt-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-400">Appel à l'action (CTA)</label>
                    <input value={cfg.cta} onChange={(e) => set("cta", e.target.value)} placeholder="Découvrir maintenant" className="w-full glass rounded-xl px-3.5 py-3 text-sm border border-white/10 mt-1.5" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-400">Langue</label>
                    <select value={cfg.language} onChange={(e) => set("language", e.target.value)} className="w-full glass rounded-xl px-3.5 py-3 text-sm border border-white/10 mt-1.5 bg-[#0F0F16]">
                      <option>Français</option><option>English</option><option>Español</option><option>العربية</option>
                    </select>
                  </div>
                </div>
              </section>
            </div>

            {/* Right: stock + voice/music */}
            <div className="space-y-6">
              <section className="glass rounded-3xl p-5">
                <h2 className="font-bold flex items-center gap-2"><Film className="w-4 h-4 text-[#C6FF3E]" /> Vidéos stock gratuites</h2>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">De vraies séquences vidéo Pixabay / Pexels (avec ta clé gratuite) pour habiller les scènes avec du mouvement. Sans clé : ajoute-la dans « Mes clés gratuites » à gauche.</p>
                {(userKeys.pexels || userKeys.pixabay) ? (
                  <>
                    <div className="flex items-stretch gap-2 mt-3">
                      <input value={stockQuery} onChange={(e) => setStockQuery(e.target.value)} placeholder={derivedQuery(analysis) || "Ex : boutique paiement mobile"} className="flex-1 min-w-0 glass rounded-xl px-3.5 py-2.5 text-sm border border-white/10" />
                      <button onClick={() => void runStockSearch()} disabled={stockBusy} className="shrink-0 flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-sm font-bold px-3.5 rounded-xl transition">
                        {stockBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Chercher
                      </button>
                    </div>
                    {stockError && <p className="text-[11px] text-amber-300 mt-2 leading-relaxed">⚠️ {stockError}</p>}
                    {stockClips.length > 0 && (
                      <>
                        <div className="grid grid-cols-3 gap-2 mt-3">
                          {stockClips.map((c) => (
                            <button key={c.id} onClick={() => setChosenStockId((prev) => (prev === c.id ? null : c.id))} className={`relative rounded-xl overflow-hidden border-2 transition ${chosenStockId === c.id ? "border-[#C6FF3E]" : "border-transparent hover:border-white/40"}`} title={`${c.photographer} / Pexels`}>
                              <img src={c.poster} alt="" referrerPolicy="no-referrer" className="w-full h-20 object-cover" />
                              <span className="absolute bottom-1 right-1 text-[10px] font-bold bg-black/70 px-1.5 py-0.5 rounded-full">{Math.round(c.duration)}s</span>
                              {chosenStockId === c.id && <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#C6FF3E] text-black grid place-items-center"><Check className="w-3.5 h-3.5" /></span>}
                            </button>
                          ))}
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-2 leading-relaxed">
                          {chosenStockId ? "Clip choisi : il pilotera les scènes (vidéo en mouvement dans l'aperçu, affiche animée dans le MP4), même si tu as importé des captures. Re-clique pour revenir à tes captures." : "Aucun clip choisi : les 3 premiers seront utilisés automatiquement à la génération (si tu n'as pas importé de captures)."}
                          {" "}Crédit : {Array.from(new Set(stockClips.map((c) => `${c.photographer} / ${c.source === "pixabay" ? "Pixabay" : "Pexels"}`))).slice(0, 3).join(", ")}
                        </p>
                      </>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-zinc-500 mt-3 leading-relaxed">🔑 Ajoute ta clé Pexels gratuite dans le panneau « Mes clés gratuites » (colonne de gauche) pour activer la recherche de vidéos stock.</p>
                )}
              </section>

              <section className="glass rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold flex items-center gap-2"><Mic className="w-4 h-4 text-[#C6FF3E]" /> Voix off IA</h2>
                  <button onClick={() => set("voiceOn", !cfg.voiceOn)} className={`w-12 h-7 rounded-full p-1 transition ${cfg.voiceOn ? "bg-[#C6FF3E]" : "bg-white/15"}`}><span className={`block w-5 h-5 rounded-full bg-black transition ${cfg.voiceOn ? "translate-x-5 bg-black" : "bg-white"}`} /></button>
                </div>
                {cfg.voiceOn && (
                  <div className="space-y-2 mt-4">
                    {VOICES.map((v) => (
                      <button key={v.id} onClick={() => set("voice", v.id as VoiceId)} className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition ${cfg.voice === v.id ? "border-violet-500 bg-violet-500/15" : "border-white/10 hover:border-white/25"}`}>
                        <span className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 grid place-items-center text-xs font-bold shrink-0">{v.label.split(" ")[0][0]}</span>
                        <span className="flex-1 min-w-0"><span className="block text-sm font-semibold">{v.label}</span><span className="block text-[11px] text-zinc-500">{v.desc}</span></span>
                        {cfg.voice === v.id && <Check className="w-4 h-4 text-[#C6FF3E] shrink-0" />}
                      </button>
                    ))}
                    <button onClick={() => { const v = VOICES.find((x) => x.id === cfg.voice); if (v && "speechSynthesis" in window) { const u = new SpeechSynthesisUtterance("Bonjour ! Je suis la voix de votre publicité AdReel."); u.lang = "fr-FR"; u.pitch = v.pitch; u.rate = v.rate; window.speechSynthesis.speak(u); } }} className="w-full text-xs font-semibold text-violet-300 hover:text-white py-1.5">▶ Écouter un aperçu de la voix</button>
                  </div>
                )}
              </section>

              <section className="glass rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold flex items-center gap-2"><Music className="w-4 h-4 text-[#C6FF3E]" /> Musique</h2>
                  <button onClick={() => set("musicOn", !cfg.musicOn)} className={`w-12 h-7 rounded-full p-1 transition ${cfg.musicOn ? "bg-[#C6FF3E]" : "bg-white/15"}`}><span className={`block w-5 h-5 rounded-full transition ${cfg.musicOn ? "translate-x-5 bg-black" : "bg-white"}`} /></button>
                </div>
                {cfg.musicOn && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {MUSICS.map((m) => (
                      <button key={m.id} onClick={() => set("music", m.id as MusicId)} className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${cfg.music === m.id ? "bg-white text-black border-white" : "border-white/15 text-zinc-300 hover:border-white/40"}`}>{m.label} <span className="opacity-50 font-normal">{m.bpm}</span></button>
                    ))}
                  </div>
                )}
                <label className="flex items-center gap-2.5 mt-4 text-sm cursor-pointer">
                  <input type="checkbox" checked={cfg.subtitles} onChange={(e) => set("subtitles", e.target.checked)} className="accent-[#C6FF3E] w-4 h-4" />
                  <Captions className="w-4 h-4 text-zinc-400" /> Sous-titres automatiques
                </label>
              </section>

              <button onClick={() => void generate()} disabled={analyzing || (!cfg.sourceValue.trim() && !siteUrl.trim() && !cfg.imageUrl)} className="w-full bg-[#C6FF3E] text-black font-bold text-base py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-white transition disabled:opacity-40 disabled:cursor-not-allowed">
                {analyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />} {analyzing ? "Préparation (analyse, script IA, stock)…" : "Générer ma vidéo IA"}
              </button>
              <p className="text-[11px] text-zinc-500 text-center">Gratuit pendant la bêta • Sans watermark • Export MP4 HD</p>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="glass rounded-3xl p-8 sm:p-12 mt-7 max-w-2xl mx-auto text-center">
            <div className="w-20 h-20 mx-auto rounded-full bg-violet-600/20 border border-violet-500/40 grid place-items-center pulse-ring">
              <Loader2 className="w-9 h-9 text-violet-300 animate-spin" />
            </div>
            <h2 className="font-display font-bold text-2xl mt-6">L'IA crée ta publicité…</h2>
            <p className="text-sm text-zinc-400 mt-1">« {result?.name} » — {STYLE_META[cfg.style].label} • {cfg.format} • {cfg.duration}s</p>
            <div className="text-left mt-8 space-y-2.5">
              {GENERATION_STEPS.map((s, i) => (
                <div key={s.label} className={`flex items-center gap-3 rounded-2xl border p-3.5 transition ${i < genStep ? "border-emerald-500/40 bg-emerald-500/10" : i === genStep ? "border-violet-500/50 bg-violet-500/10" : "border-white/10 opacity-50"}`}>
                  <span className="text-lg">{s.icon}</span>
                  <span className="text-sm font-medium flex-1">{s.label}</span>
                  {i < genStep ? <Check className="w-4 h-4 text-emerald-400" /> : i === genStep ? <Loader2 className="w-4 h-4 text-violet-300 animate-spin" /> : <span className="w-4 h-4 rounded-full border border-white/20" />}
                </div>
              ))}
            </div>
            <div className="h-2 bg-white/10 rounded-full mt-7 overflow-hidden"><div className="h-full bg-gradient-to-r from-violet-500 to-[#C6FF3E] transition-all duration-500" style={{ width: `${(genStep / GENERATION_STEPS.length) * 100}%` }} /></div>
          </div>
        )}

        {step === 2 && result && (
          <div className="grid lg:grid-cols-[1fr_380px] gap-6 mt-7">
            <div className="glass rounded-3xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold flex items-center gap-2"><Film className="w-4 h-4 text-[#C6FF3E]" /> Ta vidéo est prête 🎉</h2>
                <span className="text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full">Aperçu HD • {cfg.format}</span>
              </div>
              <VideoPlayer scenes={result.scenes} format={cfg.format} voiceOn={cfg.voiceOn} voiceId={cfg.voice} musicOn={cfg.musicOn} subtitles={cfg.subtitles} imageUrl={cfg.imageUrl} productName={result.name} cta={cfg.cta} />
              <div className="flex flex-wrap gap-2 mt-4">
                <button onClick={saveProject} className={`flex items-center gap-2 text-sm font-bold px-4 py-2.5 rounded-full transition ${saved ? "bg-emerald-500 text-white" : "bg-[#C6FF3E] text-black hover:bg-white"}`}>
                  {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />} {saved ? "Sauvegardée !" : "Sauvegarder"}
                </button>
                <ExportMp4Button scenes={result.scenes} format={cfg.format} productName={result.name} cta={cfg.cta} className="bg-white text-black hover:bg-[#C6FF3E]" />
                <button onClick={downloadScript} className="flex items-center gap-2 glass text-sm font-semibold px-4 py-2.5 rounded-full hover:bg-white/10"><Download className="w-4 h-4" /> Script .txt</button>
                <button onClick={generate} className="flex items-center gap-2 glass text-sm font-semibold px-4 py-2.5 rounded-full hover:bg-white/10"><RefreshCw className="w-4 h-4" /> Nouvelle variation</button>
                <button onClick={() => setStep(0)} className="flex items-center gap-2 glass text-sm font-semibold px-4 py-2.5 rounded-full hover:bg-white/10"><X className="w-4 h-4" /> Modifier</button>
              </div>
            </div>

            <div className="space-y-4">
              {analysis?.url && (
                <div className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-5">
                  <p className="text-sm font-bold text-emerald-300 flex items-center gap-2"><Globe className="w-4 h-4" /> Contenu réel utilisé depuis ton site</p>
                  <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed"><span className="font-semibold text-white">{analysis.siteName || analysis.title}</span>{analysis.description ? ` — ${analysis.description}` : ""}</p>
                  <p className="text-[11px] text-zinc-500 mt-2">Images du site utilisées dans le montage : {result.scenes.filter((s) => s.imageUrl).length} scène{result.scenes.filter((s) => s.imageUrl).length > 1 ? "s" : ""} sur {result.scenes.length}</p>
                </div>
              )}
              {analysisError && (
                <div className="rounded-3xl border border-amber-500/40 bg-amber-500/10 p-5 text-xs text-amber-200 leading-relaxed">⚠️ {analysisError}</div>
              )}
              {aiProvider && (
                <div className="rounded-3xl border border-violet-500/40 bg-violet-500/10 p-5 text-xs text-violet-200 leading-relaxed">
                  ✨ Script écrit par <b>{aiProvider}</b>, à partir du contenu réel de ton site. Relis-le dans le script ci-dessous.
                </div>
              )}
              {scriptError && (
                <div className="rounded-3xl border border-amber-500/40 bg-amber-500/10 p-5 text-xs text-amber-200 leading-relaxed">⚠️ {scriptError}</div>
              )}
              {stockCredits.length > 0 && (
                <p className="text-[11px] text-zinc-500 px-1">Vidéos stock : {stockCredits.join(", ")}</p>
              )}
              <div className="glass rounded-3xl p-5">
                <p className="text-xs font-bold tracking-widest text-zinc-500">SCRIPT GÉNÉRÉ PAR L'IA</p>
                <pre className="whitespace-pre-wrap text-sm text-zinc-300 mt-3 leading-relaxed font-sans">{result.script}</pre>
                <p className="text-xs text-zinc-500 mt-3">CTA : <span className="text-[#C6FF3E] font-semibold">{cfg.cta}</span></p>
              </div>
              <div className="glass rounded-3xl p-5">
                <p className="text-xs font-bold tracking-widest text-zinc-500">SCÈNES</p>
                <div className="space-y-2 mt-3">
                  {result.scenes.map((s) => (
                    <div key={s.id} className="flex gap-3 items-start rounded-2xl border border-white/10 p-3">
                      <span className={`w-9 h-9 rounded-xl bg-gradient-to-br ${s.gradient} grid place-items-center text-sm shrink-0`}>{s.visual.split(" ")[0]}</span>
                      <div className="min-w-0"><p className="text-sm font-semibold">{s.title} <span className="text-zinc-500 font-normal">• {s.duration}s</span></p><p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{s.text}</p></div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-3xl bg-gradient-to-br from-violet-700 to-fuchsia-600 p-5">
                <p className="font-bold">Prêt à publier ?</p>
                <p className="text-sm text-violet-100 mt-1">Exporte ton MP4 HD (9:16, 16:9, 1:1) avec « Exporter en MP4 » — optimisé TikTok, Reels, YouTube Ads.</p>
                <p className="text-[11px] text-violet-200 mt-2">💡 Le MP4 exporté est pour l'instant muet : la voix off se joue en direct dans l'aperçu. L'audio voix + musique dans le fichier arrivera avec le moteur de rendu serveur (étape suivante).</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07070B] grid place-items-center"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>}>
      <StudioInner />
    </Suspense>
  );
}
