"use client";
import { useEffect, useState } from "react";
import { KeyRound, ExternalLink, ShieldCheck, Check, Sparkles, Film } from "lucide-react";
import type { UserKeys } from "@/lib/userKeys";

interface Props {
  value: UserKeys;
  onChange: (next: UserKeys) => void;
}

export default function UserKeysPanel({ value, onChange }: Props) {
  const [gemini, setGemini] = useState(value.gemini || "");
  const [pexels, setPexels] = useState(value.pexels || "");
  const [pixabay, setPixabay] = useState(value.pixabay || "");
  const [saved, setSaved] = useState(false);

  useEffect(() => { setGemini(value.gemini || ""); }, [value.gemini]);
  useEffect(() => { setPexels(value.pexels || ""); }, [value.pexels]);
  useEffect(() => { setPixabay(value.pixabay || ""); }, [value.pixabay]);

  const save = () => {
    onChange({ gemini: gemini.trim() || undefined, pexels: pexels.trim() || undefined, pixabay: pixabay.trim() || undefined });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <section className="glass rounded-3xl p-5">
      <h2 className="font-bold flex items-center gap-2"><KeyRound className="w-5 h-5 text-[#C6FF3E]" /> Mes clés gratuites (pack 0 €)</h2>
      <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
        Optionnel mais recommandé : avec <b className="text-white">tes propres clés gratuites</b>, AdReel écrit de vrais scripts IA (Gemini) et trouve de vraies vidéos stock (Pixabay, et Pexels si tu as déjà une clé).
        Sans clé, AdReel reste en mode gratuit intégré (analyse de ton site + modèles pré-écrits).
      </p>

      <div className="space-y-4 mt-4">
        <div>
          <label className="text-xs font-bold flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-violet-300" /> Clé Gemini — scripts IA <span className="text-emerald-400 font-semibold">gratuite</span></label>
          <div className="flex items-center gap-2 mt-1.5">
            <input type="password" value={gemini} onChange={(e) => setGemini(e.target.value)} placeholder="Colle ta clé AIza… (optionnel)" autoComplete="off" className="flex-1 min-w-0 glass rounded-xl px-3.5 py-2.5 text-sm border border-white/10" />
            {value.gemini ? <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1 shrink-0"><Check className="w-3.5 h-3.5" /> Active</span> : null}
          </div>
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-300 hover:text-white mt-1.5">
            Créer ma clé Gemini gratuite <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div>
          <label className="text-xs font-bold flex items-center gap-1.5"><Film className="w-3.5 h-3.5 text-violet-300" /> Clé Pexels — vidéos stock <span className="text-emerald-400 font-semibold">gratuite</span></label>
          <div className="flex items-center gap-2 mt-1.5">
            <input type="password" value={pexels} onChange={(e) => setPexels(e.target.value)} placeholder="Colle ta clé Pexels (optionnel)" autoComplete="off" className="flex-1 min-w-0 glass rounded-xl px-3.5 py-2.5 text-sm border border-white/10" />
            {value.pexels ? <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1 shrink-0"><Check className="w-3.5 h-3.5" /> Active</span> : null}
          </div>
          <a href="https://www.pexels.com/api/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-300 hover:text-white mt-1.5">
            Créer ma clé Pexels gratuite <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div>
          <label className="text-xs font-bold flex items-center gap-1.5"><Film className="w-3.5 h-3.5 text-violet-300" /> Clé Pixabay — vidéos stock <span className="text-emerald-400 font-semibold">gratuite</span></label>
          <div className="flex items-center gap-2 mt-1.5">
            <input type="password" value={pixabay} onChange={(e) => setPixabay(e.target.value)} placeholder="Colle ta clé Pixabay (optionnel)" autoComplete="off" className="flex-1 min-w-0 glass rounded-xl px-3.5 py-2.5 text-sm border border-white/10" />
            {value.pixabay ? <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1 shrink-0"><Check className="w-3.5 h-3.5" /> Active</span> : null}
          </div>
          <a href="https://pixabay.com/api/docs/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-300 hover:text-white mt-1.5">
            Voir ma clé Pixabay sur pixabay.com/api/docs <ExternalLink className="w-3 h-3" />
          </a>
          <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">Utile si Pexels bloque la création de nouvelles clés : la clé Pixabay s'affiche dès que tu es connecté, sans demande à remplir.</p>
        </div>
      </div>

      <button onClick={save} className="mt-4 w-full bg-[#C6FF3E] text-black text-sm font-bold py-2.5 rounded-xl hover:bg-white transition">
        {saved ? "✓ Enregistré sur cet appareil" : "Enregistrer mes clés sur cet appareil"}
      </button>
      <p className="text-[11px] text-zinc-500 mt-2 flex items-start gap-1.5 leading-relaxed">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
        Tes clés restent <b className="text-zinc-300">uniquement dans ce navigateur</b>, sur ton appareil. Elles ne sont jamais dans le code ni envoyées dans le chat. Pour les retirer : efface le champ puis enregistre.
      </p>

      <details className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
        <summary className="text-sm font-bold cursor-pointer">📘 Guide pas à pas : créer mes clés gratuites</summary>
        <div className="text-xs text-zinc-300 leading-relaxed mt-3 space-y-4">
          <div>
            <p className="font-bold text-white">A) Clé Gemini (Google AI Studio) — pour les scripts IA</p>
            <ol className="list-decimal ml-4 mt-1.5 space-y-1">
              <li>Ouvre <span className="text-[#C6FF3E]">aistudio.google.com/app/apikey</span> et connecte-toi avec ton compte Google (crée-en un d'abord sur accounts.google.com si tu n'en as pas).</li>
              <li>Clique sur <b>« Create API key »</b> / « Créer une clé API ».</li>
              <li>Choisis <b>« Create key in new project »</b> (ou un projet existant), puis confirme.</li>
              <li>Copie la clé affichée (elle commence par <b>AIza…</b>), reviens ici, colle-la dans le champ Gemini, puis clique « Enregistrer ».</li>
              <li>Tu n'as <b>rien à payer</b> : reste sur le palier gratuit. Si un message « quota » apparaît plus tard, attends le lendemain (les quotas gratuits se réinitialisent chaque jour) ou demande-moi de changer de modèle.</li>
            </ol>
          </div>
          <div>
            <p className="font-bold text-white">B) Clé Pexels — pour les vraies vidéos stock</p>
            <ol className="list-decimal ml-4 mt-1.5 space-y-1">
              <li>Ouvre <span className="text-[#C6FF3E]">pexels.com/api</span> et crée un compte gratuit (email ou Google) si ce n'est pas fait.</li>
              <li>Sur la page API, connecte-toi, puis va dans la section <b>« Your API key »</b>.</li>
              <li>Clique pour afficher/copier ta clé personnelle.</li>
              <li>Reviens ici, colle-la dans le champ Pexels, puis clique « Enregistrer ».</li>
              <li>Gratuit : 200 recherches/heure et 20 000/mois. AdReel affiche le crédit du vidéaste (ex. « Vidéo : Prénom / Pexels »), comme demandé par Pexels.</li>
              <li><b>Attention :</b> il arrive que Pexels affiche « L'émission de nouvelles clés API est actuellement suspendue ». Si c'est ton cas, ne force pas : utilise la clé Pixabay ci-dessous, elle donne les mêmes vidéos stock gratuites dans AdReel.</li>
            </ol>
          </div>
          <div>
            <p className="font-bold text-white">C) Clé Pixabay — vidéos stock si Pexels est bloqué</p>
            <ol className="list-decimal ml-4 mt-1.5 space-y-1">
              <li>Ouvre <span className="text-[#C6FF3E]">pixabay.com</span> et clique <b>« S'inscrire »</b> : crée un compte gratuit (email ou Google/Facebook), puis connecte-toi.</li>
              <li>Une fois connecté, ouvre <span className="text-[#C6FF3E]">pixabay.com/api/docs/</span></li>
              <li>Sur cette page, va dans <b>« Search Images »</b>, puis dans les <b>paramètres</b> : le champ <b>« key »</b> affiche directement ta clé personnelle (une longue suite de chiffres et de lettres). Copie-la.</li>
              <li>Reviens ici, colle-la dans le champ Pixabay, puis clique « Enregistrer ». C'est prêt : AdReel peut chercher des vidéos stock Pixabay (gratuites, environ 100 recherches/minute). AdReel affiche le crédit de l'auteur, comme demandé par Pixabay.</li>
            </ol>
          </div>
          <p className="text-zinc-500">⚠️ Ne colle jamais tes clés dans un chat ou un email. Ici, elles ne servent qu'à appeler Gemini/Pexels/Pixabay depuis ton navigateur, avec ta clé.</p>
        </div>
      </details>
    </section>
  );
}
