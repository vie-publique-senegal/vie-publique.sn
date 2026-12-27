# Observatoire des migrations irrégulières (`/migrations`)

> **Nom et périmètre (13/12/2026).** La plateforme s'appelle **« Observatoire des migrations
> irrégulières »** (forme courte « Observatoire » dans l'en-tête sur téléphone) ; le nom vit à
> un seul endroit, `MIGRATIONS_NAME` / `MIGRATIONS_NAME_SHORT` dans `app/config/migrations.ts`.
> Le tableau de bord actuel reste consacré à **la route atlantique vers les Canaries** (H1 :
> « Le drame migratoire sur la route des Canaries »). L'Observatoire pourra couvrir plus tard
> d'autres routes — Méditerranée, Amériques — : **rien n'est développé pour elles**, et aucune
> donnée d'une autre route ne doit entrer dans les figures actuelles (voir « Séparation des
> données par route »). Les détections par route de Frontex sont dans le modèle
> (`frontexRoutes`) mais **ne sont pas affichées**. Les URL `/migrations/**` ne changent pas.

> **État au 20/12/2026.** Section en ligne et référencée depuis le 16/12/2026. Les évolutions
> des 18, 19 et 20/12/2026 (second lot de portraits, arrivées mois par mois, séries longues,
> bilan humain posé sur sa photo, bandeau photo de section) sont **commitées et poussées sur
> `develop`** ; le déploiement est manuel et **ce document ne dit pas ce qui est en ligne** :
> le vérifier avec `npm run migrations:seo-verifier` ou sur le site. Les briefs d'origine (V1
> à V2.3, non versionnés) se sont remplacés pour l'interface, **jamais** pour les règles de
> lecture des données ; leur histoire est dans le journal des décisions et dans git.

## Par où commencer

**Une information = un seul document.** Les autres y renvoient.

