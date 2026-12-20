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

Deux prototypes, réalisés par Ousmane Barry :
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
  humain (section 03), qui reste l'unique source du chiffre. Si on garde le chiffre : il faut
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
| Aperçu fixe en fin de section 03 (« Découvrir La Traversée · 3 min ») | Juste après des chiffres sourcés, une reconstitution se lit comme leur illustration | Aperçu **après le bandeau « Les visages du drame »**, ou en fin de page | À arbitrer |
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
- **Reprise du prototype** : demander à Ousmane Barry le code exportable, les médias, les
  dépendances, les conditions de réutilisation et les sources par scène. Tant que ce n'est pas
  réglé, on part du principe qu'**on recrée** une scène à partir de références autorisées.

**Essai avant production** : monter d'abord 45 secondes autour de la bascule à bord / à terre.
Tester sur téléphone, en connexion limitée et sur vidéoprojecteur. Demander ensuite au public
ce qui est reconstitué, à qui se rapporte le bilan, et ce qu'il a appris du témoin et ce
qu'ont ajouté les auteurs.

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
