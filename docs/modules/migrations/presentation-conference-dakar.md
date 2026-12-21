# Présentation de l'Observatoire — Conférence de Dakar (21/12/2026)

> Support **événementiel** de la première présentation publique de l'Observatoire (UCAD 2,
> Dakar). Distinct du tableau de bord et de son mode présentation, qu'il ne modifie pas.
> Créé le 21/12/2026. Tâches ouvertes : [`todo-feuille-de-route.md`](./todo-feuille-de-route.md), « Présentation de la Conférence de Dakar ».
> Règles de lecture des données : celles du [document de référence](./observatoire-migrations.md),
> appliquées telles quelles.

## En bref

| | |
| --- | --- |
| Adresse | `/migrations/conference-dakar-2026` (écran précis : `#8`) |
| Statut | Non indexée (`noindex, nofollow`, balise **et** en-tête), absente du sitemap et de toute navigation. **Ce n'est pas une protection** : rien de confidentiel n'y figure |
| Format | 13 écrans 16:9, environ 18 minutes, trois parties (pourquoi · les données · méthode et suites) |
| Données | Instantané de l'Observatoire (`useMigrationsData`) et fichiers publiés ; consolidation du 20/12/2026. **Aucun chiffre écrit dans la page ni dans la configuration** |
| Sorties de secours | `npm run migrations:presentation` → `tmp/conference-dakar-2026/` (non versionné) |

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `app/config/migrations-conference.ts` | **Tout ce qui se retouche en répétition** : ordre des écrans (ordre du tableau `CONFERENCE_SLIDES`), titres, intervenants (`CONFERENCE_SPEAKERS`), textes des écrans sans données (constat, méthode, disponibilité des données, perspectives, phrase de fin), QR code |
| `app/pages/migrations/conference-dakar-2026.vue` | Les 13 écrans : un bloc `<template #id>` par écran, graphiques SVG dessinés pour la projection, calculs à partir du modèle. `definePageMeta({ layout: false })` |
| `app/components/Migrations/Deck/Stage.vue` | Scène : toile fixe 1 920 × 1 080 mise à l'échelle, clavier, télécommande, plein écran, sommaire, écran noir, apparitions progressives, pile (téléphone), impression |
| `scripts/migrations/presentation-conference.mjs` | Captures de chaque écran (3 tailles), contrôle des débordements et du clavier, PDF, planche, version HTML autonome |

## Modifier la présentation

- **Changer l'ordre** : déplacer une entrée de `CONFERENCE_SLIDES`. La numérotation, le
  sommaire et la barre de progression suivent. **Retirer un écran** : supprimer son entrée
  (son bloc dans la page peut rester).
- **Changer un titre, un intervenant, un texte** : dans la configuration seulement.
- **Ajouter un écran** : une entrée dans `CONFERENCE_SLIDES` + un bloc `<template #id>` dans
  la page. `steps: n` = n apparitions progressives (éléments `deck-step`, masqués tant que
  `step < k`).
- **Un titre ne porte jamais un chiffre de l'année en cours** : il vieillirait au prochain
  import. Les chiffres s'affichent depuis le modèle.
- Après toute retouche : `npm run migrations:presentation` (serveur local sur le port 3000),
  qui échoue si un texte sort d'un écran, puis relire la planche.

## Navigation

→ ↓ PageSuiv Espace Entrée = suivant · ← ↑ PagePréc Retour arrière = précédent · Début / Fin ·
numéro puis Entrée = écran précis · F ou F5 (touche « lecture » des télécommandes) = plein
écran · S ou Échap = sommaire · B ou « . » = écran noir. Commandes à l'écran au mouvement de
la souris seulement. Aucune progression automatique, aucun défilement. `?complet=1` affiche
d'emblée les apparitions progressives ; `?impression=1` met un écran par page (PDF).
Téléphone tenu droit : les écrans s'empilent, à relire en défilant.

La page pose `obs-presenting` sur `<html>` : la garde d'`app.vue` ne recharge jamais la page
pendant une projection.

## Ce que montre chaque écran, et d'où viennent les chiffres

