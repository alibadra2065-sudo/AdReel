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
  cta?: string;
}

export default function VideoPlayer({ scenes, format, voiceOn, voiceId, musicOn, subtitles, imageUrl, productName, cta }: Props) {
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

  const aspect = format === "9:16" ? "aspect-[9/16] max-h-[560px]" : format === "16:9" ? "aspect-video w-full" : "aspect-square max-h-[480px]";
  const segFills = (() => {
    const elapsed = (progress / 100) * total;
    let acc = 0;
    return scenes.map((s) => {
      const start = acc;
      acc += s.duration;
      return Math.min(1, Math.max(0, (elapsed - start) / s.duration));
    });
  })();
  const isLast = sceneIdx === scenes.length - 1;
  const headline = subtitles ? scene?.caption : scene?.title;
  const imgSrc = scene?.imageUrl || imageUrl;
  const hasStockVideo = !!scene?.videoUrl;

  return (
    <div className="w-full">
      <div className={`relative mx-auto w-full ${aspect} rounded-3xl overflow-hidden bg-black border border-white/15 shadow-2xl shadow-violet-900/40`}>
        {/* Scene background */}
        {scene && (
          <div key={scene.id} className={`absolute inset-0 bg-gradient-to-br ${scene.gradient} animate-scene overflow-hidden`}>
            {/* Decorative glows */}
            <div className="absolute -top-16 -right-16 w-52 h-52 rounded-full bg-white/20 blur-2xl" />
            <div className="absolute -bottom-20 -left-16 w-64 h-64 rounded-full bg-black/25 blur-2xl" />
            {hasStockVideo ? (
              <video
                key={scene.videoUrl}
                src={scene.videoUrl}
                poster={imgSrc}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : imgSrc ? (
              // Blurred fill behind the contained capture (never crop the capture itself)
              <img
                key={`bg-${imgSrc}`}
                src={imgSrc}
                alt=""
                aria-hidden
                referrerPolicy="no-referrer"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-50 animate-kenburns-slow"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/10 to-black/80" />
            {/* Layout: headline zone / visual zone / subtitle+CTA zone (text never sits on the capture) */}
            <div className="relative h-full flex flex-col p-4 sm:p-5 pt-7">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold bg-[#C6FF3E] text-black px-3 py-1.5 rounded-full truncate max-w-[65%]">{productName.slice(0, 26)}</span>
                <span className="text-[11px] font-bold bg-black/45 backdrop-blur px-2.5 py-1.5 rounded-full border border-white/20 shrink-0">{format} • {sceneIdx + 1}/{scenes.length}</span>
              </div>

              {/* Headline in its own readable panel */}
              <div key={`head-${scene.id}`} className="animate-text-in mt-3.5">
                <div className="bg-black/50 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 shadow-xl">
                  <h3 className="font-display font-bold text-[22px] sm:text-4xl leading-[1.15]">
                    {headline}
                  </h3>
                </div>
              </div>

              {/* Visual zone */}
              <div className="flex-1 min-h-0 w-full mt-3 relative">
                {hasStockVideo ? null : imgSrc ? (
                  <div className="absolute inset-0 rounded-2xl overflow-hidden border border-white/25 shadow-2xl bg-black/35">
                    <img
                      key={`main-${scene.id}-${imgSrc}`}
                      src={imgSrc}
                      alt={productName}
                      referrerPolicy="no-referrer"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                      className="w-full h-full object-contain animate-kenburns"
                    />
                  </div>
                ) : (
                  /* Designed visual card when there is no photo/screenshot */
                  <div className="absolute inset-0 grid place-items-center">
                    <div className="w-full max-w-[88%] rounded-3xl bg-black/40 backdrop-blur-md border border-white/25 p-5 text-center shadow-2xl animate-text-in">
                      <div className="w-16 h-16 mx-auto rounded-2xl bg-white/15 border border-white/25 grid place-items-center text-4xl animate-floaty">{scene.visual.split(" ")[0]}</div>
                      <p className="font-display font-bold text-lg mt-3">{scene.title}</p>
                      <p className="text-white/85 text-sm leading-relaxed mt-1.5 line-clamp-3">{scene.text}</p>
                      <span className="inline-block mt-3 text-[11px] font-bold bg-white/15 border border-white/20 px-3 py-1 rounded-full">{scene.visual}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom: subtitle text + final CTA */}
              <div key={`sub-${scene.id}`} className="animate-text-in mt-3" style={{ animationDelay: "0.18s" }}>
                {subtitles && <p className="text-center text-sm sm:text-base font-semibold leading-snug bg-black/60 backdrop-blur px-4 py-2.5 rounded-2xl border border-white/10 line-clamp-2">{scene.text}</p>}
                {isLast && cta ? (
                  <div className="text-center mt-3">
                    <span className="inline-block bg-[#C6FF3E] text-black font-bold text-sm sm:text-base px-5 py-2.5 rounded-full shadow-xl animate-cta-pulse">👉 {cta}</span>
                  </div>
                ) : null}
              </div>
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

        {/* Per-scene progress segments */}
        <div className="absolute top-2 inset-x-4 flex gap-1.5 z-10">
          {segFills.map((f, i) => (
            <div key={i} className="flex-1 h-1.5 rounded-full bg-white/30 overflow-hidden">
              <div className="h-full bg-[#C6FF3E]" style={{ width: `${f * 100}%` }} />
            </div>
          ))}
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
        <span className="ml-auto text-[11px] text-zinc-500 flex items-center gap-1"><Maximize className="w-3.5 h-3.5" /> {format} • HD</span>
      </div>
      {voiceOn && <p className="text-[11px] text-zinc-500 mt-2">🎙️ Voix off : {voice.label} {musicOn ? "• 🎵 Musique activée" : ""}</p>}
    </div>
  );
}
