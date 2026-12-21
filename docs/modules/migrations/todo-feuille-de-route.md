# Observatoire des migrations — feuille de route

> **Liste unique de ce qui reste à faire, à décider et à ouvrir** pour la section `/migrations`.
> Créée le 20/12/2026 : elle remplace l'ancienne liste « Avant publication » de
> [`observatoire-migrations.md`](./observatoire-migrations.md), qui mêlait tâches closes et
> tâches ouvertes. Ce qui est fait se lit dans le journal des décisions de ce document et dans
> git ; **ici, seulement ce qui est ouvert**. Une tâche terminée se supprime.
>
> Les priorités sont une proposition (1 = à traiter d'abord) ; aucune échéance n'est fixée
> tant que la rédaction ne l'a pas décidée. Qui porte la tâche : **R** = rédaction,
> **D** = développement, **P** = journaliste partenaire.

## 1. À traiter d'abord

| Tâche | Qui | Détail |
| --- | --- | --- |
| Faire entrer les visiteurs dans l'Observatoire | D + R | Seules entrées : le pied de page (invisible sous 768 px) et, jusqu'au 21/12/2026, le lien secondaire de la bannière de campagne de l'accueil. À créer : carte sur l'accueil (`app/pages/index.vue`), entrée dans `/menu` (téléphone), liens depuis les articles. Premier frein au référencement. |
| Contrôler le HTML de production après déploiement | D | `npm run migrations:seo-verifier`, `curl -A facebookexternalhit`, un seul `<h1>`, adresse canonique. |
| Image de partage | D | À refaire : elle date du 13/12/2026 et l'ouverture a changé depuis (version unique le 14/12, ordre des chiffres clés le 20/12). |
| Essais sur de vrais appareils | D + R | iPhone, Android, navigateurs intégrés (WhatsApp, Facebook), lecteur d'écran, projecteur ; mode présentation sous Safari (vérifié sur deux vues seulement le 20/12/2026). |
| Droits et crédits des photographies | R | Chaque image, en particulier les deux photos de presse des événements et les portraits portant un filigrane tiers. |
| Accord écrit du journaliste partenaire | R | La mention est déjà affichée (active depuis le 13/12/2026) ; seul l'écrit manque, sur la mention et sur chaque fiche, **consigné hors dépôt**. |
| Bandeau des visages : sélection et prénoms | R + P | Les quatre portraits et leurs prénoms d'affichage (`visages-accueil.json`) attendent la validation du journaliste partenaire. |
| Textes de méthode et dossiers | R | Validation par la rédaction. |

## 2. Données à confirmer ou à compléter

| Tâche | Qui | Détail |
| --- | --- | --- |
| Lien du rapport OIM T3 2026 (`OIM-MMP-Q3`) | R | Contenu confirmé (522, p. 15). Le serveur de l'OIM répond 403 aux clients automatisés : ouvrir le lien à la main ; s'il casse, prendre l'adresse de la page du rapport sur `dtm.iom.int/reports/…`. |
| 13 références historiques non archivées | R + D | `recupere: false`, lien seul, sans couverture ; leurs adresses ne sont pas contrôlées par script. Les télécharger et passer `recupere` à `true`, ou décider de les laisser ainsi. |
| Frontex, octobre 2026 | R | Décision « à confirmer » à réexaminer avec le prochain fichier (`frontexStatutsMensuels`). |
| CCADM et CILMI | R | Date d'arrêté du CCADM à confirmer ; rapport complet du CILMI à obtenir ; `cilmi.gouv.sn` inaccessible le 16/12/2026, à revérifier. |
| Bulletin OIM juin – juillet 2026 | R | Graphie et localité de « Wandié », Ziguinchor ville ou région, affichage éventuel des compléments (incidents, haute mer, recrutements). |
| Carte | R | Tracé Maroc / Sahara occidental à valider ; localités « probables » (Thialane, Bakous, Diamniadio du Saloum) à confirmer avec l'OIM ou à laisser en pointillé. |

## 3. Les visages du drame

| Tâche | Qui | Détail |
| --- | --- | --- |
| Enrichir les 43 fiches publiées | R + P + D | À partir du texte des publications du journaliste, fournies par la rédaction (idéalement en un seul export). Méthode, règles et trois points à décider : « Enrichir les fiches à partir des publications du journaliste » dans le document du module. |
| 9 fiches en attente (hors dépôt) | R | 7 « retrait à vérifier » : publier ou écarter fiche par fiche ; 1 homonyme sans photographie ; 1 fiche de mineur sans nom, non publiable en l'état. |
| Photographies et âges manquants | P | 2 fiches publiées sans image. |

## 4. Photographies du tableau de bord

| Tâche | Qui | Détail |
| --- | --- | --- |
| Photo propre à la section 02 « Arrivées » | R | L'emplacement `arrivees` de `photos.json` reprend **provisoirement** la vue aérienne de Kayar (plage de départ, déjà utilisée sur la chronologie). À remplacer par une image d'arrivée aux Canaries (port, embarcation, sans visage reconnaissable), avec crédit et licence vérifiée. Recherche sur Wikimedia Commons le 20/12/2026 : rien d'exploitable. |
| Photos d'événements à régulariser, logos à fournir | R | Deux photos d'événements viennent d'articles de presse (auteur et licence à établir, ou photo à remplacer) ; logos de l'OIM, du CILMI, du HCR, de Caminando Fronteras et du ministère espagnol de l'Intérieur à obtenir avec leur licence. Détail : « Photos » dans le document du module. |
| Photographies plus humaines | R + P | La rédaction veut moins de graphiques à la suite et plus d'images de personnes. Aucune n'est disponible avec des droits vérifiés : à fournir (reportage, partenaire), accord des personnes photographiées compris. |
| Bandeau photo sur d'autres sections | R puis D | `Section.vue` sait poser le titre sur une image (`photo`). Sections encore sans bandeau : 04, 05, 06, 07 — à décider selon les photos disponibles. |

## 5. Mesure, technique, décisions en attente

| Tâche | Qui | Détail |
| --- | --- | --- |
| Constater la mesure d'audience en production | D | Réception des événements `migrations_*` dans GA4, dimensions personnalisées à déclarer, projet Clarity réel à contrôler. Détail : « Mesure d'audience » et « Identités et outils tiers ». |
| Réglages Cloudflare | D | À vérifier à la main (liste dans « Après un déploiement »). |
| Chronologie : temps d'affichage | D | LCP de `/migrations/evenements` à remesurer en production. |
| Bouton « Plein écran » du mode présentation | R puis D | Absent en production (politique de sécurité du site). Décider d'une règle limitée à `/migrations/**`. |
| Fenêtre de notifications masquée dans la section | R | Décision prise par défaut le temps de la conférence : à confirmer ou à lever. |
| Bandeau de consentement | R | Décision pour tout le site, hors module ; elle conditionne les outils tiers de la section. |
| Scripts de contrôle hors dépôt | D | Le parcours automatisé de bout en bout (hors dépôt) est à réaligner sur la page actuelle. |

## 6. Sujets à ouvrir

Aucune page ne traite ces trois sujets et aucune série n'est constituée. Chacun commence par
un **recueil de sources par la rédaction** ; aucun développement avant. Point d'appui : des
données sur la réponse des pouvoirs publics sont déjà **documentées mais non affichées**
(« Section 04 : les interceptions au Sénégal » du document du module, et `complementsOIM`
dans l'instantané) — à relire avant d'ouvrir « Accords et politiques publiques ».

### Suites de la Conférence de Dakar (21/12/2026)

La conférence a sa page dans la rubrique Événements (`/evenements/conference-dakar-2026`,
doc : `docs/modules/evenements/evenements.md`). L'Observatoire, lui, n'en garde aucune trace :
la ligne d'annonce du tableau de bord a été retirée le 20/12/2026.
Seule exception : le support projeté le jour même (`/migrations/conference-dakar-2026`, voir « Présentation de la Conférence de Dakar »),
hors navigation.

À recueillir après la conférence, **avec le document ou l'enregistrement qui l'atteste** :
recommandations adoptées, engagements annoncés et par qui, accords ou conventions signés,
chiffres cités par les intervenants (jamais repris sans leur source d'origine). À décider
ensuite : une entrée dans la chronologie (`evenements.csv`), une page de synthèse, ou
l'alimentation du volet « Politiques publiques » ci-dessous.

### Accords et politiques publiques

Objet : les textes qui encadrent la migration irrégulière au départ du Sénégal (accords
bilatéraux, accords avec l'Union européenne, réadmission, migration circulaire, dispositifs
nationaux).

- À rassembler pour chaque texte : intitulé exact, parties, date de signature, état (signé,
  ratifié, en vigueur, expiré), **texte officiel ou publication qui l'atteste**.
- Règle : un accord annoncé dans la presse sans texte publié est noté « annoncé », jamais
  « signé ».
- Forme probable : une page `/migrations/politiques` (piste déjà notée dans
  [`site-dedie-pistes.md`](./site-dedie-pistes.md)), en liste datée, sans chiffre.

### Rapatriements et retours

Objet : les personnes ramenées ou revenues au Sénégal.

- Sources à instruire, **à vérifier une par une** : retours volontaires assistés (OIM),
  rapatriements annoncés par les autorités sénégalaises, éloignements publiés par les
  autorités espagnoles.
- Ces sources ne comptent pas la même chose (retour volontaire, rapatriement organisé,
  éloignement forcé) : **une série par source et par définition, jamais additionnées**, ni
  rapprochées des arrivées ou des interceptions.
- Avant tout affichage : périmètre (nationalité ou pays de départ), période, pays de
  provenance, et si la source compte des personnes ou des opérations.

## 7. Présentation de la Conférence de Dakar (ouvert le 21/12/2026)

Support de conférence distinct du tableau de bord : `/migrations/conference-dakar-2026`,
13 écrans, non indexé, hors navigation. Fonctionnement, fichiers, sources de chaque écran et
solutions de secours : [`presentation-conference-dakar.md`](./presentation-conference-dakar.md).

### À valider avant la séance

- [ ] **R** — Intervenants et répartition (`CONFERENCE_SPEAKERS`) : nom complet d'« Omar »,
      partage des écrans 3 à 8 entre Ayoba Faye et Omar.
- [ ] **R** — Titres et textes des écrans sans données (2, 10, 11, 13), phrase de fin.
- [ ] **R** — Écran 11 : qualification de chaque sujet (disponible, partiel, insuffisant,
      absent du corpus), établie par le développement d'après l'audit du 20/12/2026.
- [ ] **R + P** — Écran 9 : les quatre portraits sont ceux du bandeau du tableau de bord, dont
      la validation par le journaliste partenaire est encore attendue (§ 1).
- [ ] **R** — Titre de l'ouverture « Observatoire des migrations » (le nom officiel,
      « Observatoire des migrations irrégulières », reste en tête des écrans).
- [ ] **D + R** — Essai dans la salle : vidéoprojecteur, télécommande, plein écran, lecture du
      QR code au téléphone depuis le fond ; PDF et version hors connexion sur une clé.
- [ ] **D** — Déploiement (manuel) si la présentation doit être servie par le site ; sinon
      projection depuis le poste local ou depuis la version hors connexion.

### Données demandées à l'atelier du 20/12/2026 et non affichées

- [ ] **Départs annuels selon Caminando Fronteras** : aucune série de départs par pays n'est
      dans le corpus (les bilans intégrés portent sur les victimes). À rechercher dans les
      rapports annuels, avec la page d'origine, avant tout affichage.
- [ ] **Nationalités des personnes arrivées** : seule la nationalité sénégalaise de Frontex
      est intégrée ; les autres nationalités de la route sont à importer du même fichier.
      Octobre 2026 reste « à confirmer », novembre et décembre non publiés.

### Après la conférence

- [ ] Conserver la page comme archive (chiffres à figer) ou la retirer : procédure dans le
      document du support.
- [ ] P2 — Généraliser le format (`MigrationsDeckStage`) à d'autres présentations, parcours
      éditoriaux personnalisés.

## 8. Plus tard

Chantiers documentés mais non décidés — formulaire de signalement, recherche de personnes,
circuit de validation, automatisation, collections Directus, cartographie historique, wolof,
site indépendant : [`site-dedie-pistes.md`](./site-dedie-pistes.md). Récit immersif :
[`la-traversee.md`](./la-traversee.md).