| N° | Écran | Données (toutes lues dans le modèle) | Source |
| --- | --- | --- | --- |
| 1 | Ouverture | Carte de la route (`map.json`), courbes **schématiques** | Natural Earth |
| 2 | Pourquoi cet Observatoire ? | Aucune | — |
| 3 | Arrivées depuis 1994 | `arrivals.years`, sommets par `notablePeaks`, cumul provisoire en pointillé | Ministère espagnol de l'Intérieur |
| 4 | 2026 mois par mois | `monthlyArrivals` (part des deux mois les plus forts, calculée), évolution à période égale | Ministère espagnol de l'Intérieur |
| 5 | Les Sénégalais | `frontex.years` : totaux annuels, mois de l'année en cours avec leur statut, mêmes mois de l'année précédente | Frontex |
| 6 | Bilan humain | `toll` : route atlantique et total par année, bilan provisoire hachuré ; OIM cité à part | Caminando Fronteras ; OIM / MMP |
| 7 | Départs | `departures`, `placesCumul` ; `operations` dans un encadré séparé | OIM Sénégal ; autorités sénégalaises |
| 8 | Carte | `placesCumul.places` (cercles) ; zones de départ de `territoires.json` **si le fichier est publié** (anneaux sans effectif, même règle que `departureZones()`) | OIM ; presse et sources officielles des zones |
| 9 | Visages | `pickFeaturedPortraits` : la sélection déjà publiée (`visages-accueil.json`) ; nombre et période des signalements calculés | Ayoba Faye, #PortésDisparus |
| 10 | Méthode | Dernière date couverte par source pour l'année en cours ; nombre de publications et d'organismes | Catalogue de l'Observatoire |
| 11 | Disponibilité des données | Qualification saisie (`CONFERENCE_GAPS`) | Audit du corpus, 20/12/2026 |
| 12 | Trois angles morts | Part « non renseignée » du dernier bulletin qui publie une répartition ; durée d'observation des départs ; deux bilans de la même année | OIM ; Caminando Fronteras |
| 13 | Perspectives | Aucune ; QR code vers `/migrations` | — |

## Choix éditoriaux propres à ce support

- **Détections Frontex sur un écran à part** (5), jamais sur le graphique des arrivées et
  jamais rapportées à elles : aucune « part de Sénégalais » n'est calculée.
- **Interceptions dans un encadré séparé** de l'écran des départs, titré « autre indicateur,
  à ne pas additionner » ; année en cours hachurée et datée, aucun taux d'évolution.
- **Bilan humain** : une seule série tracée (Caminando Fronteras) ; l'OIM est citée en pied
  d'écran et à l'écran 12 (« 9 757 ou 1 239 »), comme illustration de l'écart entre méthodes.
  Les deux chiffres ne sont ni additionnés ni substitués.
- **Carte** : cercles = effectifs publiés par l'OIM ; anneaux = zones de départ documentées
  par d'autres sources, sans effectif ; les localités connues seulement par un secours, un
  naufrage ou la résidence des passagers ne sont pas dessinées. Les étiquettes sont rangées
  dans l'océan, reliées par un trait : aucun repère n'est déplacé.
- **Visages** : les quatre portraits de la sélection éditoriale déjà en ligne, avec leur
  situation datée (`portraitSituation`). Bloc sous `data-clarity-mask`.
- **Disponibilité des données** (écran 11) : quatre niveaux, **sans score ni pourcentage** ;
  « absent de notre corpus » ne veut jamais dire « inexistant ». À réviser quand une source
  entre au catalogue.
- **Perspectives** : trois colonnes — en ligne, en cours, ambitions. Rien n'est annoncé
  comme disponible s'il ne l'est pas (wolof, assistant, carte de vulnérabilité = ambitions).
- **Titre de l'ouverture** : « Observatoire des migrations », demandé pour la conférence ;
  l'en-tête des écrans garde le nom officiel (`MIGRATIONS_NAME`).

## Solutions de secours

`npm run migrations:presentation` produit dans `tmp/conference-dakar-2026/` :

- `presentation-conference-dakar-2026.pdf` — un écran par page, 16:9 ;
- `presentation-hors-connexion.html` — fichier unique, écrans en images, flèches et plein
  écran, **aucun accès réseau** (à copier sur une clé) ;
- `ecrans-<taille>/NN-<id>.png`, `planche.png`.

Les apparitions progressives y sont déjà toutes affichées. Les chiffres de ces fichiers sont
ceux de l'instantané au moment de la génération : les régénérer après tout import.

## QR code

Tracé SVG enregistré dans la configuration (`CONFERENCE_QR`), généré avec `uqr` (niveau de
correction M) pour `https://www.vie-publique.sn/migrations` : aucun service externe à
l'affichage. Relu par un lecteur automatique sur les captures 1 920, 1 366 et 1 280 px ; à
relire avec un téléphone, dans la salle, avant la séance. Si l'adresse change, régénérer le
tracé (`encode(url, { ecc: 'M', border: 0 })`, un rectangle par suite de modules).

## Après la conférence

Décider : conserver la page comme archive (elle continuerait de lire l'instantané courant :
figer alors les chiffres, ou garder le PDF comme trace), ou la retirer (page, configuration,
composant `Deck/`, script, ligne `migrations:presentation` de `package.json`, ce document).
La généralisation du format à d'autres présentations est à la feuille de route.
