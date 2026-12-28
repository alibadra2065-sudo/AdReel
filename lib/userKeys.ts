export interface UserKeys {
  gemini?: string;
  pexels?: string;
  pixabay?: string;
}

const STORAGE_KEY = "adreel-user-keys";

/** User's OWN free-tier API keys, stored only in their browser localStorage. */
export function loadUserKeys(): UserKeys {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return {
      gemini: typeof parsed?.gemini === "string" ? parsed.gemini.trim() : undefined,
      pexels: typeof parsed?.pexels === "string" ? parsed.pexels.trim() : undefined,
      pixabay: typeof parsed?.pixabay === "string" ? parsed.pixabay.trim() : undefined,
    };
  } catch {
    return {};
  }
}

export function saveUserKeys(keys: UserKeys): void {
  try {
  const clean: UserKeys = {
    gemini: keys.gemini?.trim() || undefined,
    pexels: keys.pexels?.trim() || undefined,
    pixabay: keys.pixabay?.trim() || undefined,
  };
  if (!clean.gemini && !clean.pexels && !clean.pixabay) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    /* storage unavailable (private mode…) — keys simply won't persist */
  }
}
