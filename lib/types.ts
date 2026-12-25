export type AdStyle = "ugc" | "premium" | "avant-apres" | "saas" | "temoignage";
export type Format = "9:16" | "16:9" | "1:1";
export type VoiceId = "femme-jeune" | "homme-pro" | "homme-energetique" | "femme-premium" | "voix-off-cinema";
export type MusicId = "pop" | "electro" | "piano" | "hiphop" | "aucune";

export interface Scene {
  id: number;
  title: string;
  text: string;
  caption: string;
  duration: number;
  visual: string; // emoji / label for visual
  gradient: string;
}

export interface Project {
  id: string;
  name: string;
  sourceType: "url" | "upload" | "saas" | "texte";
  sourceValue: string;
  imageUrl?: string;
  style: AdStyle;
  format: Format;
  voice: VoiceId;
  voiceOn: boolean;
  music: MusicId;
  musicOn: boolean;
  cta: string;
  duration: number;
  language: string;
  scenes: Scene[];
  script: string;
  createdAt: string;
  status: "pret" | "generation";
  views?: number;
}

export interface StudioConfig {
  sourceType: "url" | "upload" | "saas" | "texte";
  sourceValue: string;
  imageUrl?: string;
  style: AdStyle;
  format: Format;
  voice: VoiceId;
  voiceOn: boolean;
  music: MusicId;
  musicOn: boolean;
  cta: string;
  duration: number;
  language: string;
  subtitles: boolean;
}
