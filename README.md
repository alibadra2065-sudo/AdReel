# AdReel — SaaS de vidéos publicitaires IA

Crée des vidéos publicitaires haute qualité en 60 secondes, 100% IA.

## Concept
L'utilisateur colle une **URL produit**, uploade une **image/vidéo**, ou décrit son **SaaS**.
Il choisit : style (UGC, Premium, Avant/Après, Promo SaaS, Témoignage), **voix off IA**, **musique**, format (9:16 / 16:9 / 1:1), durée, CTA, langue, sous-titres.
L'IA génère : script, voix off, visuels, montage, sous-titres, rendu.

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
- [x] Voix off réelle via Web Speech API (aperçu + lecture dans le lecteur)
- [ ] Export MP4 réel (FFmpeg / Remotion sur worker)
- [ ] Génération vidéo IA via APIs (Runway / Kling / Veo)
- [ ] Auth + base de données (Supabase)
- [ ] Paiement Stripe (abonnement + crédits)
- [ ] Publication directe TikTok / Meta / YouTube
