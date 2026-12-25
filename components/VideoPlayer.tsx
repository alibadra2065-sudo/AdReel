"use client";
import { useEffect, useRef, useState } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, RotateCcw } from "lucide-react";
import type { Scene, Format } from "@/lib/types";
import { VOICES } from "@/lib/templates";

interface Props {
  scenes: Scene[];
  format: Format;
  voiceOn: boolean;
  voiceId: string;
  musicOn: boolean;
  subtitles: boolean;
  imageUrl?: string;
  productName: string;
}

export default function VideoPlayer({ scenes, format, voiceOn, voiceId, musicOn, subtitles, imageUrl, productName }: Props) {
  const [playing, setPlaying] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [progress, setProgress] = useState(0); // 0-100 global
  const [muted, setMuted] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const total = scenes.reduce((a, s) => a + s.duration, 0) || 30;

  const scene = scenes[sceneIdx] || scenes[0];
  const voice = VOICES.find((v) => v.id === voiceId) || VOICES[0];

  const speak = (text: string) => {
    if (!voiceOn || muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "fr-FR";
      u.pitch = voice.pitch;
      u.rate = voice.rate;
      const vs = window.speechSynthesis.getVoices();
      const fr = vs.find((v) => v.lang.startsWith("fr"));
      if (fr) u.voice = fr;
      window.speechSynthesis.speak(u);
    } catch {}
  };

  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => {
      setProgress((p) => {
        const next = p + 100 / (total * 10); // 100ms tick
        if (next >= 100) {
          setPlaying(false);
          window.speechSynthesis?.cancel();
          return 100;
        }
        return next;
      });
    }, 100);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [playing, total]);

  useEffect(() => {
    const elapsed = (progress / 100) * total;
    let acc = 0;
    for (let i = 0; i < scenes.length; i++) {
      acc += scenes[i].duration;
      if (elapsed < acc) {
        if (i !== sceneIdx) {
          setSceneIdx(i);
          speak(scenes[i].text);
        }
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  const toggle = () => {
    if (progress >= 100) { setProgress(0); setSceneIdx(0); }
    setPlaying((v) => !v);
    if (!playing) setTimeout(() => speak(scenes[sceneIdx]?.text || ""), 150);
    else window.speechSynthesis?.cancel();
  };

  const restart = () => { setProgress(0); setSceneIdx(0); setPlaying(true); setTimeout(() => speak(scenes[0]?.text || ""), 150); };

  const aspect = format === "9:16" ? "aspect-[9/16] max-h-[520px]" : format === "16:9" ? "aspect-video w-full" : "aspect-square max-h-[460px]";

  return (
    <div className="w-full">
      <div className={`relative mx-auto w-full ${aspect} rounded-3xl overflow-hidden bg-black border border-white/15 shadow-2xl shadow-violet-900/40`}>
        {/* Scene background */}
        {scene && (
          <div key={scene.id} className={`absolute inset-0 bg-gradient-to-br ${scene.gradient} animate-scene`}>
            {scene.imageUrl || imageUrl ? (
              <img
                src={scene.imageUrl || imageUrl}
                alt={productName}
                referrerPolicy="no-referrer"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                className="absolute inset-0 w-full h-full object-cover opacity-90"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center px-6">
                  <div className="text-7xl mb-4 animate-floaty">{scene.visual.split(" ")[0]}</div>
                  <p className="text-white/70 text-sm font-medium">{scene.visual}</p>
                </div>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />
            {/* Top bar */}
            <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between">
              <span className="text-[11px] font-bold bg-black/50 backdrop-blur px-2.5 py-1 rounded-full border border-white/20">● REC • {format}</span>
              <span className="text-[11px] font-bold bg-[#C6FF3E] text-black px-2.5 py-1 rounded-full">{productName.slice(0, 22)}</span>
            </div>
            {/* Caption */}
            {subtitles && (
              <div className="absolute bottom-20 inset-x-0 px-5 text-center">
                <p className="inline-block bg-black/70 backdrop-blur text-white font-bold text-base sm:text-lg leading-snug px-4 py-2.5 rounded-2xl border border-white/10 max-w-[92%]">
                  {scene.caption}
                </p>
              </div>
            )}
            <div className="absolute bottom-4 inset-x-0 px-5 flex items-end justify-between">
              <p className="text-white/80 text-xs font-medium max-w-[70%]">{scene.title}</p>
              <p className="text-white/60 text-xs">{sceneIdx + 1} / {scenes.length}</p>
            </div>
          </div>
        )}

        {/* Center play */}
        {!playing && (
          <button onClick={toggle} className="absolute inset-0 grid place-items-center bg-black/30 hover:bg-black/40 transition">
            <span className="w-16 h-16 rounded-full bg-[#C6FF3E] text-black grid place-items-center pulse-ring">
              <Play className="w-7 h-7 fill-black ml-0.5" />
            </span>
          </button>
        )}

        {/* Progress */}
        <div className="absolute top-0 inset-x-0 h-1 bg-white/20">
          <div className="h-full bg-[#C6FF3E] transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 mt-3">
        <button onClick={toggle} className="w-10 h-10 rounded-full bg-white text-black grid place-items-center hover:bg-[#C6FF3E] transition">
          {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-black" />}
        </button>
        <button onClick={restart} className="w-10 h-10 rounded-full glass grid place-items-center hover:bg-white/10"><RotateCcw className="w-4 h-4" /></button>
        <button onClick={() => setMuted((m) => !m)} className="w-10 h-10 rounded-full glass grid place-items-center hover:bg-white/10">
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <span className="text-xs text-zinc-400 ml-1">{Math.floor((progress / 100) * total)}s / {total}s</span>
        <span className="ml-auto text-[11px] text-zinc-500 flex items-center gap-1"><Maximize className="w-3.5 h-3.5" /> {format} • 1080p</span>
      </div>
      {voiceOn && <p className="text-[11px] text-zinc-500 mt-2">🎙️ Voix off : {voice.label} {musicOn ? "• 🎵 Musique activée" : ""}</p>}
    </div>
  );
}