| Je cherche… | Document |
| --- | --- |
| Les règles à ne pas casser, en bref (chargées à chaque session) | `CLAUDE.md`, section « Observatoire des migrations irrégulières » |
| Le détail d'une règle, d'une section, d'un fichier, d'une décision | ce document |
| **Ce qui reste à faire, à confirmer, à décider ; les sujets à ouvrir** | [`todo-feuille-de-route.md`](./todo-feuille-de-route.md) — seule liste de tâches ouvertes |
| Les chantiers plus lointains, non décidés | [`site-dedie-pistes.md`](./site-dedie-pistes.md) |
| Le futur modèle Directus (rien n'est créé) | [`schema-directus-propose.md`](./schema-directus-propose.md) |
| Le récit immersif « La Traversée » (à l'essai, entrées ouvertes le 21/12/2026) | [`la-traversee.md`](./la-traversee.md) |
| La page de la Conférence de Dakar | hors section : `docs/modules/evenements/evenements.md` |
| Le support projeté à la Conférence de Dakar (`/migrations/conference-dakar-2026`) | [`presentation-conference-dakar.md`](./presentation-conference-dakar.md) |

**Ordre de lecture selon la tâche** — toujours « Règles de lecture » ; puis : *chiffres* →
« Mettre à jour les données » et la sous-section de la figure concernée ; *interface* →
« Layout, navigation, thème » et « Robustesse de l'affichage » ; *portraits* → « Les visages
du drame » en entier ; *référencement, mesure d'audience* → « Référencement, données
structurées et mesure d'audience ». Le journal des décisions, en fin de document, dit
pourquoi une règle existe.

**Tenir la documentation à jour, dans le même commit que le code :** une règle nouvelle →
sa section ici (+ une ligne dans `CLAUDE.md` si elle ne se devine pas dans le code) ; une
décision → une ligne au journal ; une tâche ouverte → la feuille de route, **nulle part
ailleurs** ; une tâche finie → supprimée de la feuille de route. Pas de nombre qui vieillit
(fiches, tests, entrées) hors des passages datés.

**Commandes** (toutes existent dans `package.json`) :

| Quand | Commande |
| --- | --- |
| Après toute modification des sources de données | `npm run migrations:import` puis `npm run migrations:check` |
| Avant un commit sur la section | `npx vitest run test/unit/migrations`, `npx eslint` et `npx prettier --write` **sur les fichiers touchés** (jamais `npm run format`), `npx nuxi typecheck` (zéro erreur attendu) |
| Événements / portraits | `npm run migrations:evenements` ; `npm run migrations:portraits -- <lot.csv>` (lot hors dépôt) |
| Photo ajoutée dans `public/migrations-media/` | `npm run migrations:vignettes` |
| Carte de l'ouverture retouchée | `npm run migrations:carte-secours`, puis `npm run migrations:carte-verifier` |
| Après un déploiement | `npm run migrations:seo-verifier` (voir « Après un déploiement ») |
| Captures de contrôle (ordinateur + téléphone, non versionnées) | `node tmp/captures-migrations/capturer.cjs [préfixe]`, serveur local sur le port 3000 ; à refaire après toute évolution visible |

**Hors dépôt** (dossier privé `../observatoire-migrations-prive/`, jamais copié ici) : le
fichier de relecture des signalements, les lots de portraits (`lot-portraits-valides.csv`,
`lot-portraits-en-attente-2026-12-18.csv`), les scripts qui les construisent
(`construire-lot-valide.ts`, `construire-lot-2.ts`), les compléments saisis par la rédaction
(`complements-redaction.csv`), les originaux des photographies et leur inventaire. Le classeur
de référence des chiffres (Google Sheets) n'est jamais lu par le site : son export passe par
`scripts/migrations/source/annexe-v2.json`.

## Pages

Six routes, **toutes** dans le layout `migrations` (même en-tête, même pied de page) :

| Route | Rôle | `<title>` |
| --- | --- | --- |
| `/migrations` | Tableau de bord : ouverture et chiffres clés, puis six sections numérotées au défilement continu (bilan humain, arrivées, départs, carte, actualités, visages) | Migration irrégulière au Sénégal et route des Canaries \| Vie Publique (titre exact, sans suffixe) |
| `/migrations/ressources` | « Sources et méthodologie » : bibliothèque, catalogue, méthodologie, glossaire | Migration irrégulière au Sénégal – Sources et données \| Vie Publique |
| `/migrations/visages` | Annuaire des portraits publiés | Migrants disparus sur la route des Canaries \| Vie Publique |
| `/migrations/visages/<slug>` | Fiche d'un portrait (404 si non publié ou retiré) | nom public – situation datée \| Vie Publique Sénégal (`portraitSeo`) |
| `/migrations/evenements` | Chronologie complète, filtres année + localité (`annee`, `localite`) | Naufrages et secours en mer au Sénégal \| Vie Publique |
| `/migrations/evenements/<slug>` | Fiche d'un événement (404 si inconnu ou non publié) | titre de l'événement \| Vie Publique |

`/migrations/actualites` n'existe pas : l'entrée « Actualités » de l'en-tête mène à la section
`#actualites` du tableau de bord, qui renvoie vers la chronologie complète.

**Événements (V2.3)** — un événement = une fiche, qui regroupe toutes ses sources. La colonne
`validation` de `scripts/migrations/source/evenements.csv` décide de tout :

- `publie` → `evenements.json`, seul fichier embarqué dans le build ;
- `brouillon` → `evenements-brouillons.json`, chargé **uniquement** par le serveur de
  développement (`import.meta.dev`, dans `useMigrationsEvents`) et signalé par un bandeau et une
  étiquette « Brouillon ». En production, la fiche répond 404 et n'apparaît ni dans la
  chronologie, ni sur la carte.

**Depuis le 13/12/2026, les sept événements sont en `publie`** (décision de la rédaction) :
chronologie et fiches sont dans le build public. Tous portent une photo du lieu, signalée
« Photo d’illustration » sur la fiche (pas sur les vignettes de la chronologie). Un nouvel
événement entre en `brouillon`, puis passe en `publie` (`npm run migrations:evenements`).
La fiche (`evenements/[slug].vue`) ne rend jamais une rubrique vide : récit, évolution du
bilan, photos, vidéos (YouTube chargé au clic seulement), portraits liés (lien **établi** par
`evenement_id` dans le lot de portraits, jamais déduit), articles du site (ils gardent leur
adresse), événements liés (`evenements_lies`, puis même localité). Données structurées :
`Article` en JSON-LD brut (`key: 'ld-evenement'`) — **jamais `Event`**.

**Tableau de bord** (`MIGRATIONS_SECTIONS`) :

| Ancre | Section | Contenu |
| --- | --- | --- |
| `#vue-ensemble` | 01 Vue d'ensemble | Bandeau bleu océan : symbole + nom, H1, deux actions, carte interactive (courbes **schématiques**), sélecteur `[2026 · Provisoire] [2025] [2024] [2023]`, trois indicateurs datés et sourcés, **décès et disparitions en premier** |
| `#arrivees` | 02 Les arrivées aux Canaries | En-tête en **bandeau photo** (titre sur l'image, emplacement `arrivees`) ; Années complètes (pleine largeur, titre calculé : les deux variations en chiffres, celle de l'année en cours à période égale) ; cumul à date égale : personnes et embarcations côte à côte, évolutions calculées ; **« Les Sénégalais sur la route des Canaries »** : une figure `#fig-frontex-senegal` à trois vues (`serie=courbe\|chaleur\|tableau`) ; tableau unique CILMI / Frontex `#fig-ecarts-senegalais` |
| `#bilan-humain` | 03 Le bilan humain des traversées | Trois niveaux : (1) **dernier bilan documenté**, chiffre et texte posés sur la photo `bilan-humain` (période et statut au-dessus du chiffre) ; (2) `fig-bilan-humain` = colonnes empilées de Caminando Fronteras (route atlantique + autres routes vers l'Espagne, total au-dessus), sélecteur de période ; (3) `fig-bilan-humain-oim` = série OIM / Missing Migrants Project, à part, jamais additionnée |
| `#profils` | 04 Qui part du Sénégal ? | Bloc sable (sélecteur de période, **trois indicateurs sur une ligne** : personnes, embarcations, part de Sénégalais avec drapeau, + photo `profils`) ; nationalités ; hommes/femmes/enfants en deux lectures (`profil=evolution`) ; départs par période (pleine largeur) ; **« Les interceptions au Sénégal »** (`#fig-operations`, pleine largeur) : colonnes par année, embarcations arraisonnées à part |
| `#carte` | 05 La carte des départs et des événements | Une carte, trois vues dans cet ordre : **Départs au Sénégal** (par défaut, sur le **cumul** des bulletins ; ou bulletin par bulletin) · Événements · Route atlantique (`vue=departs\|evenements\|route`). Zoom et déplacement, infobulles, classement synchronisé, fiche par localité, plein écran |
| `#actualites` | 06 Actualités et chronologie des drames | Trois articles illustrés (Directus `news`, étiquette `migrations`) — **bloc masqué s'il n'y en a aucun** ; chronologie illustrée (`Timeline.vue`) : cinq derniers événements, lien vers `/migrations/evenements` |
| `#visages` | 07 Les visages du drame | **Quatre portraits au plus** (`PORTRAITS_ON_DASHBOARD`), lien « Voir tous les portraits → » ; état vide sobre tant qu'aucun lot n'est importé |
| _(sans numéro)_ | « D'où viennent ces données ? » | Bloc de fin (`.obs-origin`) : organismes réellement utilisés, date de consolidation, bouton vers Ressources, lien « Télécharger les rapports » (`/migrations/ressources#documents`) |

**Ressources** (`MIGRATIONS_RESOURCE_SECTIONS`) :

| Ancre | Section | Contenu |
| --- | --- | --- |
| `#documents` | 01 Bibliothèque documentaire | Deux filtres seulement : organisme (tuiles) et année ; toujours du plus récent au plus ancien. Une ligne `#doc-<ID>` par document : vignette, titre, organisme, période, description (2 lignes), bloc « Détails » à la demande. Libellé du bouton selon le comportement réel (« Consulter le PDF », « Télécharger le fichier Excel », sinon « Consulter la publication »). Bouton de fichier **seulement** si `recupere` et `urlDocument` |
| `#sources` | 02 Catalogue des sources | Une carte `#source-<id>` par organisme : logo **seulement s'il est librement réutilisable** (`photos.json` → `logos`), nom complet (sigle), présentation, données, périmètre, limites, « Voir les N documents » (filtre la bibliothèque), site officiel. Aucun organisme n'est présenté comme partenaire |
| `#methodologie` | 03 Méthodologie | Onze questions dépliables `#methode-<id>` (`MIGRATIONS_METHODS`) |
| `#glossaire` | 04 Glossaire et sigles | Entrées `#glossaire-<id>` (sigles et notions), ordre alphabétique, recherche |

Les identifiants d'ancre sont des **URL publiques** (`app/config/migrations.ts`) : ne pas les
renommer. Chaque figure a son ancre (`#fig-…`), utilisée par « Partager », le catalogue et le
mode présentation. **Anciennes ancres** : `/migrations#ressources`, `#documents`, `#sources`,
`#methodologie` et `#glossaire` sont redirigées (côté client, `replace`) vers la page
Ressources (`MIGRATIONS_LEGACY_ANCHORS`) — un fragment n'atteint jamais le serveur, une 301
est impossible.

**Paramètres d'URL** (lus au setup, jamais écrits au clic ; produits par « Partager ») —
tableau de bord : `periode`, `vue` (`route` \| `departs` \| `evenements`), `indicateur`
(`pirogues`), `lieu`, `historique=1`, `chiffres`, `profil` (`evolution`),
`cumul=1`, `compat` (`1` \| `2`, voir « Robustesse de l'affichage »), `presentation=1` (ouvre le mode présentation : c'est ce que fait l'entrée de
l'en-tête depuis une autre page). `serie` (`courbe` \| `chaleur` \| `tableau`). Ressources : `organisme`, `annee`. Chronologie : `annee`, `localite`.
Annuaire : `nom` (jamais `q` : voir « Identités et outils tiers »), `annee`, `localite`, `situation`. L'ancien `fiche=<id>` (V2) redirige en 301
vers l'annuaire.
`demo=1` : **serveur de développement uniquement**, voir « Aperçu local ».

## Séparation des données par route

Règle V2.2 : **chaque route ne charge que ce qu'elle affiche.** Un `import` statique dans une
page ou un composant part dans le code de cette route ; un `import()` dynamique **dans**
`useAsyncData` ne s'exécute qu'au rendu serveur et ne laisse dans le payload que le
sous-ensemble renvoyé.

| Fichier (`app/assets/data/migrations/`) | Contenu | Chargé par |
| --- | --- | --- |
| `snapshot.json` | Observations, sources **allégées** (organisme, période, liens), Frontex, cartes OIM | tableau de bord, Ressources (phrases de méthode calculées) |
| `bibliotheque.json` | Documents détaillés, organismes, glossaire | **Ressources seulement** |
| `evenements.json`, `map.json`, `photos.json` | Événements validés, fond de carte, photos | tableau de bord ; fiche (événement lié, import dynamique) |
| `portraits-index.json` | Cartes de portrait (nom, situation, localité, photo — **sans récit**) | annuaire (import statique) ; tableau de bord (import dynamique ; le payload ne reçoit qu'un sous-ensemble : les 4 cartes de la section 06 (`PORTRAITS_ON_DASHBOARD`), les 4 du bandeau, et les cartes rattachées à un événement ou à un lieu de départ, pour la carte) |
| `portraits.json` | Fiches complètes | **fiche seulement** (import dynamique, une seule fiche dans le payload) |
| `visages-accueil.json` | Sélection éditoriale du bandeau des visages : quatre `slug`, prénom d'affichage, cadrage (**tenu à la main**) | tableau de bord (import dynamique, avec les cartes) |

Les liens entre pages (`NavLink.vue`, liens « Méthode » de `Figure.vue`) portent
`prefetch-on="interaction"` : sans cela, Nuxt précharge le code de la page visée dès que le
lien est visible, et le tableau de bord téléchargerait la bibliothèque. Dans `Figure.vue`, le
tableau de données n'est construit qu'à la première ouverture de « Données » et le lien CSV
(`data:`) n'est calculé qu'après le montage : ni l'un ni l'autre ne pèsent dans le HTML.

## Fichiers

| Rôle | Fichier |
| --- | --- |
| Layout autonome, en-tête collant, thème (variables CSS) | `app/layouts/migrations.vue` |
| Tableau de bord | `app/pages/migrations/index.vue` |
| Sources et méthodologie | `app/pages/migrations/ressources.vue` |
| Annuaire des portraits / fiche | `app/pages/migrations/visages/index.vue`, `visages/[slug].vue` |
| Données par route : tableau de bord, annuaire, fiche | `app/composables/useMigrationsEditorial.ts`, `useMigrationsDirectory.ts`, `useMigrationsPortraitSheet.ts` |
| Section active + arrivée sur une ancre ; lien de fiche et mode démo | `app/composables/useMigrationsSectionSpy.ts`, `useMigrationsPortraitLink.ts` |
| Chemins, sections des deux pages, menu « Explorer », anciennes ancres, questions de méthode, `MIGRATIONS_INDEXABLE` | `app/config/migrations.ts` |
| Composants | `app/components/Migrations/` (`Figure`, `Map`, `Explorer`, `FrontexChart`, `FrontexMatrix`, `ColumnChart` / `StackedColumns` (colonnes, séries longues comprises), `LineChart` (courbe de l'historique complet des arrivées), `HistorySpan` (sélecteur 5 ans · 10 ans · tout), `Timeline` (chronologie illustrée), `FrontexTable`, `Portraits` (annuaire filtrable), `PortraitGrid`, `NavLink`, `PageBand`, `Photo`, `Logo`, `Sigle`, `Presenter`, `Sommaire`…) |
| Instantané des données chiffrées (seul fichier de chiffres lu par le site) | `app/assets/data/migrations/snapshot.json` |
| Bibliothèque documentaire, organismes, glossaire | `app/assets/data/migrations/bibliotheque.json` |
| Fond de carte projeté (2 vues) | `app/assets/data/migrations/map.json` |
| Événements validés (7) / portraits publiés (**43 fiches** au 19/12/2026 : 24 du 13/12 + 19 du second lot) : fiches complètes et index des cartes / photos par emplacement | `app/assets/data/migrations/evenements.json`, `portraits.json`, `portraits-index.json`, `photos.json` |
| Images servies : couvertures de rapports, portraits, photos | `public/migrations-media/` (⚠️ **jamais** `public/migrations/` : ce dossier masque la page en développement — 301 vers `/migrations/`) |
| Logique pure (modèle, validation, CSV) | `shared/migrations.ts` |
| Adaptateurs éditoriaux en liste blanche (événements, portraits, lecture CSV) | `shared/migrations-editorial.ts` |
| Périodes statistiques : lecture et mise en forme (court, intermédiaire, détaillé) | `shared/migrations-periods.ts` |
| Types | `types/migrations.ts` |
| Contenus Directus liés (lecture seule) | `server/api/migrations/ressources.get.ts` |
| Import, validation, carte, événements, portraits | `scripts/migrations/` (`source/annexe-v2.json`, `source/lieux.json`, `source/editorial.json`, `source/evenements.csv`, `source/modele-evenements.csv`, `source/modele-portraits.csv`) |
| Mode de compatibilité, image de secours de la carte, contrôle visuel | `app/config/migrations.ts` (`useMigrationsCompat`), `public/migrations-media/carte/`, `scripts/migrations/generate-hero-fallback.mjs`, `scripts/migrations/check-hero-map.mjs` |
| Référencement : règle robots, sitemap, données structurées ; mesure d'audience ; contrôle du HTML servi ; variantes d'images | `shared/migrations-seo.ts`, `app/composables/useMigrationsRobots.ts`, `useMigrationsAnalytics.ts`, `scripts/migrations/check-seo.mjs`, `generate-event-thumbs.mjs`, `test/unit/migrations/seo.test.ts` |
| Chronologie et fiche d'événement | `app/pages/migrations/evenements/index.vue`, `evenements/[slug].vue`, `app/composables/useMigrationsEvents.ts`, `useMigrationsEventSheet.ts` |
| Séries complémentaires (détections par nationalité et par route, bilan par zone de départ, historique des départs) : construction, lignes de tableau, contrôles | `shared/migrations-series.ts` ; composants `SeriesChart.vue` (courbes comparées), `ZoneColumns.vue` (colonnes par zone), `BarRows.vue` (valeur absente, ligne d'intervalle) |
| Colonnes, fenêtres de période, densité, sommets annotés ; pays et drapeaux | `shared/migrations-columns.ts`, `shared/migrations-countries.ts` |
| Identités et outils tiers (GA4, Clarity, pixel Meta) | `shared/migrations-privacy.ts`, `app/plugins/migrations-analytics-identity.client.ts`, `migrations-portrait-boundary.client.ts` |
| Prévisualisation privée (développement local seulement) | `modules/migrations-private-preview/`, `scripts/migrations/preview-private.ts` |
| Sélection du bandeau des visages ; événements en brouillon (développement seulement) | `app/assets/data/migrations/visages-accueil.json`, `evenements-brouillons.json` |
| Scripts d'import | `scripts/migrations/import-snapshot.ts`, `import-evenements.ts`, `import-portraits.ts`, `prepare-portraits.ts`, `build-map.mjs` |
| Tests (un fichier par sujet) + fiches fictives de démonstration | `test/unit/migrations/*.test.ts` (`model`, `series-longues`, `bilan-humain`, `arrivees-mensuelles`, `oim-jj`, `periods`, `map-views`, `featured`, `countries`, `seo`, `social-links`, `robustesse-affichage`), `test/fixtures/migrations/demo.ts` |

## Mettre à jour les données

Le site ne contacte **jamais** Google Sheets. Tout vit dans des fichiers versionnés.

**Chiffres** — `npm run migrations:import`

1. Exporter le classeur au format de `scripts/migrations/source/annexe-v2.json` : observations,
   catalogue des sources, `complementFrontex` (mois publiés par année + `dernierMois`),
   `cartesOIM` (lieu, pirogues, personnes estimées par bulletin), `arriveesMensuelles`
   (cumuls officiels de fin de mois + lien du bulletin ; mois non publié = `null`).
2. Source nouvelle → langue, période, groupe, catégorie, nature des données, `description`,
   `limites`, `publieLe` (**`null` si la date n'est pas attestée** : rien n'est alors affiché),
   `tri`, `annees` et `recupere` dans `source/editorial.json` (contenu **public**). Organisme
   nouveau → une entrée dans `organismes` (`frequence: null` si elle n'est pas connue). `recupere: true` seulement si le document
   a été téléchargé et ouvert ; sa couverture (1re page, JPEG ≤ 440 px) va alors dans
   `public/migrations-media/couvertures/<id en minuscules>.jpg`.
   Précision propre à une édition (périmètre, date d'arrêt) à dire près d'un graphique →
   `noteSerie` de la source (courte, sans majuscule ni point final) : recopiée dans
   `snapshot.sources[].note`, jamais écrite dans la page.
   Document utile au contrôle mais absent du classeur (communiqué, note) → `sourcesComplementaires`
   dans `editorial.json` : il entre au catalogue sans alimenter aucun graphique.
   **Fichier Frontex rafraîchi → réexaminer chaque entrée de `frontexStatutsMensuels`** (voir
   « États d'une valeur »).
3. Toponyme nouveau sur une carte OIM → une entrée dans `source/lieux.json`. L'import **refuse**
   un toponyme sans décision de placement. Voir « Lieux de départ ».
   Ce qu'un bulletin OIM publie **en plus des départs** (événements, incidents, passages en haute
   mer, recrutements, arrivées citées, points focaux) → `complementsOIM.bulletins` de
   `annexe-v2.json`, recopié tel quel dans `snapshot.complementsOIM`. Voir « Bulletin OIM
   juin – juillet 2026 ». Une citation imposée par l'éditeur → `citation` de la source dans
   `editorial.json` (affichée dans « Détails » de la bibliothèque).
4. L'import valide puis écrit `snapshot.json` **et `bibliotheque.json`** (les indicateurs de
   chaque document sont déduits des observations qui le citent). Il **échoue** si : un document
   « récupéré » n'a pas d'adresse de fichier, un organisme ou une figure du catalogue est
   inconnu, deux entrées du glossaire ont la même ancre ; une répartition en % ne
   totalise pas 100 ; une source est inconnue ; la route atlantique dépasse le total ; un lien
   Drive/Docs ou une adresse e-mail est présent ; une unité n'a pas de valeur ; une année
   Frontex passée n'a pas 12 mois ou la dernière dépasse `dernierMois` ; un complément OIM ne
   retrouve pas les chiffres de son bulletin (`validateOimComplements`) ; **la somme des lieux
   d'une carte OIM ne retrouve pas le total publié du bulletin**.
5. `npm run migrations:check` puis `npx vitest run test/unit/migrations`.

**Carte** — `node scripts/migrations/build-map.mjs` (Natural Earth 1:50 m + régions du Sénégal
de `public/geo/`). À relancer après toute modification de `lieux.json` ou d'emprise.
`NE_FILE=<fichier>` évite le téléchargement.

**Événements** — `npm run migrations:evenements`. Saisie dans
`scripts/migrations/source/evenements.csv` (une ligne par événement, modèle commenté :
`modele-evenements.csv`), qui écrit `evenements.json`. Seules les lignes `validation = publie`
sont gardées. `lieu_cle` doit être une clé **placée** de `lieux.json` (`lieux` ou `reperes`),
sinon l'événement reste en liste, sans repère.

**Portraits** — deux temps, voir « Les visages du drame » :
`npm run migrations:portraits:preparer -- <fichier de travail> <lot hors dépôt>` puis, une fois
le lot complété et validé, `npm run migrations:portraits -- <lot.csv>` (`-- --vider` retire
tout ; `-- --attribution oui` active la mention du journaliste partenaire). La commande écrit
**les deux fichiers** (`portraits.json`, `portraits-index.json`) et la date d'actualisation
affichée sur l'annuaire.

**Photos** — `app/assets/data/migrations/photos.json` (une entrée par emplacement, `null` tant
qu'aucune photo n'est validée) ; fichiers dans `public/migrations-media/photos/`.

**Sigles et glossaire** — `source/editorial.json` → `sigles` (bulles du tableau de bord) et
`glossaire` (page Ressources : sigles et notions), définitions publiques reprises de
l'onglet « Sigles » du classeur, sans les codes internes du catalogue.

Les titres de graphiques, les pourcentages (−62 %, +73 %), l'écart CILMI / Frontex et la part
« autres routes » sont **calculés** : rien à retoucher dans la page quand un chiffre change.

## Règles de lecture (à ne pas casser)

- Année complète ≠ cumul partiel : 2026 n'est comparé qu'à la même période de 2025. Les
  **chiffres clés de l'ouverture** (`buildHeadlines`) suivent la même règle : pour 2026, chaque
  indicateur porte la période de son organisme (arrivées au 30 novembre, victimes au 31 mai) ;
  une année sans année de référence dans les données n'a pas d'évolution (2023).
- Personnes et embarcations : graphiques séparés, unités séparées. Aucune interpolation.
- Bilan humain : décès et disparitions réunis ; **aucun taux** rapporté aux arrivées ; période
  infra-annuelle à part. « Autres routes vers l'Espagne » = total − route atlantique (par
  différence) ; ce reste ne s'appelle jamais « toutes routes ». Les victimes ne sont pas un
  sous-ensemble des arrivées.
- Ressortissants sénégalais : CILMI (via APS) et Frontex côte à côte, **jamais additionnés ni
  moyennés**, et seulement pour les années où le CILMI publie un chiffre ; le HCR reprend
  Frontex (pas une confirmation indépendante).
- **Série Frontex** = nationalité « Sénégal », Western African Route, Sea ; détections **non
  dédoublonnées**. Ne jamais la titrer « départs du Sénégal » ni « arrivées toutes
  nationalités ». Aucun point au-delà du dernier mois publié ; **zéro publié ≠ mois non publié**
  (case blanche « 0 » vs case hachurée « — ») ; l'année en cours est révisable.
- Nationalités au départ : échelle 0–100 %, « Non renseignée » en gris et en dernier ; une
  nationalité absente n'est pas un zéro ; aucun effectif recalculé depuis un pourcentage ; pas
  de répartition pour déc. 2025–janv. 2026 (non publiée), ni pour juin – juillet 2026 (ni
  nationalité, ni sexe, ni âge : voir « Bulletin OIM juin – juillet 2026 »).
- **Lieux de départ** : un lieu ne porte que ce que la carte de son bulletin publie. Aucune part
  nationale (nationalités, sexe, âge) n'est appliquée à une localité. Les lieux **détaillent**
  le total de la période, ils ne s'y ajoutent pas.
- **Interceptions des autorités sénégalaises** (CILMI, ministère de l'Intérieur) : jamais
  ajoutées aux départs signalés, aux sauvetages ni aux arrivées ; jamais présentées comme un
  nombre de personnes distinctes ; jamais de taux d'évolution entre une année entière et une
  année en cours. Détail : « Section 03 : les interceptions au Sénégal ».
- **Gris = donnée inconnue**, et rien d'autre. Statuts d'audit en toutes lettres.
- **Lieux d'un événement** : quatre natures jamais confondues — lieu de départ, lieu des
  dernières nouvelles, lieu de l'incident ou du secours, localité de résidence des personnes
  concernées. La nationalité n'est pas un lieu.
- **Courbes de la carte « Route atlantique »** : schématiques (pays → Canaries), ni itinéraire,
  ni volume, ni point de navigation ; la légende le dit.
- **Événements** : un événement ≠ un article ; chiffres « confirmé / provisoire / inconnu » ;
  jamais de chiffre déduit par soustraction ; les révisions restent visibles ; la veille de
  presse ne s'ajoute à aucun total officiel.
- **Portraits** : une disparition n'est pas un décès ; la galerie n'est ni un bilan ni une liste
  exhaustive (aucun compteur) et ne s'ajoute à aucun décompte.

### Périodes statistiques : une seule mise en forme

`shared/migrations-periods.ts` (module pur, testé dans `test/unit/migrations/periods.test.ts`)
est le **point unique** de mise en forme des périodes. Il ne change aucune donnée : le libellé
d'origine reste dans le JSON, les tableaux de données, les CSV, la bibliothèque et la page
Sources et méthodologie.

| Format | Exemple | Usage |
| --- | --- | --- |
| `court` | `2025` | chiffres clés, titres, axes, légendes, comparatifs annuels |
| `intermediaire` | `Janv. – mai 2026`, `Déc. 2025 – janv. 2026` | cumuls, bulletins, bilans provisoires |
| `detaille` | `Du 1er janvier au 31 mai 2026` | méthodologie, sources |

- **« Annuel » se déclare, il ne se déduit pas** : `typePublication` (`annuel`, `intermediaire`,
  `bulletin`, `mensuel`), `anneeReference` et `provisoire` sont saisis par source dans
  `scripts/migrations/source/editorial.json` et recopiés dans l'instantané. Une période qui
  finit en décembre n'est jamais considérée annuelle pour autant.
- Un bilan annuel arrêté avant le 31 décembre (Caminando Fronteras : 15 décembre) s'affiche par
  son année de référence — « 2025 », « Bilan annuel 2025 » — et **jamais** comme une année
  civile complète (« Année 2025 » est réservé aux arrivées, années civiles entières).
- Quand un comparatif annuel mêle des périodes inégales, `yearEndCaveat()` produit la précision
  affichée sous le graphique (« Les bilans 2024 et 2025 sont arrêtés au 15 décembre. ») ; elle
  part donc aussi dans l'export PNG.
- Une année déjà dite dans un titre n'est pas répétée sur une deuxième ligne ; « Provisoire »
  n'apparaît qu'une fois par bloc.
- Nouveau composant ou nouvelle figure : passer par `shortStatPeriod()` / `formatStatPeriod()`,
  pas de mise en forme locale.

### États d'une valeur : observée, provisoire, à confirmer, indisponible

`MigrationsValueStatus` (`types/migrations.ts`) distingue quatre états, à ne jamais confondre :

| État | Sens | Affichage | Total, CSV |
| --- | --- | --- | --- |
| `observe` | valeur publiée et retenue — **un zéro observé en fait partie** | valeur (« 0 ») | comptée |
| `provisoire` | valeur publiée, retenue, annoncée comme révisable | valeur | comptée, statut précisé au CSV |
| `a_confirmer` | valeur publiée mais contredite ou douteuse | pas de point sur la courbe, « ? » dans la carte thermique, « à confirmer » au tableau et dans l'infobulle | exclue |
| `indisponible` | aucune valeur publiée | « — », « non publié » | exclue |

- La **valeur brute n'est jamais modifiée** : elle reste dans `annexe-v2.json` et dans
  `snapshot.frontex.mois`. La **décision** vit à part, dans `frontexStatutsMensuels` de
  `source/editorial.json` (mois, statut, motif publiable, sources, date, échéance de réexamen),
  recopiée dans `snapshot.frontex.statuts`.
- **Jamais automatique** : un zéro n'est mis en doute que par une décision saisie, mois par
  mois (les zéros de 2010–2021 restent des zéros observés ; un test le vérifie).
- `buildFrontexYears()` applique la décision une seule fois : courbe, carte thermique, tableau,
  tableau « Données », CSV, PNG et mode présentation lisent tous `months` / `statuses`.
  `lastMonthLabel` = dernier mois **retenu**.
- L'import **rappelle** chaque décision en cours (`⚠ Frontex 2026-10 : « a_confirmer »…`) :
  à chaque nouveau fichier Frontex, relire le mois concerné, puis retirer la décision si la
  valeur est corrigée ou confirmée. Ne jamais déduire une valeur par nationalité d'un total de
  communiqué.
- **Octobre 2026 (état au 21/12/2026)** : deux communiqués de Frontex (`FRONTEX-CP` du 13/11,
  `FRONTEX-CP11` du 11/12) donnent environ 5 100 détections toutes nationalités sur la route ce
  mois-là : le zéro du fichier détaillé est **inexploitable**. Le statut reste `a_confirmer`
  (valeur brute conservée, ni tracée, ni additionnée, ni exportée) ; les séries par
  nationalité s'arrêtent à **septembre 2026** ; aucune valeur sénégalaise n'est estimée.
  Les deux communiqués sont des documents de contrôle : aucun indicateur ne leur est rattaché.
- L'explication destinée au public est dans la méthodologie (page Ressources, « données
  manquantes »), générée depuis `statuts` — pas de paragraphe ajouté au tableau de bord.

### Section 02 : arrivées mois par mois (`#fig-arrivees-mensuelles`, 20/12/2026)

Histogramme comparatif des deux dernières années, **toutes nationalités**, sous le bloc « à date
égale ». Composant `MonthlyColumns.vue` (colonnes groupées à partir de 768 px, barres
horizontales par mois en dessous ; une seule structure HTML).

- **Donnée brute = les cumuls officiels de fin de mois** (`arriveesMensuelles` dans
  `annexe-v2.json`, onglet « Arrivées mensuelles » du classeur), chacun avec le lien du bulletin
  où il a été relevé (page 7). Les cumuls 2025 de janvier à novembre sont le comparatif des
  bulletins 2026 (`ES26`) ; décembre 2025 est le bilan annuel (`ES25`).
- **Valeur mensuelle = différence de deux cumuls successifs**, calculée par
  `buildMonthlyArrivals()` — jamais saisie. Sans le cumul du mois précédent, pas de valeur.
- **Mois sans bulletin = aucune ligne** : « n. d. » sur le graphique, rien au tableau ni au CSV,
  jamais zéro (décembre 2026 au 20/12/2026).
- **Parts** (« 75,5 % sur octobre et novembre », « novembre à lui seul 54,2 % ») : calculées sur
  le cumul de l'année en cours (`concentration` : mois le plus fort, deux mois les plus forts),
  à une décimale ; le calcul est écrit dans « Méthode ». Rien n'est saisi.
- **Contrôles à l'import** (`validateMonthlyArrivals`) : série sans trou depuis janvier, cumul
  jamais décroissant, et **recoupement avec les chiffres déjà publiés** (bilan annuel = cumul
  de décembre, cumul « 1er janv.–30 nov. » = cumul de novembre). Un écart refuse l'import.
- **Série à part** : jamais rapprochée des détections mensuelles Frontex (ressortissants
  sénégalais) ni des chiffres du HCR ; la phrase sous le titre du bloc le dit. Les graphiques
  annuels, les chiffres clés et le bloc « à date égale » ne lisent pas cette série.
- `dateConsolidation` de l'instantané n'a pas été modifiée (seul cet onglet a été repris) ;
  la série porte sa propre date de contrôle (`controleLe`).
- Lien de chaque bulletin : `url` de la ligne (`MigrationsDataRow.url`), qui remplace celui de
  la source dans la colonne `url_source` du CSV.

### Section 01 « Bilan humain » : trois niveaux de lecture

1. **Bloc d'ouverture** — le bilan le plus récent **par période couverte**, annuel ou non
   (`latestTollPeriod()` dans `shared/migrations.ts` ; à date de fin égale, l'annuel l'emporte).
   Sa période et son statut sont écrits au-dessus du chiffre : « Janvier – mai 2026 · Bilan
   provisoire » (`monthRangeLabel()` + `reportStatusLabel()`) ou « Bilan annuel 2025 ». Aucune
   valeur ni année écrite dans la page ; « Selon … » lit le `groupe` de la source.
2. **`fig-bilan-humain`** — depuis le 20/12/2026, **colonnes empilées** (`StackedColumns.vue`) :
   route atlantique vers les Canaries + autres routes vers l'Espagne, **total publié écrit
   au-dessus** de chaque colonne, valeur de chaque segment sous la colonne. Bilans annuels, puis
   le bilan provisoire de l'année en cours en colonnes hachurées avec sa date d'arrêt. « Autres
   routes » = total − route atlantique (calculé). Le sous-titre dit le dernier bilan annuel
   (« En 2025 : 3 090 décès et disparitions documentés…, dont 1 906 sur la route atlantique »),
   lu dans le modèle. Note « arrêtés au 15 décembre » sous le graphique ; pas de phrase de hausse
   ou de baisse. L'import refuse une route atlantique sans total ou supérieure au total.
   **Série 2018–2026 depuis le 20/12/2026** : un bilan par **édition annuelle d'origine**
   (`CF18` → `CF25`, puis `CF26` provisoire), jamais une valeur reprise d'une édition
   ultérieure. Sous le graphique : « le collectif a pu réviser ses chiffres depuis », puis ce
   qui change d'une édition à l'autre, lu dans `noteSerie` de `editorial.json` (2018 et 2022 :
   routes terrestres comprises ; 2020 : routes maritimes, publié le 29 décembre 2020 sans date
   d'arrêt précisée). Ces précisions ne sont pas écrites dans la page : version courte sous
   le graphique (`noteSerie`, années de même périmètre réunies, une seule phrase avec la note
   « arrêtés au 15 décembre »), version détaillée dans « Méthode » (`noteMethode`). Valeurs
   **confirmées sur les éditions d'origine** le 20/12/2026 : 2022 = 1 784 sur la route des
   Canaries ; 2020 = 1 851 (1 784 disparitions + 67 décès confirmés). Le 1 784 commun aux deux
   années est une coïncidence vérifiée, pas une erreur de saisie.
3. **`fig-bilan-humain-oim`** (20/12/2026) — série **indépendante** de l'OIM (Missing Migrants
   Project) pour la seule route atlantique : années entières **2014–2020** (`OIM-MMP-HIST24`,
   p. 2, édition du 28 octobre 2024, dernier relevé au 31 mai 2024) et 2021–2025 (`OIM-WA`,
   fig. 3, édition de juin 2026), puis
   le **dernier cumul publié** de l'année en cours en colonne hachurée (522 au 30 septembre
   2026, `OIM-MMP-Q3`, p. 15). Le cumul antérieur de la même année (168 au 30 juin, `OIM-WA`)
   reste dans l'historique : présent au tableau et au CSV (colonne `lecture`), jamais tracé ni
   soustrait — on ne recalcule pas un cumul à partir de deux éditions. Modèle :
   `buildTollMmp()` / `tollMmpRows()`, indicateur `IND.tollMmp`. Un court texte au-dessus dit
   la différence de méthode (alertes et familles, toutes routes, pour Caminando Fronteras ;
   minimum documenté, route atlantique, pour l'OIM).
   **Millésimes** : la base du MMP est révisée en continu ; chaque année vient d'**une seule**
   édition, et « Méthode » liste les éditions de la fenêtre affichée (`tollMmpEditions`,
   calculé depuis les observations). Ne jamais remplacer une année par la valeur d'une autre
   édition sans le consigner au journal des décisions. Valeurs **confirmées sur la source
   primaire** par la rédaction le 20/12/2026 : 2017 = 1 ; 2026 = 522 (T3, p. 15).

**Caminando Fronteras et OIM / MMP ne s'additionnent jamais et ne se remplacent pas** : le bloc
d'ouverture et les chiffres clés restent sur Caminando Fronteras, même quand l'OIM publie une
période plus récente (méthodes différentes).

**Règle transversale des chiffres clés (20/12/2026)** — pour chaque indicateur, on retient la
donnée vérifiée la plus récente **à périmètre et définition compatibles**, toujours avec sa
source et sa période. Deux sources de méthodes différentes = deux séries distinctes, aucune
substitution automatique ; aucune comparaison entre périodes non équivalentes.

Interdits ici : évolution calculée entre un bilan intermédiaire et un bilan annuel,
extrapolation d'une année en cours, rouge / vert / flèches, pictogrammes.

**Graphique des parts par route retiré (20/12/2026).** `fig-bilan-humain-routes` (part de la
route des Canaries en pourcentage, `TollShare.vue`) faisait double emploi avec les colonnes
empilées : supprimé, composant compris. Ses anciennes ancres (`fig-bilan-humain-routes`,
`fig-bilan-humain-partiel`) mènent à `fig-bilan-humain` (`MIGRATIONS_LEGACY_FIGURES`).

### Séries longues : données intégrées le 20/12/2026

Séries historiques consolidées dans le classeur de référence puis intégrées par
`npm run migrations:import` (104 observations, 33 sources) :

| Série | Étendue | Origine dans le classeur | Sources |
| --- | --- | --- | --- |
| Arrivées aux Canaries, toutes nationalités, voie maritime | 32 années complètes 1994–2025, puis 2026 provisoire (au 30 novembre) | « Données maquette », lignes 51–79 (1994–2022) | `ES-HIST12` (1994–2012), `ES-HIST15` (2013–2015), `ES-HIST16` (2016), `ES-HIST18` (2017–2018), `ES-HIST20` (2019–2020), `ES-HIST22` (2021–2022), puis `ES23-24`, `ES25`, `ES26` |
| Caminando Fronteras, total et route atlantique | 2018–2025, puis 2026 provisoire (au 31 mai) | « Données maquette », lignes 80–89 (2018–2022) | `CF18` → `CF26`, une édition par année |
| OIM / MMP, route atlantique | 2014–2025, puis 2026 provisoire (au 30 septembre) | « Données complémentaires », lignes 161–167 (2014–2020) | `OIM-MMP-HIST24`, `OIM-WA`, `OIM-MMP-Q3` |

- **Pas de doublon** : les quatre arrivées 2019–2022 de « Données complémentaires » (lignes
  37–40, `ES-FAMI` / `OIM-WA`) sont déjà reprises dans « Données maquette » avec leur source
  primaire ; elles ne sont **pas** importées. `ES-DEF20` (Défenseur du peuple, 1994–2020) est
  une source de **recoupement** : au catalogue, sans aucune observation.
- **13 références** ajoutées au catalogue (lignes 54–66) : aucune n'a été téléchargée par nos
  soins (`recupere: false`, pas de couverture). Les bilans `ES-HIST18` / `20` / `22` sont des
  bilans provisoires au 31 décembre : dit dans leurs limites.
- Lien `OIM-MMP-Q3` nettoyé (`…/dtm_download_track/108176#page=15`).

**Affichage**

- **Sélecteur** `HistorySpan.vue` sur `fig-arrivees-annuelles`, `fig-bilan-humain`,
  `fig-bilan-humain-oim` : « 5 dernières années · 10 dernières années · Tout l'historique ».
  Fenêtre en années civiles depuis la dernière année, **année en cours comprise** (5 ans =
  2022–2026). Une fenêtre n'est proposée que si elle retire une année (Caminando Fronteras,
  9 ans : « 5 ans · tout »). Ouverture : **10 ans** si la série les dépasse
  (`defaultHistorySpan`), décision confirmée par la rédaction le 20/12/2026. **Sur téléphone**
  (moins de 640 px), les trois figures s'ouvrent sur leur fenêtre la plus courte, 5 ans
  (`compactHistorySpan`). Le choix se fait après le montage de la page, jamais au rendu
  serveur : le HTML servi et mis en cache reste le même pour tous (10 ans), et le mode
  présentation garde 10 ans quelle que soit la largeur.
- Le **tableau, le CSV et la période du pied** suivent la fenêtre. Sélecteur et invites de
  lecture absents du PNG (`obs-export-hide`) ; pas de paramètre d'URL.
- **Arrivées, historique complet = courbe** (`LineChart.vue`, dès que la fenêtre dépasse 12
  points, `usesLine`) ; 5 et 10 ans restent en colonnes. Axe à zéro, graduations rondes
  (`niceScale`). **2026 provisoire** : point évidé + segment en pointillé + légende avec la
  date d'arrêt. **Années marquantes** (`notablePeaks`) : règle mécanique, sans jugement
  éditorial — sommet local (valeur la plus haute à deux années près) atteignant au moins un
  cinquième du maximum ; l'année en cours n'est jamais un sommet. Au 20/12/2026 : 2002, 2006,
  2020, 2024. Une étiquette n'est écrite que si elle ne touche ni la courbe, ni une autre
  étiquette, ni le bord (aucun point déplacé) ; « Valeur la plus élevée · Dernière valeur »
  est toujours redit dessous. La règle est expliquée dans « Méthode ».
- **Colonnes** (`columnLayout`) : jusqu'à 6, rendu inchangé. 7 à 12 (« dense ») : toutes les
  valeurs à partir de 640 px ; sur téléphone, la dernière, la plus haute et la première quand
  leurs étiquettes ne se touchent pas. Plus de 12 (« compacte », OIM 2014–2026 = 13) : aucune
  valeur sur téléphone, ligne « plus élevée · dernière » dessous ; valeurs écrites à partir de
  640 px tant que la rangée ne dépasse pas 14 colonnes. Années graduées depuis la dernière.
- **Chaque valeur se lit au survol, au toucher et au clavier** : courbe = infobulle (appui ou
  glissement horizontal, flèches, Début, Fin) ; colonnes denses = ligne sous le graphique
  (`aria-live`), colonne choisie mise en avant. Jamais de défilement horizontal.
- **Ajustements validés le 20/12/2026** :
  - titre de l'historique complet des arrivées : « Arrivées maritimes aux Canaries depuis
    1994 » (année lue dans la série) ; la tendance récente reste en sous-titre ;
  - sélecteur sur téléphone : « 5 ans · 10 ans · Historique », sur une ligne (`short` dans
    `HISTORY_SPANS` ; le libellé complet reste le nom accessible) ;
  - **axe vertical gradué** (`ColumnAxis.vue`) derrière les colonnes là où des valeurs ne sont
    pas écrites : sur téléphone pour les rangées denses et compactes, partout au-delà de 14
    colonnes. Il sert à estimer ; la valeur exacte se lit au toucher ;
  - **proportionnalité stricte** des colonnes : plus de hauteur minimale de 2 px ; une valeur
    non nulle garde un filet d'un pixel (OIM 2017 = 1), zéro = rien. La zone tactile est la
    colonne sur toute la hauteur du tracé, quelle que soit la valeur ;
  - **mode présentation** : la marge d'une figure ne décale plus le cadre ; la rangée de
    colonnes cède de la hauteur et la courbe a un tracé large (`wide`), pour que titre,
    graphique, date d'arrêt et pied tiennent **sans défilement** en 1280×720, 1366×768 et
    1920×1080 ; le pied (source, période) colle au bas du cadre ; invites de lecture et
    précisions d'édition masquées (`obs-chart-hint`, `obs-present-hide`) ;
  - titres : « toutes nationalités » écrit dans le sous-titre des arrivées annuelles et dans
    les titres « à date » et « mois par mois » — jamais confondu avec « Sénégalais »
    (Frontex, CILMI) ni avec les personnes parties du Sénégal (départs signalés, OIM).
- **Chiffres clés de l'ouverture** : toujours l'année en cours + les **trois** dernières
  années complètes (`HEADLINE_FULL_YEARS`) — la série longue ne s'y déverse pas. 2023 a
  désormais son évolution (2022 est dans les données).
- **Années antérieures à 2000** : la lecture des périodes accepte 1900–2099.
- Contrôles : `test/unit/migrations/series-longues.test.ts`, `bilan-humain.test.ts`,
  `model.test.ts` (continuité 1994–2025 et 2014–2025, une édition par année, sommets, fenêtres).
  Rendu vérifié le 20/12/2026 avec les séries réelles, sous Chrome, Firefox et WebKit, à
  1 440, 768 et 390 px : aucun débordement, lecture au toucher, CSV (33 / 18 / 14 lignes sur
  l'historique complet), PNG et mode présentation conformes.

### Séries complémentaires « focus Sénégal » (intégrées le 21/12/2026)

Quatre séries du classeur de référence, intégrées par `npm run migrations:import` (104
observations, 48 sources). Elles ne créent **aucune section** : deux figures de plus, deux
lectures de plus dans des figures existantes. Logique pure et contrôles dans
`shared/migrations-series.ts` ; tests dans `test/unit/migrations/series-complementaires.test.ts`.

| Série | Onglet du classeur | Bloc de l'instantané | Où elle s'affiche |
| --- | --- | --- | --- |
| Détections par nationalité, route ouest-africaine, 61 catégories, 2009–2025 + janv.–sept. 2026 | « Frontex - Annuel nationalités » | `frontexNationalites` | `#fig-frontex-nationalites` (section 02, après `#fig-frontex-senegal`) |
| Détections par route et type de frontière, 13 combinaisons | « Frontex - Annuel routes » | `frontexRoutes` | **dans le modèle, non affichée** (lecture « Par route » masquée le 21/12/2026, `DETECTION_ROUTES_SHOWN`) |
| Bilan humain par zone de départ, bilans annuels 2023–2025 et janvier – mai 2024–2026 | « CF - Routes de départ », « CF - Routes janvier-mai » | `bilanZonesDepart` | `#fig-bilan-humain-zones` (section 01, entre le graphique principal et le bloc OIM) |
| Départs signalés du Sénégal, 15 périodes de nov. 2020 à août 2023 | « OIM - Historique départs » | `departsHistoriqueOIM` | `#fig-departs-signales`, lecture « Historique » (`?departs=historique`) |

**Détections Frontex (`#fig-frontex-nationalites`).**

- Vocabulaire : **« détections de franchissements irréguliers »**, toujours. Jamais « personnes »,
  « arrivées » ni « pays de départ » : une personne peut être détectée plusieurs fois, et la
  nationalité ne dit pas d'où l'embarcation est partie. C'est pour cette raison que la figure
  est rangée avec les détections de Sénégalais (section 02) et **non** dans « Qui part du
  Sénégal ? » (section 03), qui décrit les départs du littoral sénégalais.
- **Première lecture simple** (validée le 21/12/2026) : cinq dernières années, trois
  nationalités présélectionnées = la série mise en avant et les plus détectées de la
  **dernière année complète** (règle mécanique, `rankDetectionSeries` ; aujourd'hui Sénégal,
  Mali, Guinée). Les séries tracées sont des boutons qui se retirent ; **« + Comparer »**
  ouvre la liste native de toutes les autres (les plus détectées, les catégories sans
  nationalité identifiée, puis l'ordre alphabétique). Cinq séries au plus ; la couleur suit
  la série tant qu'elle est choisie. Pas de rangée de boutons par nationalité.
- **Mode présentation** : tracé propre à la projection (`wide`, 720 × 250, dans
  `SeriesChart.vue`), plus plat donc plus large à hauteur égale ; le choix des séries est
  masqué (la légende dit ce qui est tracé), la précaution de lecture, la source et la période
  restent visibles. Règles dans `Presenter.vue`. Le mode présentation général garde ses
  15 figures ; il est distinct du support de conférence, qui n'a pas changé.
- **Deux précautions visibles, une ligne chacune**, y compris en présentation : année en
  cours incomplète ; années où les nationalités sont en partie non identifiées. Le détail
  (octobre exclu, seuil, zéros) est dans « Méthode ».
- **« Unknown » et « Unspecified sub-Saharan nationals » sont conservées** (grises, en pointillé,
  jamais dans la sélection d'ouverture). Quand elles pèsent au moins un cinquième des
  détections d'une année affichée, une note calculée le dit : de 2019 à 2022 les valeurs par
  pays sont minorées (Sénégal 2021 = 0 dans le fichier, ce n'est pas une absence).
- **Octobre 2026 est exclu** de la valeur 2026 (`partiel.moisExclus`) : toute la route vaut zéro
  dans le fichier brut ce mois-là. L'import refuse un mois exclu qui n'a pas sa décision dans
  `frontexStatutsMensuels`. 2026 = point creux relié en pointillé, jamais comparé en pourcentage.
- **Cohérence imposée à l'import** : la ligne « Senegal » égale, année par année, la somme de la
  série mensuelle déjà publiée (`frontex`) ; la somme des 61 nationalités égale la ligne
  « Western African Route / Sea » de l'onglet des routes. Contrôles : Sénégal 2024 = 12 877,
  2025 = 5 346, janv.–sept. 2026 = 1 961.
- **Lecture « Par route »** : seule exception à la règle « aucune donnée d'une autre route dans
  les figures ». Elle n'est jamais la vue d'ouverture, ne nourrit ni chiffre clé ni autre
  figure, et son sous-titre dit qu'une route de Frontex n'est pas un pays d'embarquement.
  **Masquée depuis le 21/12/2026** (`DETECTION_ROUTES_SHOWN = false` dans `index.vue`,
  `?detections=routes` sans effet) : les données restent dans l'instantané et le modèle.
- La série mensuelle sénégalaise et sa matrice (`#fig-frontex-senegal`) sont inchangées.

**Bilan humain par zone de départ (`#fig-bilan-humain-zones`).**

- Même série que `#fig-bilan-humain` (Caminando Fronteras), détaillée par zone de départ **des
  embarcations**, toutes nationalités : jamais la nationalité des victimes. L'import refuse une
  année dont les zones ne font pas le total atlantique déjà publié (6 007, 9 757, 1 906).
- **Sénégal–Gambie est une famille calculée pour l'affichage** (`TOLL_ZONE_FAMILIES`) : 2023 =
  3 176 + 1 018 = 4 194 ; 2025 = 171 + 160 = 331 (valeurs marquées d'un astérisque) ; 2024 =
  2 127, **valeur publiée pour les deux pays réunis, jamais répartie**. Le tableau et le CSV
  gardent la ventilation d'origine, avec la colonne `lecture` (publiée / calculée / total).
- **Janvier – mai** (4 808, 1 482, 635) : seconde lecture de la figure (`?zones=janvier-mai`),
  jamais dans la même vue que les bilans annuels, jamais additionnée ni comparée à eux. Les
  libellés de zone changent d'une édition à l'autre (« Guelmin–Dakhla » et « Sénégal » en 2024,
  « Agadir–Dakhla » et « Sénégal + Gambie » en 2025) : ils sont conservés, la légende les donne
  avec leur année. **2026 n'a pas de répartition publiée** : colonne grise hachurée, total
  seul, aucune zone à zéro.
- L'explication de l'astérisque reste affichée en mode présentation.
- **Proportionnalité stricte** (`ZoneColumns.vue`) : la hauteur d'une barre est une part de la
  « piste » (hauteur du graphique moins la place réservée au total) et le total est posé sur
  la barre, hors flux. Ne pas remettre l'étiquette dans le flux au-dessus de la barre : quand
  le graphique est bas (projection), elle comprimait la plus haute colonne. Segments = parts
  de la barre, filets de 2 px absorbés en proportion, minimum d'un pixel. Contrôle par mesure
  du rendu : `tmp/captures-migrations/series-senegal-2026-12-21/presentation.cjs`.

**Historique des départs signalés (`#fig-departs-signales`, lecture « Historique »).**

- Sur téléphone, un sélecteur Personnes / Embarcations montre un indicateur à la fois (les
  périodes ne sont pas répétées) ; deux colonnes à partir de 640 px. Les bulletins récents
  restent la vue d'ouverture.
- Périodes de deux mois telles que publiées ; une période sans bulletin est une ligne
  « aucun bulletin intégré » (mai – août 2021), jamais une estimation ni un zéro. Une valeur
  non publiée resterait « n. d. » (cas de nov.–déc. 2020 jusqu'au 21/12/2026, complété depuis
  par son bulletin d'origine).
- **Série à part** : elle n'entre pas dans `model.departures` (sélecteur de période, profils,
  carte, cumul) et aucune évolution n'est calculée entre elle et les bulletins récents.
  L'import refuse une période en double, un chevauchement, ou un recouvrement avec un bulletin
  récent. Contrôles : 2022 = 2 622 personnes / 38 embarcations ; janv.–août 2023 = 6 446 / 69 ;
  mai – juin 2023 (`OIM-MJ23`) n'est intégré qu'une fois.
- Seuls les **départs signalés** sont repris : passages en haute mer, recrutements,
  interceptions et arrivées cités par ces bulletins ne sont pas importés.
- **Vérification documentaire (21/12/2026)** : les 15 périodes renvoient chacune à **son propre
  bulletin**, dont la rédaction a archivé et relu le PDF d'origine (`archive: true`, source
  `recupere: true`, statut « Vérifié dans le document d'origine » ligne par ligne au tableau
  et au CSV). Trois bulletins d'origine remplacent les rappels rétrospectifs : `OIM-ND20`
  (nov.–déc. 2020), `OIM-MA21` (mars–avril 2021), `OIM-ND21` (nov.–déc. 2021). Aucune valeur
  n'a changé, sauf nov.–déc. 2020, complété (1 725 personnes, 23 embarcations inchangées).
  L'adresse de l'archive et la note de travail restent dans `annexe-v2.json` : elles ne sont
  ni dans l'instantané, ni dans les exports (un test l'impose). **Le mécanisme de réserve
  est conservé** : une ligne remise à `archive: false` retrouve sa mention au tableau et la
  phrase de réserve dans « Méthode ».

**Références.** `CF24-JM` et `CF25-JM` (bilans janvier – mai, `typePublication: intermediaire`) ;
quinze bulletins OIM historiques, un par période (tous archivés) ; `ES-NAT24` = **référence méthodologique** (`typePublication:
null`, aucune observation chiffrée, un test l'impose). **Jappandal est un partenaire du projet,
pas une source statistique** : il n'entre pas dans le catalogue. `MINT26` et les interceptions
nationales sont inchangés (aucun doublon).

**Fiches de faits et assistant.** Les deux nouvelles figures ont leur fiche calculée
(`shared/migrations-explain.ts`) ; les règles de l'assistant disent les trois interdits
(détection ≠ personne ≠ pays de départ ; zone de départ ≠ nationalité ; historique OIM à part).

Rendu vérifié le 21/12/2026 sous Chrome, Firefox et WebKit, à 1 440, 768 et 390 px (captures
dans `tmp/captures-migrations/series-senegal-2026-12-21/`).

### Repères visuels : pictogrammes, drapeaux, synthèse

- **Pictogrammes** (`Migrations/Icon.vue`, SVG en ligne, contour fin) : `people`, `boat`
  (pirogue), `up` / `down`. Posés seulement sur : « Personnes arrivées » / « Embarcations
  arrivées », les chiffres clés de « Qui part du Sénégal ? », les embarcations arraisonnées.
  Toujours décoratifs (`aria-hidden`), le libellé reste. **Jamais** sur les décès et
  disparitions, ni sur les détections Frontex (une détection n'est pas une personne unique).
  Pas de pictogramme sur le bilan des fiches d'événement : il mêle décès et disparitions.
- **Drapeaux** (`Migrations/Flag.vue`) : dessinés localement à partir du code ISO donné par
  `shared/migrations-countries.ts` (`countryCodeOf`). Nationalité identifiée seulement ;
  « Non renseignée », catégorie agrégée ou pays sans dessin = aucun drapeau. Ajouter un pays :
  une ligne dans la table, un dessin dans `Flag.vue`.
- **Synthèse Frontex** (`.obs-synth`) : deux cartes marine (volumes annuels, en blanc) et une
  carte sable (évolution, en marine) — variante B retenue, même disposition sur ordinateur
  (trois colonnes) et téléphone (deux cartes, puis l'évolution en pleine largeur). Traitement
  réservé aux synthèses majeures : ne pas le généraliser aux autres sections.
- **Courbes Frontex** (`FrontexChart.vue`) : deux tracés du même graphique choisis en CSS —
  `large` dès 640 px, `compact` en dessous (30 % plus haut, traits et points plus épais).
  Graduations rondes calculées sur les données (pas de 1, 2 ou 5 × 10ⁿ : 0, 1 000, 2 000,
  3 000), toujours en chiffres entiers, jamais « 2,25k ».
- **En-tête mobile** : ordre de priorité logo → « Observatoire » (toujours affiché, jamais
  tronqué) → nom de la section courante (tronqué si la place manque) → bouton du menu.
- **Menu mobile** (jusqu'à 1 099 px) : bouton à trois barres blanches, turquoise une fois
  ouvert (croix), 44 × 44 px,
  `aria-label` « Ouvrir / Fermer le menu », `aria-expanded`, Échap rend le focus au bouton.
- **Pied de page** : logo cliquable vers `/migrations`, les six réseaux officiels de Vie
  Publique (Facebook, X, Instagram, YouTube, TikTok, LinkedIn) lus dans
  `app/config/social-links.ts` (source unique, partagée avec `AppFooter.vue` qui n'en affiche
  que trois ; adresses contrôlées par un test contre `server/data/liens.json`), trois liens
  secondaires (Sources et méthodologie, À propos, Contact), puis « Édité par l'association Vie
  Publique Sénégal » avec un lien vers viepubliquesenegal.org (`app/config/association.ts`,
  27/12/2026). Marge basse plus haute sous 768 px : le bouton de l'assistant couvrirait la mention.

### Section 03 : indicateurs et répartition hommes / femmes / enfants

- **Bloc d'ouverture** : trois indicateurs de la période choisie, sur une ligne dès 480 px
  (trois colonnes égales en dessous) — personnes (pictogramme groupe), embarcations
  (pictogramme pirogue), part de Sénégalais (drapeau). Le troisième n'apparaît que si le
  bulletin publie les nationalités. Les périodes : retour à la ligne libre sous 1 024 px, puis
  **deux par ligne, en colonnes alignées** (`.obs-shore-periods`, grille) — depuis le quatrième
  bulletin, elles ne tenaient plus sur une ligne et la dernière restait seule. Sous le lien vers
  la carte, une seule mention de source au format des figures : « Source : OIM · Juin–juillet
  2026 » (`departureSource`, lien vers la publication).
- **Sous les chiffres clés** (personnes, embarcations) : « Départs signalés dans les zones
  suivies par l’OIM. Couverture partielle du littoral sénégalais. »
  (`MIGRATIONS_DEPARTURES_NOTE`, `app/config/migrations.ts`).
- **Bulletin sans répartition** (juin – juillet 2026) : nationalités et hommes / femmes / enfants
  gardent la **dernière répartition publiée jusqu'à la période choisie**
  (`latestPublishedProfile`), avec **sa** période dans le titre, la source, le tableau, le CSV et
  l'export, et une mention courte sous le titre (`profileFallbackNote`, sous-titre de la
  figure, donc aussi en présentation et dans le PNG) : « Dernières données disponibles ·
  Avril–mai 2026 ». L'explication complète (le bulletin choisi ne publie pas la répartition)
  est dans le panneau **Méthode** de la figure. Aucune mention quand la répartition est celle
  de la période choisie ; en lecture « Évolution », pas de mention. Le total au
  centre de l'anneau est celui de **la période de la répartition** (1 295), jamais 478. La part
  de Sénégalais du bloc d'ouverture, elle, reste propre à la période choisie (absente en juin –
  juillet). Un bulletin plus ancien sans nationalités (déc. 2025 – janv. 2026) ne prend jamais
  celles d'un bulletin suivant : le message « ne publie pas » reste. Les deux graphiques sont
  **indépendants** : ce même bulletin publie bien hommes / femmes / enfants (84 / 14 / 2 %,
  p. 1, sur les seules données désagrégées), affichés pour sa propre période (test de
  non-régression dans `oim-jj.test.ts`).
- **Pieds de figure alignés** : à partir de 1 280 px, deux figures d'une même ligne
  (`.obs-figrow`) ont leur pied (source, actions) à la même hauteur. Rien ne change en dessous.
- **`fig-hommes-femmes-enfants`**, deux lectures (`profileMode`, paramètre `profil`) :
  - **Répartition** (défaut) : la période choisie seulement, comme le graphique des
    nationalités — tableau et CSV ne portent alors que cette période ;
  - **Évolution** : toutes les périodes, barres empilées (`StackedBars.vue`).
- **Forme de la répartition : l'anneau** (`ShareDonut.vue` : total de la période au centre,
  pourcentages en légende). La grille de 100 silhouettes, livrée pour arbitrage, a été écartée
  le 13/12/2026 : `ShareGrid.vue`, `profileVariant` et le paramètre `hfe` sont supprimés (un
  ancien lien `?hfe=grille` affiche l'anneau).
- Règles : couleurs par rang (`MIGRATIONS_SERIES_COLORS`, même couleur pour une catégorie dans
  les trois graphiques) ; pourcentages de la source, tels quels ; **aucun effectif par
  catégorie** n'est calculé à partir d'un pourcentage arrondi.

### Section 03 : les interceptions au Sénégal (16/12/2026)

Bloc `#fig-operations` (ancre inchangée, intitulé « Les interceptions au Sénégal »). Il remplace
les deux chiffres de 2025 par une série annuelle.

**Données** (`annexe-v2.json`, vue « Focus Sénégal », segment « Opérations recensées ») :

| Année | Valeur | Période | Indicateur (mot de la source) | Source | Place |
| --- | --- | --- | --- | --- | --- |
| 2024 | 5 192 | année complète | Interceptions | MINT26 | retenue |
| 2024 | 5 192 | 2024 | Personnes interceptées | CIL24 | confirmation |
| 2025 | 6 662 | 2025 | Personnes interpellées | CILB | retenue |
| 2025 | 6 662 | 2025 | Personnes interpellées | CIL25 | confirmation |
| 2025 | 6 662 | 2025 | Interceptions | MINT26 | confirmation |
| 2025 | 3 983 | 2025 | Étrangers parmi les personnes interpellées | CIL25 | sous-ensemble des 6 662 |
| 2026 | 16 287 | 1er janv.–24 nov. 2026 | Personnes interceptées | MINT26 | retenue |
| 2026 | 9 149 | 1er nov.–24 nov. 2026 | Personnes interceptées | MINT26 | sous-ensemble du cumul |
| 2025 | 63 | 2025 | Embarcations arraisonnées | CILB | retenue |
| 2025 | 63 | 2025 | Embarcations arraisonnées | CIL25 | confirmation |
| 2026 | 134 | 1er janv.–24 nov. 2026 | Embarcations arraisonnées | MINT26 | retenue |

Sources (toutes lues en entier le 16/12/2026, sauf CILB) :

- `MINT26` : entretien du ministre de l'Intérieur et de la Sécurité publique, paru dans
  *L'Observateur* du 7 décembre 2026 et repris sur `interieur.gouv.sn`. La page n'écrit pas
  l'année des chiffres « du 1er janvier au 24 novembre » : 2026 est l'année de l'entretien.
  Aucun nombre d'embarcations pour 2024 ni 2025, aucune définition de l'interception.
- `CIL24` : dépêche APS du 27 mai 2025, propos du secrétaire permanent du CILMI (« 5192
  personnes ont été interceptées en 2024 par les forces de défense et de sécurité »). Aucun
  nombre d'embarcations.
- `CIL25` : dépêche APS du **9 juin 2026** (déjà au catalogue pour les 4 918 Sénégalais
  arrivés aux Canaries ; `publieLe` et `tri` corrigés). Elle redit pour 2025 les 6 662
  interpellations et les 63 embarcations, et ajoute « 3 983 étrangers représentant près de
  60 % des personnes arrêtées ».
- `CILB` : bilan 2024–2025 du CILMI, **référence officielle d'origine, conservée** avec son
  adresse. Le site `cilmi.gouv.sn` était **inaccessible lors du contrôle du 16/12/2026**
  (nom introuvable ce jour-là) : c'est un constat daté, pas une disparition. La fiche du
  catalogue propose `CIL25` en « Autre consultation » (`alternatives` dans `editorial.json`).

**Modèle** (`buildOperations`, `shared/migrations.ts` → `model.operations`) :

- `persons` : **une valeur par année**. Les trois indicateurs (« Personnes interpellées »,
  « Interceptions », « Personnes interceptées ») gardent chacun leur mot dans les données, le
  tableau et le CSV ; la série les rapproche parce que le ministère les compare lui-même.
- **Deux sources, une même année** : la première consignée est la référence, l'autre va dans
  `confirmations` (2025 : CILB, confirmée par MINT26). Valeurs différentes → `operationConflicts`
  → **l'import refuse l'instantané**. Rien n'est arbitré en silence.
- `complete` / `end` : une année n'est entière que si la période le dit (« 2024 · année
  complète », « 2025 ») ; un cumul parti du 1er janvier porte sa date d'arrêt.
- `focus` : sous-période publiée d'un cumul (même source, **même date d'arrêt**). Sa part
  (`sharePct`) est **calculée** (9 149 ÷ 16 287), jamais saisie. Elle n'entre pas dans la série.
- `origin` : étrangers parmi les personnes d'une année (même période que le total). Le solde
  (`others` = 6 662 − 3 983) est **calculé**, cité seulement dans « Méthode » : la dépêche
  ne dit **pas** que ce sont des Sénégalais, et ne donne aucune autre nationalité.
  Aucune ligne « Sénégalais interpellés » n'est créée dans les données. Cette répartition ne
  vaut que pour les interpellations au Sénégal en 2025 : ni départs, ni arrivées, ni 2026.
- `operationRows` : lignes du tableau et du CSV, chacune avec sa **lecture** (« Valeur
  retenue », « Confirmation… : ne pas additionner », « Sous-ensemble… : ne pas additionner »).
  Le CSV de ce bloc porte une colonne `lecture` en tête ; les autres CSV sont inchangés.
- `boats` : une case par année de la série ; `point: null` = non publié, affiché « Non
  disponible ». Aucune ligne à zéro, aucune ligne vide dans les données.

**Affichage** : `ColumnChart.vue` (`partial` = colonne hachurée, `note` = « au 24 nov. »,
`partialLegend`) ; le hachurage est un seul dégradé, sans masque. Lecture éditoriale sur filet
sable, embarcations en trois cases, mise en garde d'une phrase. Aucune valeur n'est écrite dans
la page (contrôlé par `model.test.ts`). Le bloc et « Départs signalés, par période » occupent
toute la largeur à partir de 1 280 px.

**Nationalités (forme retenue le 16/12/2026)** : une phrase sous le graphique, pourcentage
en tête — « 59,8 % des personnes interpellées en 2025 étaient de nationalité étrangère, soit
3 983 personnes sur 6 662. » — sans barre, sans cadre, sans libellé pour le solde. Les trois
nombres viennent de `model.operations.origin`. Le détail (solde calculé, limite de la source,
interdiction d'extrapoler) est dans « Méthode ». La barre empilée et le paramètre `?nat`,
essayés pour arbitrage, sont supprimés. L'observation sur novembre (filet sable) reste la
lecture mise en avant du bloc.

**Mode présentation** : le bloc tient dans l'écran sans défilement (règles
`html.obs-presenting #fig-operations.is-presented` dans `index.vue`) : seul le graphique cède
de la hauteur, jusqu'à 7 rem. Contrôlé à 1024 × 768, 1280 × 720, 1366 × 768 et 1920 × 1080.
Comme pour toutes les figures, les boutons d'action (méthode,
données, exports) sont masqués en présentation : c'est le comportement voulu de `Presenter.vue`.

**À ne pas faire** : additionner ces chiffres avec les départs signalés (OIM), les sauvetages
ou les arrivées ; afficher une variation 2025 → 2026 ; écrire « personnes distinctes » ; mettre
0 pour 2024 ; reprendre un bilan d'une seule force (Marine, police, gendarmerie) dans la série,
qui est celle des chiffres consolidés.

**Recherche d'autres publications (16/12/2026)** :

- Embarcations 2024 : aucun chiffre consolidé trouvé ; seulement des bilans par force (Marine :
  48 pirogues ; gendarmerie : 17 pirogues saisies) et un chiffre de 718 pirogues « à pareil
  moment » de 2024 (APS, 25 septembre 2025), sans rapport avec les autres ordres de grandeur :
  non repris.
- Avant 2024 : aucun chiffre consolidé (Marine seule en 2023 : 9 131 personnes, 82 pirogues).
- Après le 24 novembre 2026 : aucune mise à jour du total consolidé.
- Une reprise de presse écrit 6 672 pour 2025 : la dépêche APS, lue, dit bien 6 662.

**Données documentées, non affichées** (pour une future section sur la réponse des pouvoirs
publics ; rien de tout cela n'est dans `snapshot.json`) :

| Donnée | Période | Mot de la source | Source |
| --- | --- | --- | --- |
| 407 personnes | 2024 | « mises à la disposition de la justice » (parmi les 5 192) | CIL24 |
| 105 corps sans vie | non précisée | « retrouvés suite au chavirement de plusieurs pirogues » | CIL24 |
| 309 convoyeurs présumés | 2025 | « déférés devant les juridictions compétentes » | CIL25 |
| 309 convoyeurs | année 2025 | « déférés devant les autorités judiciaires » | MINT26 |
| 470 convoyeurs | au 24 novembre 2026 | « déférés devant les autorités judiciaires » | MINT26 |
| 1 350 personnes, 9 pirogues | 24 novembre – 2 décembre 2026 | « secouru[es] » par la Marine nationale | MINT26 |
| 54 corps sans vie | depuis janvier 2026 | dénombrés par les sapeurs-pompiers | MINT26 |
| 9 543 personnes, 107 embarcations | depuis janvier 2026 | parties des côtes sénégalaises et arrivées aux Canaries | MINT26 |

À respecter le jour où elles seront affichées : « mises à la disposition de la justice »
(personnes interceptées, 2024) et « convoyeurs déférés » (2025, 2026) sont **deux catégories
judiciaires différentes**, jamais comparées ni mises en série ; les sauvetages ne s'ajoutent
pas aux interceptions (la source ne dit pas s'ils y sont inclus) ; les 54 corps ne sont pas
un bilan humain de la route (voir section 01, autre source, autre périmètre).

### Bulletin OIM juin – juillet 2026 (`OIM-JJ`, intégré le 18/12/2026)

« Sénégal — Outil de suivi des lieux de départ — Mouvements vers les îles Canaries (juin –
juillet 2026) », OIM / DTM-DAMT, publié le 7 décembre 2026, 2 pages, en français. Lien public
de référence : le PDF officiel (`#page=1`). Document lu en entier, couverture dans
`public/migrations-media/couvertures/oim-jj.jpg`. **Relu le 21/12/2026 sur la copie archivée
par la rédaction** (PDF de 2 pages, archivé le 18/12/2026 ; son adresse est tenue dans la
feuille « Catalogue des sources » du classeur de travail, **hors dépôt** — jamais dans le
dépôt ni sur le site, où seul le lien officiel de l'OIM est publié) : texte des deux pages et
carte 1 agrandie, toutes les valeurs ci-dessous sont conformes, aucune n'a été modifiée. Citation demandée par l'éditeur, reprise
dans la bibliothèque : « Organisation internationale pour les migrations (OIM), Décembre 2026.
DTM Outil de surveillance des zones de départ. OIM, Sénégal. »

**Ce qui alimente l'interface** — et rien d'autre :

| Donnée | Valeur | Repère | Où |
| --- | --- | --- | --- |
| Départs signalés | 478 personnes, 5 embarcations | p. 1 détails ; p. 2 graphique 2 | 4ᵉ période de la série, bloc d'ouverture de la section 03, `fig-departs-signales`, carte, CSV, PNG |
| Lieux | Dakar 2 / 173, Wandié 1 / 150, Ziguinchor 2 / 155 | p. 1, carte 1 | carte des départs, classement, cumul (ventilation : jamais ajoutés au total) |
| Points focaux | 11, de Saint-Louis à Ziguinchor, couverture partielle | p. 1 et 2 | « Méthode » de `fig-departs-signales` |
| Évolution | −63,1 % de personnes, −37,5 % d'embarcations par rapport à avril – mai | calcul (`departureChange`) | « Méthode » de `fig-departs-signales`, avec la mention « ne mesure pas l'évolution de l'ensemble des départs du Sénégal » |

`departureChange` ne compare que deux bulletins **consécutifs** (la seconde période commence le
lendemain de la fin de la première). Le graphique garde sa phrase de portée en sous-titre
(`MIGRATIONS_DEPARTURES_SCOPE`, `app/config/migrations.ts`) : « Départs signalés par les
points focaux communautaires de l'OIM sur le littoral sénégalais. Ces observations ne couvrent
pas nécessairement l'ensemble des départs. »

**Conservé dans le modèle, non affiché** (`snapshot.complementsOIM`, type
`MigrationsOimComplement`) — aucune section existante ne les présente sans ambiguïté :

| Donnée | Valeur | Lecture obligatoire |
| --- | --- | --- |
| Événements recensés | 27 = 13 incidents + 6 recrutements + 5 départs + 2 passages en haute mer + 1 construction | catégories du graphique 1 ; la somme est contrôlée |
| Incidents | 1 583 personnes ; dont 8 interceptions, 967 personnes ; 616 à bord de pirogues qui ont échoué la traversée | 967 + 616 = 1 583 ; interceptions **incluses** dans les incidents ; 616 ≠ décès, ≠ disparitions ; incident ≠ naufrage |
| Passages en haute mer | 2 pirogues, 353 personnes | **distincts** des 478 départs |
| Départs et passages | 831 personnes | agrégat publié (478 + 353), **jamais** un nombre de départs |
| Recrutements | 6 événements, **plus de** 1 220 personnes | seuil conservé (`operateur: '>'`) |
| Préparatifs de départ | **plus de** 2 187 personnes | seuil conservé ; le bulletin les rattache aux recrutements et aux interceptions |
| Arrivées aux Canaries citées | 592 (juin – juillet 2025) → 1 491 (juin – juillet 2026), +152 % | chiffres du ministère espagnol **repris par l'OIM**, toutes nationalités : contexte et contrôle ; ni réparties entre juin et juillet, ni ajoutées aux séries espagnoles, ni attribuées au Sénégal |
| Profils | nationalité, sexe, âge : **non publiés** | `profils: false` ; aucune observation, aucun zéro, aucune reprise d'avril – mai |

L'import refuse un complément qui ne retrouve pas son bulletin (`validateOimComplements` :
somme des catégories, sous-ensembles des incidents, départs + haute mer = agrégat, variation
publiée ≈ calculée, qualificatif inconnu, bulletin en double, profil présent alors que le
bulletin n'en publie pas ou l'inverse). Aucun de ces chiffres ne s'ajoute aux interceptions
des autorités sénégalaises (5 192 / 6 662 / 16 287), qui restent une autre mesure.

Remarques sur le document : la définition « Construction d'une embarcation » du bulletin
reprend par erreur celle du départ (p. 2) ; le libellé de Wandié sur la carte 1 est très
petit mais se lit sans doute possible à l'agrandissement (« Wandié », relu le 21/12/2026) :
la graphie est confirmée, la localité visée reste à établir (voir « Lieux »). Le pays d'embarquement (« Maroc, Mauritanie, Sénégal, Gambie ») reste lu dans le
bulletin d'avril – mai : celui de juin – juillet cite les mêmes pays dans son introduction.

### Section 04 : carte interactive

**Audit avant la passe du 13/12/2026** : SVG statique rendu serveur ; sélection au clic, au
toucher et au clavier (repères focalisables), survol réservé à la souris, panneau de détail,
plein écran, liens directs (`vue`, `periode`, `cumul`, `indicateur`, `lieu`). Pas de zoom ni de
déplacement, étiquettes décalées à la main, infobulle native du navigateur (`<title>` du SVG).

**Ce qui a été ajouté, sans changer le rendu cartographique** (mêmes fonds, couleurs,
frontières) :

- **Zoom et déplacement** : `d3-zoom` et `d3-selection`, **déclarés dans `package.json`**
  (`^3.0.0`, les versions déjà installées par `d3` ; types en `devDependencies`), importés **à la
  demande** dans `Map.vue` (`onMounted`, carte non `passive`) — le rendu serveur reste la vue
  d'ensemble et la carte d'ouverture ne le charge pas. Seul le **fond** est mis à l'échelle
  (`.obs-map-base`, traits en `non-scaling-stroke`) ; repères, cercles et libellés sont
  **reprojetés** et gardent leur taille : deux localités voisines s'écartent en zoomant.
- **Commandes** : boutons + / − / vue d'ensemble ; Ctrl ou ⌘ + molette ; glisser à la souris ;
  deux doigts au toucher ; clavier (`+`, `-`, `0`, flèches quand la carte est zoomée, Entrée ou
  Espace sur un repère). « Réinitialiser » efface la sélection **et** revient à la vue d'ensemble.
- **La carte intégrée ne retient jamais le défilement** : molette seule = page, un doigt =
  page (`touch-action: pan-y`). En plein écran et en mode présentation (`free`), molette et un
  seul doigt manipulent la carte (`touch-action: none`).
- **Zoom borné à la précision des données** (`MAX_ZOOM` dans `Map.vue`) : ×6 sur le littoral
  sénégalais (une unité de carte ≈ 0,9 km : un repère couvre encore ≈ 3 km), ×3 sur la route
  atlantique (des pays). **Ne pas relever ces bornes** sans données plus précises : un repère
  est le centre d'une localité.
- **Libellés sans collision** (`labels` dans `Map.vue`) : huit positions essayées autour de
  chaque repère, on garde celle qui recouvre le moins les autres repères, les libellés déjà
  posés et le bord du cadre ; recalculé à chaque pas de zoom. `PREFERRED` ne donne que le côté
  préféré. Deux cercles qui se recouvrent (Bakous / Bossinkang, à ≈ 4 km) : le plus petit est
  dessiné et cliquable au-dessus ; aucun repère n'est déplacé pour « faire de la place ».
- **Infobulles** (`.obs-map-tip`, dans `Explorer.vue`) : nom, personnes estimées, embarcations,
  période (et « position probable » le cas échéant) ; événement : lieu, titre, date ; route :
  pays, rôle. Souris et clavier seulement. Le `<title>` du SVG est supprimé (il affichait
  l'infobulle native) : le nom accessible passe par `aria-label`, la description par `<desc>`.
- **Synchronisation** : un clic dans le classement (ou une liste) sélectionne le repère,
  **centre la carte dessus** (zoom ×2,4 au moins) et l'entoure d'un anneau. Changer de période
  ou d'indicateur garde le zoom ; changer de vue revient au cadrage initial.
- **Libellé du cumul : « Toute la période »** (pastille et liste déroulante) ; le récapitulatif
  garde les dates et le nombre de bulletins (« Décembre 2025 – juillet 2026 · cumul de 4
  bulletins »).
- **Delta du Saloum** : bouton « Agrandir le Saloum » (`focusOn` dans `Map.vue`,
  repères de la région de Fatick) qui rapproche la vue autant que le cadre le permet, dans la
  limite de `MAX_ZOOM`. Dans un amas, une étiquette sans place libre peut être reportée un peu
  plus loin avec un **trait de rappel** (positions `far-*` de `labels`). Aucun repère ne bouge ;
  Bakous et Bossinkang restent superposés (localités voisines). Cercles à 70 % d'opacité.
- **Caractère indicatif** : sous la légende, « Localisations indicatives : chaque repère marque
  le centre d’une localité, jamais un point d’embarquement. » Dans la fiche d'un lieu confirmé
  (Ziguinchor, Dakar…) : « Repère au centre de la localité. Le lieu réel d’embarquement n’est
  pas précisé par le bulletin : il reste à confirmer. » Wandié reste dans le classement, sans
  coordonnées.
- **Export PNG** : les commandes de zoom et les boutons de la légende ne sont pas dans l'image
  (`obs-export-hide`) ; la signature cite chaque organisme une fois.
- **Période par défaut de la carte des départs : le cumul des bulletins** (`mapCumul` dans
  `index.vue`), à l'arrivée naturelle comme depuis le menu. Exceptions, toutes lues dans
  l'URL ou au clic : le bouton de la section 03 ouvre **la période choisie** (`showDepartures`) ;
  un lien partagé garde ses paramètres (`periode=…` ou `cumul=0|1`) ; une fiche d'événement
  ouvre la vue Événements sur cet événement. Un choix fait dans la page n'est jamais écrasé.
- **Cadrage initial** (`home` dans `Map.vue`) : la carte s'ouvre resserrée sur les repères
  affichés, au plus ×1,6 (`HOME_MAX`), marges comprises pour les cercles et les libellés ; en
  dessous de ×1,12 elle reste entière. Calcul pur, donc rendu serveur identique ; « vue
  d'ensemble » et « Réinitialiser » y reviennent (boutons désactivés quand on y est déjà) ; on
  peut toujours dézoomer jusqu'à la carte entière. Tant que l'utilisateur n'a pas bougé la
  carte, le cadrage suit le changement de période.
- **Zones denses** (`clearScale` dans `Map.vue`) : sélectionner un repère dont le cercle en
  recouvre d'autres rapproche la carte **juste assez** pour les détacher, dans la limite de
  `MAX_ZOOM` ; même calcul depuis le classement (avec le minimum ×2,4). Un repère isolé ne
  déclenche aucun zoom. Les coordonnées ne sont jamais modifiées : seule l'échelle change.
- **Surface des cercles proportionnelle à la valeur** : rayon = 30 × √(valeur / maximum)
  (plancher de 4, jamais atteint avec les données actuelles) — contrôlé par le script de bout
  en bout (r² / valeur constant).
- **Téléphone et tablette (< 1 024 px)** : barre des vues compacte (« Départs / Événements /
  Route ») **collée sous l'en-tête le temps de la section** (`position: sticky` dans le bloc de
  la carte) ; période et indicateur en listes déroulantes sur une ligne (< 640 px) ; bascule
  **Carte / Classement** (Liste, Pays selon la vue) ; titre intermédiaire de la figure masqué
  à l'écran sur la vue des départs (< 640 px, `compactTitle` de `Figure.vue` : il répète les deux
  listes ; il reste lu par les lecteurs d'écran et figure dans l'export PNG) ; synthèse en trois
  colonnes sur une ligne ; au toucher d'un repère, **fiche
  inférieure rétractable** (`.obs-detail.is-sheet` : l'essentiel, « Détails » pour le reste,
  croix pour fermer sans toucher au zoom ni aux filtres). La fiche ne flotte que tant que la
  carte est à l'écran (`IntersectionObserver`).
- **Synthèse** : période, personnes estimées, embarcations, localités de départ signalées —
  sans commentaire. La couverture géographique est dans le bloc dépliable **« Précision des
  localisations »** ; les réserves de méthode sont dans le panneau « Méthode » de la figure.
  Restent toujours visibles : le repère en pointillé et sa légende, « Localisation probable, à
  confirmer » dans le classement et sur la fiche.
- **Plein écran (≥ 1 024 px)** : tout tient dans la fenêtre à 1 366 × 768 et 1 920 × 1 080 ;
  la carte prend la hauteur disponible, seul le panneau défile s'il est plus long (cumul).
- **Mode présentation** : la figure de la carte est agrandie d'un cran de moins que les autres
  (`--obs-present-zoom`) pour tenir sans défilement ; le classement, plus long en cumul, défile
  dans son panneau ; la vue repart du cadrage initial.

### Conventions graphiques retenues

| Couleur | Variable | Rôle |
| --- | --- | --- |
| Bleu marine | `--obs-navy` | Identité (en-tête, pied de page) et synthèses majeures (ouverture, bilan humain, cartes Frontex) |
| Jaune sable | `--obs-sand` | Mise en évidence éditoriale : un chiffre ou une carte par bloc, pas plus |
| Turquoise | `--obs-accent`, `--obs-data-1`, `--obs-turquoise` (sur fond sombre) | Interactions (liens, boutons, focus) et visualisations |
| Sable clair | `--obs-sand-soft` | Fonds secondaires (ouverture de « Qui part du Sénégal ? ») |
| Blanc | `--obs-surface` | Espaces de lecture : texte, figures, tableaux |
| Gris | `--obs-ink-2`, `--obs-ink-3`, `--obs-data-unknown` | Informations secondaires ; `--obs-data-unknown` = valeur inconnue, et rien d'autre |

Règles : toute couleur passe par une variable `--obs-*` (aucune valeur écrite dans un
composant) ; un bloc sombre = classe `obs-dark` ; pas de rouge ni de vert porteurs de jugement ;
avant de créer une variante de composant, réutiliser `Figure`, `ColumnChart`,
`StackedColumns`, `LineChart`, `BarRows`, `StackedBars`, `HistorySpan`, `.obs-synth`, `.obs-sequence`.

## Ouverture (version unique depuis le 14/12/2026)

L'ouverture essayée sous `?hero=b` (« variante B ») est devenue la seule : l'ancienne, les
paramètres `?hero` et `?tablette` et la disposition tablette en deux colonnes sont supprimés.
Captures comparatives conservées hors dépôt (`tmp/captures-migrations/hero-variantes/`).

- **Titre** : « Le drame migratoire » en blanc cassé, « sur la route des Canaries » en italique
  sable, même serif système (aucune police chargée), un seul `<h1>`. Deux lignes à partir de
  1 024 px et sur téléphone dès 390 px ; l'italique passe sur deux lignes en dessous.
- **Composition** : téléphone et tablette — texte, boutons, carte pleine largeur (moins haute
  et calée à droite dès 640 px), puis les trois indicateurs regroupés ; **deux colonnes à
  partir de 1 024 px**, texte ≈ 40 % / carte ≈ 60 %. Carte recadrée sur la côte (`HERO_FRAME`,
  simple `viewBox` : même projection, mêmes positions) ; sur écran large elle se rapproche du
  texte. Le bandeau prend la hauteur de l'écran moins celle des indicateurs.
- **Boutons** : principal en sable (`--obs-sand`) sur texte marine — le turquoise reste aux
  filtres et sélecteurs ; secondaire transparent à contour. Téléphone : deux boutons pleine
  largeur. « Explorer les données » mène à `#chiffres-cles` (les trois indicateurs, calés sous
  l'en-tête collant).
- **Chiffres clés** : la période couverte par chaque chiffre est sur sa propre ligne, juste
  sous l'intitulé, en blanc (`obs-hero-when`) ; les autres précisions restent en gris
  (`obs-hero-meta`). Les sources ne couvrent pas toujours les mêmes mois : ne pas fondre la
  période dans une autre ligne. Sous 375 px, le bouton de l'année provisoire n'affiche que
  l'année (la mention reste lue par les lecteurs d'écran) et « 2026 : données provisoires »
  s'affiche à côté de la date de mise à jour — l'information ne disparaît jamais.
- **En-tête (layout, toutes les pages)** : navigation complète à partir de **1 100 px**
  (classes `min-[1100px]:`), menu à trois barres en dessous ; forme courte « Observatoire »
  jusqu'à 1 280 px. Sur le tableau de bord seulement : pas de filet sous l'en-tête en haut de
  page (`is-top`, il revient au défilement) et pas de nom de section tant que l'ouverture est
  à l'écran.
- **Habillage d'ambiance** (`atmosphere` dans `Map.vue`, utilisé par l'ouverture seule) :
  paliers lumineux le long des côtes, relief granuleux (filtre SVG statique), halo des courbes,
  courbe du Sénégal en sable ; libellé « Sénégal » en marine à liseré clair (contraste 10,7).
  Décor seulement : aucune donnée. Les courbes restent **schématiques** — pas de points
  intermédiaires qui suggéreraient un itinéraire, mention « Tracé schématique » toujours
  affichée (en bas à droite de la carte sous 1 024 px, dans l'océan au-delà) ; le bouton reste
  dans la page pendant qu'un pays est nommé (`is-covered`), sinon la tabulation le saute.
  Aucune animation ajoutée, aucune dépendance, aucune image.
- **Piège CSS** : le bandeau porte aussi `obs-dark` (layout), qui redéfinit `background` et les
  variables `--obs-map-*` avec la même spécificité ; le fond et les teintes de la carte de
  l'ouverture sont donc déclarés sous `.obs-hero .obs-hero-band`.

## Bandeau « Les visages du drame », après les chiffres clés (validé le 16/12/2026)

Retour du journaliste partenaire : donner de la visibilité aux visages dès l'accueil.
`FacesBand.vue`, entre l'ouverture et la section 02, sur **fond sable clair** (transition
entre l'ouverture marine et le contenu blanc) : titre « Les visages du drame », quatre
photographies avec **prénom et âge**, qui mènent chacune à sa fiche, lien « Découvrir leurs
histoires » vers l'annuaire. Ni paragraphe, ni carte, ni ombre, ni défilement automatique. La
section 06 et la page des portraits sont inchangées. Le bandeau n'est pas une section (pas
d'entrée au sommaire, pas d'ancre publique) ni une figure : le mode présentation l'ignore.

Forme unique : la variante sans prénoms, les fonds blanc et marine et les paramètres
`?bandeau` / `?fond` essayés le 15/12 sont supprimés (captures comparatives hors dépôt,
`tmp/captures-migrations/bandeau-visages/`).

- **Aucun rattachement aux statistiques** : le bandeau ne dépend pas de l'année choisie dans
  les chiffres clés et n'écrit ni période, ni chiffre, ni situation. Il ne dit ni « disparu »
  ni « décédé » (une disparition n'est pas un décès ; le signalement daté est sur la fiche et
  dans l'annuaire). Ne pas y ajouter de texte qui relierait ces personnes au bilan affiché
  juste au-dessus.
- **Sélection éditoriale** : `app/assets/data/migrations/visages-accueil.json`, tenu à la
  main (quatre `slug`, dans l'ordre). `pickFeaturedPortraits` (`shared/migrations-editorial.ts`)
  ne retient que des portraits **publiés avec photographie** ; un portrait retiré de la
  publication est remplacé par un autre portrait publié ; à moins de quatre, le bandeau
  n'apparaît pas. En démonstration et en prévisualisation privée : les quatre premières cartes.
  ⚠️ Sélection et prénoms actuels **en attente de validation par le journaliste partenaire**.
  Intégration Directus à venir (sélection, ordre, prénom d'affichage) : décrite dans
  [schema-directus-propose.md](./schema-directus-propose.md), **rien n'est développé**.
- **Prénom d'affichage** : champ `prenom` de la sélection, **saisi à la main** (prénoms
  composés entiers). Il n'est **jamais** déduit du nom par découpage : sans lui, le nom public
  complet est affiché. Le nom complet reste le nom accessible du lien (« Nom, âge : voir la
  fiche ») et le texte alternatif de l'image.
- **Âge** : affiché seulement sous sa forme courte (« 35 ans », `compactAge`) ; « la
  trentaine » n'est pas affichée sous une vignette.
- **Alignement** : même cadre 4 / 5 pour tous (dimensions réservées), visage gardé en haut
  par défaut (`cadrage` = `object-position`, réglable par portrait) ; photographie, prénom et
  âge occupent des rangées communes (`subgrid`) : un prénom sur deux lignes ne décale rien.
  Même mécanisme dans `PortraitGrid.vue` (annuaire et section 06) : les précisions partent de
  la même hauteur sur toute une ligne de cartes, noms complets conservés.
- **Ordinateur (≥ 1 024 px)** : titre et lien à gauche, portraits à droite, répartition
  **≈ 30 / 70** ; les quatre photographies sont réparties sur toute la largeur de leur colonne,
  leur largeur est bornée (10 rem) pour que le bandeau reste compact (305 px de haut à
  1 440 px — ne pas dépasser ≈ 307 px).
- **Téléphone** : rangée à défilement horizontal natif (aucune bibliothèque), deux portraits
  et le début du troisième, aimantation souple ; au clavier, le portrait qui reçoit le focus
  est ramené en entier dans la rangée. Quatre portraits sur une ligne à partir de 640 px.
- **Vignettes** : chaque photographie de `public/migrations-media/portraits/` a une variante
  `<slug>-360.jpg` (≈ 21 ko, 508 ko pour les 24), utilisée par le bandeau (`srcset`). **À
  produire pour toute nouvelle photographie** (largeur 360 px, JPEG qualité ≈ 74) — un test
  (`test/unit/migrations/featured.test.ts`) échoue s'il en manque une.
- **Photographies en chargement différé** (`loading="lazy"`, bandeau, annuaire, section 06) :
  une capture pleine page prise sans attendre montre des emplacements vides — ce n'est pas un
  défaut de la page (contrôlé le 16/12/2026 : 24 / 24 photographies chargées à 1 440, 768,
  390 et 320 px). `tmp/captures-migrations/capturer.cjs` attend désormais les images.

## Lieux : référentiel géographique

`scripts/migrations/source/lieux.json` porte, pour chaque toponyme, la graphie du bulletin (clé),
le **nom normalisé**, région, département, commune, coordonnées de référence, source de la
géolocalisation (`osm` + `references[]`) et un **niveau de confiance** :

| Confiance | Sens | Rendu |
| --- | --- | --- |
| `elevee` | Localité identifiée sans ambiguïté, recoupée par au moins deux référentiels | Repère plein — « localisation confirmée » |
| `moyenne` | Graphie différente du bulletin, ou une seule source | Repère en pointillé — « localisation probable, à confirmer » |
| `faible` | Localité non identifiée | **Aucun repère** (`placement: suspendu`) ; reste dans le classement et dans le total |

Jamais de coordonnées sans référence (l'import et `build-map.mjs` refusent un lieu placé sans
`references` ou avec une confiance faible). Le repère est le **centre de la localité**, à usage
statistique : jamais une plage, un point d'embarquement, un itinéraire ou un suivi en temps réel.
`reperes` (même fichier) liste les localités des événements, selon les mêmes règles.

| Toponyme du bulletin | Décision (12/12/2026) |
| --- | --- |
| Dakar, Joal / Joal Fadiouth, Foundiougne, Bossinkang | Placés, confiance élevée |
| Diamniadio (îles du Saloum) | Village du delta (nœud OSM 3329032905), **pas** la commune proche de Dakar — confiance moyenne |
| Thiallane → **Thialane** | Île de la commune de Bassoul, dép. de Foundiougne, Fatick (OSM 3329034511, Wikidata Q3528001, GeoNames 2244518) — moyenne (graphie à confirmer) |
| Bakouss → **Bakous** | Hameau de Toubacouta, dép. de Foundiougne (OSM 3329032272 seulement), à ~4 km de Bossinkang — moyenne |
| Niafourang → **Niafarang** | Kataba 1, dép. de Bignona, Ziguinchor (OSM 2386189382, Wikidata Q3339418 dont « Niafourang » est un alias, GeoNames 2247319) — élevée |
| Repères d'événements | Saint-Louis, Bargny, Yenne, Fass Boye : élevée ; Lompoul, Mboro-sur-Mer : moyenne |
| Ziguinchor (18/12/2026) | Ville (OSM nœud 2281987760, Wikidata Q202776, GeoNames 2243940) — élevée. Le repère du bulletin est sur la ville ; centre de la ville, comme Dakar, jamais la région |
| Wandié (18/12/2026) | **Non placé** (confiance faible), région de Fatick seulement. Le repère du bulletin est dans le delta du Saloum, où Mar Wandié est un village de l'île de Mar Lodj ; aucun référentiel ne donne le centre de la localité (OSM ne connaît qu'une école). Libellé très petit sur la carte, lu « Wandié » par la rédaction : graphie à confirmer auprès de l'OIM |

**Couverture géographique** (`placesCoverage`) : « X personnes représentées sur la carte sur Y
recensées » ; le total inclut toujours les lieux non placés. **Cumul** (`buildPlacesCumul`) :
somme des bulletins aux périodes disjointes et de même méthode (4 bulletins, 2 821 personnes,
20 embarcations, 10 localités au 18/12/2026) — ni total annuel, ni total des départs.

Relations préparées : la fiche d'une localité liste les événements dont `lieu.cle` ou
`lieu.nom` correspond, et les portraits dont `departLieu` correspond (aucun rapprochement par
date). Les articles se rattacheront par une étiquette de localité quand la rédaction en posera.

### Zones documentées hors des cartes chiffrées de l'OIM

Depuis le 20/12/2026, la vue « Départs au Sénégal » porte deux familles de repères :

| Repère | Ce qu'il dit | Source | Entre dans un total ? |
| --- | --- | --- | --- |
| **Cercle** proportionnel | départs signalés aux points focaux de l'OIM, par période | cartes des bulletins (`annexe-v2.json`) | oui, dans ceux de l'OIM seulement |
| **Anneau** de taille fixe | zone de départ documentée par une autre source | `source/territoires.json` | **jamais** |

Fichiers : `scripts/migrations/source/territoires.json` (saisie) → `npm run migrations:import`
→ `app/assets/data/migrations/territoires.json` (public) ; règles et contrôles dans
`shared/migrations-territories.ts` ; rendu dans `Explorer.vue`, `Map.vue` (`shape: 'ring'`) et
`TerritorySources.vue` ; tests dans `test/unit/migrations/territoires.test.ts`.

Règles :

- **Une observation = une source lue**, avec sa date, sa nature, son texte et ses limites.
  Natures : `zone-citee` (une liste ou une déclaration nomme la localité comme zone de
  départ), `depart` (un départ daté est rapporté), `preparatifs` (départ empêché, candidats
  regroupés), `secours`, `naufrage`, `residence`, `terrain`.
- **Seules `zone-citee`, `depart` et `preparatifs` font une zone de départ**
  (`DEPARTURE_NATURES`). Un secours, un naufrage ou la localité des passagers sont gardés
  dans la fiche, avec leur limite, mais ne posent jamais un anneau à eux seuls.
- **Aucun effectif** : pas de champ numérique dans le modèle. Les chiffres d'une dépêche
  restent dans le texte ; rien ne s'ajoute aux 2 821 personnes de l'OIM, rien ne se classe.
- **Une localité n'a jamais deux repères** : si l'OIM la chiffre dans la période affichée,
  elle garde son cercle et ses autres sources passent dans le bloc « Ce que disent les autres
  sources » de sa fiche.
- **Repère = centre de la localité**, pris dans `lieux.json` (`reperes`), jamais une plage, un
  quai ni un quartier, même quand la source en nomme un. Aucune coordonnée dans le fichier
  public. Confiance `moyenne` = anneau en pointillé ; `faible` = refusé par l'import.
- **Niveau de documentation** dit en une phrase (`territoryReliability`) : il décrit les
  sources, pas l'ampleur des départs. Pas de classement des localités entre elles.
- **Attribution toujours visible** : type de source, organisme, titre avec lien, limites.
  Liens `https` seulement, jamais de lien Drive ni d'adresse électronique (refus à l'import).
- **Étiquettes** : celle d'un anneau ne s'écrit que si une place libre existe près du repère
  (`quiet`), sinon la liste des zones sous le classement la donne. Bouton « Masquer les
  anneaux » pour revenir à la carte chiffrée seule ; « Agrandir Dakar » pour la presqu'île.
- **Mention de couverture** : « Carte partielle » sous la légende et phrase dans l'encadré des
  totaux. En présentation, seule la phrase de l'encadré reste (la note longue se coupait).
- **Mise à jour** : changer `controleLe`, relire chaque lien, `node scripts/migrations/build-map.mjs`
  si une localité est nouvelle, puis `npm run migrations:import`.

Décisions de saisie du 20/12/2026 :

- La **liste du plan national d'urgence** (Conseil interministériel du 11/12/2026) est saisie
  comme rapportée par Le Soleil (`presse`), avec la limite « notamment » : le communiqué de la
  Primature ne nomme aucune localité.
- **Saint-Louis, secours des 4 et 5 décembre 2026 (310 personnes)** : nature `secours`, limite
  explicite ; le communiqué ne dit pas d'où les pirogues sont parties.
- **Dakhla, octobre 2026 (190 Sénégalais)** : départ « de la Gambie et de Saint-Louis » selon
  les personnes secourues, sans répartition : les 190 ne sont pas attribués à Saint-Louis.
- **Lompoul et Fass Boye** : anneau pour la seule mention dans la liste du plan ; le naufrage
  de novembre 2026 et la pirogue partie de Gambie figurent en `naufrage` et `residence`.
- **Non retenus**, faute de source qui les situe comme zone de départ : Ouakam, Hann, Mbao,
  Saly, Nianing, Pointe-Sarène, Toubab Dialaw, Djiffer, Bassoul, Djirnda, Ndangane, Ndayane.
- **Wandié** reste non placé.

## Les visages du drame (portraits)

### Vocation et doctrine (16/12/2026)

La rubrique a vocation à devenir une **base documentaire publique de référence** sur les
personnes disparues sur les routes migratoires depuis le Sénégal. Elle doit permettre aux
familles de retrouver ce qui est publié, à quelqu'un qui cherche un proche sur Internet de
trouver sa fiche, aux témoins de contribuer à l'actualisation, aux journalistes et aux
chercheurs de disposer d'informations documentées, et elle garde la mémoire des personnes.
Le travail documentaire est mené avec le journaliste Ayoba Faye, à partir de témoignages et
de photographies notamment communiqués par les familles. **Être trouvée par un moteur de
recherche fait donc partie de la fonction d'une fiche.**

Cette doctrine **remplace** deux règles antérieures : le `noindex` systématique de l'annuaire
et des fiches, et l'exclusion automatique de toute fiche de mineur.

Ce qui ne change pas : import uniquement depuis un lot éditorial autorisé ; **aucune collecte
sur les réseaux sociaux** ; ne livrer au navigateur que les champs publics validés ; contacts
des familles, preuves d'accord et notes de travail **hors du dépôt, du HTML et des exports** ;
aucun dossier de travail publié automatiquement ; pas de formulaire de signalement.

### Précautions éditoriales

- **Mineurs.** L'âge seul n'écarte plus personne. La colonne `mineur` reste obligatoire
  (« oui » ou « non » ; vide = fiche incomplète, non publiée). Une fiche `mineur = oui` n'est
  publiée que si la rédaction a consigné une validation **propre à ce cas**
  (`validation_mineur = oui`) : intérêt de l'enfant à être retrouvé ou reconnu, accord des
  représentants légaux, risques examinés (exposition, traite, représailles, situation
  administrative). Sans cette colonne, la fiche reste hors publication. Les pièces restent
  dans le dossier de travail. Aucune de ces colonnes ne sort dans la donnée publique.
- **Photographies.** Pas de photo sans crédit. Publier une photographie suppose que la
  personne qui l'a transmise pouvait le faire (famille, auteur) ; une image reprise d'une
  publication tierce, ou portant le filigrane d'un média, demande l'accord de ce tiers. Une
  photographie dont la diffusion est admise mais pas l'exposition dans les moteurs d'images
  se marque `photo_indexation = non` (en-tête `X-Robots-Tag: noindex`, absente du sitemap et
  des données structurées).
- **Accord des familles et des représentants légaux.** `accord_diffusion = oui` est un
  **drapeau** : la preuve (qui a donné l'accord, quand, pour quoi — nom, photographie,
  référencement) est tenue hors dépôt par la rédaction. Une fiche dont la famille admet la
  publication mais pas le référencement se marque `indexation = non` : elle reste en ligne,
  en `noindex`, hors sitemap.
- **Situations sensibles.** Ne rien publier qui expose la personne ou ses proches :
  itinéraire d'un tiers, passeur présumé nommé, situation administrative, état de santé,
  lieu de détention, coordonnées. En cas de doute, la fiche attend.
- **Correction et retrait.** Lien « Demander une correction ou un retrait » en haut et en bas
  de chaque fiche et sur l'annuaire (page `/contact`). Une demande de la famille se traite
  sans délai et sans justification à fournir : voir « Retirer une fiche ».
- **Personnes retrouvées.** Dès que le contact est rétabli, la fiche passe à
  `statut = retrouve` avec `dernieres_nouvelles` et `mise_a_jour` : le titre, la description
  et les données structurées suivent au build suivant. Demander alors à la personne ou à sa
  famille si la fiche doit rester : une personne retrouvée a un intérêt fort à ne plus
  apparaître dans une recherche sur son nom — le retrait est alors la règle, le maintien
  l'exception consentie.
- **Statuts, toujours distingués** : `signale` (signalement daté, repris tel quel : « Signalé
  sans nouvelles en octobre 2024 »), `disparu` (disparition vérifiée : « Sans nouvelles
  depuis … »), `decede` (« Décès confirmé », jamais déduit), `retrouve` (« Contact
  rétabli »). `disparu`, `decede` et `retrouve` sont des situations **vérifiées** : la
  colonne `dernieres_nouvelles` est obligatoire. `signale` exige la colonne `signalement`
  (le mois, « octobre 2024 ») et ne se lit jamais comme la situation d'aujourd'hui. La date
  de situation actualisée est `mise_a_jour`. Ni lieu, ni âge, ni date, ni circonstance ne
  sont complétés quand la donnée manque.

### Retirer une fiche

1. Dans le lot (hors dépôt) : `suspendu = oui` ou ligne supprimée, puis
   `npm run migrations:portraits -- <lot.csv>`. Supprimer la photographie et sa vignette de
   `public/migrations-media/portraits/` (le script liste les fichiers devenus orphelins).
   En urgence : `-- --vider` retire toutes les fiches.
2. Déployer. L'adresse de la fiche répond **404**, elle sort du sitemap, de l'annuaire, du
   tableau de bord et des données structurées au même build ; la photographie répond 404.
   Google traite 404 et 410 de la même façon : pas de liste des fiches retirées à tenir (elle
   conserverait les noms dans le dépôt).
3. Cloudflare : purger l'adresse de la fiche et celles des deux fichiers image (les images
   sont en cache une heure).
4. Moteurs : Search Console → Suppressions → demande pour l'adresse de la fiche **et** pour
   celle de l'image (effet en un jour environ, pendant six mois, le temps que le 404 soit
   constaté) ; Bing Webmaster Tools → blocage d'URL (90 jours, renouvelable).
5. Vérifier : `npm run migrations:seo-verifier` (matrice et sitemap), puis l'adresse à la main.
   Une copie peut subsister ailleurs (archives du Web, captures, reprises) : le dire à la
   famille, et lui indiquer le formulaire de Google pour les résultats la concernant.

### État des lots (au 19/12/2026)

**43 fiches publiées** (24 du 13/12, 18 du 18/12, 1 du 19/12), toutes en statut `signale`,
sans récit ; 41 ont une photographie. **9 fiches en attente**, hors dépôt : 7 « retrait à
vérifier », 1 homonyme sans photographie, 1 fiche de mineur sans nom relevé. La mention du
journaliste partenaire est **active** depuis le 13/12/2026 ; ce qui reste à obtenir est son
accord écrit, à consigner hors dépôt (feuille de route). Le détail de chaque lot suit.

### Second lot (18/12/2026) : 42 fiches publiées, 10 en attente

Décision de la rédaction, transmise le 18 décembre 2026 : la confirmation d'Ayoba Faye
(autorisations des familles, publications faites par lui) vaut pour **toutes les fiches en
attente sauf les 7 « retrait à vérifier »**, que la rédaction examine à part ; « si l'âge
n'est pas disponible, ne pas le mettre : publier ce que nous avons ». Comme pour le premier
lot, c'est une **déclaration d'ensemble** : sa portée et ses limites sont dans
« Autorisations » ci-dessous, et valent pour les deux lots.

18 fiches ajoutées (statut `signale`, sans récit), les 24 premières **inchangées** :

- **sans âge dans le fichier (15)** : champ laissé vide — aucun âge affiché, aucun âge
  déduit ; `mineur = non` signifie ici « aucune minorité relevée dans le fichier ni dans la
  publication d'origine », pas une majorité vérifiée ;
- **sans photographie rattachée explicitement (6)** : fiche publiée **sans photographie**
  (la publication d'origine montre plusieurs personnes : aucune image n'est attribuée) ;
- **un adulte dont la publication mentionne un enfant** : seule la fiche de l'adulte, sans
  photographie ni date de départ reprise du repère, rien sur l'enfant.

Restent en attente (10, hors dépôt, `lot-portraits-en-attente-2026-12-18.csv`) : 7 retraits
à vérifier ; 1 fiche de mineur **sans nom relevé** (non publiable) ; 2 fiches **homonymes que
rien de public ne distingue** (même nom, même mois, même publication, ni âge ni photo) —
elles donneraient deux pages identiques : à distinguer par le journaliste, ou à fusionner
s'il s'agit d'un doublon. Construction : `construire-lot-2.ts` (hors dépôt), qui ne modifie
aucun fichier du premier lot ; vignettes `-360` produites en même temps que les photos.

**Complément du 19/12/2026 : 43 fiches publiées, 9 en attente.** La rédaction a remis cinq
photographies, enregistrées par elle depuis les publications du journaliste partenaire (une
personne par image, nommée par la rédaction) ; originaux conservés hors dépôt. Cinq fiches
reçoivent ainsi leur photographie, dont celle de l'adulte dont la publication mentionne un
enfant (image écartée par précaution le 13/12, examinée depuis par la rédaction : elle ne
montre que lui ; la fiche ne dit toujours rien de l'enfant). Le journaliste confirme que les
deux homonymes sont **deux personnes** : celle qui a une photographie est publiée ; l'autre
reste en attente tant que rien de public ne la distingue (titre et description seraient ceux
de la première). Restent sans photographie : 2 fiches publiées. La lecture directe des
publications de X ne renvoie plus ni texte ni image (constat du 19/12/2026) : toute nouvelle
photographie est remise par la rédaction ou par le journaliste, jamais obtenue par un
contournement.
Six fiches reçoivent aussi localité, date et lieu de départ, tirés du texte des publications
transmis par la rédaction (`complements-redaction.csv`, hors dépôt, origine de chaque valeur
consignée ; voir « Enrichir les fiches » ci-dessous).

### Autorisations : ce que le dépôt établit et n'établit pas

Les 24 fiches du premier lot portent `validation = publie`, `accord_diffusion = oui`,
`mineur = non`, statut `signale`, sans récit ; leurs photographies sont créditées
« publication d'Ayoba Faye sur X ». Ces valeurs ont été posées en bloc, sur décision de la
rédaction, par le script de construction du lot (hors dépôt). **Le dépôt ne permet pas
d'établir**, fiche par fiche : l'accord de la famille, l'accord portant sur la photographie,
ni un accord portant sur le référencement — ces trois points sont à consigner hors dépôt.
Aucun statut individuel n'a été modifié par le passage à la nouvelle doctrine.

**Validation éditoriale du premier lot (communiquée le 16/12/2026).** Ayoba Faye a confirmé
avoir obtenu l'autorisation de **toutes les familles concernées** et avoir **lui-même publié
chaque portrait** sur sa page. Cette confirmation, transmise par la rédaction le 16 décembre
2026, vaut validation éditoriale des 24 fiches publiées à cette date (diffusion et
référencement, doctrine du commit `d21d359e`). Ce qu'elle est et ce qu'elle n'est pas :

- c'est une **déclaration d'ensemble** du journaliste partenaire, consignée ici comme telle ;
  **aucun justificatif individuel** n'existe dans le dépôt et **aucun ne doit y être créé ni
  reconstitué** (pas d'accord daté par fiche, pas de nom de proche, pas de copie d'échange) ;
- elle couvre le **lot publié au 16/12/2026** ; le second lot a reçu la sienne le 18/12/2026
  (ci-dessus) ; toute nouvelle fiche demande sa propre validation ;
- elle **ne lève aucune précaution** : fiche de mineur sous `validation_mineur`, exceptions
  `indexation = non` / `photo_indexation = non`, lien « Demander une correction ou un retrait »
  sur chaque fiche et procédure « Retirer une fiche » restent en vigueur. Une famille qui
  revient sur son accord est servie sans délai, quelle que soit cette validation.

### Enrichir les fiches à partir des publications du journaliste

Chantier ouvert le 19/12/2026 à la demande de la rédaction (suivi : feuille de route). Les
publications du journaliste contiennent plus que le fichier de relecture : localité d'origine,
date et lieu de départ, âge, circonstances, proches partis ensemble, éléments retrouvés.

- **Méthode**, déjà appliquée à six fiches : la rédaction transmet le texte ; chaque valeur est
  saisie hors dépôt dans `complements-redaction.csv` (une ligne par fiche, **avec l'origine de
  la valeur**), lu par `construire-lot-2.ts`, puis `npm run migrations:portraits`.
- **Seulement ce que le texte dit.** Une date sans année prend l'année de la publication
  (décision de la rédaction), et c'est consigné dans la colonne `origine`.
- **Champs affichés aujourd'hui** : âge, localité, date et lieu de départ.
- **À décider avant d'aller plus loin** : citer le texte du journaliste comme récit (jamais un
  récit rédigé par nous) ; nommer un proche ou un compagnon de voyage (tiers : accord
  propre) ; mentionner un élément retrouvé (une pièce d'identité, par exemple) sans en tirer
  de conclusion sur la situation de la personne.
- **Jamais rien sur un enfant** mentionné dans une publication.
- Les textes ne peuvent plus être lus automatiquement sur X : ils sont fournis par la
  rédaction ou le journaliste, idéalement en un seul export.

### Fonctionnement

- **Trois jeux strictement séparés** : données de **travail** (fichier de relecture interne,
  hors dépôt), données **validées** (`portraits.json`, liste blanche), données de
  **démonstration** (`test/fixtures/`, développement seulement).
- **Préparer** : `npm run migrations:portraits:preparer -- <fichier de travail> <sortie>` lit
  le fichier de relecture (52 signalements au 12/12/2026, tous « Non publiable ») et écrit un
  lot **à valider** au format du modèle. Le script **refuse d'écrire dans le dépôt**. Rien n'y
  est publiable : `validation = a-valider`, `nom_public`, `statut` et `accord_diffusion` vides
  (une ancienne publication ne dit rien de la situation actuelle), nom relevé relégué en
  colonne `travail_…`, mineur marqué `mineur = oui` avec la mention de la validation propre à
  obtenir, personne sans nom laissée sans fiche, aucune adresse de réseau social reprise comme
  source.
- **Valider** : le journaliste partenaire complète le lot (colonnes de
  `scripts/migrations/source/modele-portraits.csv`) et le transmet hors dépôt.
  `npm run migrations:portraits -- <lot.csv>` écrit `portraits.json`.
- `toPublicPortraits()` est une **liste blanche** : toute colonne inconnue (dont `travail_…`)
  est ignorée. Une fiche n'est publiée que si `validation = publie`, `accord_diffusion = oui`,
  `mineur` renseigné (« non », ou « oui » avec `validation_mineur = oui`), `suspendu ≠ oui`,
  avec nom public, statut et date de validation. Colonnes facultatives `indexation = non` et
  `photo_indexation = non` : seule l'exception est écrite dans la donnée publique
  (`indexable: false`). Statuts et colonnes qu'ils exigent : « Précautions éditoriales »,
  point « Statuts ». Le **récit est facultatif** :
  sans récit, la fiche ne montre que les faits (aucun texte n'est rédigé pour la remplir).
  Photo sans crédit = pas de photo.
- **Premier lot publié (13/12/2026) : 24 fiches**, sur décision de la rédaction — fiches avec
  photographie rattachée explicitement, statut `signale`, sans récit, mention du partenaire
  activée. Lot et script de construction **hors dépôt**
  (`../observatoire-migrations-prive/lot-portraits-valides.csv`, `construire-lot-valide.ts`).
  Suite : « État des lots ».
- **Tableau de bord** : quatre portraits au plus (`PORTRAITS_ON_DASHBOARD`), sans filtre. **Annuaire** `/migrations/visages` :
  introduction, encadré « Une rubrique, pas un bilan » (la galerie n'est **jamais** présentée
  comme une liste des personnes disparues), recherche par nom, filtres année / localité /
  situation, affichage progressif (24 par 24), date de dernière actualisation, lien de
  correction ou de retrait. Annuaire et fiches publiées sont **indexables**.
- **Fiche** `/migrations/visages/<slug>` : slug = colonne `slug` ou nom public (homonymes
  distingués par l'identifiant). Un slug non publié répond **404**. Champs : photo créditée,
  nom, âge au signalement, localité d'origine, date et lieu du départ, dernières nouvelles,
  situation vérifiée, récit, chronologie, liens (témoignages vidéo, reportages, publications
  d'origine, articles), événement lié, date de mise à jour, demande de correction/retrait
  (en tête de fiche et en bas, vers la page `/contact` existante). Titre et description
  uniques par `portraitSeo()` ; aperçu de partage = la photographie de la fiche.
- **Mention du journaliste partenaire et de l'initiative #PortésDisparus** : le texte
  (annuaire et fiches) n'est rendu que si `attribution.active` vaut `true`
  (`npm run migrations:portraits -- <lot.csv> --attribution oui`). **Active** depuis le premier
  lot ; `--attribution non` la retire.

## Aperçu local des contenus à venir

`http://localhost:3000/migrations?demo=1` (et `/migrations/visages?demo=1`) charge des **fiches fictives**
(`test/fixtures/migrations/demo.ts`) : neuf portraits aux récits réalistes mais déclarés fictifs
dès leur première ligne, nommés « Prénom I. (fiche fictive) », une image fictive sur deux
(dessin abstrait), quatre événements fictifs, les emplacements photo attendus et un bandeau
« Mode démonstration ». Le paramètre suit les liens vers les fiches. Tout est gardé par
`import.meta.dev` : ni le module ni le bandeau n'existent dans le build de production.

## Prévisualisation privée des portraits (développement local)

`npm run migrations:preview-private` lance le serveur de développement (127.0.0.1:3000, PWA
désactivée) avec les **fiches en cours de validation**, dans les vrais composants : quatre
portraits sur le tableau de bord, la galerie sur `/migrations/visages`, les fiches.

- **Source** : dossier privé **hors dépôt** (`../observatoire-migrations-prive` par défaut, ou
  `MIGRATIONS_PRIVATE_DIR`) — `signalements-relecture-interne.csv`, `portraits/inventaire.csv`,
  `portraits/medias/`. Lu à chaque requête, jamais copié, jamais modifié.
- **Isolement** : `modules/migrations-private-preview/` n'agit que si `nuxt dev` **et**
  `MIGRATIONS_PRIVATE_PREVIEW=1`. Ses deux adresses (`/__migrations-prive/…`) sont des
  gestionnaires du serveur de développement : absentes de `.output`, réservées à une requête
  locale, sans cache. Côté page, tout passe par `useMigrationsPrivate()` sous `import.meta.dev`.
- **Ce qui est montré** : uniquement les champs du fichier de relecture (nom relevé, âge,
  départ rapporté, dernier contact, repère), les liens vers les publications d'origine (jamais
  un miroir) et la photo si son rattachement est « explicite » dans l'inventaire. Aucun récit
  n'est rédigé ; la situation vaut partout « à vérifier » (`a-verifier`, valeur refusée par
  `toPublicPortraits`).
- **Ce qui est écarté** : fiches sans nom relevé, fiches signalées pour un éventuel retrait,
  images non attribuées, photos des fiches d'homonymes. Les fiches de mineurs ou mentionnant
  un enfant sont montrées et **comptées à part** dans le bandeau de relecture (validation
  éditoriale propre requise).
- `?demo=1` reprend la main sur ce mode (données fictives).

## Assistant (démonstration, 21/12/2026)

Le bouton « Poser une question » de la section (et `/chat/observatoire`) répond **à partir des seules fiches de faits calculées
depuis l'instantané** — pas de recherche documentaire, pas de portraits, aucune valeur écrite
à la main. Éteint sans `NUXT_MIGRATIONS_ASSISTANT_KEY` (bouton absent, route en 404) ; **en essai, pas
annoncé au public**.

| Fichier | Rôle |
| --- | --- |
| `shared/migrations-explain.ts` | Fiches de faits par figure (résumé, chiffres, lecture, limites, questions), calculées depuis le modèle |
| `shared/migrations-assistant.ts` | Règles données au modèle, contexte, retrait de la ligne `FIGURES:`, bornes de l'historique |
| `server/api/migrations/assistant.post.ts` | Appel du modèle, flux SSE (`token`, `sources`, `done`, `error`), limite de débit |
| `shared/migrations-assistant-trace.ts`, `server/utils/migrations-assistant-trace.ts` | Suivi des échanges dans Langfuse (éteint sans ses trois variables ; ni IP ni identifiant) |
| `app/components/Migrations/Assistant.vue` | Bouton « Poser une question » et panneau, posés dans le layout (absents des fiches de portrait et du mode présentation) ; dictée et lecture par le moteur serveur du chat (`useDicteeVocale`, `useLectureVocale`, option `serveur`), voix Gemini |
| `server/api/migrations/assistant.get.ts` | Dit seulement si l'assistant est allumé ; lu après le montage |
| `app/lib/chat/adapters/observatoire.ts` | Adaptateur partagé par le panneau et par `/chat/observatoire` |

Toute règle de lecture ajoutée à ce document doit l'être aussi dans les règles de
`shared/migrations-assistant.ts`. État, vérifications et reste à faire avant une mise en
ligne : `todo-feuille-de-route.md`, chantier 7.

## Layout, navigation, thème

- `definePageMeta({ layout: 'migrations', colorMode: 'light' })` : habillage propre, page
  **forcée en clair**. Pas de sélecteur de thème.
- **Identité hybride** : bleu nuit `#071D2B` (en-tête, ouverture, séquence du bilan humain,
  explorateur), pétrole `#103747`, accents turquoise `#52D6C1` et sable `#EBC77D` sur sombre ;
  blanc `#FFFFFF` et encre `#102532` pour l'analyse, turquoise foncé `#0B6B60` comme couleur
  d'interface sur blanc. **Toutes les couleurs sont des variables `--obs-*`** (bas du layout).
  Un bloc sombre = la classe `obs-dark`, qui redéfinit les mêmes variables : aucun composant
  n'a de variante sombre à coder.
- Titre principal en serif **du système** (aucune police chargée) ; sans-serif ailleurs ;
  chiffres tabulaires (`obs-num`).
- En-tête compact collant, identique sur toutes les pages de la section : identité, Tableau de bord,
  **Explorer** (menu déroulant vers `#arrivees`, `#bilan-humain`, `#profils`, `#carte` ; bouton
  `aria-expanded`, Échap referme et rend le focus), Actualités, Les visages du drame,
  Ressources, « Mode présentation », lien Vie-Publique.sn. L'entrée allumée suit la page **et**
  la section en cours. Téléphone : **une seule barre** (rubrique en cours + « Menu ») ; le menu
  liste d'abord le sommaire de la page, puis les autres pages ; au choix d'une rubrique,
  fermeture puis focus sur le titre.
- **`NavLink.vue`** : ancre native si la cible est sur la page en cours, vrai `NuxtLink` sinon
  (`/migrations/ressources#sources`). Le défilement vers l'ancre et la **restauration de la
  position au retour arrière** sont ceux de Nuxt par défaut : ne pas ajouter de
  `scrollBehavior` propre.
- Pages secondaires : bandeau compact `PageBand.vue` (fil d'Ariane, unique `<h1>`, navigation
  d'ancres). ⚠️ `app.vue` impose `nav ul li a span { text-transform: capitalize }` à tout le
  site : le layout l'annule pour la section.
- Sommaire latéral collant **après** l'ouverture (`Sommaire.vue`, sections en `prop`).
- Section active = dernière section dont le haut a passé le repère sous l'en-tête
  (`useMigrationsSectionSpy`). C'est la position où une ancre amène le titre : fragment et
  rubrique allumée concordent. **Rien n'est écrit dans l'historique.**
- Filtres **locaux** : état lu dans `route.query` au setup, jamais poussé dans l'URL au clic.
- **Une seule carte** (`Map.vue`), deux vues pré-projetées, SVG rendu serveur : aucun moteur,
  aucune tuile. Zoom et déplacement par `d3-zoom` chargé à la demande, sans jamais retenir le
  défilement de la page (détail : « Section 04 : carte interactive »). Survol réservé à la
  souris ; toucher = sélection ; clavier = repères focalisables.
- **Pied de figure** (`Figure.vue`) : « Organisme · période | Source | Méthode | Données | CSV |
  PNG | Partager ». Détail dépliable ; document d'origine à deux actions au plus. Le panneau
  « Méthode » renvoie à la question concernée de Ressources (`method="<id>"`,
  `#methode-<id>`) et au catalogue des sources.
- **Export PNG** : `html-to-image`, chargé à la demande. Les styles SVG sont figés le temps de
  l'export (sinon les graphiques sortent noirs). Image = figure sans boutons + ligne de
  signature (unité, source, Observatoire).
- **Mode présentation** : voir « Mode présentation » ci-dessous.
- **Carte en plein écran** : classe `obs-fullscreen` sur `<html>`, sortie par Échap ; gestes
  libres sur la carte, mise en page sans défilement sur un écran 16:9.
- **Symbole** (`Logo.vue`) : dessin original (cercle, deux lignes de houle, arc qui s'élève).
- **Photos** (`Photo.vue`) : image adaptative, chargée à la demande, légende, crédit, source,
  texte alternatif. Emplacements, règles et droits : « Photos » ci-dessous.
- Les styles partagés entre pages (`obs-chip`, `obs-tag`, `obs-input`, `obs-filters`,
  `obs-cta`, `obs-empty`, `obs-touch`…) vivent dans le layout, pas dans les pages.
- **Indexation** : décidée par `migrationsRobots()` (`shared/migrations-seo.ts`), appliquée par
  `useMigrationsRobots()` dans le layout (balise et en-tête). `MIGRATIONS_INDEXABLE` vaut
  `true` depuis le 16/12/2026 ; détail dans « Référencement, données structurées et mesure
  d'audience ».
- **Tactile** : filtres, actions de figure et champs à 44 px de haut (`pointer: coarse`).

### Mode présentation

Passage de référence ; les réglages propres à une figure restent dans sa section.

- **Principe** (`Presenter.vue`) : la figure de la page est mise au premier plan par CSS (pas
  de copie) ; Précédent / Suivant, flèches, Échap. La page continue reste intacte. Ouverture
  par l'entrée de l'en-tête ou par `?presentation=1`.
- **Agrandissement** : figure agrandie ×1,2 au-delà de 1 280 px (un cran de moins pour la
  carte) ; notifications de mise à jour et outils de développement masqués (règles limitées
  à `html.theme-migrations`).
- **Tout tient sans défilement en 16:9** (1 280 × 720, 1 366 × 768, 1 920 × 1 080) : titre,
  graphique, date d'arrêt d'une donnée provisoire, source et période. Les boutons du pied,
  les invites de lecture et les précisions d'édition sont masqués (`obs-chart-hint`,
  `obs-present-hide`) : c'est voulu.
- **Bouton « Plein écran »** : API Fullscreen, absent sur iPhone — et **absent en
  production** : l'en-tête `Permissions-Policy: fullscreen=()` du site l'interdit, décision
  de sécurité globale dans `nuxt.config.ts`. Le plein écran du navigateur (F11, ⌃⌘F)
  fonctionne ; pour activer le bouton, une règle `routeRules` limitée à `/migrations/**`,
  sur le modèle de `/chat/**` (décision en attente : feuille de route).
- **Ce qui n'est pas présenté** : la ligne des chiffres clés et le bandeau des visages ne
  sont pas des figures.
- **Réglages par figure** : colonnes et courbe des séries longues (« Séries longues »),
  bloc des interceptions (« Section 03 : les interceptions au Sénégal »), carte (« Section
  04 : carte interactive »), absence de notification et de rechargement sur scène
  (« Robustesse de l'affichage »).

### Photos

Aucune image générée ; aucune photo de victime ou de famille sans validation éditoriale ;
aucune photo d'un autre fait présentée comme documentaire.

**Trois façons de montrer une photo d'ambiance** (emplacements de `photos.json`) :

- **bandeau de section** : `Section.vue` reçoit `photo` ; numéro et titre sont posés sur
  l'image (section 02 aujourd'hui) ;
- **bloc à chiffre** : le chiffre du bilan humain est posé sur la photo (section 01) ;
- **photo dans un bloc** : à côté du contenu (section 03, `profils`).

Sur une image, le texte se lit sous un **voile bleu nuit en dégradé simple** — jamais de
masque (règle de robustesse). Légende et crédit sont alors repliés derrière le bouton
« Crédit photo » (`fold` de `Photo.vue`, `<details>` natif, texte présent dans le HTML),
placé en haut à droite. **Jamais `fold` sur un portrait ni sur la photo d'un événement** :
légende, crédit et « Photo d’illustration » y restent toujours visibles.

**En place** — photographies du littoral sous licence libre (Wikimedia Commons), avec crédit,
licence et lien vers la page d'origine :

| Emplacement | Fichier (`public/migrations-media/…`) | Sujet | Auteur, licence |
| --- | --- | --- | --- |
| `photos.json` → `bilan-humain` | `photos/lompoul-pirogues-ocean.jpg` | Pirogues face à l'Atlantique, Lompoul, 2019 | Kateryna Serdiuk, CC BY-SA 4.0 |
| `photos.json` → `arrivees` (bandeau de la section 02) | `illustrations/pirogue-approche-port-canaries.jpg` | Pirogue à l'approche d'un port — image de Vie Publique, ni lieu ni date | Vie Publique, sans crédit affiché |
| `photos.json` → `profils` | `photos/kayar-pirogues-mouillage.jpg` | Pirogues au mouillage devant Kayar, 2022 | Sahm.diop, CC BY-SA 4.0 |
| `photos.json` → `visages` (repli : **non affichée** tant que des portraits sont publiés) | `photos/saint-louis-guet-ndar.jpg` | Guet Ndar, Saint-Louis, 2022 | Ibfal, CC BY-SA 4.0 |
| `photos.json` → `chronologie` (`/migrations/evenements`) | `photos/kayar-vue-aerienne.jpg` | Plage et quai de pêche de Kayar, 2024 | Ibrahima khalilpro diop, CC BY-SA 4.0 |
| Événement EVT-007 (illustration) | `evenements/saint-louis-langue-de-barbarie.jpg` | Embouchure du fleuve, Langue de Barbarie | 6artphotographie, CC BY-SA 4.0 |
| Événement EVT-004 (illustration) | `evenements/lompoul-plage.jpg` | Plage de Lompoul, 2022 | Desiper, CC BY-SA 4.0 |
| Événement EVT-002 (illustration) | `evenements/mboro-sur-mer-pirogues.jpg` | Pirogues à Mboro, 2020 | Patrice78500, CC BY-SA 4.0 |
| Événement EVT-006 (illustration) | `evenements/pirogues-plage-senegal.jpg` | Pirogues de pêche sur une plage | Image reprise d'un article de la BBC — **auteur et licence à établir** |
| Événements EVT-003 et EVT-001 (illustration) | `evenements/fass-boye-pirogues.jpg` | Pirogues de pêche à Fass Boye, 2023 | Image reprise d'un article de Ouest-France — **auteur et licence à établir** |
| Événement EVT-005 (illustration) | `evenements/toubab-dialaw-plage.jpg` | Toubab Dialaw, village **voisin** de Yenne (dit dans la légende) | Christian Pirkl, CC BY-SA 4.0 |
| `photos.json` → `logos.frontex` | `logos/frontex.png` | Logo textuel de Frontex | Domaine public, marque déposée |

Variantes servies par `srcset` (`Photo.vue`) : `-800`, `-900` et `-1600` pour `photos/`
(`-900` est historique, `npm run migrations:vignettes` produit `-480`, `-800`, `-1600`) ;
`-360` pour chaque portrait, produite hors dépôt avec le lot et contrôlée par un test. Les sept photos d'événement portent `photo_illustration = oui`.

**Images de Vie Publique (21/12/2026)** — `public/migrations-media/illustrations/`, dossier
distinct de `photos/` : images générées, fournies par Vie Publique. **Ni crédit, ni légende,
ni mention** (décision du 21/12/2026) : `credit` vide dans `photos.json`, et `Photo.vue`
n'affiche alors ni bouton « Crédit photo » ni ligne de légende. Jamais de lieu, de date ni
d'événement associés à une de ces images. 1 536 × 1 024, variantes `-800` et `-900` (pas de
`-1600` : l'original est plus petit), contrôlées par le même test que `photos/`.

| Fichier | Ce que l'image montre | Emploi |
| --- | --- | --- |
| `pirogue-approche-port-canaries.jpg` | Pirogue chargée de passagers vus de dos, à l'approche d'un port aux maisons blanches, relief volcanique | Bandeau de la section 02 |
| `pirogue-plage-crepuscule.jpg` | Proue d'une pirogue vide sur une plage, ciel couvert au crépuscule | En réserve |
| `secours-en-mer-pirogue.jpg` | Pirogue chargée de passagers face à une vedette de sauvetage orange, mer formée | En réserve |

L'écran « territoires » du support de conférence garde la plage de Kayar (emplacement
`chronologie`) : il parle des lieux de départ, pas des arrivées.

**À régulariser** : les photos de Fass Boye (EVT-001, EVT-003) et de l'événement de Bargny
(EVT-006) viennent d'articles de presse (Ouest-France, BBC) — auteur, licence et lien de
l'article à établir, ou photo à remplacer. **À fournir** : logos de l'OIM, du CILMI, du HCR, de
Caminando Fronteras et du ministère espagnol de l'Intérieur (licence à confirmer auprès de
chaque organisme : le catalogue affiche leur nom) ; couvertures des articles (Directus,
`cover_image`) ; photos de presse des événements, avec autorisation ; portraits (800 × 1 000 px,
4:5), fournis et autorisés par les familles.

**Portraits** : les photographies repérées dans les publications d'origine sont rangées dans un
dossier **privé, hors dépôt**, avec inventaire et page de relecture locale. Seules celles
des fiches publiées sont copiées dans `public/migrations-media/portraits/`, avec leur
vignette `-360`.

Image de partage : `MIGRATIONS_SHARE_IMAGE` (`public/migrations-media/partage/`), 1 200 × 630.
JPEG ou WebP, crédit et texte alternatif obligatoires.

## Robustesse de l'affichage et mode de compatibilité (16/12/2026)

**Incident.** Le 15/12/2026, en direct à la télévision, la carte de l'ouverture était presque
invisible sur l'ordinateur du plateau : seul un liseré en bas du bandeau et une lueur au bord
droit. Le reste de la page fonctionnait.

**Cause n° 1 — masque mal traduit pour les anciens navigateurs** (certitude élevée : rendu
reproduit trait pour trait, navigateur du plateau non identifié). Les fondus de la carte
utilisaient trois calques `mask-image` réunis par `mask-composite: intersect`. Le préfixage
automatique (autoprefixer) y ajoutait `-webkit-mask-composite: source-in, xor`. Les
navigateurs qui ne lisent que la forme préfixée — **Chrome et Edge avant la version 120
(décembre 2023)**, anciens Safari — appliquaient donc « ou exclusif » entre deux calques : la
carte n'apparaissait plus que là où un seul des deux était opaque (les 5 % du bas, les 16 % de
droite). Reproduit dans Chrome actuel en forçant `mask-composite: intersect, exclude`
(équivalent standard) : même image que la capture de l'émission. Non rejoué dans un vrai
Chrome < 120 (Chromium 119 ne démarre pas sur le poste de développement).

**Cause n° 2 — carte absente sur Safari ordinateur** (confirmée, WebKit, y compris sur le site
en ligne le 16/12). À partir de 1 024 px, le cadre de la carte était en `width: auto` +
`height: 100%` dans une colonne flex calée à droite : WebKit lui donnait une largeur nulle et
la carte sortait entièrement du bandeau. Sans rapport avec l'incident du plateau, découverte
en testant.

**Corrections (rendu normal inchangé : moins de 10 pixels d'écart sous Chrome).**

- Fondus : **un seul calque de masque par élément**, sans composition — le cadre
  (`.obs-hero-mapcrop`) porte les fondus gauche et droit en un dégradé, le SVG porte le bas.
  ⚠️ **Ne jamais réintroduire `mask-composite`** ni plusieurs calques de masque dans la
  section : un test unitaire l'interdit.
- Cadre de la carte en longueurs explicites (`width` et `height` = `--obs-hero-h`).
- `svh` : valeur de repli en `vh`, la valeur en `svh` sous `@supports (height: 100svh)`. Dans
  une variable CSS, une unité inconnue n'est pas écartée à la lecture : elle rend invalide la
  hauteur qui l'utilise. Les six `max-height` en `dvh` (menus, sommaire, fiche de la carte)
  sont doublées d'une ligne en `vh`.

**Trois niveaux de rendu.**

| Niveau | Déclenchement | Ce qui change |
| --- | --- | --- |
| A — complet | par défaut | rien : masques simples, relief, halos, animation du tracé |
| B — simplifié | `?compat=1` | classe `obs-compat` sur `<html>` : aucun filtre (SVG compris), aucune animation ni transition, aucun masque ni palier côtier sur la carte de l'ouverture, hauteur du bandeau fixe (34 rem). Pays, tracés, couleurs, libellés et interactions conservés ; carte de la section 04 et graphiques inchangés hors animations |
| C — image | `?compat=2`, ou automatiquement si la carte est mal placée | niveau B + la carte de l'ouverture est une image WebP fixe (capture de la carte d'origine, fondus inclus). La carte interactive reste en section 04 |

- **Activation sans compilation** : le paramètre est lu par le layout **au rendu serveur**
  (`parseMigrationsCompat`, `useMigrationsCompat` dans `app/config/migrations.ts`) — la classe
  est dans le HTML reçu, JavaScript n'est pas nécessaire. Il se combine aux autres
  (`?presentation=1&compat=1`) et vaut sur toutes les pages de la section. L'état suit la
  navigation interne ; un rechargement sur une adresse sans le paramètre revient au rendu
  normal ; `?compat=0` le quitte.
- **Garde-fou automatique** (`checkHeroMap`, `index.vue`) : une fois la page montée, si la
  carte de l'ouverture fait moins de 160 px ou sort du bandeau, le niveau C la remplace. Il ne
  voit qu'une mise en page fausse : une carte bien placée mais mal peinte (masque, filtre)
  n'est pas détectable depuis la page — c'est le rôle de `?compat=1`.
- **Sans JavaScript** : la carte SVG est dans le HTML du serveur et s'affiche (vérifié).
- **Accessibilité des rendus de secours** : au niveau B la carte garde son nom, sa
  description (`<desc>`), ses repères au clavier et l'ouverture de la carte détaillée ; au
  niveau C l'image porte la même description en texte alternatif (`heroMapSummary`) et un lien
  visible « Ouvrir la carte interactive » mène à la section 04.
- **Sur scène, ni notification ni rechargement** : en mode présentation, en carte plein écran
  et dans les deux modes de compatibilité, la notification « Mise à jour disponible » n'est
  ni créée ni affichée, et le rechargement automatique après une erreur de chargement de
  module est suspendu (`onStage` dans `app/app.vue`, règle `[data-sonner-toaster]` du
  layout). Ailleurs sur le site, rien ne change.
- **Caches** : le rendu serveur de `/migrations` n'est pas mis en cache (aucune règle `swr`)
  et l'état du mode est propre à chaque requête ; le CDN ne met pas ce HTML en cache
  (`cf-cache-status: DYNAMIC`, vérifié le 16/12/2026) ; le service worker range chaque
  adresse, paramètres compris, sous sa propre clé (réseau d'abord). Seul son secours en cas
  d'erreur du serveur ignorait les paramètres : il cherche désormais d'abord l'adresse exacte.
  Si une autre variante est tout de même resservie, Nuxt réaligne l'adresse affichée sur la
  page reçue : mode et adresse restent cohérents.
- **Image de secours** : `public/migrations-media/carte/ouverture-secours-1400.webp` (324 ko)
  et `-700.webp` (106 ko), produites par `npm run migrations:carte-secours` (serveur local
  démarré ; capture de la vraie carte sur fond transparent). **À régénérer après toute
  modification de la carte de l'ouverture.** Chargées seulement au niveau C.

**Contrôle du rendu réellement visible.** `npm run migrations:carte-verifier`
(`scripts/migrations/check-hero-map.mjs`) photographie la page et compte les pixels de terres
et de sable dans le cadre de la carte, puis vérifie que le repère « Sénégal » est dans le
bandeau, sur du sable. Rendu normal : ≈ 57 % de terres, 2,5 % de sable ; rendu de l'incident :
11 % et 0 % ; seuils : 15 % et 0,8 %. Variables : `ENGINES`, `SIZES`, `QUERY`, `DSF` (zoom),
`JS=0`, `GPU=0`, `SHOTS`. Firefox et WebKit demandent les navigateurs de test de Playwright.
À lancer avant toute présentation publique et après toute retouche de l'ouverture.
`test/unit/migrations/robustesse-affichage.test.ts` garde les règles de style ci-dessus.

**Audit du reste du tableau de bord (16/12/2026).** Les 12 figures (carte de la section 04,
graphiques, anneaux, matrice) sont visibles sous Chrome, Firefox et WebKit, à 1 366 et 390 px ;
mode présentation correct dans les trois moteurs, avec ou sans `compat`. Aucun autre masque
ni filtre SVG dans la section (les icônes de l'interface sont dessinées par un masque simple,
compris partout). Risques restants, sans effet sur la visibilité : `subgrid` (bandeau des
visages, grille des portraits : sans lui, les légendes ne sont plus alignées entre cartes),
`:has()` (chronologie : mise en page des vignettes), `aspect-ratio` (Safari < 15 : cadres
d'image de hauteur libre), `text-wrap: balance`.

Mesures de chargement et pistes examinées : « Performance (mesures de laboratoire du
16/12/2026) ».

**Limites.** Pas de Chrome < 120 ni d'ancien Safari réels testés ; WebKit non testé sur le
build de production local (ce serveur impose HTTPS, que WebKit applique à `localhost`) ;
aucun essai sur Windows ni sur écran externe physique. Le script du site vise des navigateurs
récents : sur un navigateur très ancien, la page s'affiche (HTML du serveur) mais peut rester
sans interactions.

## Référencement, données structurées et mesure d'audience (16/12/2026)

Le référencement de la section est **ouvert** depuis le 16/12/2026 (conférence de Dakar le
21/12/2026, adresse déjà communiquée). Une seule règle décide de tout :
`migrationsRobots()` dans `shared/migrations-seo.ts`. Elle alimente la balise
`<meta name="robots">` **et** l'en-tête `X-Robots-Tag` (toujours identiques), par
`useMigrationsRobots()` appelé dans le layout.

### Ce qui est indexable

| Adresse | Robots | Sitemap | Raison |
| --- | --- | --- | --- |
| `/migrations` | indexable | oui | Tableau de bord |
| `/migrations/ressources` | indexable | oui | Sources, méthodologie, glossaire |
| `/migrations/evenements` | indexable | oui | Chronologie |
| `/migrations/evenements/<slug>` | indexable si documentée | oui si indexable | `isEventIndexable` : validée, datée, au moins une source publique, 200 caractères de texte. Sinon `noindex, follow`, hors sitemap |
| `/migrations/visages` | indexable | oui | Entrée de la base documentaire (doctrine du 16/12/2026) |
| `/migrations/visages/<slug>` | indexable si publiée | oui si indexable | Fiche publiée = indexable, avec sa photographie dans le sitemap. Exception consignée par la rédaction : `indexable: false` → `noindex, follow`, hors sitemap. Fiche non publiée ou retirée : **404** |
| Toute adresse, hors hôte public de production | `noindex, nofollow` | — | Préproduction, démonstration, développement |

- **Production publique seulement.** La page n'est indexable que si le site se déclare en
  production (`site.env`, donc `NUXT_SITE_ENV` absent ou `production`) **et** si l'hôte de la
  requête est l'hôte canonique (`www.vie-publique.sn`). Un autre domaine pointé sur le même
  build reste en `noindex`, quelle que soit sa configuration.
- **Pas de `Disallow`** dans `robots.txt` sur la section : un robot bloqué ne lit plus le
  `noindex` (ni l'en-tête des images).
- **Avant le 16/12/2026**, le site envoyait deux signaux contraires : en-tête
  `X-Robots-Tag: index, follow` (module robots) et balise `noindex, nofollow` (layout). La plus
  restrictive l'emportait ; les deux s'accordent désormais.

### Portraits : ce que les moteurs voient

La doctrine et ses deux exceptions (`indexation = non`, `photo_indexation = non`, fiche par
fiche, décidées par la rédaction seule) sont décrites dans « Les visages du drame » (« Vocation et doctrine », « Précautions
éditoriales »). Ici, leurs conséquences techniques :

- noms complets, photographies, textes alternatifs (« Portrait de <nom> ») et adresses
  nominatives sont **proposés aux moteurs** : annuaire, fiches, section 06 et bandeau du
  tableau de bord ;
- ont été retirés le 16/12/2026 : le `noindex` de l'annuaire et des fiches, leurs règles de
  route, l'exclusion du sitemap, l'en-tête `X-Robots-Tag: noindex` posé sur toutes les
  photographies de portrait, et `data-nosnippet` sur le bandeau et la section 06 ;
- le bandeau garde ses prénoms courts (composition graphique) ; le nom complet reste dans le
  nom accessible du lien et le texte alternatif ;
- `photo_indexation = non` : les règles de route de la photographie sont calculées au build
  par `portraitPhotoRobotsRules()` depuis `portraits-index.json`.

**Fiche individuelle** : titre « <nom public> – <situation datée> | Vie Publique Sénégal »
(`portraitSituation`) ; description composée des seuls champs validés (`portraitSeo`) ; adresse
canonique sans paramètre ; `og:title`, `og:description`, `og:image` = photographie de la fiche
(aperçu WhatsApp), `article:modified_time` ; date « Fiche mise à jour le … » visible ; fil
d'Ariane ; lien de correction ou de retrait en tête de fiche. La formule suit le statut
(« Sans nouvelles depuis… » pour `disparu` seulement, « Signalé sans nouvelles en… » pour
`signale`) : voir « Précautions éditoriales ».

### Paramètres d'adresse

Chaque page déclare une adresse canonique **sans paramètre**. Période (`periode`, `cumul`,
`indicateur`), lecture d'une figure (`nationalites=`, `zones=janvier-mai`,
`departs=historique`), vue de carte (`vue`), lien de partage d'une figure (fragment), filtres de la
chronologie (`annee`, `localite`), `?compat=1` / `?compat=2`, `?presentation=1`, balises `utm_*`
désignent donc tous la même page : pas de variante concurrente, et les liens de partage
gardent leur fonctionnement. Pas de `noindex` sur ces variantes : associé à une adresse
canonique qui pointe ailleurs, il brouille le signal. `?demo=1` n'a d'effet que sur le serveur
de développement (`import.meta.dev`) : en production il rend la page réelle.

### Sitemap

`server/api/__sitemap__/urls.ts` pousse les entrées de `migrationsSitemapEntries()` avec leur
**vraie date** : tableau de bord = date de consolidation des données ou dernier bilan d'un
événement ; Ressources = consolidation de la bibliothèque ; chronologie et fiches = dernier
bilan vérifié, publication ou révision ; annuaire = date d'actualisation du lot ; fiche de
portrait = `miseAJour`, avec sa photographie (`image:image`) quand elle est indexable.
`sitemap.exclude` ne contient plus rien de la section : une fiche retirée du lot sort du
fichier de données, donc du sitemap, au même build.

### Données structurées

JSON-LD brut, `innerHTML`, une `key` par bloc (règles du site). La section n'utilise pas
`<AppBreadcrumb>` : elle émet son propre `BreadcrumbList`, sans doublon avec le `@graph` global
(`WebSite`, `WebPage`, `Organization`).

| Page | Blocs | Points d'attention |
| --- | --- | --- |
| `/migrations` | `Dataset` (la compilation), `BreadcrumbList` | Vie Publique est `publisher`, **jamais `creator`** ; chaque publication d'origine est dans `isBasedOn` avec son organisme |
| `/migrations/ressources` | `CollectionPage` (documents), `DataCatalog`, un `Dataset` par organisme producteur, `DefinedTermSet` (glossaire), `BreadcrumbList` | `creator` = l'organisme d'origine |
| `/migrations/evenements` | `CollectionPage` + `ItemList` des fiches référencées, `BreadcrumbList` | Jamais un brouillon |
| `/migrations/evenements/<slug>` | `Article` (jamais `Event`), `BreadcrumbList` | `dateModified` = dernier bilan ou révision |
| `/migrations/visages` | `CollectionPage` + `ItemList` des fiches indexables, `BreadcrumbList` | Jamais une fiche non publiée |
| `/migrations/visages/<slug>` | `Person`, `BreadcrumbList` | Nom, formule de situation datée, photographie si indexable, localité d'origine si validée, publications liées (`subjectOf`). **Ni date de naissance, ni date de décès, ni adresse.** |

**`ProfilePage` n'est pas employé**, après lecture de la documentation de Google
(16/12/2026) : ce balisage est « designed for any site where creators (either people or
organizations) share first-hand perspectives » et exige que la personne soit « affiliated with
the overall website ». Une fiche documentaire rédigée par un tiers sur une personne disparue
n'entre pas dans ce cadre. `Person` seul ne donne aucun affichage enrichi : il aide seulement
le moteur à rattacher le nom à la page. Il n'existe pas de résultat enrichi pour les
personnes disparues.

Tout vient des données : dates (`dateConsolidation`), couverture temporelle (années des
observations et des documents), couverture géographique (`perimetre` de l'organisme),
indicateurs. **Absents faute de donnée, à ne pas inventer** : `license` (aucune licence de
réutilisation n'est consignée pour les sources), `distribution` (les CSV sont produits dans le
navigateur, sans adresse stable), date de publication des documents quand elle n'est pas
attestée.

### Moteurs de recherche assistés par IA

- **Politique inchangée** (`robots.txt`) : tout robot est autorisé, sauf `Bytespider` et
  `CCBot` ; `Content-Signal: search=yes, ai-input=yes, ai-train=no`. Recherche et consultation
  à la demande sont ouvertes, l'entraînement est refusé par signal déclaratif. `GPTBot` et
  `ClaudeBot` (entraînement) ne sont pas bloqués nommément : aucun robot ne s'engage à suivre
  `Content-Signal`, c'est une préférence. Les bloquer serait une **décision de politique
  éditoriale**, à prendre pour tout le site.
- **Robots vérifiés dans la documentation officielle le 16/12/2026** : recherche =
  `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot` (dont AI Overviews et AI
  Mode, sans robot distinct), `bingbot` (dont Copilot) ; consultation à la demande =
  `ChatGPT-User`, `Claude-User`, `Perplexity-User` ; entraînement = `GPTBot`, `ClaudeBot`,
  `Google-Extended` (jeton de contrôle). La documentation de Bing n'a pas pu être lue.
- **Contenu lisible sans JavaScript** : chiffres clés avec période et source, titres, textes
  d'introduction, méthodologie, glossaire, catalogue des sources et chronologie sont dans le
  HTML du serveur. Les graphiques portent un nom accessible et une description. **Limite** :
  le tableau de données d'une figure n'est rendu qu'à l'ouverture du bouton « Données » (deux
  tableaux seulement sont dans le HTML initial).
- **`llms.txt`** : l'Observatoire y figure (`buildLlmsSections`). C'est un index proposé aux
  assistants, que Google déclare ignorer ; ce n'est pas une garantie de référencement. Une
  version Markdown des pages n'est pas développée : le HTML du serveur contient déjà le texte,
  et une seconde représentation des chiffres serait une seconde source à tenir à jour.

### Mesure d'audience (GA4)

Intégration du site réutilisée (`nuxt-gtag`, initialisation différée à la première
interaction ou au repos du navigateur, `app/plugins/analytics-idle.client.ts`). Les événements
de la section passent par `useMigrationsAnalytics()` : liste **fermée**, file d'attente
jusqu'à l'initialisation de gtag (sinon un événement émis à l'ouverture serait perdu).

| Événement | Déclencheur | Paramètres |
| --- | --- | --- |
| `migrations_explore_data` | Bouton « Explorer les données », menu « Explorer » | `source` (`ouverture`, `menu`), `target` (section) |
| `migrations_select_year` | Période des chiffres clés ; période des départs | `scope` (`chiffres-cles`, `departs`), `period` |
| `migrations_map_view` | Changement de vue de la carte | `view` (`departs`, `evenements`, `route`) |
| `migrations_map_interaction` | Premier zoom ou déplacement, **une fois par vue** | `view` |
| `migrations_download_csv` / `migrations_download_png` | Export d'une figure | `figure` (identifiant) |
| `migrations_share` | Lien de partage copié | `target` (figure), `method` |
| `migrations_view_sources` | Sections « Documents » et « Sources » de Ressources | `surface`, `section` |
| `migrations_view_methodology` | Section « Méthodologie » de Ressources | `surface`, `section` |
| `migrations_view_timeline` | Section 05 du tableau de bord ; ouverture de la chronologie | `surface`, `section` |
| `migrations_view_portraits` | Section 06 ; ouverture de l'annuaire ou d'une fiche | `surface` (`tableau-de-bord`, `annuaire`, `fiche`) |
| `migrations_presentation_start` | Entrée en mode présentation | — |
| `migrations_section_view` | Section restée à l'écran 1,5 s, **une fois par visite** | `page`, `section` |

- **Aucune donnée personnelle dans les paramètres** : ni nom, ni identifiant de portrait, ni
  texte saisi dans la recherche de l'annuaire (un test le vérifie).
- **Identités** : voir « Identités et outils tiers » ci-dessous — l'adresse et le titre d'une
  fiche ne sont plus transmis.
- **Vérifié le 16/12/2026 sur le build** (envois vers Google interceptés, rien de transmis) :
  `gtag.js` absent au chargement puis chargé au repos, une page vue initiale, une page vue
  par navigation interne sans doublon, chaque événement ci-dessus émis, deux zooms = un seul
  `migrations_map_interaction`, aucune erreur CSP. La réception dans GA4 reste à constater
  après déploiement.
- **Consentement** : le site n'a pas de bandeau de consentement ; GA4, Clarity et le pixel
  Facebook se chargent sans choix du visiteur. Rien n'est changé ici : c'est une décision
  pour tout le site.
- Pour exploiter les paramètres dans GA4, les déclarer en **dimensions personnalisées**
  (`section`, `view`, `figure`, `surface`, `scope`, `period`, `source`, `target`).

### Identités et outils tiers (GA4, Clarity, pixel Meta)

L'adresse et le titre d'une fiche portent le nom de la personne : c'est voulu pour le
navigateur, les liens publics et les moteurs. Ces identités ne doivent en revanche pas partir
vers un outil de mesure ou de publicité. Règles dans `shared/migrations-privacy.ts`.

**Constats (requêtes réellement émises, 16/12/2026)** :

- GA4 joint `page_location`, `page_title` et `page_referrer` à **chaque** événement, y compris
  les événements automatiques (défilement, clic sortant, engagement). `gtag('set', …)` les
  remplace pour la page vue initiale et les événements suivants — **mais pas pour la page vue
  automatique émise lors d'une navigation interne** : celle-ci relit l'adresse réelle du
  navigateur et prend la page précédente comme provenance (seul le titre suit la surcharge).
  La « rédaction des données » de l'administration GA4 ne couvre que les paramètres de
  requête et les adresses électroniques, pas le chemin.
- Clarity enregistre l'adresse, le `<title>`, `og:title` et le contenu de la page, redémarre à
  chaque changement d'historique, et n'a aucun réglage par page. Son masquage
  (`data-clarity-mask`) vide le texte, `src` et `href` des éléments masqués, mais l'adresse
  d'un lien **cliqué** part quand même (lecture du code de `clarity-js`).
- Le pixel Meta transmet l'adresse du document (`dl`) et la provenance (`rl`) ; un
  `consent revoke` met les événements en file et les rejoue. **Il n'est pas actif en
  production** (`FACEBOOK_PIXEL_ID` vide au 16/12/2026).

**Ce qui est en place** :

1. **Une fiche est toujours un document à part entière**
   (`app/plugins/migrations-portrait-boundary.client.ts`) : toute navigation dont le départ
   ou l'arrivée est une fiche se fait par chargement complet, jamais par navigation interne.
   C'est ce qui rend le reste déterministe ; le coût est un rechargement à l'entrée et à la
   sortie d'une fiche.
2. **GA4** (`app/plugins/migrations-analytics-identity.client.ts`, `enforce: 'pre'` : le
   greffon de `nuxt-gtag` met sa commande `config` en file dès le démarrage, il faut passer
   avant lui) : sur une fiche,
   `page_location` = `/migrations/visages/portrait` (seuls les paramètres `utm_*` sont
   gardés), `page_title` = « Fiche de portrait | Les visages du drame », `page_referrer`
   neutralisé de la même façon. La mesure reste **agrégée** : pages vues et événements de
   toutes les fiches sous un seul chemin. Sur l'annuaire, la recherche par nom d'un lien
   partagé se lit dans `?nom=` (et non `?q=` : GA4 émet de lui-même un événement de recherche,
   texte compris, pour `q`, `s`, `search`, `query`, `keyword`) ; ce paramètre est retiré de
   l'adresse transmise.
3. **Provenance** : `Referrer-Policy: strict-origin` sur `/migrations/visages/**` — la page
   suivante, et tout site lié depuis la fiche, ne reçoivent que l'origine.
4. **Clarity** : son chargeur (`nuxt.config.ts`) ne s'exécute pas sur une fiche ni sur
   l'annuaire ouvert avec `?nom=`. Sur les pages collectives, les blocs nominatifs (bandeau,
   grilles de portraits, portraits liés d'un lieu ou d'un événement) portent
   `data-clarity-mask="true"` ; l'enregistrement est arrêté dès l'appui sur un lien de fiche,
   avant que le clic soit noté (`app/layouts/migrations.vue`).
5. **Pixel Meta** : jamais initialisé sur une fiche ni sur l'annuaire ouvert avec `?nom=`
   (`app/plugins/analytics-idle.client.ts`).

**Limites connues** : `clarity('stop')` / `clarity('start')` existent dans le code de Clarity
mais ne sont pas documentés ; dans un enregistrement Clarity, les blocs masqués apparaissent
vides (cartes de portraits illisibles en relecture de session, cartes de chaleur conservées).
Dans GA4, on ne sait plus quelle fiche est consultée : c'est le but.

**Contrôle mené le 16/12/2026** sur un build de production local, dans Chrome, tous les envois
vers Google, Clarity et Meta étant interceptés (rien n'a quitté le poste). Scénario à rejouer
après toute retouche de ces greffons : arrivée directe sur une fiche, fiche → annuaire,
annuaire → fiche, fiche → fiche puis retour arrière, tableau de bord → fiche par le bandeau,
annuaire ouvert avec `?nom=`. Pour chaque requête (corps décompressé, en-tête `Referer`
compris), aucun slug ni nom des 24 fiches ne doit apparaître. Résultats : GA4 émet bien une
page vue par fiche, sous le chemin et le titre génériques ; aucune requête Clarity ni Meta
depuis une fiche ; provenance réduite à l'origine sur la page suivante. Le masquage a été
vérifié avec le moteur réel de Clarity (`clarity.js` 0.8.78, démarré sous un identifiant de
test) : sans les attributs de masquage, les identités partent (témoin) ; avec, aucune, clic
sur une carte compris. **Non vérifié** : le comportement du projet Clarity du site lui-même
(son script ne renvoie rien depuis ce poste — à contrôler dans le tableau de bord Clarity),
la réception réelle dans GA4, et le pixel Meta en conditions réelles (inactif en production ;
essayé avec un identifiant de test).

**Consentement — recommandation séparée, non mise en œuvre.** Le site charge GA4 et Clarity
sans recueillir de choix. Proposition, à décider pour tout le site : (1) un bandeau de
consentement à deux catégories (mesure d'audience, enregistrement de session / publicité) ;
(2) Google Consent Mode v2 en mode « basique » — `gtag('consent','default',{…'denied'})`
avant tout chargement, `update` après le choix, aucun script chargé avant consentement ;
(3) Clarity chargé seulement après accord (`clarity('consentv2', …)` ou chargement
conditionnel) ; (4) le pixel Meta, s'il est activé un jour, derrière la même catégorie
publicité ; (5) le choix conservé dans un stockage propre au site, révocable depuis le pied
de page ; (6) la page « Règles de confidentialité » mise à jour avec la liste des outils. Le
chargement différé déjà en place (`analytics-idle.client.ts`) est le bon point d'insertion.

### Performance (mesures de laboratoire du 16/12/2026)

Chrome, sans cache. « Mobile lent » = 390 px, 1,6 Mbit/s, 150 ms de latence, processeur ÷4.
Ce sont des mesures de laboratoire ; aucune donnée de terrain (CrUX, INP) n'existe encore pour
ces adresses.

| Page (site en ligne, avant) | Profil | LCP | CLS | Blocage | Poids |
| --- | --- | --- | --- | --- | --- |
| `/migrations` | mobile lent | 1,9 s | 0 | 515 ms | 678 ko |
| `/migrations` | ordinateur | 2,1 s | 0 | 29 ms | 717 ko |
| `/migrations/ressources` | mobile lent | 1,3 s | 0 | 311 ms | 542 ko |
| `/migrations/evenements` | mobile lent | **4,0 s** | 0 | 241 ms | **2 180 ko** |
| `/migrations/evenements` | ordinateur | 2,7 s | 0 | 0 ms | 2 702 ko |

Correction retenue : la chronologie servait le fichier d'origine de chaque photo pour une
vignette de 100 à 220 px. Variantes produites par `npm run migrations:vignettes`
(`<nom>-480.jpg` pour les vignettes, `-800` et `-1600` pour les photos d'en-tête), photo
visible à l'ouverture chargée en priorité. Sur le build local (même profil, HTML non
compressé) : 

| `/migrations/evenements` (build local) | Avant | Après |
| --- | --- | --- |
| Mobile lent : LCP | 3,1 s | 2,5 s |
| Mobile lent : chargement complet | 10,8 s | 2,9 s |
| Mobile lent : images | 1 685 ko | 153 ko |
| Ordinateur : LCP | 2,2 s | 0,6 s |
| Ordinateur : images | 2 181 ko | 295 ko |

Le tableau de bord ne change pas (LCP 1,4 s sur mobile lent, CLS 0 partout). Sur la
chronologie, le LCP mobile reste à la limite de l'objectif de 2,5 s en laboratoire : à
remesurer en production, où le HTML est compressé.

**Détail du chargement de `/migrations` (site en ligne, 16/12/2026, téléphone simulé,
processeur ralenti ×4).** « 4G lente » (1,6 Mbit/s, 150 ms) : premier affichage 1,9 s, chargement 2,9 s,
679 ko en 69 requêtes. « 3G » (400 kbit/s, 400 ms) : premier affichage 5,8 s, chargement
10,3 s. L'élément le plus grand est du texte (pas d'image à attendre). Postes : scripts
479 ko dont 199 ko de tiers (mesure d'audience), HTML 69 ko compressé (369 ko brut : 132 ko de
SVG en ligne dont les deux cartes, 69 ko de styles en ligne), styles 48 ko, images 75 ko.

Pistes étudiées et **non retenues**, avec leur mesure :

- **Scripts tiers** : 199 ko, dont 196 ko pour `gtag.js` ; Clarity et instant.page pèsent
  moins de 2 ko. `gtag.js` est déjà chargé après le premier affichage (repos du navigateur ou
  première interaction). Le retarder davantage ferait perdre les pages vues des visites
  courtes. Son coût est de l'ordre de 200 ms de blocage sur mobile, après le LCP (écart entre la
  mesure en ligne et le build local sans `gtag.js`).
- **Tracés SVG partagés** : les deux cartes n'ont aucun tracé en commun (côte ouest-africaine,
  Sénégal). La répétition est interne à la carte de l'ouverture (28 ko bruts) et ne pèse que
  0,6 ko une fois compressée : gain nul pour un risque réel sur une carte tout juste corrigée.
- **Hydratation différée** (carte, chronologie et portraits du tableau de bord en
  `hydrate-on-visible`) : essayée sur un build. Blocage 288 → 239 ms, JavaScript −10 ko, délai
  avant interaction inchangé (5,3 → 5,1 s, limité par le réseau). Non retenue : gain marginal,
  et la carte reçoit des changements d'état avant d'être visible (liens de la section 03,
  mode présentation).
- **Styles en ligne** (69 ko bruts) : ce sont les styles de la section et 15 icônes, tous
  utilisés. Le CSS réellement superflu est dans la feuille commune du site (`entry.css`,
  48 ko) : chantier global, hors de cette passe.

**Portraits (même protocole, build local, après la nouvelle doctrine)** — l'annuaire devient
une page d'entrée depuis les moteurs : ses cartes recevaient l'original de chaque photographie.
`Photo.vue` propose désormais la vignette `<slug>-360.jpg` aux grilles (annuaire, section 06).

| Page, mobile lent | LCP | Images | Remarque |
| --- | --- | --- | --- |
| `/migrations/visages` | 4,55 s → **2,05 s** | 1 297 → 248 ko | ordinateur : 0,76 → 0,35 s |
| `/migrations/visages/<fiche>` | 2,40 s | 143 ko | photographie chargée en priorité ; ordinateur 0,41 s |

Une fiche se charge toujours comme un document entier (voir « Identités et outils tiers ») :
compter un rechargement à l'entrée et à la sortie, là où une navigation interne était
instantanée. CLS 0 sur les deux pages. Aucune donnée terrain.

### Cache

- HTML de la section : jamais mis en cache (pas de `swr`, `cf-cache-status: DYNAMIC`). Les
  données sont compilées dans le build : une mise à jour arrive avec le déploiement.
- Fichiers `/_nuxt/*` : un an, `immutable`, nom lié au contenu.
- `/migrations-media/**` : `cache-control: public, max-age=3600` depuis le 16/12/2026 (aucun
  en-tête auparavant : la durée dépendait des réglages par défaut de Cloudflare). Une image
  remplacée sous le même nom met donc une heure au plus à changer ; sinon purger l'adresse
  dans Cloudflare.
- Service worker : « réseau d'abord » pour les pages, une entrée par adresse complète.

### Contrôles

- `npm run test -- test/unit/migrations/seo.test.ts` : la règle, la configuration, le sitemap,
  les données structurées, les titres des fiches, les mineurs et autorisations, la
  neutralisation des identités (51 tests). Échoue si le `noindex` systématique revient, si une
  fiche retirée ou fermée aux moteurs reste dans le sitemap, si un titre parle de décès sans
  statut `decede`, ou si l'adresse d'une fiche peut atteindre un outil de mesure.
- `npm run migrations:seo-verifier` : le **HTML réellement servi**. Par défaut, la production.
  Build local servi comme la production :
  `BASE_URL=http://localhost:3111 HOST=www.vie-publique.sn npm run migrations:seo-verifier` ;
  environnement qui doit rester fermé : `EXPECT=ferme`.

- **Types** : `npx nuxi typecheck` passe sans erreur sur tout le site (20/12/2026) ; aucune
  erreur ne doit apparaître dans `app/components/Migrations/`, `app/pages/migrations/` ni
  `shared/migrations-*`.
- **Poids** : sur un build de production servi en local, relever les `/_nuxt/*.js` cités dans
  le HTML de `/migrations` (JavaScript initial). **Seuils d'alerte** : plus de 300 ko
  compressés, ou `d3-zoom` (ou toute bibliothèque de carte) dans un fichier cité par le HTML.
- **Limites connues, hors périmètre de la section** : le service worker du site peut servir
  une ancienne version des pages après un déploiement (les fichiers remplacés répondent 404
  jusqu'au rechargement) et affiche « Connexion indisponible » à la place de toute page 404 ;
  les contrôles automatisés tournent service worker bloqué. Les gestes tactiles sont émulés :
  les essais sur de vrais appareils sont dans la feuille de route.
- **Sources que nous n'avons pas pu lire** (leurs chiffres ne sont pas repris) : jappandal.org
  (page vide sans JavaScript), iiag.online (403), articles d'APA, du Monde, d'AP et du Figaro
  (accès refusé). Les PDF de l'OIM et du ministère espagnol de l'Intérieur répondent 403 aux
  clients automatisés : ils se lisent à la main.

### Après un déploiement

1. `npm run migrations:seo-verifier` : tout doit passer (robots, canoniques, sitemap, JSON-LD,
   les fiches de portrait publiées et leurs photographies, accès des robots).
2. Purger dans Cloudflare `/migrations-media/portraits/*` et `/migrations/visages*` si une
   version antérieure a été mise en cache avec `X-Robots-Tag: noindex`, puis relancer.
3. `npm run migrations:carte-verifier` sur la production, en rendu normal, `QUERY='?compat=1'`
   et `QUERY='?compat=2'` : les trois modes derrière Cloudflare.
4. Service worker en conditions réelles (il est désactivé dans les builds de test) : ouvrir
   `/migrations`, puis `/migrations?compat=1` et `?compat=2` dans un navigateur où le site est
   installé ; vérifier que chaque adresse rend son mode, qu'aucune notification de mise à jour
   n'apparaît en présentation, et qu'après un nouveau déploiement la page affiche les
   nouvelles données au rechargement.
5. Search Console : inspecter `/migrations`, `/migrations/ressources`,
   `/migrations/evenements` (« Tester l'URL en direct » : indexable, canonique déclarée =
   canonique choisie), vérifier que le sitemap est relu, demander l'indexation. Test des
   résultats enrichis sur une fiche d'événement (un seul `Article`).
6. Bing Webmaster Tools : mêmes adresses, envoi du sitemap. IndexNow est pertinent pour Bing
   (pas pour Google, qui n'y participe pas) mais n'est pas en place sur le site.
7. Aperçus de partage : WhatsApp, Facebook (Sharing Debugger), LinkedIn (Post Inspector), X.
8. GA4, vue « Temps réel » : les événements `migrations_*` arrivent. L'émission par le
   navigateur est vérifiée en local ; la **réception** ne se constate que là. Ouvrir une
   fiche de portrait : la page vue doit apparaître sous `/migrations/visages/portrait`, jamais
   sous un nom ; dans Clarity, aucune session ne doit porter l'adresse d'une fiche.
9. Portraits : Search Console → inspecter l'annuaire et deux fiches (« indexable », canonique
   choisie = déclarée), demander l'indexation ; vérifier l'aperçu WhatsApp d'une fiche
   (photographie, titre avec la situation datée).

**Cloudflare, à vérifier à la main** (pas d'accès au tableau de bord depuis le dépôt) : Bot
Fight Mode / Super Bot Fight Mode n'interceptent pas les robots vérifiés ; « Block AI bots »
et le `robots.txt` géré par Cloudflare sont **désactivés** (ils bloqueraient
`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot` ou réécriraient notre fichier) ; aucune
règle de cache sur `/migrations*` ; aucune règle WAF ou de limitation qui renvoie un défi sur
`/migrations*`, `/sitemap.xml`, `/robots.txt` ; « Browser Cache TTL » sur « Respect Existing
Headers » ; Brotli actif ; pas de minification ou de Rocket Loader qui réécrive le HTML.

Une page techniquement indexable n'est pas une page indexée : seul l'outil du moteur le dit.

## Journal des décisions

> À compléter à chaque décision prise en cours de route (date, décision, raison). C'est ce qui
> permet à une nouvelle session de reprendre sans rouvrir les débats tranchés. **Ordre
> chronologique** : quand deux lignes se contredisent, la plus récente prévaut. Une règle
> encore en vigueur est aussi écrite dans sa section : le journal dit seulement pourquoi.

| Date | Décision | Raison |
| --- | --- | --- |
| 12/12/2026 | Section sur le site existant, avec son propre layout (ni menu ni pied de page du site) | Pas de nouveau domaine ni d'iframe ; l'habillage du site a été déplacé dans les layouts pour le permettre |
| 12/12/2026 | Une seule page longue, sans sous-pages (la page « méthodologie » de la maquette a été supprimée) | Brief V1 : tout se lit au défilement, méthode et sources en section `#sources` |
| 12/12/2026 | Blanc intégral, forcé en clair, vert `#174C3B` seule couleur d'interface ; polices système | Brief V1 ; remplace le premier thème bleu encre / titres serif de la maquette |
| 12/12/2026 | Chiffres lus dans l'annexe du brief, pas dans le classeur en direct | Le classeur n'est lisible que par extraits via Drive et contient des liens et contacts internes |
| 12/12/2026 | Graphiques en HTML/CSS et carte en SVG pré-projeté, sans bibliothèque | Rendu serveur complet, page légère, aucune capture du défilement |
| 12/12/2026 | Contenus Directus « liés » = sujet dans le **titre** (pas de recherche plein texte) | Éviter les communiqués qui citent le mot en passant |
| 12/12/2026 | HCR cité dans l'encadré mais absent du répertoire des sources | Aucun de ses chiffres n'est repris (il reprend Frontex) |
| 12/12/2026 | Fenêtre de consentement aux notifications masquée sur `/migrations` | La page se lit en présentation ; décision prise par défaut, à confirmer |
| 12/12/2026 | Pas de logo, de photo ni de partenaire affichés | Aucun élément validé dans le dépôt ; signature typographique en attendant |
| 12/12/2026 | Lien de test depuis `/dashboard` (page interne en noindex), aucune entrée sur l'accueil | Phase de test |
| 12/12/2026 | **V2** : identité bleu océan + blanc, variables `--obs-*` et classe `obs-dark` | Brief V2 ; remplace le « blanc intégral, vert `#174C3B` » de la V1 |
| 12/12/2026 | Sommaire latéral déplacé du layout vers la page ; en-tête collant | L'ouverture doit être pleine largeur, sans menu latéral |
| 12/12/2026 | Section active par écoute du défilement (plus d'`IntersectionObserver`) | La V1 allumait « Profils » sur un lien `#arrivees` |
| 12/12/2026 | Une seule période pour `#profils` et la carte des départs | Une seule vérité locale ; le lien partagé reste simple |
| 12/12/2026 | Courbe Frontex : 3 dernières années ; matrice : 4, historique 2009 → sur demande | Octobre 2023 (9 075) écraserait la courbe ; il reste lisible dans la matrice |
| 12/12/2026 | Total déc. 2025–janv. 2026 (712 personnes, 5 embarcations) = somme des lieux de la carte | Le bulletin n'a pas de total dans le classeur ; mention explicite dans « Méthode » |
| 12/12/2026 | Trois toponymes suspendus plutôt que placés par approximation | Brief V2 : pas de coordonnées inventées |
| 12/12/2026 | Portraits et événements en fichiers locaux vides + adaptateurs en liste blanche ; aucune collection créée | Brief V2 : ne pas modifier Directus en production ; schéma proposé à part |
| 12/12/2026 | Aperçu des composants par `?demo=1`, en développement seulement | Montrer galerie et chronologie sans aucune donnée réelle ni fiche publique fictive |
| 12/12/2026 | Fass Boye et Bargny : aucune mention sur la page | Pistes à retrouver dans des contenus validés ; aucun récit créé depuis un nom |
| 12/12/2026 | « Autres routes » en bleu-vert clair hachuré, pas en gris | Le gris est réservé à la donnée inconnue |
| 12/12/2026 | Dépendance ajoutée : `html-to-image` | Export PNG demandé ; chargée seulement au clic |
| 13/12/2026 | **V2.1** : Thialane, Bakous et Niafarang **placés** avec un niveau de confiance (remplace « trois toponymes suspendus ») | Recherche OSM / Wikidata / GeoNames ; l'incertitude est montrée (pointillé, libellé) au lieu d'un retrait de la carte |
| 13/12/2026 | Sept événements publiés localement alors que le classeur les marque « Brouillon » | Brief V2.1 : intégrer les premiers contenus documentés après vérification des sources (11 adresses sur 15 lues). **À confirmer par la rédaction avant mise en ligne** |
| 13/12/2026 | Bargny : chiffres de la mairie (395 / 171 / 224) en « provisoire », décès « inconnu » ; « Nouadhibou » et « 43 » (Lompoul) non repris | Non confirmés par les autres autorités, ou introuvables dans les sources lues |
| 13/12/2026 | Fass Boye (déc. 2025) : lieu de **résidence**, pas de départ | L'APS situe le départ sur les côtes gambiennes |
| 13/12/2026 | Fiche de portrait = vraie page (`/migrations/visages/<slug>`), plus de fenêtre modale | Adresse partageable, retour arrière fiable sur téléphone et dans les navigateurs intégrés |
| 13/12/2026 | Les 52 fiches de travail ne sont ni importées ni copiées ; lot pré-rempli généré **hors dépôt** | Toutes « Non publiable » ; validation et accord des familles requis |
| 13/12/2026 | Mention d'Ayoba Faye codée mais inactive (`attribution.active: false`) | À activer après validation du partenaire |
| 13/12/2026 | Articles liés : étiquette `migrations` du champ `tags` de `news`, lue en deux temps | Aucune collection créée ; `tags` est un champ JSON que Directus ne filtre pas (`_contains` refusé) |
| 13/12/2026 | Rapports : « Consulter » seulement si le document a été récupéré (`recupere`) ; couvertures réelles pour Caminando Fronteras 2023–2026 | Les PDF de l'OIM et du ministère espagnol répondent 403 hors navigateur : seule la page d'origine est proposée |
| 13/12/2026 | Les documents ne sont pas réhébergés ; pas de bouton « Télécharger » distinct | Le bouton ouvre le fichier de l'éditeur ; un second bouton identique serait trompeur |
| 13/12/2026 | Pas de taux de létalité ni de sélecteur de thème, bien que le cahier des charges les évoque | Contraires aux règles de lecture (aucun taux) et à l'identité validée (V2) |
| 13/12/2026 | Images servies depuis `public/migrations-media/` | Un dossier `public/migrations/` masque la route `/migrations` |
| 13/12/2026 | Sigles : bouton + bulle (survol, clic, clavier) au lieu de `<abbr title>` | Lisible au toucher |
| 13/12/2026 | **V2.2** : trois pages générales + fiches (remplace « une seule page longue, sans sous-pages ») | Page principale trop longue, surtout sur téléphone ; le tableau de bord reste centré sur les données |
| 13/12/2026 | `/migrations/actualites` non créée ; « Actualités » mène à `#actualites` | Brief V2.2 : route prévue pour une itération ultérieure |
| 13/12/2026 | **V2.3** : textes explicatifs réduits, précisions déplacées vers la méthodologie ; filets fins à la place des séparateurs épais | Brief V2.3 : comprendre sur le tableau de bord, vérifier sur Ressources |
| 13/12/2026 | Les sept événements repassent en `brouillon` ; brouillons visibles en développement seulement | Brief V2.3 : respecter le statut éditorial ; rien n'est publié sans validation |
| 13/12/2026 | Les sept événements passent en `publie` ; mention « Photo d’illustration » ajoutée aux aperçus de la chronologie | Validation de la rédaction ; une photo du lieu ne doit jamais passer pour une photo du fait |
| 13/12/2026 | Périodes statistiques centralisées (`shared/migrations-periods.ts`) : bilan annuel affiché par son année de référence, type de publication déclaré par source | Alléger l'affichage sans perdre la période exacte ni présenter un bilan arrêté au 15 décembre comme une année civile |
| 13/12/2026 | Nouveau nom « Observatoire des migrations irrégulières », H1 « Le drame migratoire sur la route des Canaries », nouvelle accroche, titre et description SEO du tableau de bord ; image de partage refaite | Positionnement éditorial retenu ; le nom n'enferme pas la plateforme dans la seule route atlantique |
| 13/12/2026 | Second bouton de l'ouverture : « Découvrir les visages du drame » → `/migrations/visages` (à la place de « Voir les départs au Sénégal ») | Les portraits sont publiés : une entrée statistique et une entrée humaine |
| 13/12/2026 | Mention « Photo d’illustration » retirée des vignettes de la chronologie ; conservée sur chaque fiche d'événement, avec légende et crédit | Arbitrage de la rédaction : répétée sous chaque vignette, elle alourdissait la liste |
| 13/12/2026 | Carte : ordre des vues Départs → Événements → Route, « Départs au Sénégal » par défaut ; section 04 renommée « La carte des départs et des événements » ; figure de la route renommée « La route atlantique vers les Canaries » | La carte des départs est l'entrée la plus riche ; les identifiants d'URL (`vue=…`, `#carte`) ne changent pas |
| 13/12/2026 | Carte interactive par `d3-zoom` chargé à la demande, plutôt qu'un moteur cartographique (MapLibre, Leaflet) | Garde le rendu SVG maison et le rendu serveur ; aucune dépendance nouvelle ; le défilement de la page n'est jamais capturé |
| 13/12/2026 | Zoom limité à ×6 (littoral) et ×3 (route) ; aucun repère déplacé pour éviter un chevauchement | Les positions sont des centres de localité à usage statistique : pas de précision artificielle |
| 13/12/2026 | Panneaux de la carte : synthèse en trois valeurs, couverture dans « Précision des localisations », réserves dans « Méthode » | Alléger la lecture, surtout sur téléphone, sans retirer l'accès aux précisions |
| 13/12/2026 | Hommes / femmes / enfants : « Répartition » (période choisie) par défaut, « Évolution » en second ; anneau et grille de silhouettes livrés tous deux pour arbitrage | Même lecture que le graphique des nationalités ; choix de forme laissé à la rédaction |
| 13/12/2026 | Répartition hommes / femmes / enfants : **anneau retenu**, grille de silhouettes supprimée du code (`ShareGrid.vue`, `hfe`) ; captures de la grille conservées dans les livrables | Arbitrage de la rédaction |
| 13/12/2026 | Carte des départs : cumul des bulletins par défaut, cadrage initial resserré (≤ ×1,6), zoom automatique sur les zones denses, bornes de zoom inchangées | Montrer d'emblée toutes les localités connues ; rendre lisibles les repères voisins du Saloum sans déplacer aucun point |
| 13/12/2026 | `d3-zoom` et `d3-selection` déclarés explicitement (mêmes versions que celles apportées par `d3`) | Ne plus dépendre d'une dépendance transitive |
| 13/12/2026 | « de Sénégalais » remplace « de ressortissants sénégalais » ; trois indicateurs sur une ligne | Demande de la rédaction |
| 13/12/2026 | Arbitrages de finition : synthèse Frontex en variante B (la A et `?synthese=b` sont supprimés), graphique Frontex plus haut sur téléphone avec graduations entières, « Observatoire » toujours visible dans l'en-tête, six réseaux sociaux au pied de page, conventions graphiques formalisées | Retour de validation de la direction artistique |
| 13/12/2026 | Finition visuelle : pictogrammes d'indicateurs, drapeaux des nationalités, synthèse Frontex sur fond marine (variante A), menu mobile à trois barres, pied de page allégé avec réseaux sociaux | Repères de lecture et hiérarchie, sans toucher aux données ni à l'architecture |
| 13/12/2026 | Pas de bascule Personnes / Embarcations sur le graphique annuel | Les embarcations ne sont publiées que pour janvier–novembre 2025 et 2026 : elles ont leur propre graphique à date égale |
| 13/12/2026 | Zéro d'octobre 2026 (Frontex) recontrôlé dans le classeur du 2 décembre 2026 : la cellule vaut bien 0, mais **toutes** les nationalités des routes ouest-africaine et de Méditerranée occidentale sont à 0 ce mois-là (2 064 et 2 404 en septembre), les autres routes étant renseignées | Très probablement un mois non encore transmis par l'Espagne, pas un zéro observé |
| 13/12/2026 | **Octobre 2026 (Frontex) = « à confirmer »** : série arrêtée à septembre 2026 (« Janvier – septembre 2026 · Provisoire », total 1 961 inchangé), aucun point en octobre ; communiqué Frontex du 13/11/2026 ajouté au catalogue (`FRONTEX-CP`) | Le communiqué fait état d'environ 5 100 détections sur la route ouest-africaine en octobre (toutes nationalités, données préliminaires) : il contredit les zéros du fichier. **Aucun chiffre sénégalais n'en est déduit.** À réexaminer au prochain rafraîchissement du fichier |
| 13/12/2026 | Titres `<title>` raccourcis et signés « \| Vie Publique » (`MIGRATIONS_TITLE_TEMPLATE`) ; le nom complet de l'Observatoire reste dans l'interface | Titres trop longs avec le nom complet en suffixe |
| 13/12/2026 | Chaque figure est nommée par son titre (`aria-labelledby`, sous-titre en `aria-describedby`) ; le titre reste un paragraphe de `figcaption`, pas un titre de plan | Un contrôle navigateur cherchait un `h3`/`h4` : le titre n'en est pas un, et la figure n'avait pour nom que la légende entière |
| 13/12/2026 | Frontex 2026 affiché comme total provisoire, sans évolution | Le zéro d'octobre 2026 figure dans le jeu de données (voir ligne précédente) ; une année partielle ne se compare pas à une année entière |
| 13/12/2026 | Fiche d'événement en `Article` (JSON-LD), jamais `Event` | Un naufrage n'est pas un « événement » au sens de schema.org |
| 13/12/2026 | Photos du littoral : uniquement des fichiers sous licence libre, crédit + licence affichés ; « Photo d'illustration » sur les fiches d'événement | Aucune photo d'un autre fait présentée comme documentaire |
| 13/12/2026 | Photos de portraits récupérées dans un dossier **hors dépôt**, avec inventaire ; aucune dans `public/` | Non validées, autorisations à obtenir |
| 13/12/2026 | Statut `signale` (« Signalé sans nouvelles en <mois> ») et récit facultatif ; premier lot de 24 portraits publié avec photos | Validation déclarée par la rédaction ; la situation actuelle n'étant pas vérifiée, seul le signalement daté est affirmé ; aucun récit inventé |
| 13/12/2026 | Section 01 en trois niveaux : dernier bilan documenté en ouverture, colonnes annuelles de la route des Canaries, part de cette route par bilan ; figure « Bilan provisoire 2026 » supprimée | Une question par graphique ; les données 2026 restent dans la répartition, le tableau et le CSV, jamais dans la série annuelle |
| 13/12/2026 | Anciennes ancres redirigées côté client | Un fragment d'URL n'est pas transmis au serveur : pas de 301 possible |
| 13/12/2026 | Données découpées en `bibliotheque.json` et `portraits-index.json` ; liens entre pages préchargés à l'interaction seulement | Ne pas embarquer la bibliothèque ni les récits dans le tableau de bord |
| 13/12/2026 | Un seul bouton de fichier par document (« Consulter ou télécharger le PDF »), et seulement s'il a été récupéré | Les fichiers restent chez l'éditeur ; deux boutons vers la même adresse seraient trompeurs |
| 13/12/2026 | Date de publication et fréquence affichées seulement si attestées (`null` sinon) ; méthodologie sans procédure ni rythme d'actualisation promis | Brief V2.2 : ne rien inventer |
| 13/12/2026 | Bloc « Récits de terrain » (vide) non repris sur Ressources | Aucun contenu validé ; pas d'emplacement vide |
| 13/12/2026 | `?fiche=<id>` redirige vers l'annuaire, plus vers la fiche | Le tableau de bord ne charge plus les fiches complètes |
| 13/12/2026 | Tableau de données et lien CSV des figures produits à la demande | Ils représentaient ≈ 180 Ko du HTML du tableau de bord |
| 14/12/2026 | Ouverture : la variante B devient la version unique ; ancienne ouverture, paramètres `?hero` et `?tablette` et disposition tablette en deux colonnes supprimés | Validée après essai en ligne ; tablette en composition verticale réduite, deux colonnes à partir de 1 024 px |
| 14/12/2026 | Navigation complète de l'en-tête à partir de 1 100 px (menu à trois barres en dessous), sur toutes les pages de la section | À 1 024 px, avec une barre de défilement classique, « Tableau de bord » touchait « Observatoire » (4 px) |
| 14/12/2026 | Chiffres clés : période de chaque indicateur sur sa propre ligne, en blanc ; sous 375 px, bouton « 2026 » seul et rappel « 2026 : données provisoires » près de la date | Distinguer les arrivées (janvier – novembre) du bilan humain (janvier – mai) ; 2023 passait seul à la ligne à 320 px |
| 15/12/2026 | Bandeau des visages après les chiffres clés, à l'essai ; grille des portraits alignée par rangées communes | Retour du journaliste partenaire : visibilité des visages dès l'accueil ; les noms sur deux lignes décalaient les précisions des cartes voisines |
| 16/12/2026 | Photos d'ambiance des sections (`bilan-humain`, `profils`, `visages`, `chronologie`) : légende et crédit **repliés** derrière un bouton « Crédit photo » posé sur l'image (`fold` de `Photo.vue`, élément `<details>` natif : fonctionne sans JavaScript, texte présent dans le HTML servi). Auteur, licence et lien Wikimedia restent à un clic. **Jamais** pour un portrait ni pour la photo d'un événement (légende, crédit et « Photo d’illustration » toujours visibles). | Les légendes longues alourdissaient les blocs ; mesure provisoire, le temps que la rédaction choisisse ses propres photographies. Retirer `fold` suffit à revenir à la légende visible |
| 16/12/2026 | Bandeau validé : prénoms et âges, fond sable clair, titre « Les visages du drame », lien « Découvrir leurs histoires », répartition ≈ 30 / 70 sur ordinateur ; variante sans prénoms, autres fonds et paramètres `?bandeau` / `?fond` supprimés | Arbitrage après essai ; le titre ne rattache plus les portraits aux chiffres de la période affichée |
| 16/12/2026 | Section 03 : série annuelle des interceptions (source MINT26), CILB gardée pour 2025 et MINT26 en confirmation ; pas de taux d'évolution avec l'année en cours ; embarcations 2024 « Non disponible » ; bloc et « Départs signalés » en pleine largeur | Brief du 16/12/2026 ; le bloc à deux chiffres ne montrait pas l'évolution ; en demi-largeur le graphique laissait un vide dans la colonne voisine |
| 16/12/2026 | Lot de 24 portraits : autorisations des familles confirmées en bloc par Ayoba Faye, consignées comme validation éditoriale ; aucun justificatif individuel créé | Arbitrage de la rédaction ; ne rien inventer |
| 16/12/2026 | Dépêches APS ajoutées en confirmation (CIL24 nouvelle, CIL25 existante complétée) ; CILB gardée comme référence d'origine avec « Autre consultation » | Site du CILMI inaccessible au contrôle : constat daté, pas une disparition |
| 16/12/2026 | Nationalités 2025 : une phrase visible (part d'étrangers), sans barre ni libellé pour le solde, jamais dit « Sénégalais » ; variantes `?nat` supprimées | Arbitrage de la rédaction ; la dépêche donne les étrangers (3 983) et rien sur les autres |
| 16/12/2026 | CSV du bloc des interceptions : colonne `lecture` (retenue, confirmation, sous-ensemble) | Éviter tout double comptage à la réutilisation |
| 16/12/2026 | `dateConsolidation` passée au 16/12/2026 | Nouvelles observations ajoutées ce jour |
| 16/12/2026 | Carte de l'ouverture : masques simples sans `mask-composite`, cadre en longueurs explicites, repli `vh` ; mode de compatibilité `?compat=1` / `?compat=2` et image de secours ; contrôle visuel `migrations:carte-verifier` | Carte presque invisible en direct le 15/12 (Chrome < 120 : masque mal préfixé) ; carte absente sur Safari ordinateur |
| 16/12/2026 | **Nouvelle doctrine des portraits** : annuaire, fiches publiées et photographies indexables et dans le sitemap ; `data-nosnippet` retiré ; l'âge seul n'écarte plus une fiche (`validation_mineur`) ; exceptions `indexation` / `photo_indexation` fiche par fiche | La rubrique est une base documentaire publique : être trouvée par un proche fait partie de sa fonction. Remplace, pour les portraits, la ligne « Référencement ouvert » du même jour |
| 16/12/2026 | Une fiche de portrait est toujours chargée comme un document à part entière ; GA4 reçoit un chemin et un titre génériques ; Clarity et le pixel Meta ne s'exécutent pas sur les fiches ; `Referrer-Policy: strict-origin` | La page vue automatique de GA4 ignore toute surcharge d'adresse en navigation interne (constaté) ; Clarity n'a pas de réglage par page |
| 16/12/2026 | `Person` + fil d'Ariane sur les fiches ; pas de `ProfilePage` | Google réserve `ProfilePage` aux profils de créateurs affiliés au site |
| 16/12/2026 | Lien « Observatoire des migrations » dans le pied de page du site (libellé court demandé), sans préchargement ; la rangée de liens passe à la ligne entre deux liens | Aucune page indexable ne menait à la section. ⚠️ Ce pied de page n'est pas affiché sous 768 px : sur téléphone, le lien existe dans le HTML mais n'est pas visible (entrée à prévoir dans `/menu`) |
| 16/12/2026 | Référencement ouvert : tableau de bord, Ressources, chronologie et fiches d'événement indexables sur l'hôte public de production ; annuaire et fiches de portrait en `noindex`, hors sitemap ; photos de portrait en `X-Robots-Tag: noindex`, noms hors extraits (`data-nosnippet`) | Lancement public du 21/12/2026 ; personnes privées protégées en attendant l'arbitrage éditorial |
| 16/12/2026 | Données structurées : Vie Publique `publisher`, jamais `creator` ; ni licence ni fichier à télécharger déclarés | Ne pas s'attribuer les données de tiers, ne rien inventer |
| 16/12/2026 | Performance : vignettes et variantes d'images produites par script ; hydratation différée, mutualisation des tracés SVG et report supplémentaire de `gtag.js` étudiés et écartés (mesures dans la doc) | Gain réel sur la chronologie (2,2 Mo → 0,6 Mo) ; gains marginaux ou risque sur la carte pour le reste |
| 18/12/2026 | Bulletin OIM juin – juillet 2026 : 4ᵉ période des départs ; compléments (événements, incidents, haute mer, recrutements, arrivées citées) conservés dans `complementsOIM` sans affichage | Aucune section existante ne les présente sans ambiguïté (sous-ensembles, seuils « plus de », agrégat 831 ≠ départs) |
| 18/12/2026 | Une répartition non publiée garde la dernière répartition publiée, avec sa période et une phrase d'avertissement | Le bulletin de juin – juillet ne publie ni nationalité, ni sexe, ni âge ; ne pas afficher un vide ni attribuer avril – mai à juin – juillet |
| 18/12/2026 | Ajustements après validation d'OIM-JJ : mention de couverture sous les chiffres clés ; profils réduits à « Dernières données disponibles · <période> » (explication dans Méthode) ; « Toute la période » au lieu de « Cumul des N bulletins » ; bouton « Agrandir le delta du Saloum » et étiquettes reportées avec trait de rappel ; barres secondaires plus contrastées en présentation seulement (`#6dbcb1`) | Avertissements répétitifs ; amas du Saloum illisible à l'échelle du pays sans déplacer de repère ; projection en salle |
| 18/12/2026 | Wandié non placé (région de Fatick seulement) ; Ziguinchor placé au centre de la ville | Aucun référentiel ne donne le centre de Wandié ; Ziguinchor recoupé par OSM, Wikidata et GeoNames |
| 18/12/2026 | Second lot de portraits : 18 fiches ajoutées (42 publiées), âge laissé vide quand le fichier ne le donne pas, fiches sans photographie quand aucune image n'est rattachée explicitement ; 10 fiches en attente (7 retraits, 1 sans nom, 2 homonymes indistinguables) | Décision de la rédaction : confirmation d'Ayoba Faye étendue à tout sauf les retraits ; « publier ce que nous avons », ne rien inventer |
| 18/12/2026 | Arrivées aux Canaries (`#fig-arrivees-annuelles`) : l'année en cours apparaît en **colonne hachurée** après les années complètes (« au 30 nov. », légende « Année en cours : chiffres arrêtés au… »), comme pour les interceptions. Valeur = dernier cumul publié (`arrivals.partial`), seulement s'il porte sur une année postérieure à la dernière année complète ; ligne ajoutée au tableau et au CSV. Le titre reste l'évolution entre les deux dernières années **complètes** ; aucun taux entre l'année en cours et une année entière (la comparaison à période égale reste dans le bloc du dessous). | Cohérence de lecture entre les sections 02 et 03 |
| 19/12/2026 | Bilan humain (`#fig-bilan-humain`) : le bilan provisoire de l'année en cours apparaît en **colonne hachurée** après les bilans annuels (« au 31 mai », légende « Bilan provisoire : chiffres arrêtés au… »), ligne ajoutée au tableau et au CSV. Remplace la règle « le graphique ne reçoit que les bilans annuels ». Aucun taux entre le bilan provisoire et un bilan annuel ; la part de la route des Canaries reste calculée sur le dernier bilan annuel | Demande de la rédaction : même lecture que les arrivées (02) et les interceptions (04) |
| 19/12/2026 | Arrivées : la phrase de lecture du graphique dit le mouvement le plus récent quand l'année en cours est publiée (« repartent à la hausse en 2026, après une baisse de 62 % en 2025 »), le sous-titre donne le chiffre qui la fonde (cumul, variation **à période égale**). Tout est calculé (`arrivalsTitle`, `arrivalsSubtitle`) ; sans année en cours, l'ancienne phrase revient | Une phrase arrêtée à 2025 contredisait la colonne 2026 affichée juste en dessous |
| 20/12/2026 | Ligne d'annonce au-dessus de l'ouverture du tableau de bord (`Migrations/ConferenceStrip.vue`) : la campagne en cours de l'accueil (`app/config/campaign.config.ts`, ici la Conférence de Dakar du 21/12/2026), en une phrase et un lien d'inscription. Tableau de bord seulement (jamais sur une fiche de portrait), masquée en mode présentation, éteinte seule à l'échéance (`endsAt`). Aucun événement de mesure ajouté : l'attribution passe par les `utm_*` du lien. | Demande de la rédaction à la veille de la conférence : les visiteurs de l'Observatoire doivent pouvoir s'inscrire |
| 20/12/2026 | La ligne d'annonce (`ConferenceStrip.vue`) mène désormais à la page de l'événement `/evenements/conference-dakar-2026` (module Événements, inscription Eventbrite intégrée), dans le même onglet et sans `utm_*` (lien interne). Simple `<a>` : rien n'est préchargé depuis le tableau de bord. | Une seule destination pour s'inscrire, avec programme et panels |
| 20/12/2026 | Arrivées **mois par mois** 2025–2026 (`#fig-arrivees-mensuelles`) : histogramme comparatif, cumuls officiels de fin de mois en donnée brute, valeurs mensuelles et parts calculées, décembre 2026 « n. d. » ; contrôles d'import contre les bilans déjà publiés (17 788 et 29 081). Graphiques annuels et chiffres clés inchangés. | Montrer le retournement de l'automne 2026 sans mêler cette série à Frontex ni au HCR |
| 20/12/2026 | Bilan humain : graphique principal en **colonnes empilées** (route atlantique + autres routes, total au-dessus) ; série **OIM / MMP** ajoutée à part (`#fig-bilan-humain-oim`, 2021 – 30 sept. 2026, sources `OIM-WA` et `OIM-MMP-Q3`), 168 au 30 juin conservé dans l'historique. Remplace la série unique « route atlantique » décidée le 19/12/2026. | Montrer le bilan global de 2025 (3 090, dont 1 906) et une seconde source sans jamais additionner les deux |
| 20/12/2026 | Présentation du bilan humain **validée** par la rédaction ; graphique des parts par route (`fig-bilan-humain-routes`) **retiré** ; sélecteur de période (5 ans · 10 ans · tout) et colonnes lisibles sur séries longues, **sans** intégrer les valeurs anciennes | Le graphique des parts redisait les colonnes empilées ; séries historiques (1994, 2018, 2014 →) en consolidation dans le classeur |
| 20/12/2026 | **Séries historiques intégrées** : arrivées 1994–2025 (+ 2026 provisoire), Caminando Fronteras 2018–2026, OIM / MMP 2014–2026 ; 13 références au catalogue. Historique complet des arrivées en **courbe**, années marquantes désignées par une règle mécanique ; ouverture sur 10 ans ; chiffres clés limités à l'année en cours + trois années complètes | Classeur de référence consolidé et vérifié par la rédaction. 33 colonnes ne se lisent pas ; une règle évite de choisir les années « marquantes » à la main ; 33 boutons d'année n'ont pas leur place dans l'ouverture |
| 20/12/2026 | Séries historiques **validées** ; valeurs CF 2020, CF 2022, OIM 2017 et OIM 2026 confirmées sur les sources primaires. Ajustements : titre « depuis 1994 », sélecteur court sur téléphone, axe gradué quand les valeurs sont masquées, colonnes strictement proportionnelles, notes visibles allégées (détail dans « Méthode »), présentation sans défilement en 16:9 | Retours de la rédaction après essai en local |
| 20/12/2026 | Ligne d'annonce de la conférence retirée du tableau de bord (`ConferenceStrip.vue` supprimé) ; la bannière de l'accueil (`campaign.config.ts`) n'est pas touchée. Cartes « mois par mois » : libellés raccourcis (« Octobre et novembre 2026 », « Novembre 2026 seul »), base du pourcentage dite une fois sous les cartes, chiffres calés en bas de carte | Demande de la rédaction ; un libellé long faisait varier la hauteur des cartes et décalait les pourcentages |
| 20/12/2026 | Feuille de route unique (`todo-feuille-de-route.md`) à la place de la liste « Avant publication » ; trois sujets à ouvrir y sont cadrés (suites de la conférence, accords et politiques publiques, rapatriements et retours) | Tâches closes et ouvertes mêlées, pas de priorités, sujets absents de toute documentation |
| 20/12/2026 | **Bilan humain mis en avant, images en coupure de section.** (1) Chiffres clés : « Décès et disparitions » passe en premier, **sans fond propre** (carte sable essayée puis retirée : elle cassait l'unité de la ligne) — même chiffre, même source, même période. (2) Section 01 : le chiffre est posé **sur** la photographie, sous un voile bleu nuit (plus de photo à côté ou dessous) ; crédit en haut à droite. (3) `Section.vue` accepte une `photo` : l'en-tête devient un bandeau, numéro et titre sur l'image ; appliqué à la section 02 (emplacement `arrivees` de `photos.json`). Voiles en dégradé simple, jamais de masque. Pas de rouge : écarté (lisibilité sur bleu nuit, ton sensationnel) | Rédaction : l'indicateur arrivait trop bas ; la page devenait une suite de graphiques sans coupure visuelle entre les sections 02 et 01 ; garder des images plutôt que les retirer |
| 20/12/2026 | (1) Bouton « Partager » retiré des en-têtes de section du tableau de bord (`Section.vue` : rendu seulement avec `share`, gardé sur la page Ressources, où il porte les filtres de la bibliothèque) ; chaque figure garde le sien. (2) Titre des arrivées annuelles raccourci : « Arrivées aux Canaries : +73 % en 2026, après −62 % en 2025 » (calculé ; la variation de l'année en cours reste établie à période égale, base dite dans le sous-titre). En vue « Historique », le titre « depuis 1994 » ne porte pas la variation : le sous-titre la garde. (3) Valeurs écrites au-dessus des colonnes sur un fond de la couleur de la page : un trait de l'axe gradué ne les barre plus | Deux boutons « Partager » dans le même écran (section et premier graphique) ; titre et sous-titre trop longs sur téléphone ; « 46 843 » barré par le trait des 50 000 |
| 20/12/2026 | Séries longues : ouverture sur **5 ans sur téléphone**, 10 ans ailleurs (`compactHistorySpan`, appliqué après le montage) | Dix colonnes sur 390 px cachent presque toutes les valeurs ; cinq se lisent d'un coup d'œil, l'historique reste à un geste |
| 20/12/2026 | Fiches d'événement mises à jour après relecture des articles : **Yenne** 4 → 13 corps retrouvés au 22 novembre (L'Observateur, repris par Ndarinfo et Senego ; aucun bilan officiel), départ de Saint-Louis laissé au conditionnel dans le résumé, nombre à bord et disparus toujours « inconnu » ; **Bargny** 171 → 176 survivants et 224 → 219 personnes sans nouvelles (recensement de la mairie rapporté par l'AFP le 17 décembre), décès toujours « inconnu », anciens chiffres gardés en révisions | Bilans publiés depuis la dernière mise à jour des fiches ; « 219 morts en mer » est une formulation de l'AFP, la fiche garde « personnes sans nouvelles » (jamais un décès déduit d'une disparition) ; les « dizaines de disparus » de Yenne ne sont chiffrés par aucune autorité |
| 20/12/2026 | **Zones de départ documentées hors des cartes de l'OIM** : 16 localités en anneaux sans effectif (Saint-Louis, Kayar, Mbour, Yoff, Kafountine…), fiche par localité avec sources, dates et limites ; mention « Carte partielle » ; audit des quatre bulletins (totaux et cumul confirmés, aucune donnée mensuelle, aucun bulletin plus récent) ; `territoires.json`, `shared/migrations-territories.ts` | La carte laissait croire que les départs se limitaient aux dix localités chiffrées par l'OIM ; un chiffre de presse ne doit jamais entrer dans un cumul statistique |
| 21/12/2026 | Bulletin OIM-JJ **relu sur la copie archivée par la rédaction** : 478 personnes / 5 embarcations, 353 / 2 en haute mer, 967 personnes interceptées, 616 « traversée échouée », 11 points focaux, aucun profil ; carte 1 : Dakar 2 / 173, Wandié 1 / 150, Ziguinchor 2 / 155. Instantané, classeur et PDF concordent : aucune valeur modifiée. Réserve « PDF à rouvrir dans un navigateur » levée | Le site de l'OIM refuse les lectures automatiques ; la copie archivée permet la relecture. Son adresse reste dans le classeur (règle : aucun lien Drive dans le dépôt ni dans le rendu) |
| 21/12/2026 | **Ordre et numéros des sections** : le bilan humain passe avant les arrivées (décès · arrivées · départs) ; l'ouverture et les chiffres clés ne sont plus numérotés. Numéros : 01 bilan humain, 02 arrivées, 03 qui part du Sénégal, 04 carte, 05 actualités, 06 visages. Ancres publiques inchangées. **Toute la documentation, y compris les lignes antérieures de ce journal, emploie désormais ces numéros** | Demande de la rédaction : le coût humain d'abord ; une première section numérotée « 02 » ne se comprenait pas |
| 21/12/2026 | **La Traversée à l'essai** : page `/migrations/traversee` (récit immersif dans un cadre, copié du dépôt du prototype par `npm run migrations:traversee`), sans layout, `noindex`, hors sitemap. Entrées (bloc sous le bandeau des visages, menu « Voir autrement » de l'en-tête, menu du téléphone) fermées en production tant que `MIGRATIONS_CROSSING_LIVE` vaut `false`. Le support de conférence sort lui aussi du sitemap (il y figurait malgré son `noindex`) | Tester le format dans le site sans publier un contenu non validé ; détail et conditions d'ouverture : [`la-traversee.md`](./la-traversee.md) |
| 21/12/2026 | Événement `EVT-008` publié : pirogue partie de Fass Boye le 10 juillet 2023, secourue au large du Cap-Vert le 14 août (premier événement antérieur à 2025 dans la chronologie) | Le récit immersif « La Traversée » s'appuie sur ce drame : ses chiffres doivent être dans les données. Bilan en trois catégories distinctes, attribué à l'OIM ; sources relues le jour même |
| 21/12/2026 | **Séries complémentaires « focus Sénégal »** : détections Frontex par nationalité (61 catégories, 2009–2026) et par route (13) dans une nouvelle figure `#fig-frontex-nationalites` ; bilan humain par zone de départ (`#fig-bilan-humain-zones`, annuel et janvier – mai) ; historique 2020–2023 des départs signalés en seconde lecture de `#fig-departs-signales` ; 15 références de plus au catalogue. Figure des nationalités rangée en section 02 et non en section 03 | Renforcer le focus Sénégal sans alourdir la page : des sélecteurs dans les figures plutôt que des sections. Une détection par nationalité placée sous « Qui part du Sénégal ? » se lirait comme un pays de départ |
| 21/12/2026 | **Simplification avant publication** : lecture « Par route » masquée (données conservées) ; présélection Sénégal, Mali, Guinée (dernière année complète) ; rangée de boutons remplacée par les séries tracées + « + Comparer » ; notes visibles réduites à deux lignes, détail dans « Méthode » ; astérisque des zones expliqué en présentation ; historique OIM : un indicateur à la fois sur téléphone. Figure des nationalités confirmée en section 02 | Principe éditorial de la rédaction : une première lecture simple pour le grand public, l'approfondissement à la demande pour chercheurs et journalistes |
| 21/12/2026 | **Adresses OIM corrigées et projection** : sept références historiques réimportées avec leur adresse primaire (22 adresses, aucune valeur modifiée ; réserve « PDF non archivés » maintenue) ; en mode présentation, tracé Frontex agrandi (tracé `wide`) et colonnes par zone plus hautes ; colonnes rendues strictement proportionnelles quelle que soit la hauteur du graphique | Correction du classeur par la rédaction ; lisibilité en salle. Le contrôle par mesure a montré que la plus haute colonne était comprimée par son étiquette quand le graphique était bas |
| 21/12/2026 | **Bandeau de la section 02 « Arrivées »** : image de Vie Publique (pirogue à l'approche d'un port), sans crédit, légende ni mention ; l'écran « territoires » de la conférence garde la plage de Kayar | L'emplacement montrait provisoirement une plage de départ ; aucune photographie d'arrivée librement réutilisable n'a été trouvée |
| 21/12/2026 | **Stabilisation P0** : historique OIM réimporté (15 périodes, 15 bulletins d'origine archivés ; `OIM-ND20`, `OIM-MA21`, `OIM-ND21` ajoutés ; nov.–déc. 2020 = 1 725 personnes) ; `FRONTEX-CP11` ajouté, octobre 2026 maintenu hors séries ; mention « Vérification » du pied des figures **rattachée à chaque organisme** quand une figure réunit plusieurs sources de statuts différents | Classeur actualisé par la rédaction. Dans `#fig-operations`, « Vérifié dans le document d'origine » (entretien du ministre) pouvait sembler couvrir les chiffres du CILMI et du CCADM, dont les rapports d'origine ne sont pas obtenus |
| 21/12/2026 | **Corrections d'affichage relevées à l'audit** : (1) deux **collisions de noms de classes** — `.obs-compare` (tableau de `#fig-ecarts-senegalais` déformé par le style du bouton « + Comparer », renommé `.obs-add-series`) et `.obs-band` (bandeau des pages Ressources, Événements, Visages élargi de 20 px sur téléphone par le style du bandeau photo des sections ; l'en-tête de page devient `.obs-page-band`) ; (2) zone sensible de la dernière année de `SeriesChart` bornée au dessin ; (3) en présentation, hauteur des deux graphiques mensuels liée à celle de l'écran et textes pour lecteur d'écran calés en haut de leur bloc (défilement fantôme sous WebKit) ; (4) sommaire du menu : même section allumée au rendu serveur et à l'hydratation | Défilement horizontal réel sur téléphone (16 à 31 px), mois de l'axe masqués en 16:9. Une classe de la section est un nom **global** dès que son style n'est pas `scoped` : vérifier qu'elle n'existe pas déjà (`grep -rn "obs-<nom>" app/`) |
