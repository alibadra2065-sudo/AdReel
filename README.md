# AdReel — SaaS de vidéos publicitaires IA

Crée des vidéos publicitaires haute qualité en 60 secondes, 100% IA.

## Concept
L'utilisateur colle une **URL produit / SaaS**, uploade une **image/vidéo**, ou décrit son **SaaS**.
Il choisit : style (UGC, Premium, Avant/Après, Promo SaaS, Témoignage), **voix off IA**, **musique**, format (9:16 / 16:9 / 1:1), durée, CTA, langue, sous-titres.
L'IA génère : script, voix off, visuels, montage, sous-titres, rendu.

### Analyse réelle d'URL (`POST /api/analyze`)
Le serveur visite la page collée et en extrait le **vrai contenu** : titre réel, `og:site_name`, description/meta, titres (H1-H3 = bénéfices), texte principal, et les **images du site** (og:image + images produit, logos/icônes filtrés).
Ces données alimentent le script (nom réel, promesse, bénéfices) et le montage (chaque scène reçoit une image du site, désactivable). Si le site bloque l'analyse, l'app l'affiche clairement et retombe sur la description manuelle + l'upload.

## Pages
- `/` — Landing page premium (générateur rapide, templates, preuves sociales)
- `/dashboard` — Statistiques, projets récents, accès rapide au Studio
- `/studio` — Studio de création complet (source → options → génération → lecteur vidéo + script éditable)
- `/bibliotheque` — Mes vidéos sauvegardées (localStorage), lecteur, téléchargement script

## Lancement
```bash
npm install
npm run dev   # http://localhost:3000
```

## Stack
Next.js 14 (App Router) + TypeScript + Tailwind CSS + lucide-react + mp4-muxer

### Outils de rendu (pourquoi pas Chromium/FFmpeg dans Vercel ?)
- **Export MP4 réel (navigateur)** : les scènes sont dessinées en canvas (gradient brandé, titre géant, image réelle/site ou capture uploadée, sous-titres, CTA final), encodées en H.264 via **WebCodecs** et muxées en `.mp4` avec **mp4-muxer**. Aucun binaire lourd à héberger, fonctionne dans Chrome/Edge récents. Le fichier est muet pour l'instant : la voix off reste une lecture navigateur dans l'aperçu.
- **Images du site** : extraction HTML/JS + **proxy d'images** (`/api/image`, nécessaire pour que le canvas puisse utiliser les images distantes) + **capture d'écran Microlink** en secours quand le site n'a pas de photos (`<img>` absent, UI en CSS).
- **Upload multi-captures** : jusqu'à 6 captures de l'app/produit, redimensionnées automatiquement, utilisées en priorité dans les scènes. Les captures **se combinent** à l'analyse du site (l'URL et le nom réel du produit ne sont jamais écrasés par les noms de fichiers) : script écrit avec le contenu réel + tes captures dans la vidéo. Les captures sont affichées **entières** (cadre « contain » sur fond flouté, jamais recadrées agressivement), avec zoom lent animé dans l'aperçu et l'export MP4.
- **Prochaine étape (worker séparé)** : Chromium headless (Playwright) + FFmpeg/Remotion + TTS audio (ElevenLabs/OpenAI/Edge-TTS) + musique licenciée, pour un MP4 avec voix et musique incrustées. Ces binaires sont trop lourds pour les fonctions serverless Vercel, d'où un worker dédié (Render/Railway/Fly) plus tard.

### Pack 0 € (clés gratuites de l'utilisateur)
Dans le Studio, panneau « Mes clés gratuites » : l'utilisateur colle **ses propres clés** (stockées uniquement dans son navigateur, jamais dans le code).
📘 **Guide visuel pas à pas pour débutants** (où cliquer, de la création des comptes jusqu'à coller les clés dans AdReel) : [docs/guide-cles-gratuites.md](docs/guide-cles-gratuites.md)
- **Gemini (Google AI Studio, palier gratuit)** : écrit un vrai script IA à partir du contenu réel analysé du site (4 scènes en JSON, faits uniquement issus de la page). Sans clé ou en cas d'erreur/quota, repli honnête sur les modèles pré-écrits intégrés. Guide de création intégré dans l'app.
- **Pexels / Pixabay (clés gratuites)** : vraies séquences vidéo stock (B-roll) utilisées dans les scènes en aperçu ; l'affiche sert dans l'export MP4 canvas avec un zoom animé. Crédit auteur affiché. Pixabay est le secours officiel quand Pexels suspend l'émission de nouvelles clés (la clé Pixabay s'affiche connectée sur pixabay.com/api/docs → « key »). Sans clé, pas de stock.
- **Gemini robuste** : en cas de lenteur/404 sur un modèle, l'app essaie automatiquement le modèle gratuit suivant ; si tout échoue, les modèles pré-écrits intègrent les bénéfices réels extraits du site (plus de scripts génériques).
- Aucune génération vidéo IA type Runway/Kling n'est connectée : ces APIs sont payantes à la seconde. Le rendu « pro sans budget » repose sur templates animés + captures réelles + stock libre.

## Roadmap MVP → V1
- [x] Landing, Dashboard, Studio, Bibliothèque
- [x] Moteur de génération (script + storyboard par style, extraction nom depuis URL)
- [x] Analyse réelle d'URL côté serveur : titre, description, bénéfices et images du site utilisés dans le script et le montage (avec aperçu + choix d'utiliser les images)
- [x] Voix off réelle via Web Speech API (aperçu + lecture dans le lecteur)
- [x] Export MP4 HD réel dans le navigateur (canvas + WebCodecs H.264 + mp4-muxer) — muet pour l'instant
- [x] Templates vidéo brandés (titre géant, carte visuelle, barres par scène, CTA final) — plus de fond noir/emoji seul
- [x] Capture d'écran auto du site (Microlink) en secours quand aucune image n'est trouvée + proxy d'images same-origin
- [x] Upload multi-captures (jusqu'à 6 images) utilisées en priorité dans les scènes
- [x] Pack 0 € : clés gratuites utilisateur (Gemini AI Studio + Pexels + Pixabay) stockées en local — script IA réel + B-roll stock vidéo, avec repli intégré sans clé
- [x] Correctifs retour utilisateur : nom du produit jamais remplacé par un nom de fichier, analyse d'URL conservée quand on upload des captures, visuels « contain » lisibles + animations (zoom lent, textes animés, CTA pulsant) dans l'aperçu et l'export MP4
- [x] Filtre anti-phrases techniques : les messages d'erreur du code JS des sites analysés (« Cannot convert undefined… », « Transition was aborted… ») ne peuvent plus devenir des titres/bénéfices du script (filtre dans l'analyseur, le moteur et le prompt Gemini ; classement des chaînes UI réelles des bundles JS)
- [ ] MP4 avec voix off + musique incrustées (worker Playwright/FFmpeg/Remotion + TTS)
- [ ] Génération vidéo IA via APIs (Runway / Kling / Veo)
- [ ] Auth + base de données (Supabase)
- [ ] Paiement Stripe (abonnement + crédits)
- [ ] Publication directe TikTok / Meta / YouTube
