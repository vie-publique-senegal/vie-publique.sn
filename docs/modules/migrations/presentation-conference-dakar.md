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
  perspectives. L'écran 13 « Pourquoi les chiffres diffèrent-ils selon les sources ? » est
  **conservé** (décision du 21/12/2026) : il porte la démarche scientifique.
- **Un écran ne reste jamais blanc** : chaque page montrée a sa capture de secours, affichée
  pendant le chargement et gardée si la page ne répond pas.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `app/config/migrations-conference.ts` | Ordre des écrans, titres, intervenants, page et figure montrées, textes, QR code |
| `app/pages/migrations/conference-dakar-2026.vue` | Écrans rédigés et notes de lecture ; chiffres lus dans le modèle |
| `app/components/Migrations/Deck/Stage.vue` | Scène 1 920 × 1 080 mise à l'échelle, bandeau, clavier, sommaire, écran noir |
| `app/components/Migrations/Deck/Embed.vue` | Cadre qui montre une page réelle du site et la met dans l'état voulu |
| `nuxt.config.ts` (`routeRules`) | `/migrations/**` accepte d'être encadrée **par le site lui-même** |
| `scripts/migrations/presentation-conference.mjs` | Captures, PDF, planche, version hors connexion, contrôles |
| `public/migrations-media/conference/` | Capture réelle de l'assistant ; `secours/` : captures de secours des pages montrées |

## Comment un écran montre le site

Une vue d'un écran (`views` dans la configuration) est l'une de ces trois choses :

| Vue | Effet | Exemple |
| --- | --- | --- |
| `figure` | La figure passe au premier plan avec les **classes du mode présentation du tableau de bord** (`obs-presenting` sur `<html>`, `is-presented` sur la figure), sans sa barre de commande | arrivées, mois par mois, Frontex, bilan humain, départs |
| `anchor` | La page défile jusqu'à la section | section « Bilan humain » avec sa photo |
| `fullMap` | La carte s'ouvre dans **son propre mode plein écran** (bouton « Plein écran » de la section 04) | zones de départ |
| aucune | La page telle quelle | annuaire |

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

Le site interdit le plein écran sur toutes ses pages (`Permissions-Policy: fullscreen=()`) :
il est autorisé **pour cette page seulement** (`routeRules`, `fullscreen=(self)`). Sans cette
exception, le bouton et la touche F ne font rien en production, sans message (constaté le
21/12/2026) ; en développement les en-têtes sont absents, donc le défaut ne s'y voit pas.
Repli en salle : F11 (plein écran du navigateur). Le bouton ↺ recharge la page montrée dans
le cadre : sur une page déjà dans son état d'origine, rien ne change à l'écran.

Les touches frappées **dans** un cadre sont rendues à la scène : changer d'écran ne dépend
pas de ce qu'on a cliqué. Exceptions, laissées à la page montrée : Espace, Entrée, Échap,
↑ ↓, Retour arrière, et toute saisie dans un champ (sauf PagePréc / PageSuiv, toujours
prises : ce sont les touches des télécommandes).

Téléphone tenu droit : les écrans s'empilent et les cadres deviennent des liens.

## Portraits : flous par défaut

Le support **ne contient aucun portrait** : l'écran 9 montre `/migrations/visages`. Mais la
publication sur le site **ne vaut pas autorisation de projection** (décision du 21/12/2026),
et les accords ne sont pas dans le dépôt. Donc, par défaut, **en ligne comme dans les
fichiers** : photographies et noms floutés dans le cadre, fiches non ouvrables, champ de
recherche masqué (`anonymous` dans la configuration). Restent lisibles : le nombre de
portraits, les filtres, la date du signalement.

Quand la rédaction a confirmé l'autorisation : ouvrir le support avec `?portraits=1`
(annuaire net, fiches ouvrables ; aucune capture de secours nette n'existe, le cadre attend
alors la page). `PORTRAITS=1 npm run migrations:presentation` fait de même pour le PDF et la
version hors connexion. La note sous le cadre crédite le journaliste Ayoba Faye et
l'initiative #PortésDisparus, et donne le nombre de portraits et la période des
signalements (lus dans `portraits-index.json`). Un signalement n'est jamais présenté comme
un décès.

## Fonds et gros plans (21/12/2026)

- **Fonds** : les écrans rédigés 2, 10, 12, 13 et 17 sont en bleu nuit (`tone: 'dark'`), avec
  l'ouverture, la carte et La Traversée ; les écrans qui montrent le site restent clairs. Sur
  fond sombre, les grands chiffres sont en sable (comme le chiffre d'ouverture du site).
- **Écran 10** : nombre de publications et d'organismes en grand, lus dans l'instantané et
  la bibliothèque. Un logo garde son fond blanc.
- **Vue d'une section** (bilan humain) : le sommaire latéral du site est masqué dans le
  cadre (`deck-section`, `Embed.vue`) et la section est calée au bord haut, sans le bandeau
  des visages. Rien n'est changé dans le tableau de bord.

## Lisibilité en amphithéâtre (22/12/2026)

Réglages propres au support, posés par `Embed.vue` dans le cadre — le tableau de bord et son
mode présentation ne changent pas.

- **Figures** : `zoom` sur une vue `figure` remplace le cran choisi par le mode présentation
  du site (1,5 à cette taille) et réduit les marges latérales. Valeur réglée figure par
  figure dans `migrations-conference.ts` : la plus forte qui tient sans défilement. Les
  détections Frontex gardent le cran du site (la courbe déborde au-delà). **À revérifier
  après toute retouche d'une figure montrée** (`npm run migrations:presentation`).
- **Carte** : plein écran agrandi (×1,2) ; actions d'export et seconde note masquées. La
  mention « Carte partielle » reste.
- **Écran 11** : vignette du graphique plus large et moins réduite.
- **Écran 16** : la seconde question reprend mot pour mot un exemple proposé par
  l'assistant ; la première reste celle de la capture de secours.

## Ce que le support ne montre pas (décision du 21/12/2026)

Une visite guidée montre **quelques éléments choisis, en gros plan** : elle ne reproduit pas
le tableau de bord. Retirés du support à la demande de la rédaction (ils restent sur le
site) : « Sénégalais arrivés aux Canaries, selon la source », la série OIM des décès et
disparitions, la répartition hommes / femmes / enfants. L'écran « D'où viennent les
données ? » n'encadre plus la page Ressources : il liste les organismes du catalogue (nom et
données exploitées, lus dans `bibliotheque.json`), sans description, filtre ni limites.
**Logo** seulement s'il figure dans `photos.json` (librement réutilisable) ; sinon le sigle
ou un repère court (`CONFERENCE_SOURCE_MARKS`) — ne jamais copier un logo sans vérifier sa
licence.

