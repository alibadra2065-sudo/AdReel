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
  imageUrl?: string; // real product/site image assigned to this scene
  videoUrl?: string; // stock B-roll video (Pexels/Pixabay) for preview playback
}

export interface StockClip {
  id: number;
  videoUrl: string;
  poster: string;
  duration: number;
  photographer: string;
  width: number;
  height: number;
  source?: "pexels" | "pixabay";
}

/** Real content fetched from a product / SaaS URL by /api/analyze */
export interface SiteAnalysis {
  url: string;
  requestedUrl: string;
  title: string;
  siteName: string;
  description: string;
  ogImage: string;
  headings: string[];
  images: string[];
  screenshotUrl?: string;
  textPreview: string;
  analyzedAt: string;
}

export interface Project {
  id: string;
  name: string;
  sourceType: "url" | "upload" | "saas" | "texte";
  sourceValue: string;
  imageUrl?: string;
  images?: string[];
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
  sourceUrl?: string;
  analysis?: SiteAnalysis | null;
  aiProvider?: string;
  createdAt: string;
  status: "pret" | "generation";
  views?: number;
}

export interface StudioConfig {
  sourceType: "url" | "upload" | "saas" | "texte";
  sourceValue: string;
  imageUrl?: string;
  images?: string[];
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
  useSiteImages?: boolean;
  stockVideos?: StockClip[];
  /** When the user explicitly picks a stock clip, it wins over uploaded captures. */
  stockFirst?: boolean;
}
