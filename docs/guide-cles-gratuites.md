# 📘 Guide visuel — Tes 2 clés gratuites (Gemini + Pexels) jusqu'à AdReel

> **Pour qui ?** Les débutants complets. Tu vas créer deux clés **100 % gratuites**,
> puis les coller dans AdReel pour activer les vrais scripts IA (Gemini) et les vraies vidéos stock (Pexels).
>
> **Durée totale :** environ 10 minutes.
> **Ce qu'il te faut :** un ordinateur si possible (plus facile qu'un téléphone), un navigateur récent (Chrome ou Edge).

## Légende des schémas

- 🔴 = clique ici
- 🟩 = bouton important à ne pas rater
- ⚠️ = attention / ne fais surtout pas ça
- Les schémas montrent **où se trouvent** les boutons. Leur position exacte peut bouger légèrement selon la langue (français/anglais) et la taille de ton écran : cherche le **nom du bouton entre crochets**.

> 🔐 **Règle d'or :** ne partage jamais tes clés (ni dans un chat, ni en capture d'écran, ni par email). Tu les colles **uniquement** dans AdReel, sur ton propre appareil.

---

## Étape 0 — Compte Google (seulement si tu n'en as pas déjà un)

```
┌─────────────────────────────────────────┐
│  accounts.google.com                    │
│                                         │
│  🔴 [ Créer un compte ]                 │ ← clique ici
│        → "Pour un usage personnel"      │
│  🔴 [ Nom .............. ]              │ ← écris ton nom
│  🔴 [ Gmail que tu veux @gmail.com ]    │ ← choisis ton adresse
│  🔴 [ Mot de passe .................. ] │
│  🔴 [ Confirmer le mot de passe ..... ] │
│  🔴 [ Suivant ]                         │ ← bouton en bas
└─────────────────────────────────────────┘
```

Suis ensuite les écrans qui s'affichent (les étapes de sécurité téléphone sont facultatives si proposées). À la fin, tu es connecté à Google.

---

## Étape 1 — Clé Gemini (Google AI Studio) → pour les scripts IA

**Lien officiel :** https://aistudio.google.com/app/apikey

### 1.1 Connexion

```
┌─────────────────────────────────────────┐
│  Sign in                                │
│  to continue to Google AI Studio        │
│                                         │
│  🔴 [ Ton adresse Gmail ............. ] │ ← écris ton Gmail
│  🔴 [ Suivant / Next      ]             │ ← bouton bleu, clique
│  🔴 [ Mot de passe ............... ]    │ ← puis ton mot de passe
│  🔴 [ Suivant / Next      ]             │
└─────────────────────────────────────────┘
```

### 1.2 Créer la clé

Une fois connecté, tu arrives sur la page **« API keys »** :

```
┌─────────────────────────────────────────┐
│  API keys                       🟩🔴   │
│                          [ + Create ]   │ ← GROS bouton en haut à droite
│                             [ API key ] │   Clique dessus !
└─────────────────────────────────────────┘
```

Une petite fenêtre s'ouvre :

```
┌─────────────────────────────────────────┐
│  Create API key                         │
│                                         │
│  🔴 [ Projet : sélectionné par défaut ] │ ← ne change rien
│                                         │
│  🟩🔴 [ Create ] / [ Créer ]           │ ← clique ici
└─────────────────────────────────────────┘
```

### 1.3 Copier la clé

Ta clé apparaît dans une liste (elle commence par **AIza…**) :

```
┌─────────────────────────────────────────┐
│  🔴 [ AIzaSy................... ] [⧉]  │ ← clique l'icône "copier"
│       (la clé est maintenant copiée)    │   (deux petits carrés)
└─────────────────────────────────────────┘
```

