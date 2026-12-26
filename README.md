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
Next.js 14 (App Router) + TypeScript + Tailwind CSS + lucide-react

## Roadmap MVP → V1
- [x] Landing, Dashboard, Studio, Bibliothèque
- [x] Moteur de génération (script + storyboard par style, extraction nom depuis URL)
- [x] Analyse réelle d'URL côté serveur : titre, description, bénéfices et images du site utilisés dans le script et le montage (avec aperçu + choix d'utiliser les images)
- [x] Voix off réelle via Web Speech API (aperçu + lecture dans le lecteur)
- [ ] Export MP4 réel (FFmpeg / Remotion sur worker)
- [ ] Génération vidéo IA via APIs (Runway / Kling / Veo)
- [ ] Auth + base de données (Supabase)
- [ ] Paiement Stripe (abonnement + crédits)
- [ ] Publication directe TikTok / Meta / YouTube
