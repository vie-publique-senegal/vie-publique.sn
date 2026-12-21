# La Traversée — récit documentaire interactif (projet)

> **Statut : projet, rien n'est développé.** Ce document remplace l'onglet « La Traversée » du
> cahier des charges partagé (Google Docs) depuis le 19/12/2026 : on itère désormais ici.
> Le contenu repris du CDC est un **brainstorm** : chaque choix y est une proposition, à
> confirmer ou à remplacer dans le [journal](#journal-des-décisions).
>
> Les règles de la section (données, lieux, portraits, identités, robustesse) sont dans
> [`observatoire-migrations.md`](./observatoire-migrations.md) et dans `CLAUDE.md`. **Elles
> font foi** : La Traversée ne crée aucune exception.
>
> ⚠️ Ce dépôt est destiné à être ouvert. Ne rien y écrire de ce qui doit rester privé :
> coordonnées, contacts familiaux, accords, pièces sensibles, médias non autorisés. Ici, on
> désigne les personnes de l'équipe par leur rôle.

## Intention

La carte montre d'où partent les pirogues. Elle ne dit rien du moment où la côte disparaît,
ni de l'attente des proches. La Traversée raconte une traversée **depuis un récit documenté**,
avec, si les sources le permettent, deux points de vue : à bord et à terre.

- Le visiteur choisit où porter son regard et qui écouter. **L'issue du récit ne dépend
  jamais de ses gestes.**
- C'est un récit documentaire, pas un jeu : pas de score, de chronomètre de survie, de jauge
  de soif, de récompense, ni d'issue aléatoire.
- La personne qui témoigne garde la maîtrise de son histoire : elle relit le montage avant
  toute diffusion.

Référence de mise en scène : [CARNE y ARENA, PHI Studio](https://phi.ca/fr/studio/projets/carne-y-arena/).

## Ce que les prototypes ont appris

Deux prototypes, réalisés par Ousmane Barry (équipe Vie Publique) :
[première version](https://traversee-atlantique-sn.obarry.chatgpt.site/) ·
[version « Grande Pirogue »](https://traversee-grande-pirogue.obarry.chatgpt.site/)
(parcours en dix étapes, environ six minutes).

**À conserver**
- La vue à hauteur de passager, le changement de lumière et la liberté de regarder autour de
  soi : on se sent tout de suite présent.
- Le découpage en chapitres, avec un descriptif à chaque étape (retour très positif de la
  partenaire de collecte).
- Les sources accessibles à tout moment et la lecture automatique pour la projection.
- Les trois entrées de la seconde version : le témoin, « Familles », « Repères ».

**À corriger**
- **La mini-carte qui avance au fil des chapitres.** Yenne, Bargny et Saint-Louis renvoient à
  des événements distincts : le visiteur croit suivre une seule pirogue. La progression ne
  doit suivre que les chapitres ; chaque événement se situe sur une carte indépendante, avec
  sa date.
- **Les quatre pays.** Ils suggèrent quatre récits, alors que les chiffres régionaux sont
  communs. On commence par un seul récit sénégalais documenté ; les autres pays restent sur la
  carte de contexte tant qu'on n'a pas de récit propre à chacun.
- **Les éléments empruntés.** Les 350 silhouettes sont illustratives, et le geste d'écoper
  vient d'un autre récit. Il faut le signaler au moment concerné, ou retirer ces éléments d'un
  parcours individuel. Pas d'effectif précis représenté sans preuve.
- **La voix.** Jamais de voix de synthèse attribuée à un témoin.
- **Le passage avec les familles.** Dire dès la bascule que les familles présentées par le
  CICR en 2017 racontent **d'autres voyages**.

### Audit du code (V3, dépôt `vie-publique-senegal/migration-la-traversee`, 20/12/2026)

- **Technique** : HTML, CSS et JavaScript sans dépendance ni compilation (`dist/`, environ
  2,2 Mo). Le rendu se fait en **Canvas 2D, pas en WebGL** : mer, ciel et pirogue sont
  calculés par le code. On évite donc les pannes de WebGL, mais la mer est calculée pixel par
  pixel, ce qui charge le processeur (à tester sur une borne et sur un téléphone modeste).
- **Médias** : deux seulement, `atlas.webp` (carte, 1,4 Mo) et `ocean.mp3` (son). **Leur origine
  est à documenter** ; tout le reste est généré par le code.
- **Déjà bien** : version texte du récit dans `sources.js`, sources liées à chaque étape,
  mention « Reconstitution », respect de `prefers-reduced-motion`, navigation au clavier,
  aucune mesure d'audience, aucun appel réseau en dehors des liens.
- **Écarts avec les règles de ce document** :
  - la lecture vocale (`speechSynthesis`) lit en voix de synthèse les étapes « Djiby Sy »,
    citations comprises : c'est une voix de synthèse attribuée au témoin ;
  - les 350 silhouettes (« nombre illustratif ») et le geste d'écoper, emprunté à un autre
    récit, restent dans le parcours individuel ;
  - les routes Gambie, Mauritanie et Maroc présentent des récits génériques ;
  - les chiffres (23 023 arrivées en 2020, 46 embarcations, 9 000 départs, 38 bateaux
    disparus…) **ne viennent pas de l'instantané de l'Observatoire** : c'est une seconde
    source de chiffres ;
  - le mode guidé fait alterner toutes les 12 s le récit de Djiby Sy et les portraits du CICR
    (2017, d'autres voyages), ce qui peut suggérer un lien entre eux ;
  - `localStorage` garde l'étape atteinte : sur une borne partagée, le visiteur suivant
    reprendrait là où s'est arrêté le précédent ;
  - les liens externes s'ouvrent dans un nouvel onglet : sur une borne, c'est une sortie vers
    le navigateur.

### État du prototype corrigé (20/12/2026)

Branche locale `conference-bornes` du dépôt `migration-la-traversee` (non poussée, à relire).
Décisions appliquées :

- **un seul récit**, le parcours sénégalais ; les routes Gambie, Mauritanie et Maroc sont retirées ;
- **aucun chiffre dans la scène** : seuls les chiffres validés du tableau de bord sont
  autorisés, et aucun de ceux du prototype n'y figurait. Les étapes concernées n'ont plus de
  « repère » ;
- **lecture vocale désactivée**, geste d'écoper retiré ;
- **mentions à l'écran** : « Scène reconstituée · silhouettes illustratives » pendant le récit,
  « Portrait du CICR · sans lien avec le voyage de Djiby Sy » sur les portraits de familles,
  « Prototype en cours de validation » et thèmes sensibles sur l'accueil ;
- **mode borne** (`?borne=1`, scripts `borne.sh` / `borne.bat`) : retour à l'accueil après 90 s
  sans contact, liens neutralisés (la source s'affiche sur place), pas de reprise de session,
  fonctionnement hors connexion ;
- **tailles d'écran contrôlées** (Chrome, et WebKit sur trois tailles) : téléphone 360, 390 et
  430 px, téléphone en paysage, tablette en portrait et en paysage, ordinateur de 1366 à
  1920 px, borne verticale 1080 × 1920, 4K. Aucune erreur de script, aucun débordement.

Reste à faire : origine et droits de `atlas.webp` et `ocean.mp3` ; accord et relecture du
témoin ; essai sur le matériel réel des bornes (charge du processeur) ; l'alternance guidée
entre le récit et les portraits du CICR reste à arbitrer (la mention est en place).

## Règles de publication (non négociables)

**Éditorial**
- À l'écran, toujours distinguer **témoignage**, **reconstitution** et **donnée sourcée**.
  Mention « Scène reconstituée » dès l'entrée d'une scène.
- Voix, traductions, autorisations et conditions d'anonymat validées avec les participants ;
  montage relu par des personnes concernées.
- Deux témoignages ne sont liés **que si le lien est établi**. Sinon, chaque voix est
  présentée séparément, avec son contexte.
- **Quand le récit s'arrête, la reconstitution s'arrête aussi.** On distingue durée
  annoncée, durée vécue et dernière nouvelle connue.
- « Habituellement » ou « en moyenne » seulement pour des séries comparables. Un témoignage
  décrit **un** voyage.

**Données** (mêmes règles que le tableau de bord)
- Départs, disparitions et arrivées ne concernent pas la même population : on ne les met
  jamais dans une même image.
- Décès ≠ disparition, et ni l'un ni l'autre ne se déduit.
- Tout chiffre a sa période, sa route et sa source.

**Identités et outils tiers** (complément au CDC)
- Une page qui nomme un témoin suit la règle des fiches de portrait
  (`shared/migrations-privacy.ts`) : **aucun nom transmis à GA4, Clarity ou au pixel Meta**,
  et un titre générique pour la mesure d'audience.
- Indexer le nom d'un témoin suppose son accord explicite.

**Accès**
- Le récit est lisible **sans 3D, sans son, sans JavaScript**.
- Sous-titres, son facultatif, caméra stable, version à mouvement réduit, navigation au
  clavier.
- Commandes toujours visibles pour suspendre ou quitter le récit.
- Thèmes sensibles et durée annoncés avant de lancer la scène.

## Choisir le récit de la V1

Le premier récit envisagé (Djiby Sy, CQFD 2021) **peut être revu ou remplacé** (19/12/2026).
On retient un seul récit pour la V1, d'après trois critères :

1. **la qualité des sources** : on peut suivre le trajet dans le temps ;
2. **l'accord** de la personne, ou de ses proches ;
3. **la possibilité de faire relire** le montage.

### Pistes

| Piste | Ce qu'elle permet | Limite |
| --- | --- | --- |
| **Traversée racontée par un survivant** (ex. Djiby Sy) | Le point de vue « à bord » est documenté de première main | Total de passagers souvent incertain ; vérifier que le témoin peut être recontacté pour l'accord et la relecture |
| **Pirogue disparue, traversée bien documentée** (enquêtes de presse, derniers messages, proches, éventuelle découverte de l'embarcation) | Récit fort, ancré dans des faits publiés ; le point de vue « à terre » (l'attente) devient central | **Personne ne peut raconter le voyage depuis la pirogue** : la reconstitution s'arrête à la dernière nouvelle connue. Le reste est vécu à terre, ou établi par l'enquête, avec sa date. Les proches doivent donner leur accord |
| **Traversée filmée par un passager** (ex. la vidéo de Cheik Kane citée par El País, 2025) | Des images réelles du voyage | Droits, autorisation de la personne filmée et des autres passagers ; vidéo pas encore visionnée |

Une pirogue disparue colle bien à l'intention « à terre, les familles attendent ». Elle demande
la plus grande retenue : **aucun décès déduit d'une disparition**, aucune scène inventée après
la dernière nouvelle, et aucune hypothèse d'enquête présentée comme un fait.

### Ce qu'il faut noter pour chaque histoire

- Lieu et période du départ, temps d'attente avant le départ.
- Jours et nuits en mer, moment du secours ou de l'arrivée, ce qui se passe ensuite. Si la
  pirogue est disparue : dernière nouvelle connue, sa date, qui l'a reçue.
- Type de pirogue, taille, nombre de personnes au départ et au secours (en précisant :
  annoncé, estimé ou établi), places assises, objets, vêtements, sons, gestes.
- Ce qui revient dans les témoignages : sommeil, froid, soif, mal de mer, solidarité, liens
  avec les proches.

## Collecter les sources (y compris les reportages vidéo)

De nombreux reportages de grands médias (diffusés notamment sur YouTube) documentent des
traversées et des disparitions. On peut les **recenser et les exploiter comme sources
documentaires**, avec quatre garde-fous :

1. **On cite, on ne republie pas.** Un reportage sert à établir des faits (dates, lieux,
   déroulé, paroles publiées). Reprendre un extrait, une image ou un son demande
   l'autorisation de l'ayant droit. Si une scène 3D s'inspire d'une image, il faut aussi une
   autorisation d'adaptation.
2. **Une personne filmée n'a pas consenti à notre récit.** Ses nom, visage et paroles ne
   passent dans La Traversée qu'avec son accord, ou celui de ses proches, recueilli par la
   partenaire de collecte. Ces personnes n'entrent pas non plus dans les portraits : les
   fiches suivent leur propre validation.
3. **Pas de collecte sur les réseaux sociaux** : on prend les reportages des médias, pas les
   publications ni les commentaires de particuliers. C'est la règle de la section.
4. **Un reportage n'est pas une série statistique.** Un chiffre cité dans un reportage n'entre
   pas dans les données de l'Observatoire. Il peut orienter vers la source d'origine.

### Registre des sources

À tenir dans ce document. Les coordonnées, contacts et pièces sensibles restent hors du dépôt.

| Réf. | Média · date | Lien | Minutage | Ce que la source établit | Ce qu'elle ne dit pas | Usage permis | Statut |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | CQFD · 2021 | [Du Sénégal aux Canaries](https://cqfd-journal.org/Du-Senegal-aux-Canaries-Quand-la?debut_meme_rubrique=3) | — | Récit de Djiby Sy : 17 jours d'attente avant le départ, montagnes aperçues après quatre jours et quatre nuits, puis le secours | Pas de total certain de passagers | Référence de travail | À relire |
| S2 | El País · 22/08/2025 | [Del infierno del cayuco…](https://elpais.com/espana/2025-08-22/del-infierno-del-cayuco-a-la-gloria-de-la-pasarela.html) | — | Mentionne une vidéo tournée par Cheik Kane pendant le voyage | Vidéo non visionnée | À demander : consultation, qui peut autoriser un extrait | À instruire |
| S3 | CICR · 2017 | [Portraits de familles de migrants sénégalais portés disparus](https://www.icrc.org/fr/document/portraits-de-familles-de-migrants-senegalais-portes-disparus) | — | L'attente à terre | La situation actuelle des familles | Référence de travail ; dater le témoignage | À vérifier avant toute nouvelle publication |

Valeurs de « Usage permis » : *référence de travail* (on lit, on cite) · *extrait diffusable*
(autorisation obtenue) · *adaptation 3D autorisée*. Les séries de comparaison (OIM, HCR,
secours, avec effectifs et méthode) sont séparées par zone de départ, période et type
d'embarcation.

## Collecte documentaire du 20/12/2026

Trois recherches menées le 20/12/2026 pour passer d'un récit centré sur une personne à un récit
fondé sur des **traversées réelles documentées**, et pour représenter la mer, la pirogue et la
vie à bord sans rien inventer.

**Statut des citations.** Sauf mention « lu en entier », les pages ont été lues par un outil
qui en restitue des extraits : chaque chiffre repris dans le récit doit être **relu sur la page**
avant usage. Sites non lus (refus d'accès) : OIM, BBC, The Guardian, article d'origine de l'AP,
instructions nautiques. Un fait du récit entre d'abord dans les données de l'Observatoire
(fiche d'événement, source, validation) : La Traversée n'affiche aucun chiffre que le tableau de
bord n'a pas.

### Événements candidats

| Événement | Ce qui est publié | Sources principales | Niveau | Ce qui manque |
| --- | --- | --- | --- | --- |
| **Fass Boye → large de Sal (Cap-Vert), 10 juillet – 14 août 2023** | 101 personnes à bord ; carburant épuisé vers le 10ᵉ jour ; 36 jours en mer ; secourue par un navire de pêche ; bilan OIM en trois catégories : 38 rescapés, 7 corps, 56 personnes portées disparues | [Ministère sénégalais, repris par Dakaractu](https://www.dakaractu.com/Immigration-irreguliere-Sur-une-embarcation-de-101-passagers-qui-a-quitte-Fass-Boye-Thies--38-ont-ete-secourus-MAESE_a237032.html) · [reconstitution de l'AP, reprise](https://www.tribuneindia.com/news/world/hallucinations-thirst-and-desperation-how-migrants-endured-36-days-at-sea-573145) · [Al Jazeera](https://www.aljazeera.com/news/2023/8/16/dozens-feared-dead-after-boat-capsizes-off-cape-verde) | Fort | Taille de la pirogue, eau et carburant embarqués, position, vidéos |
| **Bargny → Nouadhibou, 19 – 28 novembre 2026** (fiche EVT-006) | Départ vers 17 h ; 395 personnes selon la mairie ; eau épuisée au 5ᵉ jour ; environ dix jours en mer ; secourue par les garde-côtes mauritaniens ; bilans divergents | [AFP, reprise par Le360](https://afrique.le360.ma/societe/migration-au-senegal-un-survivant-raconte-sa-traversee-maudite-hante-par-219-morts-en-mer_V5OC36DJURFMVIQ3ACCHVYYWLE/) (lue en entier) · [Maghreb Émergent](https://maghrebemergent.news/fr/mauritanie-jusqua-224-morts-ou-disparus-parmi-les-passagers-dune-pirogue-partie-du-senegal/) | Fort, bilan non stabilisé | Bilan d'État, communiqués mauritanien et OIM d'origine |
| **Joal → embouchure de Saint-Louis, 21 – 28 février 2024** | « Environ 300 personnes » ; eaux marocaines atteintes, capitaine perdu, demi-tour, naufrage sur un banc de sable ; 24 puis 26 corps | [AFP via VOA](https://www.voaafrica.com/a/at-least-24-migrants-die-as-boat-sinks-off-senegal/7508047.html) · [Seneweb](https://www.seneweb.com/fr/news/Societe/pirogue-echouee-a-saint-louis-le-bilan-p_n_434279.html) | Moyen | Nombre à bord, rescapés, disparus |
| **Arrivées à La Restinga (El Hierro), 13-14 novembre 2026** | Depuis Yenn : 122 personnes, 5 jours ; depuis Kayar : 148 personnes, 6 jours ; heure d'arrivée et navire de secours | [Diario de Avisos (EFE)](https://diariodeavisos.elespanol.com/2026/11/el-hierro-cayucos/) ; autre cas : [Saint-Louis → La Restinga, août 2021, 117 personnes, 6 jours](https://rtvc.es/llega-a-el-hierro-un-cayuco-con-117-personas-que-partio-de-senegal/) | Moyen | Aucun témoignage, aucune condition de mer |
| **Mbour, 8 septembre 2024** | Chavirement à 4 km de la côte ; bilan officiel suivi jour par jour (40 corps, 4 rescapés au 14/09) ; volet judiciaire | [Marine nationale via Senego](https://senego.com/naufrage-au-large-de-mbour-39-corps-sans-vie-decouverts-les-recherches-se-poursuivent-marine-nationale_1743508.html) · [Al Jazeera](https://www.aljazeera.com/amp/news/2024/9/10/death-toll-from-boat-that-capsized-off-senegal-rises-to-26) | Moyen (départ et surcharge, pas la haute mer) | Nombre à bord, disparus jamais chiffrés |

**Écartés du récit sénégalais** (départ de Mauritanie ou de Gambie selon les sources) : naufrage
d'El Hierro du 28/09/2024, pirogues retrouvées à Tobago (2021) et au Pará (2024), arrivée du
10/09/2026 à El Hierro. **Peu utilisables comme trajet** : pirogue à la dérive au large de Dakar
(22/09/2024, 30 corps, provenance jamais publiée), Lompoul (novembre 2026, pas de récit de la
traversée), Mbour (octobre 2020, « 140 morts » obtenu par soustraction par l'OIM).

**Règle de lecture des bilans.** Les disparus ne sont chiffrés que pour Fass Boye. Ailleurs les
sources passent de « à bord » à « morts » par soustraction : à présenter comme tel, jamais
comme un décompte.

### La pirogue et la vie à bord

| Élément | Ce que disent les sources | Solidité |
| --- | --- | --- |
| Distance et durée | 1 400 à 1 800 km en 8 à 15 jours ([urgentistes de l'hôpital d'El Hierro, 2024](https://www.reue.org/wp-content/uploads/2025/11/01-02.pdf), lu en entier) ; « une semaine », « 6 à 12 jours sans incident » selon la presse | Bonne |
| Longueur | « Une vingtaine de mètres » ([AFP, 2023](https://www.dakaractu.com/Les-pecheurs-du-Senegal-pris-dans-le-grand-courant-des-migrations_a240652.html)), « environ 23 mètres » (France Télévisions, 2026, via reprise) ; 18 à 30 m dans des sources de 2006-2010 | Presse seulement |
| Aspect | Bois ; peintes de couleurs au départ du Sénégal et de Gambie, blanches en Mauritanie ([elDiario.es, 2022](https://www.eldiario.es/canariasahora/migraciones/principio-pateras-llegan-canarias_1_8762469.html)) | Presse |
| Personnes à bord | Fourchette de presse « 100 à 150, parfois 200 » ; cas datés de 42 à 395 personnes | Bonne sur les cas, faible sur la fourchette |
| Entassement | Immobilité, impossibilité de se déplacer, absence de gilets (source médicale d'El Hierro) ; départ par petites pirogues de 10 à 15 personnes vers la grande (BBC Africa Eye, 2024, via reprise) | Bonne |
| Eau et vivres | Épuisés au 3ᵉ ou au 5ᵉ jour dans plusieurs récits concordants, puis eau de mer | Bonne |
| État à l'arrivée | Déshydratation, hypothermie, infections de la peau, brûlures par le mélange carburant et eau de mer, lésions dues à l'immobilité | Bonne (source médicale) |
| Arrivée à La Restinga | Tri sanitaire au quai, réhydratation progressive, vêtements secs ; hôpital à 45 minutes, 30 lits | Bonne |
| Prix | Fourchettes publiées de 200 000 à 600 000 francs CFA, 600 euros, 1 000 dollars ; [Mixed Migration Centre, 2026](https://mixedmigration.org/wp-content/uploads/2026/05/443_Evidence-from-the-Atlantic-Route.pdf) (lu en entier) | Jamais à moyenner |

**Non documenté, donc schématique dans la scène** : largeur, pont, abri ou bâche ; puissance des
moteurs (une seule valeur : 60 CV, 2026) ; carburant et eau embarqués ; vitesse réelle ; route
suivie et distance à la côte ; boussole ou téléphone satellite à bord.

### La mer et le ciel

| Élément | Valeur publiée | Source |
| --- | --- | --- |
| Houle au large de Saint-Louis | Hauteur moyenne 1,32 m ; 86 % des hauteurs entre 0,75 et 1,75 m ; période moyenne 7,56 s ; maximum de la série 3,92 m ; extrêmes en hiver, surtout en février | [Dramé et al., 2024](https://discovery.ucl.ac.uk/10208065/1/Drame%20et%20al%202024.pdf) (1940-2023, lu en entier) |
| Houle par côte et par saison | Grande Côte 1 à 1,2 m, Dakar 1,2 à 1,4 m, Petite Côte environ moitié moins ; hiver et printemps ≈ 1,6 m, automne ≈ 1,4 m, été ≈ 1,2 m ; provenance nord-ouest | [Samou et al., 2023](https://www.mdpi.com/2073-4433/14/7/1142) |
| Approche des Canaries | Bouée de Gran Canaria (1997-2026) : classes de hauteur les plus fréquentes 1 à 1,5 m (35 %) et 1,5 à 2 m (30 %) ; plus de 3 m dans environ 3 % des cas sur l'année ; provenance nord à nord-est | [Puertos del Estado](https://bancodatos.puertos.es/BD/informes/medios/MED_1_2_2442.pdf) (lu en entier) |
| Courant des Canaries | Large de 1 000 km, lent (10 à 30 cm/s), vers le sud toute l'année, au plus faible en automne ; tourne vers l'ouest vers 15° N | [Université de Miami](https://web.archive.org/web/2022id_/https://oceancurrents.rsmas.miami.edu/atlantic/canary.html) |
| Dérive | Sans moteur, courant et vent poussent vers l'Amérique ; six à huit mois jusqu'aux Caraïbes ; vents plus calmes en septembre-octobre | [BBC Mundo, 2024, avec un océanographe](https://www.lanacion.com.ar/el-mundo/la-peligrosa-corriente-que-arrastra-hasta-el-caribe-a-migrantes-que-intentan-llegar-a-las-canarias-nid16012024/) (presse) |
| Température de l'eau | Eaux d'upwelling vers 18 à 20 °C en hiver au large du Sénégal et de la Mauritanie ; refroidissement de septembre à début mars | [Menna et al., 2015](https://pagesperso.locean-ipsl.upmc.fr/ala/Publications/Mennaetal_accepted_BGTA15.pdf) · [Faye et al., 2015](https://www.frontiersin.org/articles/10.3389/fphy.2015.00076/pdf) |
| Seuils d'alerte au Sénégal | Houle « pouvant atteindre ou dépasser 2,5 mètres » (ANACIM, reprise de presse, 2025) | [Ndarinfo](https://www.ndarinfo.com/Alerte-a-une-houle-dangereuse-a-partir-de-mercredi_a40718.html) |

Les valeurs de houle viennent de points, de périodes et de modèles différents : **ne pas les
moyenner**. **Non trouvé** : vent chiffré mois par mois, conditions au large de la Mauritanie et
du Sahara occidental, température de l'air en mer de jour et de nuit, visibilité sous la brume de
poussière, obscurité et lune, densité du trafic maritime, explication publiée de la « période
favorable » de l'automne (presse seulement).

**Conséquence pour la scène.** La météo habituelle d'une saison n'est pas la météo d'un drame.
La mer simulée s'affiche soit comme « conditions habituelles de la saison » (valeurs ci-dessus),
soit d'après ce que les sources disent des jours du récit (« mauvais temps au cinquième jour »),
soit d'après des données océanographiques relevées aux dates et positions connues, à chercher
(Copernicus Marine, bouées de Puertos del Estado).

### Documentaires à transcrire

| Titre | Média · date | État |
| --- | --- | --- |
| « Dark Waters: Africa's Deadliest Migration Route » | BBC Africa Eye · octobre 2024 · 52 min | Lien YouTube repéré, non vérifié |
| « Sénégal : l'exode des pêcheurs » | ARTE Reportage · 10/11/2023 · 25 min | Lien vidéo non trouvé |
| Reportage du 20 heures sur une traversée depuis le Sénégal | France Télévisions · décembre 2026 | Connu par une reprise seulement |

Aucune traversée du Sénégal aux Canaries filmée de l'intérieur par un journaliste n'a été
trouvée. On cite ces documentaires et on y renvoie ; ni leurs images ni leur son ne sont repris
sans accord du média.

## Parcours proposé (à tester, environ 3 minutes)

1. **La côte s'éloigne.** Depuis la pirogue, se retourner pour voir le rivage. Quelques
   secondes du récit. Mention « Scène reconstituée » dès l'entrée.
2. **À bord / À terre.** Au même moment du récit, passer du bruit de la mer au silence d'une
   pièce où un proche attend. Seulement si les deux témoignages sont liés ; sinon, deux voix
   séparées.
3. **La nuit.** Quelques secondes sans texte, puis des lumières.
4. **Des familles attendent.** Un proche prend la parole, avec son accord. Deux choix :
   « Découvrir les portraits » et « Consulter le bilan humain ». On laisse au public le temps
   de choisir, y compris en lecture automatique.

Accueil de l'expérience, à tester : « La Traversée », puis « Au large, la côte disparaît. À
terre, les familles attendent. » Deux boutons : « Commencer le récit » et « Lire la version
texte ».

### Points à arbitrer

- **« 635 vies », une lumière par personne.** Le CDC en fait le moment à préserver. Le risque :
  c'est une visualisation de données placée **dans une reconstitution**, sans les garde-fous du
  tableau de bord. Elle devient aussi une seconde source du bilan à tenir à jour. *Proposition :*
  garder la nuit et les lumières **sans les compter**, puis renvoyer explicitement vers le bilan
  humain (section 01), qui reste l'unique source du chiffre. Si on garde le chiffre : il faut
  vérifier le nombre de points et afficher la période, la route et la distinction décès /
  disparitions, au même rythme que la phrase explicative.
- **Deux points de vue dès la V1 ?** Le lien entre deux témoignages est rarement établi.
  *Proposition :* une seule voix en V1 ; le point de vue « à terre » en V2, sauf si le récit
  retenu les documente tous les deux (cas de la pirogue disparue).

## Intégration dans l'Observatoire

| Proposition du CDC | Objection | Alternative proposée | Statut |
| --- | --- | --- | --- |
| Page dédiée `/migrations/traversee` | — Bonne décision : adresse partageable, dépendances lourdes isolées, version texte indexable | Garder. Ajoute une cinquième page générale : `CLAUDE.md` et la doc du module seront à mettre à jour à la création | Proposé |
| Lien dans le menu « Explorer » | Ce menu mène aux **sections** du tableau de bord ; y mettre une page de récit le brouille | Entrée à côté de « Les visages du drame » (même famille : le récit humain) | À arbitrer |
| Aperçu fixe en fin de section 01 (« Découvrir La Traversée · 3 min ») | Juste après des chiffres sourcés, une reconstitution se lit comme leur illustration | Aperçu **après le bandeau « Les visages du drame »**, ou en fin de page | À arbitrer |
| Lien discret dans la vue « Route atlantique » de la carte | — | Garder | Proposé |
| Au retour, retrouver la section et les filtres | — | Garder (restauration de position native de Nuxt) | Proposé |
| *(absent du CDC)* Mode présentation | Pour la salle, il faut un accès direct au récit en lecture automatique | Entrée « Présenter ▾ » à deux choix : « Le tableau de bord » / « La Traversée · 3 min » ; seulement une fois la page publiée | À arbitrer |

Accueil du tableau de bord (CDC) : tester le titre avec « Le drame migratoire » en blanc cassé
et « sur la route des Canaries » en italique sable ; garder les deux boutons et la visibilité
des premiers chiffres. La grande composition en plein écran est réservée à La Traversée.

## Technique

**Principe proposé : la version légère est le produit, la 3D un enrichissement.** Le CDC exige
déjà une version complète sans WebGL ni JavaScript. On la conçoit donc en premier : chapitres,
images optimisées, transcriptions, sources, mentions archive / reconstitution. La 3D en temps
réel ne se garde que si regarder autour de soi **apporte une information**. Sinon, une courte
vidéo précalculée au même cadrage suffit.

- **Page isolée** `/migrations/traversee`, layout `migrations`. Le récit est d'abord local,
  structuré en chapitres (dates, textes, médias, sources, mentions de reconstitution). Il ne
  passe dans Directus qu'une fois la structure stabilisée.
- **Premier affichage** : image fixe et texte du récit, rendus côté serveur. La 3D se charge
  **après une action du visiteur**, et la version légère reste visible jusqu'à ce que la
  première scène soit prête.
- **Le tableau de bord ne charge aucun média 3D** : liens par `MigrationsNavLink`
  (`prefetch-on="interaction"`), scène importée à la demande (même logique que `d3-zoom`).
- **Repli** : un bouton « Version légère » à chaque étape, et `?compat=1` sans WebGL ni
  ressource 3D. Si le chargement échoue ou si le contexte graphique est perdu, on revient à la
  version légère **au chapitre en cours**, avec une possibilité de relancer.
- **Robustesse** : mêmes règles que la section (pas de `mask-composite`, longueurs explicites,
  `svh` / `dvh` avec repli `vh`).
- **Moteur** : Three.js avec un modèle GLB léger. Blender seulement si la coque, les bancs ou
  les postures manquent de justesse.
- **Mesure d'audience** : un événement dans la liste fermée (`migrations_traversee_start`, à
  documenter), sans nom ni identifiant de témoin, sans mesure en continu.
- **Reprise du prototype** : Ousmane Barry fait partie de l'équipe, son code peut donc être
  repris. Restent à vérifier l'**origine et les droits de chaque média** (modèles 3D, textures,
  sons, images) et les sources de chaque scène. Un média sans origine claire est remplacé.

**Essai avant production** : monter d'abord 45 secondes autour de la bascule à bord / à terre.
Tester sur téléphone, en connexion limitée et sur vidéoprojecteur. Demander ensuite au public
ce qui est reconstitué, à qui se rapporte le bilan, et ce qu'il a appris du témoin et ce
qu'ont ajouté les auteurs.

## Supports de diffusion

Une seule source pour le récit (chapitres, textes, sources, mentions), déclinée en trois sorties :

| Support | Contexte | Exigences propres |
| --- | --- | --- |
| **Site** (`/migrations/traversee`) | Téléphone, tablette, ordinateur | Version légère d'abord, 3D à la demande, gestes tactiles (glisser pour regarder autour de soi), portrait et paysage, réseau lent |
| **Bornes tactiles** (conférence) | Écrans tactiles en libre accès, souvent sans surveillance | Mode borne : écran d'attente en boucle, retour automatique à l'accueil après inactivité, aucune sortie possible vers le reste du site ni le navigateur, grandes zones tactiles, aucune saisie, fonctionnement **hors connexion** (copie locale), son au casque ou sous-titres, mesure d'audience désactivée |
| **Diffusion** (salle, direct télévisé, réseaux) | Lecture linéaire, sans interaction | Vidéo 16:9 Full HD sous-titrée en français (et en wolof si la voix l'est), mentions « Scène reconstituée » et sources incrustées, durée courte (60 à 90 s), droits vérifiés pour chaque média diffusé |

La vidéo de diffusion sert aussi de **secours** pour la salle et les bornes.

## Vérifications avant une démonstration

Contexte : lors du direct de Walf TV du 15/12/2026, seule une bande de la carte d'accueil était
visible. Le public doit pouvoir suivre tout le récit, même si la 3D ne s'affiche pas.

- Téléphone peu puissant, réseau lent, sans accélération graphique, puis écran externe en
  720p et 1080p.
- Panne simulée en cours de récit : reprise au bon chapitre, lecture sans son.
- Vérifier sur des captures que la scène est visible et bien cadrée.
- Régie : les deux liens (normal et `?compat=1`), une **vidéo locale Full HD sous-titrée de
  60 à 90 s**, un **PDF des écrans clés**, et une lecture hors connexion testée sur le poste
  de diffusion.

## Conférence de Dakar (décembre 2026)

Décision proposée par le CDC (15/12/2026) : collecte documentaire et essai technique de 45 s en
parallèle ; pour la conférence, une démonstration courte, relue et testée. **Si les sources ou
les accords manquent, la maquette reste interne et le tableau de bord est présenté seul.**

Proposition complémentaire (19/12/2026) : si on montre quelque chose, c'est un **prototype
annoncé comme tel** (« en cours de validation avec les témoins »), lancé par lien direct ou par
la vidéo locale, **sans page publique ni lien dans l'en-tête**.

## Questions ouvertes

- Quel récit pour la V1 : Djiby Sy, une autre traversée racontée, ou une pirogue disparue
  documentée ? Qui peut donner l'accord et relire ?
- Quels reportages recenser en premier (médias, années, routes) ? Qui tient le registre ?
- Peut-on enregistrer une voix en wolof, avec des sous-titres en français ?
- Quelle partie du prototype peut être reprise ? Comment garantir une lecture fluide sur
  mobile ?
- Faut-il garder le chiffre du bilan dans la scène de la nuit (voir « Points à arbitrer ») ?
- Où placer l'accès : à côté des « Visages », dans « Explorer », dans « Présenter » ?
- Faut-il indexer la page, et donc le nom du témoin ?

## Journal des décisions

| Date | Décision ou proposition | Raison |
| --- | --- | --- |
| 13/12/2026 | Proposition initiale (CDC) : récit à deux points de vue, page dédiée, parcours de 3 minutes | Raconter ce que la carte ne montre pas |
| 15/12/2026 | Proposé (CDC) : collecte et essai de 45 s en parallèle ; maquette interne si sources ou accords manquent | Calendrier de la conférence |
| 16/12/2026 | Proposé (CDC) : récit accessible dès l'ouverture, version légère et `?compat=1`, repli au chapitre en cours | Incident d'affichage pendant le direct de Walf TV |
| 19/12/2026 | Documentation déplacée du Google Docs vers ce fichier | Centraliser et itérer dans le dépôt |
| 19/12/2026 | Le récit de la V1 est ouvert : Djiby Sy peut être revu ou remplacé (piste « pirogue disparue documentée ») ; recensement des reportages de grands médias comme sources | Choisir l'histoire la mieux documentée et la plus faisable à faire valider |
| 20/12/2026 | Trois supports : site (téléphone, tablette, ordinateur), bornes tactiles à la conférence, diffusion vidéo envisagée. Le prototype est repris (Ousmane Barry fait partie de l'équipe) | Usage prévu à la conférence |
| 20/12/2026 | Prototype corrigé : récit sénégalais seul, lecture vocale désactivée, uniquement les chiffres validés du tableau de bord (donc aucun dans la scène), mentions à l'écran, mode borne. Intégration au site (`/migrations/traversee`) après la conférence | Décisions de la rédaction ; ne pas toucher au dépôt de production avant la conférence |
| 20/12/2026 | Le récit s'oriente vers des **traversées réelles documentées** (drames, sauvetages, arrivées) plutôt que vers un seul profil ; collecte documentaire consignée (événements, pirogue et vie à bord, mer et ciel). La version de la conférence reste le prototype actuel | Lever la dépendance à l'accord d'une personne, s'appuyer sur les fiches d'événement de l'Observatoire ; la vérification ne peut pas être bâclée avant le 21 décembre |
