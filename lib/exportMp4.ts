import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import type { Format, Scene } from "./types";

/**
 * Real MP4 export in the browser: each scene is drawn to a canvas
 * (brand gradient, headline, real site/uploaded image, captions, CTA),
 * encoded as H.264 with WebCodecs and muxed to an .mp4 file.
 * The exported video is silent (voice-over stays a live browser preview
 * for now — in-file TTS audio is the next step, see README).
 */

export interface ExportMp4Options {
  scenes: Scene[];
  format: Format;
  productName: string;
  cta?: string;
  onProgress?: (pct: number, label: string) => void;
}

const FPS = 30;
const SIZES: Record<Format, { w: number; h: number }> = {
  "9:16": { w: 720, h: 1280 },
  "16:9": { w: 1280, h: 720 },
  "1:1": { w: 1080, h: 1080 },
};

const COLORS: Record<string, string> = {
  "violet-500": "#8B5CF6", "violet-600": "#7C3AED", "violet-700": "#6D28D9", "violet-800": "#5B21B6", "violet-900": "#4C1D95",
  "fuchsia-500": "#D946EF", "fuchsia-600": "#C026D3",
  "zinc-700": "#3F3F46", "zinc-800": "#27272A", "zinc-900": "#18181B", "zinc-950": "#09090B",
  "amber-400": "#FBBF24", "amber-500": "#F59E0B", "amber-600": "#D97706",
  "orange-500": "#F97316", "orange-600": "#EA580C",
  "emerald-500": "#10B981", "emerald-600": "#059669",
  "teal-500": "#14B8A6", "teal-600": "#0D9488",
  "blue-500": "#3B82F6", "blue-600": "#2563EB",
  "cyan-500": "#06B6D4",
  "indigo-500": "#6366F1", "indigo-600": "#4F46E5", "indigo-800": "#3730A3",
  "pink-500": "#EC4899", "pink-600": "#DB2777",
  "rose-500": "#F43F5E", "rose-600": "#E11D48",
  "red-500": "#EF4444", "red-600": "#DC2626",
  "yellow-400": "#FACC15",
};

function gradientColors(gradient: string): [string, string, string] {
  const found: string[] = [];
  const re = /(?:from|via|to)-([a-z]+-\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(gradient)) && found.length < 3) {
    const hex = COLORS[m[1]];
    if (hex) found.push(hex);
  }
  while (found.length < 3) found.push(found[found.length - 1] || "#7C3AED");
  return [found[0], found[1], found[2]];
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
      if (ctx.measureText(line).width > maxWidth && words.length === 1) break;
    } else {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length > maxLines) lines.length = maxLines;
  // Ellipsis if we dropped words
  const joined = lines.join(" ");
  if (joined.length < text.replace(/\s+/g, " ").trim().length && lines.length) {
    let last = lines[lines.length - 1];
    while (last.length > 4 && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1).trim();
    lines[lines.length - 1] = last.replace(/[…\s]+$/, "") + "…";
  }
  return lines;
}

function drawWrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const lines = wrapLines(ctx, text, maxWidth, maxLines);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, startSize: number, maxWidth: number, weight = 800): number {
  let size = startSize;
  ctx.font = `${weight} ${size}px system-ui, Arial, sans-serif`;
  while (size > 12 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px system-ui, Arial, sans-serif`;
  }
  return size;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const proxied = /^(data:|blob:)/i.test(src) ? src : `/api/image?url=${encodeURIComponent(src)}`;
  const attempt = (url: string, attemptNum: number): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      const img = new Image();
      const timer = setTimeout(() => resolve(null), 9000);
      img.crossOrigin = "anonymous";
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => {
        clearTimeout(timer);
        if (attemptNum === 0 && url !== src) resolve(attempt(src, 1));
        else resolve(null);
      };
      img.src = url;
    });
  return attempt(proxied, 0);
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number, y: number, w: number, h: number, radius: number, zoom = 1
) {
  ctx.save();
  rr(ctx, x, y, w, h, radius);
  ctx.clip();
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
  ctx.save();
  rr(ctx, x, y, w, h, radius);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = Math.max(2, radius / 14);
  ctx.stroke();
  ctx.restore();
}

/** Whole image visible inside the frame (captures/screenshots) — no aggressive crop. */
function drawContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number, y: number, w: number, h: number, radius: number, zoom = 1
) {
  ctx.save();
  rr(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.fillStyle = "rgba(8,8,14,0.72)";
  ctx.fillRect(x, y, w, h);
  // Ghost cover behind the contained image so landscape captures don't leave
  // big flat-black bands inside the frame (cheap soft fill, no blur filter).
  ctx.save();
  ctx.globalAlpha = 0.5;
  const bs = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const bw = img.naturalWidth * bs;
  const bh = img.naturalHeight * bs;
  ctx.drawImage(img, x + (w - bw) / 2, y + (h - bh) / 2, bw, bh);
  ctx.restore();
  ctx.fillStyle = "rgba(8,8,14,0.42)";
  ctx.fillRect(x, y, w, h);
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
  ctx.save();
  rr(ctx, x, y, w, h, radius);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = Math.max(2, radius / 14);
  ctx.stroke();
  ctx.restore();
}

interface DrawCtx {
  W: number; H: number; u: number;
  productName: string; cta: string;
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  d: DrawCtx,
  scene: Scene,
  index: number,
  total: number,
  localT: number,
  img: HTMLImageElement | null
) {
  const { W, H, u } = d;
  const m = 46 * u;
  const [c1, c2, c3] = gradientColors(scene.gradient);
  const isLast = index === total - 1;

  // Background
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, c1);
  g.addColorStop(0.55, c2);
  g.addColorStop(1, c3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Decorative glows
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(W * 0.92, H * 0.08, 210 * u, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.12;
  ctx.beginPath(); ctx.arc(W * 0.05, H * 0.9, 260 * u, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Scene progress segments (top)
  const segH = Math.max(5, 7 * u);
  const gap = 10 * u;
  const segW = (W - 2 * m - gap * (total - 1)) / total;
  for (let i = 0; i < total; i++) {
    const x = m + i * (segW + gap);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    rr(ctx, x, 20 * u, segW, segH, segH / 2); ctx.fill();
    const fill = i < index ? 1 : i === index ? localT : 0;
    if (fill > 0) {
      ctx.fillStyle = "#C6FF3E";
      rr(ctx, x, 20 * u, Math.max(segH, segW * fill), segH, segH / 2); ctx.fill();
    }
  }

  const fade = Math.min(1, localT / 0.08);
  ctx.save();
  ctx.globalAlpha = fade;

  const wide = W > H;
  const lime = "#C6FF3E";

  // Brand pill (top-left) + counter (top-right)
  ctx.font = `800 ${30 * u}px system-ui, Arial, sans-serif`;
  const pillText = sceneIndexLabel(d.productName, 26);
  const pillW = Math.min(W * 0.62, ctx.measureText(pillText).width + 44 * u);
  ctx.fillStyle = lime;
  rr(ctx, m, 44 * u, pillW, 52 * u, 26 * u); ctx.fill();
  ctx.fillStyle = "#0A0A0A";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  fitFont(ctx, pillText, 30 * u, pillW - 30 * u);
  ctx.fillText(pillText, m + 22 * u, 44 * u + 27 * u);

  ctx.font = `700 ${26 * u}px system-ui, Arial, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.textAlign = "right";
  ctx.fillText(`${index + 1} / ${total}`, W - m, 44 * u + 27 * u);
  ctx.textAlign = "left";

  const shadow = () => { ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 18 * u; ctx.shadowOffsetY = 6 * u; };
  const noShadow = () => { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; };

  // Text entrance: slides up + fades in over the first ~18% of the scene
  const slideY = (1 - Math.min(1, localT / 0.18)) * 26 * u;

  const drawTextBlock = (x: number, y: number, width: number, headlineSize: number, bodyLines: number) => {
    shadow();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${headlineSize}px system-ui, Arial, sans-serif`;
    const afterHead = drawWrapped(ctx, scene.caption, x, y + slideY, width, headlineSize * 1.14, 4);
    noShadow();
    ctx.font = `500 ${30 * u}px system-ui, Arial, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    return drawWrapped(ctx, scene.text, x, afterHead + 18 * u, width, 40 * u, bodyLines);
  };

  const drawVisualPanel = (x: number, y: number, w: number, h: number) => {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 40 * u;
    ctx.shadowOffsetY = 16 * u;
    if (img) {
      if (scene.videoUrl) {
        // Stock poster: stronger Ken Burns so the exported MP4 visibly moves
        drawCover(ctx, img, x, y, w, h, 34 * u, 1.06 + 0.13 * localT);
      } else {
        // Product capture / site image: keep the whole image visible, gentle zoom
        drawContain(ctx, img, x, y, w, h, 34 * u, 1 + 0.05 * localT);
      }
    } else {
      rr(ctx, x, y, w, h, 34 * u);
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.fill();
      ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = Math.max(2, 3 * u);
      ctx.stroke();
      // Designed fallback: emoji + scene title + visual label (never a bare emoji on black)
      const emoji = scene.visual.split(" ")[0] || "✨";
      ctx.font = `${92 * u}px system-ui, Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(emoji, x + w / 2, y + h / 2 - 52 * u);
      ctx.font = `800 ${40 * u}px system-ui, Arial, sans-serif`;
      ctx.fillStyle = "#FFFFFF";
      fitFont(ctx, scene.title, 40 * u, w - 60 * u);
      ctx.fillText(scene.title, x + w / 2, y + h / 2 + 34 * u);
      ctx.font = `600 ${28 * u}px system-ui, Arial, sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillText(scene.visual, x + w / 2, y + h / 2 + 82 * u);
      ctx.textAlign = "left";
    }
    ctx.restore();
  };

  const drawCta = (cx: number, y: number) => {
    if (!d.cta) return;
    ctx.font = `800 ${34 * u}px system-ui, Arial, sans-serif`;
    const label = `👉 ${d.cta}`;
    fitFont(ctx, label, 34 * u, W * 0.8);
    // Gentle pulse on the final CTA so it draws the eye
    const pulse = 1 + 0.045 * Math.sin(localT * Math.PI * 6);
    const w = (ctx.measureText(label).width + 56 * u) * pulse;
    const h = 66 * u * pulse;
    y = y - (h - 66 * u) / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.4)"; ctx.shadowBlur = 24 * u; ctx.shadowOffsetY = 8 * u;
    ctx.fillStyle = lime;
    rr(ctx, cx - w / 2, y, w, h, h / 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#0A0A0A";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, cx, y + h / 2 + 2 * u);
    ctx.textAlign = "left";
  };

  if (wide) {
    const textW = W * 0.42;
    const endY = drawTextBlock(m, 150 * u, textW, 58 * u, 6);
    if (isLast) drawCta(m + textW / 2, Math.min(H - 96 * u, endY + 30 * u));
    drawVisualPanel(m + textW + 36 * u, 120 * u, W - 2 * m - textW - 36 * u, H - 120 * u - 56 * u);
  } else {
    const endHead = drawTextBlock(m, 140 * u, W - 2 * m, 62 * u, 4);
    const panelY = endHead + 26 * u;
    const panelH = H - panelY - (isLast ? 190 * u : 70 * u);
    drawVisualPanel(m, panelY, W - 2 * m, Math.max(160 * u, panelH));
    if (isLast) drawCta(W / 2, H - 110 * u);
  }

  ctx.restore();
}

function sceneIndexLabel(name: string, maxChars: number): string {
  const t = name.replace(/\s+/g, " ").trim();
  return t.length > maxChars ? t.slice(0, maxChars - 1).trim() + "…" : t;
}

export async function exportSceneVideo(opts: ExportMp4Options): Promise<Blob> {
  const scenes = opts.scenes;
  if (!scenes.length) throw new Error("Aucune scène à exporter.");
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") {
    throw new Error("Ton navigateur ne prend pas en charge l'encodage MP4. Utilise une version récente de Chrome ou Edge pour exporter.");
  }

  const { w: W, h: H } = SIZES[opts.format];
  const u = Math.min(W, H) / 720;
  const totalDuration = scenes.reduce((a, s) => a + s.duration, 0) || 30;
  const totalFrames = Math.round(totalDuration * FPS);

  opts.onProgress?.(2, "Chargement des images…");
  const images: (HTMLImageElement | null)[] = [];
  for (const s of scenes) {
    images.push(s.imageUrl ? await loadImage(s.imageUrl) : null);
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible dans ce navigateur.");

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: "avc", width: W, height: H, frameRate: FPS },
    fastStart: "in-memory",
  });

  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { encoderError = e; },
  });

  const codecCandidates = ["avc1.640033", "avc1.64002A", "avc1.4D401E", "avc1.42001F"];
  let codec = codecCandidates[codecCandidates.length - 1];
  for (const c of codecCandidates) {
    try {
      const supported = await VideoEncoder.isConfigSupported({
        codec: c, width: W, height: H, bitrate: 4_500_000, framerate: FPS, latencyMode: "quality",
      });
      if (supported.supported) { codec = c; break; }
    } catch { /* try next */ }
  }
  const bitrate = Math.min(8_000_000, Math.max(2_500_000, Math.round(W * H * FPS * 0.16)));
  encoder.configure({ codec, width: W, height: H, bitrate, framerate: FPS, latencyMode: "quality" });

  const d: DrawCtx = { W, H, u, productName: opts.productName, cta: opts.cta || "" };
  let frameIndex = 0;

  for (let si = 0; si < scenes.length; si++) {
    const scene = scenes[si];
    const frames = Math.max(1, Math.round(scene.duration * FPS));
    for (let f = 0; f < frames; f++) {
      if (encoderError) throw new Error("Encodage interrompu : " + (encoderError as Error).message);
      const localT = frames > 1 ? f / (frames - 1) : 0;
      drawScene(ctx, d, scene, si, scenes.length, localT, images[si]);
      const timestamp = Math.round((frameIndex / FPS) * 1_000_000);
      const frame = new VideoFrame(canvas, { timestamp, duration: Math.round(1_000_000 / FPS) });
      encoder.encode(frame, { keyFrame: f === 0 });
      frame.close();
      frameIndex++;
      if (encoder.encodeQueueSize > 12) {
        await new Promise<void>((resolve) => {
          const done = () => { encoder.removeEventListener("dequeue", done); resolve(); };
          encoder.addEventListener("dequeue", done);
          setTimeout(done, 4000);
        });
      }
      if (frameIndex % 10 === 0) {
        opts.onProgress?.(2 + Math.round((frameIndex / totalFrames) * 93), `Rendu ${si + 1}/${scenes.length}…`);
      }
    }
    opts.onProgress?.(2 + Math.round((frameIndex / totalFrames) * 93), `Scène ${si + 1}/${scenes.length} terminée`);
  }

  await encoder.flush();
  encoder.close();
  if (encoderError) throw new Error("Encodage MP4 impossible : " + (encoderError as Error).message);

  opts.onProgress?.(98, "Assemblage du fichier MP4…");
  muxer.finalize();
  opts.onProgress?.(100, "Terminé");
  return new Blob([target.buffer], { type: "video/mp4" });
}