⚠️ **Ne clique surtout pas sur « Set up billing »** : on reste sur le palier gratuit. Plusieurs modèles Gemini sont affichés « Free of charge » sur la page officielle de tarifs (https://aistudio.google.com/docs/pricing). Si plus tard un message de « quota » apparaît, attends le lendemain : les quotas gratuits se réinitialisent chaque jour.

✅ **Clé Gemini créée.** Laisse cette page ouverte, on la collera à l'étape 3.

---

## Étape 2 — Clé Pexels → pour les vidéos stock

**Lien officiel :** https://www.pexels.com/api/

### 2.1 S'inscrire / se connecter

```
┌─────────────────────────────────────────┐
│  Pexels            [Log in] [Join] 🔴   │ ← haut à droite
│                                         │
│  Free Image and Video API               │
│  🟩🔴 [ Get Your API Key ]              │ ← gros bouton, clique
└─────────────────────────────────────────┘
```

Si tu n'as pas de compte Pexels : clique **« Join »** → crée un compte gratuit (email ou compte Google) → confirme l'email si on te le demande.

### 2.2 Copier ta clé

Une fois connecté, tu reviens sur la page API. Cherche la zone **« Your API Key »** :

```
┌─────────────────────────────────────────┐
│  Your API Key                           │
│  🔴 [ xxxxxxx.......... ] [⧉ copier]    │ ← clique "copier"
│  (ta clé personnelle s'affiche ici)     │
└─────────────────────────────────────────┘
```

Si tu vois un bouton **« Generate API Key »** à la place, clique-le d'abord : ta clé apparaîtra ensuite.

✅ **Clé Pexels créée.** Gratuit : 200 recherches/heure et 20 000/mois par défaut. AdReel affiche le crédit du vidéaste automatiquement (ex. « Vidéo : Prénom / Pexels »), comme demandé par Pexels.

---

## Étape 3 — Coller tes 2 clés dans AdReel (ton site de création de vidéos publicitaires)

Ouvre ton lien Vercel AdReel → **Studio**. Voici l'écran, simplifié :

```
┌── STUDIO (colonne de gauche) ──────────┐
│  ① Ta source produit                   │
│     [🔴 colle l'URL de ton produit]    │
│     [🔍 Analyser]                      │
│                                        │
│  ② Mes clés gratuites (pack 0 €)       │ ← panneau à ouvrir
│     🔴 [ Clé Gemini .............. ]   │ ← CLIC ici, puis Ctrl+V
│     🔴 [ Clé Pexels .............. ]   │ ← CLIC ici, puis Ctrl+V
│     🟩🔴 [ Enregistrer mes clés ]      │ ← GROS bouton vert, clique
│        → "Active ✓" vert = c'est bon   │
│                                        │
│  ③ Style de la vidéo ...               │
└────────────────────────────────────────┘
```

💡 **Les points « •••• » dans les champs sont normaux** : ta clé est bien collée, elle est juste cachée. Pour coller : clique dans le champ, puis **Ctrl+V** (Windows) ou **⌘V** (Mac).

🔐 Tes clés restent **uniquement dans ce navigateur, sur ton appareil** (elles ne sont jamais dans le code ni envoyées dans un chat). Pour les retirer plus tard : efface le champ puis clique « Enregistrer ».

✅ **Tes clés sont actives** quand « Active ✓ » apparaît en vert à côté de chaque champ.

---

## Étape 4 — Tester avec CashFlow Pro

```
┌── STUDIO ──────────────────────────────┐
│  ① Source → onglet [Mon SaaS] 🔴       │
│     🔴 [ https://cashflow-pro-... ]    │ ← colle ton lien
│     🔴 [🔍 Analyser]                   │ ← clique
│        → carte verte "Site analysé ✓"  │
│                                        │
│  Droite : 🔴 [ Chercher ] (Pexels)     │ ← vidéos stock
│                                        │
│  🟩🔴 [ Générer ma vidéo IA ]          │ ← gros bouton en bas à droite
│        → attends la préparation...     │
│        → ta vidéo s'affiche 🎉         │
│     [Exporter en MP4] pour télécharger │
└────────────────────────────────────────┘
```

(Pour de meilleurs visuels, tu peux aussi uploader 2 ou 3 captures d'écran de ton application dans l'onglet **« Mes captures »** : elles passent en priorité dans les scènes.)

### Comment savoir que ça a marché ?

- **Script** : bandeau violet **« ✨ Script écrit par Gemini… »** au-dessus du script.
- **Stock** : des vignettes vidéo apparaissent dans le panneau Pexels (colonne de droite), une est cochée 🟩.
- **Analyse** : carte verte « Site analysé » avec ton vrai titre, ta description et tes images.

---

## 🛟 Dépannage — les 4 cas les plus fréquents

| Ce que tu vois | Ce que ça veut dire | Quoi faire |
|---|---|---|
| « Quota gratuit Gemini atteint » | Trop de demandes aujourd'hui (palier gratuit) | Attends le lendemain, ou continue sans clé (les modèles intégrés gratuits prennent le relais) |
| « Clé refusée (403) » | Copie incomplète ou espace en trop | Recopie la clé complète, sans espaces, depuis Google AI Studio |
| « Clé Pexels refusée » | Mauvaise clé copiée | Retourne sur pexels.com/api → « Your API Key » → recopie la clé, puis ré-enregistre |
| Les champs sont vides au retour | Tu as changé de navigateur/appareil, ou le navigateur a effacé ses données | Recolle tes clés dans le même navigateur que tu utilises pour AdReel |

---

## ✅ Checklist finale

- [ ] Compte Google créé/connecté
- [ ] Clé Gemini copiée (commence par `AIza…`)
- [ ] Compte Pexels créé/connecté
- [ ] Clé Pexels copiée
- [ ] Les 2 clés collées dans « Mes clés gratuites » du Studio
- [ ] Bouton « Enregistrer mes clés » cliqué → « Active ✓ » visible
- [ ] Test : Mon SaaS → coller l'URL → Analyser → Générer
- [ ] (Optionnel) Captures de mon app uploadées dans « Mes captures »

> 🔐 **Rappel sécurité :** ne partage jamais tes clés — ni en texte, ni en capture d'écran. Si tu dois montrer un écran bloqué à quelqu'un, cache la clé avec ta main ou floute-la.

---

*Document généré pour le projet AdReel. Les libellés exacts des boutons Google/Pexels peuvent évoluer : en cas de doute, cherche le texte entre crochets dans les schémas.*