## Décomptes affichés

- Écran 2 : « N publications de N organismes » = **toutes** les sources de l'instantané
  (`snapshot.sources`, soit la bibliothèque de la page Ressources : 33 publications, 8
  organismes au 20/12/2026). Le modèle du tableau de bord (`model.sources`) n'en garde que
  celles qu'il cite (30 et 6) : c'était l'écart relevé le 21/12/2026.
- Écran 2, couvertures : premières pages de rapports de producteurs différents (OIM,
  Caminando Fronteras, HCR, Défenseur du peuple espagnol). Les bilans du ministère espagnol
  de l'Intérieur n'ont pas pu être téléchargés (site qui refuse les robots) ; le CILMI et
  Frontex ne publient pas de rapport à couverture dans la bibliothèque.
- Écran 12 : **trois niveaux à critère explicite** — « Disponible » (une série complète
  intégrée), « Partiellement documenté » (des données intégrées qui ne couvrent qu'une
  partie du sujet), « Non disponible dans l'Observatoire » (aucune série intégrée). L'ancien
  niveau « Insuffisant », sans critère propre, est supprimé.

## Écrans de perspectives

- **Territoires** : projet, annoncé comme tel ; aucun indicateur ni résultat.
- **La Traversée** (22/12/2026) : l'écran montre **le vrai récit dans un cadre**
  (`/migrations-media/traversee/index.html`, sans `?site=1` : pas de lien de sortie), comme
  les écrans de données. Il s'ouvre sur son accueil (carte des routes, une carte par récit) ;
  un clic lance le récit sur place, ↺ ramène à l'accueil, les flèches du clavier restent
  celles du support. Note sous le cadre : une ligne d'usage, sans mention « à l'essai » (retirée le 21/12/2026). Le récit projeté est
  donc celui du site, **avec ses chiffres et ses passages non encore validés** (liste dans
  `la-traversee.md`, « Points restés ouverts à l'ouverture ») : c'est une décision de la rédaction,
  à reprendre si l'un de ces points change. Capture de secours : `secours/traversee.jpg`.
  L'ancienne image du prototype (`conference/la-traversee.jpg`) est supprimée.
- **Assistant** : en direct là où il est allumé (`NUXT_MIGRATIONS_ASSISTANT_KEY`), sinon une
  capture de sa vraie réponse à l'une des deux questions de l'écran. Aucune mention « à l'essai »
  à l'écran, ni date d'ouverture, ni réserve sur le wolof (décisions du 21/12/2026). Jamais de réponse simulée. **La capture porte des chiffres** :
  la refaire après toute mise à jour de l'instantané.

## Secours et contrôles

Trois niveaux de secours :

1. **Capture de secours par vue**, servie par le site
   (`public/migrations-media/conference/secours/<id>[-n].jpg`, versionnée) : visible pendant
   le chargement, et gardée avec la mention « Capture » si la page ne répond pas après 12 s.
   La navigation continue normalement.
2. **Version hors connexion** (`presentation-hors-connexion.html`) : toutes les vues en
   images dans un seul fichier, navigation au clavier, aucun réseau.
3. **PDF** (une vue par page).

`npm run migrations:presentation` (serveur sur le port 3000, ou `BASE_URL=…`) refait les
captures de secours et produit dans `tmp/conference-dakar-2026/` (non versionné) : captures
aux deux tailles (1 920 × 1 080, 1 366 × 768), PDF, `planche.png`, version hors connexion.
Il échoue si : un écran rédigé déborde, un cadre ne s'affiche pas, la page défile, le
clavier ne répond pas (y compris depuis l'intérieur d'un cadre), la capture de secours ne
s'affiche pas lors d'une **panne simulée**, ou la version hors connexion ne s'ouvre pas
entièrement **réseau coupé**.

⚠️ Les captures de secours et celle de l'assistant **portent des chiffres** : relancer le
script après toute mise à jour de l'instantané.

## QR code

`CONFERENCE_QR` : tracé SVG de `https://www.vie-publique.sn/migrations` (correction M),
sans service externe. À régénérer si l'adresse change, et à relire avec un téléphone.

## Après la conférence

Retirer la page, la règle `routeRules` du support (celle de `/migrations/**` peut rester si
un autre support la réutilise), `public/migrations-media/conference/` et la ligne de
`CLAUDE.md`, ou archiver ce document.
