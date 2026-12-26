"use client";
import { useState } from "react";
import { Download, Loader2, Film } from "lucide-react";
import { exportSceneVideo } from "@/lib/exportMp4";
import type { Format, Scene } from "@/lib/types";

interface Props {
  scenes: Scene[];
  format: Format;
  productName: string;
  cta?: string;
  className?: string;
}

export default function ExportMp4Button({ scenes, format, productName, cta, className }: Props) {
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    setPct(0);
    setLabel("Démarrage…");
    try {
      const blob = await exportSceneVideo({
        scenes,
        format,
        productName,
        cta,
        onProgress: (p, l) => { setPct(p); setLabel(l); },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${productName.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 40) || "adreel"}-${format.replace(":", "x")}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setLabel("Téléchargé ✓");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export MP4 impossible dans ce navigateur.");
      setLabel("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col gap-1.5">
      <button
        onClick={() => void run()}
        disabled={busy || !scenes.length}
        className={`inline-flex items-center gap-2 text-sm font-bold px-4 py-2.5 rounded-full transition disabled:opacity-60 ${className || "glass text-white hover:bg-white/10"}`}
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
        {busy ? `Export MP4 ${pct}%` : "Exporter en MP4"}
        <Download className="w-3.5 h-3.5 opacity-70" />
      </button>
      {busy && (
        <span className="block w-full max-w-[260px]">
          <span className="block h-1.5 bg-white/15 rounded-full overflow-hidden">
            <span className="block h-full bg-[#C6FF3E] transition-all" style={{ width: `${pct}%` }} />
          </span>
          <span className="block text-[11px] text-zinc-400 mt-1">{label}</span>
        </span>
      )}
      {!busy && label === "Téléchargé ✓" && <span className="text-[11px] text-emerald-400">{label}</span>}
      {error && <span className="text-[11px] text-amber-300 max-w-[300px] leading-snug">⚠️ {error}</span>}
    </span>
  );
}
