# Présentation de l'Observatoire — Conférence de Dakar (21/12/2026)

Support projeté à la Conférence de Dakar (UCAD 2). Adresse :
`/migrations/conference-dakar-2026` — page événementielle **sans layout**, non indexée
(`noindex, nofollow`, balise et en-tête), absente de la navigation et du sitemap.
L'absence d'indexation n'est pas une protection : rien de confidentiel n'y figure.

## En bref

Depuis la révision du 21/12/2026, le support est une **visite guidée du site**, pas un
diaporama redessiné. Premier critère d'acceptation : la fidélité à l'Observatoire.

- **Écrans de données** : la vraie page du site dans un cadre (`MigrationsDeckEmbed`) — le
  tableau de bord, la carte, l'annuaire, la bibliothèque. Aucun graphique n'est redessiné,
  aucun portrait n'est copié ; les filtres, survols, périodes, zoom et fiches fonctionnent.
- **Écrans rédigés** : couleurs, polices et graisses du tableau de bord (fond blanc, encre,
  bleu nuit là où le site est sombre ; serif réservé au titre d'ouverture, comme sur
  l'accueil). **Aucun chiffre écrit** : tout vient de l'instantané.
- 17 écrans, trois parties (plan de l'atelier) : Pourquoi · Les données · Méthode et
  perspectives. L'écran 13 « Ce que mesure chaque chiffre » est facultatif (retirer sa
  ligne de `CONFERENCE_SLIDES`).

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `app/config/migrations-conference.ts` | Ordre des écrans, titres, intervenants, page et figure montrées, textes, QR code |
| `app/pages/migrations/conference-dakar-2026.vue` | Écrans rédigés et notes de lecture ; chiffres lus dans le modèle |
| `app/components/Migrations/Deck/Stage.vue` | Scène 1 920 × 1 080 mise à l'échelle, bandeau, clavier, sommaire, écran noir |
| `app/components/Migrations/Deck/Embed.vue` | Cadre qui montre une page réelle du site et la met dans l'état voulu |
| `nuxt.config.ts` (`routeRules`) | `/migrations/**` accepte d'être encadrée **par le site lui-même** |
| `scripts/migrations/presentation-conference.mjs` | Captures, PDF, planche, version hors connexion, contrôles |
| `public/migrations-media/conference/` | Captures réelles : prototype de La Traversée, assistant |

## Comment un écran montre le site

Une vue d'un écran (`views` dans la configuration) est l'une de ces trois choses :

| Vue | Effet | Exemple |
| --- | --- | --- |
| `figure` | La figure passe au premier plan avec les **classes du mode présentation du tableau de bord** (`obs-presenting` sur `<html>`, `is-presented` sur la figure), sans sa barre de commande | arrivées, mois par mois, Frontex, bilan humain, départs |
| `anchor` | La page défile jusqu'à la section | section « Bilan humain » avec sa photo |
| `fullMap` | La carte s'ouvre dans **son propre mode plein écran** (bouton « Plein écran » de la section 05) | zones de départ |
| aucune | La page telle quelle | annuaire, bibliothèque |

Le cadre n'ajoute au site qu'une feuille de style de quelques lignes (en-tête du site masqué,
bouton de l'assistant masqué, retrait bas du mode présentation supprimé). **Aucun code du
tableau de bord ni de son mode présentation n'est modifié.** Un cadre n'est chargé que pour
l'écran courant et ses deux voisins. Les miniatures (ouverture, dernier écran, « Du rapport
au graphique ») sont les mêmes cadres, non manipulables.

⚠️ **En-têtes de sécurité.** Le site interdit d'être encadré (`X-Frame-Options: DENY`,
`frame-ancestors 'none'`). Une règle de `routeRules` l'autorise pour `/migrations/**`
**depuis le site lui-même seulement** (`SAMEORIGIN`, `frame-ancestors 'self'`), et la page
du support reçoit `frame-src 'self'`. En développement les en-têtes sont désactivés : seuls
`npm run build && npm run preview`, ou la production, prouvent que les cadres s'affichent.
Contrôle après déploiement :
`curl -sI https://www.vie-publique.sn/migrations | grep -iE 'x-frame|frame-ancestors'`
doit donner `SAMEORIGIN` et `frame-ancestors 'self'`. Si un cadre est refusé, l'écran le
dit et propose d'ouvrir la page dans un onglet.

## Navigation

→ PageSuiv Espace Entrée : suivant (vue suivante, puis écran suivant) · ← PagePréc :
précédent · Début / Fin · numéro + Entrée : écran précis · F ou F5 : plein écran · S ou
Échap : sommaire · B ou « . » : écran noir · **R : recharger la page montrée** (retour à
l'état d'origine après une fiche ouverte, une période changée, un zoom).

Les touches frappées **dans** un cadre sont rendues à la scène : changer d'écran ne dépend
pas de ce qu'on a cliqué. Exceptions, laissées à la page montrée : Espace, Entrée, Échap,
↑ ↓, Retour arrière, et toute saisie dans un champ (sauf PagePréc / PageSuiv, toujours
prises : ce sont les touches des télécommandes).

Téléphone tenu droit : les écrans s'empilent et les cadres deviennent des liens.

## Portraits

Le support **ne contient aucun portrait** : l'écran 9 montre `/migrations/visages`, donc
exactement ce que la rédaction publie au moment de la projection (une fiche retirée du site
disparaît du support). Les validations et accords ne sont pas dans le dépôt : **ils ne
peuvent pas être vérifiés ici**, la publication sur le site en tient lieu. Dans les fichiers
qui circulent (PDF, version hors connexion, conducteur), les portraits de l'annuaire sont
**floutés** par défaut (`PORTRAITS=1` pour les garder nets). Un signalement n'est jamais
présenté comme un décès.

## Écrans de perspectives

- **Territoires** : projet, annoncé comme tel ; aucun indicateur ni résultat.
- **La Traversée** : capture réelle du prototype (branche `conference-bornes`), prise
  **sans son texte ni ses commandes** — le récit nomme un témoin dont l'accord reste à
  recueillir et porte des durées non validées. Mention « Prototype en cours de validation ».
  Décisions : `la-traversee.md`.
- **Assistant** : en direct là où il est allumé (`NUXT_MIGRATIONS_ASSISTANT_KEY`), sinon une
  capture de sa vraie réponse à l'une des deux questions de l'écran. Français « en essai »,
  wolof « à développer ». Jamais de réponse simulée. **La capture porte des chiffres** :
  la refaire après toute mise à jour de l'instantané.

## Secours et contrôles

`npm run migrations:presentation` (serveur sur le port 3000) produit dans
`tmp/conference-dakar-2026/` (non versionné) : une capture par vue aux deux tailles
(1 920 × 1 080, 1 366 × 768), `presentation-conference-dakar-2026.pdf`, `planche.png`,
`presentation-hors-connexion.html` (captures fidèles, navigation au clavier, aucun réseau).
Il échoue si un écran rédigé déborde, si un cadre ne s'affiche pas, si la page défile ou si
le clavier ne répond pas — y compris depuis l'intérieur d'un cadre.

Sans réseau, les cadres n'existent pas : utiliser la version hors connexion.

## QR code

`CONFERENCE_QR` : tracé SVG de `https://www.vie-publique.sn/migrations` (correction M),
sans service externe. À régénérer si l'adresse change, et à relire avec un téléphone.

## Après la conférence

Retirer la page, la règle `routeRules` du support (celle de `/migrations/**` peut rester si
un autre support la réutilise), `public/migrations-media/conference/` et la ligne de
`CLAUDE.md`, ou archiver ce document.
