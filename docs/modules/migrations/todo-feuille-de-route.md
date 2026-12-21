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
| Contrôler le HTML de production après déploiement | D | `npm run migrations:seo-verifier`, `curl -A facebookexternalhit`, un seul `<h1>`, adresse canonique. À refaire à chaque déploiement. Dernier passage : 21/12/2026 après la mise en ligne de la stabilisation P0 (commit `360474f0`), tous les contrôles passent. |
| Image de partage | D | À refaire : elle date du 13/12/2026 et l'ouverture a changé depuis (version unique le 14/12, ordre des chiffres clés le 20/12). |
| Essais sur de vrais appareils | D + R | iPhone, Android, navigateurs intégrés (WhatsApp, Facebook), lecteur d'écran, projecteur ; mode présentation sous Safari. Le 21/12/2026, tableau de bord, pages générales et mode présentation ont été contrôlés avec le moteur WebKit seulement (aucun défilement horizontal de 360 à 1 440 px, 15 figures en 16:9) : **aucun essai sur un vrai iPhone ni un vrai Safari**. |
| Droits et crédits des photographies | R | Chaque image, en particulier les deux photos de presse des événements et les portraits portant un filigrane tiers. |
| Accord écrit du journaliste partenaire | R | La mention est déjà affichée (active depuis le 13/12/2026) ; seul l'écrit manque, sur la mention et sur chaque fiche, **consigné hors dépôt**. |
| Bandeau des visages : sélection et prénoms | R + P | Les quatre portraits et leurs prénoms d'affichage (`visages-accueil.json`) attendent la validation du journaliste partenaire. |
| Textes de méthode et dossiers | R | Validation par la rédaction. |

## 2. Données à confirmer ou à compléter

| Tâche | Qui | Détail |
| --- | --- | --- |
| Liens publics à ouvrir à la main | R | Contrôle du 21/12/2026 sur 105 adresses : 58 répondent ; 45 (toutes celles de l'OIM et du ministère espagnol de l'Intérieur) renvoient 403 aux lectures automatiques et ne peuvent être confirmées que dans un navigateur ; 2 (`cilmi.gouv.sn`) ne répondent pas, couvertes par `alternatives`. |
| Lien du rapport OIM T3 2026 (`OIM-MMP-Q3`) | R | Contenu confirmé (522, p. 15). Le serveur de l'OIM répond 403 aux clients automatisés : ouvrir le lien à la main ; s'il casse, prendre l'adresse de la page du rapport sur `dtm.iom.int/reports/…`. |
| 13 références historiques (séries longues) et `OIM-MMP-Q3` | R + D | Le classeur du 21/12/2026 les donne archivées par la rédaction, mais elles restent `recupere: false` dans `editorial.json` (lien seul, sans bouton de fichier ni couverture) : ce passage n'était pas demandé. À décider : passer `recupere` à `true` et générer les couvertures, ou les laisser ainsi. |
| Historique des départs : comparabilité avec les bulletins récents | R | Dispositif plus ancien, nombre de points focaux non repris. Tant que la rédaction ne l'a pas confirmée, aucune évolution n'est calculée entre les deux séries et l'historique reste hors carte et hors cumul. Mai – août 2021 et sept. 2023 – nov. 2025 : aucun bulletin intégré. |
| Lecture « Par route » (Frontex) | R | Masquée le 21/12/2026, données conservées (`frontexRoutes`). À rouvrir par `DETECTION_ROUTES_SHOWN` si la rédaction le décide. |
| `HPI` (Humanitarian Pilots Initiative) | R | Ligne ajoutée au catalogue du classeur le 21/12/2026 (« à explorer », communiqué non archivé) : **non importée** — aucune figure ne l'utilise, et ses coordonnées de contact ne doivent pas entrer dans le dépôt. À intégrer seulement si la rédaction en fait une source. |
| Couvertures de `CF24-JM` et `CF25-JM` | D | Pas de couverture générée pour les deux bilans janvier – mai. |
| Frontex, octobre 2026 | R | Zéro du fichier détaillé inexploitable (communiqués `FRONTEX-CP` et `FRONTEX-CP11` : environ 5 100 détections toutes nationalités). Séries par nationalité arrêtées à septembre 2026, aucune valeur estimée. À réexaminer avec le prochain fichier (`frontexStatutsMensuels`) : retirer la décision seulement si le fichier publie une valeur par nationalité. |
| CCADM et CILMI | R | **PDF originaux toujours à obtenir** (bilan 2024–2025 du CILMI, tableau du CCADM) : `cilmi.gouv.sn` encore injoignable le 21/12/2026, aucune copie dans les archives du Web. Demander les originaux au comité. Tant qu'ils manquent, les statuts restent « Source secondaire, à confirmer » et « Site officiel, rapport complet à obtenir » : ne jamais les passer à « Vérifié ». Date d'arrêté du CCADM à confirmer. |
| Bulletin OIM juin – juillet 2026 | R | Localité visée par « Wandié » (graphie relue sur le PDF le 21/12/2026), Ziguinchor ville ou région, affichage éventuel des compléments (incidents, haute mer, recrutements). |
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
| Photos d'événements à régulariser, logos à fournir | R | Deux photos d'événements viennent d'articles de presse (auteur et licence à établir, ou photo à remplacer) ; logos de l'OIM, du CILMI, du HCR, de Caminando Fronteras et du ministère espagnol de l'Intérieur à obtenir avec leur licence. Détail : « Photos » dans le document du module. |
| Photographies plus humaines | R + P | La rédaction veut moins de graphiques à la suite et plus d'images de personnes. Aucune n'est disponible avec des droits vérifiés : à fournir (reportage, partenaire), accord des personnes photographiées compris. |
| Bandeau photo sur d'autres sections | R puis D | `Section.vue` sait poser le titre sur une image (`photo`). Sections encore sans bandeau : 03, 04, 05, 06 — à décider selon les photos disponibles. |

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
(« Section 03 : les interceptions au Sénégal » du document du module, et `complementsOIM`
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

## 7. Chantier « Comprendre les données » (ouvert le 20/12/2026)

> **État au 21/12/2026.** « Comprendre ces chiffres » et « Écouter » : cadrage seulement
> (prototype du 20/12/2026 retiré avant validation, gardé hors versionnement dans
> `tmp/comprendre-ces-chiffres/`, jamais vérifié à l'écran jusqu'au bout). **Assistant : une
> version de démonstration est livrée le 21/12/2026** (voir « Assistant : version de
> démonstration » plus bas), mise en ligne pour essai à la demande de la rédaction : elle
> n'apparaît que si la clé est posée sur le serveur, et les protections d'une ouverture au
> public ne sont pas encore en place.

### Ambition

Rendre l'information publique compréhensible par tous est une mission de Vie Publique.
L'Observatoire donne des chiffres, des graphiques, des cartes et des documents ; un citoyen
peu familier des statistiques doit pouvoir comprendre **ce que signifient les chiffres,
comment lire un graphique, les principales évolutions, ce qu'on peut en tirer, les limites
des données et les différences entre sources** — en français et en wolof, à l'écrit comme à
l'oral, puis en posant ses propres questions à un assistant spécialisé.

Trois fonctionnalités, dans cet ordre de dépendance :

1. **Comprendre ces chiffres** — une explication contextualisée par figure.
2. **Écouter en français et en wolof** — la même explication, dite.
3. **Assistant de l'Observatoire** — des questions libres, sur les mêmes faits.

La 2 lit les textes de la 1 ; la 3 répond à partir des faits de la 1. **Tout repose donc sur
la qualité et la vérifiabilité des explications** : c'est le premier livrable, quel que soit
le calendrier.

### Constats de l'analyse (20/12/2026)

- **Le socle existe déjà.** Chaque figure a un identifiant stable (`fig-…`), un cadre commun
  (`Figure.vue` : titre, source, période, panneau « Méthode », tableau « Données ») et le
  mode présentation les parcourt une à une (`Presenter.vue`). Treize figures sont
  concernées : douze graphiques et la carte.
- **« Méthode » ne répond pas au besoin** : il dit comment le chiffre est établi (unité,
  source, calcul), pas ce qu'il veut dire. Il est masqué en mode présentation.
- **Les textes peuvent être calculés, pas rédigés à la main.** Toutes les valeurs utiles sont
  dans le modèle (`buildMigrationsModel`) : dernières valeurs, variations à période égale,
  parts, dates d'arrêt, répartitions, classement des lieux. Une explication écrite à la main
  serait fausse au premier import de données ; une explication calculée suit l'instantané et
  les filtres de la page (période des départs, vue de la carte).
- **Vocal : des briques existent dans le module du chat** (`docs/modules/chat/voix.md`,
  `app/lib/voice/`) : lecture en français par la voix du navigateur (Web Speech), et, en
  wolof, synthèse et transcription par notre API (`POST /speak`, `/transcribe`, voix Kiriku)
  — aucune voix wolof n'existe côté navigateur. La politique de sécurité autorise déjà la
  lecture de fichiers audio du site (`media-src 'self'`).
- **Assistant : l'API de questions-réponses du chat existe** (`POST /ask`, variantes dans
  `app/config/chat-variants.ts`), mais elle interroge un corpus documentaire : rien ne lui
  donne aujourd'hui les chiffres de l'Observatoire, ni la figure consultée.
- **`rag-platform` lu et testé le 20/12/2026** (API en production interrogée) :
  - l'assistant du chat **ne sait rien des migrations** (question réelle : « les documents
    n'en parlent pas ») ;
  - **pas de second assistant sur le même site sans modifier l'API** : le tenant est déduit
    de l'en-tête `Origin`, et `/migrations` vit à la même adresse que `/chat` (piste déjà
    écartée dans la décision `rag-platform` du 11/10/2026) ;
  - `/ingest` n'accepte que des **PDF de la collection Directus `documents`**, vers le seul
    corpus général ; les sources de l'Observatoire sont hébergées chez des tiers ;
  - `/ask` n'accepte ni contexte ni consigne propre ;
  - **`/transcribe` (dictée) et `/speak` (voix wolof Kiriku) ne dépendent pas du corpus** :
    ils servent tels quels à l'Observatoire. Il n'existe **pas de route de traduction** : le
    wolof est produit par le modèle qui répond.
- **Un RAG n'est pas l'outil ici** : les données vérifiées tiennent dans une seule requête
  (`snapshot.json` : 87 Ko). Un RAG sur les rapports sources irait rechercher des chiffres
  que l'Observatoire a déjà arbitrés et pourrait contredire le tableau de bord.
- **Ce qui n'a pas pu être examiné** : le prototype vocal présenté au SALTIS (seules des
  vidéos sont accessibles depuis ce poste).

### Propositions de conception (à valider par la rédaction)

**1 · Comprendre ces chiffres**

- **Libellé** : « Comprendre ces chiffres » (le plus direct ; « Aide à la lecture » en nom
  accessible). Un bouton discret à droite du titre de chaque figure, icône d'ampoule ; il
  passe sous le titre quand la place manque.
- **Découverte** : un halo sur le premier bouton vu, deux fois, une seule fois par session ;
  rien ne clignote ensuite ; coupé par « réduire les animations » et par `?compat`.
- **Ouverture** : volet à droite sur ordinateur, feuille basse sur téléphone ; la page ne
  bouge pas dessous, le focus revient au bouton à la fermeture. **Mode présentation** :
  bouton dans la barre (et une touche du clavier), volet plus large et texte agrandi, sans
  voile sur le graphique ; le volet suit la figure quand on passe à la suivante.
- **Contenu, toujours dans le même ordre** : l'essentiel en une phrase · ce que disent les
  chiffres · comment lire ce graphique · à garder en tête · questions fréquentes · sources.
- **Textes calculés** par un module pur (même modèle que `shared/migrations-seo.ts`),
  contrôlé par des tests : aucune valeur écrite dans le code, valeurs de référence
  retrouvées, règles de lecture respectées.
- **Pas d'apparence de chatbot**, pas de bouton ajouté dans le pied des figures.

**2 · Écouter**

- **Règle absolue : ne jamais proposer un son qui n'existe pas.** Un bouton n'apparaît que si
  la piste est réellement disponible.
- **Wolof : enregistrements de l'équipe d'abord**, à partir d'un texte court par figure,
  traduit et **validé par une personne** avant diffusion. La synthèse wolof (`/speak`) ne
  vient qu'ensuite, et de préférence pour **produire des fichiers à l'avance**, relus, plutôt
  que pour lire en direct un texte non validé.
- **Français** : enregistrement quand il existe ; sinon la voix de synthèse de l'appareil,
  annoncée comme telle (qualité variable selon le navigateur).
- **Un enregistrement ne doit jamais annoncer un chiffre périmé** : il est lié au texte exact
  qu'il dit ; si un chiffre ou la période affichée change, il cesse d'être proposé.
- Toujours avec : pause et reprise, transcription lisible.

**3 · Assistant**

- Il répond **à partir des faits calculés pour les figures** (valeur, période, source,
  limite), pas à partir d'un texte libre : c'est ce qui rend chaque réponse vérifiable.
- Il connaît la figure consultée et ses filtres ; il renvoie vers la figure, la section ou
  le document ; il dit « non disponible » quand la donnée n'existe pas.
- **Exclus de son périmètre** : les portraits et toute donnée individuelle.
- Étape intermédiaire sans risque : les **questions fréquentes** de chaque figure, à
  réponses calculées — elles serviront ensuite de jeu d'essai à l'assistant.

### Assistant : version de démonstration (21/12/2026)

Deux entrées, même moteur : le **bouton « Poser une question »** de l'Observatoire (panneau
ouvrable sur toutes les pages de la section, `app/components/Migrations/Assistant.vue`, posé
dans le layout) et la variante `observatoire` du banc d'essai du chat (`/chat/observatoire`,
avec la voix).

- **Bouton dans l'Observatoire** : affiché après le montage et seulement si le serveur dit
  l'assistant allumé (`GET /api/migrations/assistant`) — rien dans le HTML servi. Absent des
  fiches de portrait, du mode présentation et du plein écran. Panneau flottant sur
  ordinateur (la page défile derrière), plein écran sur téléphone ; les figures citées sont
  des liens vers leur ancre (sur téléphone, le panneau se ferme). Aucune mesure d'audience. Vérifié dans le navigateur le 21/12/2026 (captures :
  `tmp/captures-assistant-observatoire/`).

- **Principe** : pas de RAG. La route `server/api/migrations/assistant.post.ts` envoie au
  modèle (Gemini Flash, nom en variable) les règles de lecture et les **fiches de faits
  calculées depuis l'instantané** (`shared/migrations-assistant.ts`, qui lit
  `shared/migrations-explain.ts`) ; aucune valeur n'est écrite à la main. La réponse se
  termine par les figures utilisées, rendues en liens `/migrations#fig-…`.
- **Jamais dans le contexte** : les portraits, les événements, toute donnée nominative (un
  test le vérifie). Une question sur une personne reçoit un renvoi vers l'annuaire et le CICR.
- **Interrupteur** : `NUXT_MIGRATIONS_ASSISTANT_KEY` (clé Gemini). Absente = route en 404.
  Modèle : `NUXT_MIGRATIONS_ASSISTANT_MODEL` (défaut `gemini-3.6-flash`).
- **Vérifié** : 36 questions posées au modèle réel le 21/12/2026, dont les pièges (taux de
  mortalité, addition Caminando Fronteras + OIM, Sénégalais morts en mer, causes, taux entre
  année entière et année en cours, effectif depuis un pourcentage, personne nommée, conseil
  de départ, détournement de consigne, hors sujet) : refus ou réponse conforme à chaque fois,
  chiffres identiques au tableau de bord. Réponses en 2 à 6 s. Tests :
  `test/unit/migrations/assistant.test.ts`. Captures : `tmp/captures-chat-observatoire/`.
- **Suivi (Langfuse)** : chaque échange part dans le Langfuse de Vie Publique après la fin de
  la réponse — question, réponse, figures citées, modèle, durées, jetons, issue ; tours
  regroupés par un identifiant de fil aléatoire ; **ni adresse IP ni identifiant de
  visiteur**. Éteint tant que `NUXT_MIGRATIONS_LANGFUSE_HOST`, `_PUBLIC_KEY` et `_SECRET_KEY`
  ne sont pas toutes posées ; une panne du suivi n'arrête jamais l'assistant
  (`shared/migrations-assistant-trace.ts`, `server/utils/migrations-assistant-trace.ts`).
  Vérifié le 21/12/2026 : deux échanges relus dans Langfuse par son API.
- **Ergonomie « micro d'abord » (21/12/2026)** : le panneau reprend l'interface vocale du
  chat (`Chat/VocalShell.vue`) dans le thème de la section — gros micro au centre, ■ pour
  envoyer et ✕ pour annuler, ligne d'état aux étapes réelles (écoute avec chrono,
  transcription, recherche, rédaction, lecture), langue Français | Wolof dans l'en-tête,
  mention d'usage du micro avant le premier enregistrement (celle du chat), clavier en
  second. Exemples en wolof **non relus** (`starterQuestionsWolof` de la variante).
- **Voix (21/12/2026)** : dans le panneau comme sur `/chat/observatoire`. Le panneau impose
  le moteur **serveur** du chat (API RAG) en français comme en wolof : dictée transcrite par
  Gemini (`/transcribe`), réponse lue par la voix Gemini (`/speak`, profil `alt2`) — jamais
  la voix du navigateur. Question dictée → réponse lue au fil du texte ; question tapée →
  silence, avec un bouton « Écouter » sous la réponse. Sélecteur Français / Wolof ; en
  wolof, une mention « à l'essai, non relu par la rédaction » reste affichée. Le micro
  demande `Permissions-Policy: microphone=(self)` sur `/migrations/**` (`nuxt.config.ts`).
  Vérifié en local dans le navigateur : question parlée injectée comme micro, transcrite
  mot pour mot, réponse lue (`/transcribe` et `/speak` en 200). **Non vérifié** : le son réel
  sur téléphone (iPhone surtout), et le micro en production tant que l'en-tête n'est pas
  déployé (en développement les en-têtes sont désactivés).

**Avant d'annoncer l'assistant au public — rien de ceci n'est fait.** Pour l'éteindre en
production : retirer `NUXT_MIGRATIONS_ASSISTANT_KEY` et redémarrer (le bouton disparaît, la
route répond 404).

| Reste à faire | Qui | Détail |
| --- | --- | --- |
| Relecture des réponses par la rédaction | R | Rejouer la batterie, l'élargir ; 36 questions ne valent pas validation |
| Validation humaine du wolof | R | Les réponses en wolof sont produites par le modèle, **non relues** : ne pas les montrer comme fiables |
| Protection de la route | D | Turnstile + limite de débit derrière Cloudflare (l'actuelle est en mémoire : 60 questions/min par adresse — haute exprès, une adresse d'opérateur mobile ou de Wi-Fi de salle est partagée par beaucoup de visiteurs —, 200/min et 5 000/jour toutes adresses confondues ; `NUXT_MIGRATIONS_ASSISTANT_LIMIT_IP` / `_MINUTE` / `_DAY`). La voix passe par rag-platform, qui a ses propres limites par adresse (`RAG_RATE_LIMIT_TRANSCRIBE`, `_SESSION`, `_SPEAK`) |
| Clé et budget | D | Clé propre au site, plafond de dépense, si la clé posée est celle du projet RAG |
| Accès et conservation des traces | R + D | Une question peut contenir un nom : fixer qui lit le projet Langfuse et combien de temps les traces sont gardées |
| Coût par question | D | Langfuse calcule environ 0,018 $ par question (contexte entier renvoyé à chaque fois) : à recouper avec la facture, mise en cache du contexte à étudier |
| Recette de la voix sur appareils réels | R + D | iPhone et Android : micro, lecture, coupure ; écoute du wolof par un locuteur (voix Gemini et texte) |
| Traces de production absentes de Langfuse | D | Constaté le 21/12/2026 : les échanges locaux arrivent, aucun échange de production. À vérifier dans l'ordre : nom des trois variables dans Coolify, projet Langfuse des clés de production, accès du serveur à Langfuse (erreur `migrations-assistant-trace` dans Sentry) |
| Limites de débit de la voix | D | Réglées sur le service rag-platform (`RAG_RATE_LIMIT_TRANSCRIBE`, `_SESSION`, `_SPEAK`), relevées le 21/12/2026 pour un public sur une même adresse ; elles valent aussi pour le chat du site. À confirmer par un essai à plusieurs |
| Contrôle du sitemap | D | Un passage de `npm run migrations:seo-verifier` le 21/12/2026 a vu échouer « chaque entrée de la section a sa date de modification » ; le passage suivant, après le déploiement du même jour, passe en entier. Cause de l'échec non cherchée : à surveiller au prochain déploiement. |
| Coût de la voix | D | Chaque phrase lue et chaque dictée sont des appels payants à l'API RAG (budget du chat) ; limite de 10 requêtes/min par adresse partagée avec le chat |
| Comparer les modèles | D | Gemini Flash n'a été comparé à aucun autre : rejouer la même batterie sur un second modèle |
| Mesure d'audience | D | Ajouter les événements à la liste fermée de `useMigrationsAnalytics()` (jamais le texte des questions) |
| Événements et ressources | D + R | Hors contexte pour l'instant : l'assistant ne connaît que les figures |

### Règles éditoriales du chantier

Celles de l'Observatoire, sans exception (« Règles de lecture » du document du module), et en
particulier : aucun chiffre ni source inventés ; toute valeur vérifiable ; observation,
hypothèse et cause toujours distinguées (jamais une corrélation dite cause) ; périodes,
unités et périmètres respectés ; nationalité ≠ pays de départ ; disparition ≠ décès ; donnée
absente ≠ zéro ; pas de taux entre une année en cours et une année entière ; jamais deux
sources additionnées ; données partenaires et personnes disparues protégées ; neutralité.
**Un assistant qui ne sait pas le dit.**

### Arbitrages à rendre

| Sujet | Proposition | Qui |
| --- | --- | --- |
| Lancer ou non la fonctionnalité 1 avant la conférence du 21/12/2026 | À décider : le prototype existe hors dépôt, mais n'est ni relu par la rédaction ni essayé sur de vrais appareils ; `develop` est la branche déployée | R |
| Libellé et emplacement du bouton | « Comprendre ces chiffres », à droite du titre | R |
| Ton et longueur des textes | Phrases courtes, un chiffre par phrase, 60 à 80 mots pour le texte dit | R |
| Figures prioritaires pour le wolof | Bilan humain · départs signalés · nationalités · arrivées annuelles · interceptions | R |
| Qui traduit et qui valide le wolof ; où la validation est consignée | À désigner ; la preuve reste hors dépôt | R |
| Voix de synthèse française de l'appareil | Acceptable comme repli, ou enregistrements seulement | R |
| Assistant : modèle, hébergement, coût, journalisation des questions | À instruire avec l'équipe de l'API | R + D |
| Mesure d'audience | Deux événements à ajouter à la liste fermée (ouverture, écoute), sans texte de question | D |

### Étapes

**P0 — avant la conférence, si la rédaction le décide**

| Tâche | Qui | Détail |
| --- | --- | --- |
| Relire les explications des treize figures | R | Textes générés dans `tmp/comprendre-ces-chiffres/textes-a-enregistrer.md` (cinq figures prioritaires) ; le reste se régénère |
| Décider de l'intégration | R puis D | Réappliquer le prototype, le vérifier (ordinateur, téléphone, présentation en 16:9, Safari), puis seulement le commiter |
| Enregistrer trois à cinq textes en wolof | R | À partir des textes français validés ; un fichier par figure |
| Répéter la démonstration | R + D | Sur l'ordinateur et le projecteur réels ; prévoir `?compat=1` |

**P1 — après la conférence**

| Tâche | Qui | Détail |
| --- | --- | --- |
| Explications sur tous les indicateurs | D + R | Chiffres clés de l'ouverture, blocs de synthèse, page Ressources |
| Couverture audio complète, français et wolof | R + D | Chaîne de production : texte validé → traduction validée → enregistrement ou synthèse relue |
| Instruire la réutilisation du prototype SALTIS | D | `rag-platform` est lu (constats ci-dessus) ; reste à chiffrer `/speak` en production de fichiers |
| Assistant spécialisé, réponses sourcées | D + R | Démonstration livrée le 21/12/2026 ; avant de l'annoncer : tableau « Avant d'annoncer l'assistant au public » |
| Référencement des questions fréquentes | D | `FAQPage` seulement si les réponses sont dans le HTML servi |

**P2 — moyen terme**

Échange entièrement vocal en wolof (question dictée, réponse dite) ; questions libres sur
les rapports ; niveau d'explication au choix du lecteur ; autres langues nationales ;
réutilisation dans les autres tableaux de bord de Vie Publique.

### Dépendances et risques

- **Validation humaine du wolof** : sans elle, rien n'est diffusé.
- **Données** : tout import (`npm run migrations:import`) change les textes, donc périme
  les enregistrements : prévoir de les refaire.
- **Section modifiée en parallèle** : la carte (section 04) est en cours de refonte par un
  autre chantier ; l'explication de la carte se cale sur son état final.
- **Poids de la page** : le volet et les textes doivent se charger à la demande, pas dans
  le HTML initial.
- **Outils tiers** : l'assistant ne doit transmettre ni nom ni donnée de portrait (« Identités
  et outils tiers »).

## 8. Chantier « Départs et cartographie » (ouvert le 20/12/2026)

Constat : la carte ne montrait que les lieux des cartes des bulletins de l'OIM (10 localités,
quatre bulletins bimestriels). Saint-Louis, la Grande Côte, la presqu'île de Dakar, la Petite
Côte au nord de Joal et le littoral de Kafountine en étaient absents. Détail des règles :
[doc de référence, « Zones documentées »](./observatoire-migrations.md#zones-documentées-hors-des-cartes-chiffrées-de-loim).

### P0 — fait le 20/12/2026 (avant la présentation du 21/12)

- [x] **Audit des quatre bulletins** : totaux relus dans le texte (712 / 5, 336 / 2,
      1 295 / 8, 478 / 5), cumul 2 821 personnes et 20 embarcations sans double compte
      (périodes disjointes). Chiffres par localité relus sur les cartes agrandies des quatre
      bulletins : conformes (celui de juin – juillet relu le 21/12/2026 sur la copie
      archivée par la rédaction : Dakar 2 / 173, Wandié 1 / 150, Ziguinchor 2 / 155).
- [x] **Aucune donnée mensuelle** dans les bulletins (totaux bimestriels, l'OIM dit elle-même
      que la date exacte manque souvent) : rien n'est réparti entre deux mois.
- [x] **Aucun bulletin postérieur à juin – juillet 2026** trouvé (recherche du 20/12/2026).
- [x] **Toponymes** : Bakous, Bossinkang, Thialane, Diamniadio (Saloum) et Ziguinchor
      reconfirmés ; Wandié reste non placé (un seul indice, une école de l'île de Mar Lodj).
- [x] **16 zones de départ documentées par d'autres sources**, en anneaux sans effectif :
      Saint-Louis, Lompoul, Fass Boye, Kayar, Ngor, Yoff, Thiaroye-sur-Mer, Rufisque, Bargny,
      Yenne, Mbour, Dionewar, Niodior, Karang, Abéné, Kafountine. Dakar, Joal-Fadiouth,
      Foundiougne et Ziguinchor gardent leur cercle et reçoivent un bloc « autres sources ».
- [x] **Couverture partielle dite en clair** sous la carte et dans l'encadré des totaux.
- [x] **Liens carte ↔ événements** : la fiche d'une zone liste les événements et les portraits
      rattachés ; la fiche d'un événement renvoie aux départs documentés de sa localité.
- [x] Tableau « Données » et CSV : les zones sont listées sans valeur, avec leur statut.

### À confirmer par la rédaction

- [ ] **Liste du plan national d'urgence** : elle n'est connue que par Le Soleil (12/12/2026).
      Obtenir le document du Conseil interministériel pour passer la source en « officielle ».
- [ ] **Ndayane / Ndangane** : un départ du 6 décembre 2025 est rapporté de « Ndayane », mais
      le secours a eu lieu au large de Palmarin. Non placé tant que la localité n'est pas
      confirmée (gendarmerie ou parquet).
- [ ] **Yoff** : départ du 9 novembre 2026 rapporté par des reprises de presse seulement
      (mairie citée par Libération) ; la dépêche APS ne donne que la localité des passagers.
- [ ] Relire les 20 fiches avant la présentation : chaque texte est une paraphrase de la
      source, lien à l'appui.

### P1

- [ ] Demander à l'OIM la série par localité et par mois (ou par quinzaine) et la liste des
      zones couvertes par les points focaux ; d'ici là, pas de mensuel.
- [ ] Fiches territoriales enrichies : articles du site rattachés par localité (collection
      Directus à définir), documents, reportages de terrain (Yoff, Bargny, Yène) avec la
      nature `terrain`, déjà prévue dans le modèle.
- [ ] Localités documentées seulement par des secours, des naufrages ou la résidence des
      passagers (Ouakam, Hann, Saly, Djiffer, Bassoul, Mboro…) : décider d'un affichage
      propre, distinct des zones de départ. Aujourd'hui elles ne sont pas sur la vue Départs.
- [ ] Ajouter au catalogue des sources les dépêches et articles cités par les zones, si la
      rédaction veut les voir dans la page Ressources.
- [ ] Renommer « Mboro-sur-Mer » / « Lompoul-sur-Mer » si la rédaction préfère la graphie
      courte des sources.

### P2

- [ ] Historique territorial : bulletins OIM de 2020 à 2023 (carte par région seulement ;
      mai – juin 2023 : 21 départs, 2 213 personnes), aucun bulletin retrouvé entre
      septembre 2023 et novembre 2025.
- [ ] Mise à jour régulière : à chaque bulletin OIM, relire `territoires.json` (une zone qui
      reçoit un cercle garde ses autres sources dans sa fiche) et la date de contrôle.
- [ ] Enrichissement progressif des localités, une source lue à la fois.

## 9. Présentation de la Conférence de Dakar (ouvert le 21/12/2026)

Support de conférence : `/migrations/conference-dakar-2026`, 17 écrans, non indexé, hors
navigation. Révisé le 21/12/2026 : c'est une **visite guidée du site** (vrai tableau de bord,
vraie carte, vrai annuaire dans un cadre), plus un diaporama redessiné. Fonctionnement,
fichiers et solutions de secours :
[`presentation-conference-dakar.md`](./presentation-conference-dakar.md).

### À valider avant la séance

- **Captures de secours à refaire** (`npm run migrations:presentation`) : le tableau de bord a
  deux figures de plus depuis le 21/12/2026 (zones de départ, nationalités).

- [ ] **D** — **Après le déploiement, vérifier que les cadres s'affichent** (en-têtes
      `SAMEORIGIN` / `frame-ancestors 'self'` sur `/migrations/**` ; commande dans le document
      du support). En développement les en-têtes sont désactivés : rien n'y est prouvé.
- [ ] **R** — Intervenants et répartition (`CONFERENCE_SPEAKERS`) : nom complet d'« Omar »,
      partage des écrans 3 à 8 entre Ayoba Faye et Omar.
- [x] **R** — Textes des écrans rédigés relus le 21/12/2026 ; l'écran 13 est conservé ;
      matrice de l'écran 12 ramenée à trois niveaux à critère explicite.
- [ ] **R + P** — Écran 9 : portraits et noms **floutés par défaut**, en ligne comme dans les
      fichiers (la publication sur le site ne vaut pas autorisation de projection). Dès que
      l'autorisation est confirmée : projeter avec `?portraits=1`.
- [ ] **R** — Écran 15 : accord pour montrer l'image du prototype de La Traversée (sans son
      texte) ; écran 16 : accord pour montrer l'assistant « en essai ».
- [ ] **D + R** — Essai dans la salle : vidéoprojecteur, télécommande, plein écran, débit du
      réseau (chaque écran de données charge le site), lecture du QR code depuis le fond ;
      PDF et version hors connexion sur une clé.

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

## 10. La Traversée, récit immersif (à l'essai depuis le 21/12/2026)

Page `/migrations/traversee` en place, entrées ouvertes le 21/12/2026 (points ci-dessous non levés). État, règles et sources :
[`la-traversee.md`](./la-traversee.md).

- [ ] Vérifier le cadre sur un build (`npm run build && npm run preview`) : les en-têtes de
      sécurité sont désactivés en développement.
- [x] Fiche d'événement **Fass Boye, juillet 2023** créée (`EVT-008`) — 21/12/2026.
- [x] Le récit de Fass Boye renvoie à cette fiche (repère de la dernière étape) — 21/12/2026.
- [ ] Décision de la rédaction : récit de Bargny un mois après le drame ; passages sur les
      décès à bord et sur les personnes qui se jettent à l'eau.
- [ ] Droits : photographies de l'accueil, fond de carte et son du prototype.
- [x] Pirogue de Bargny ramenée à 23 m (ordre de grandeur des pirogues de la plage, France
      Info) et deux repères ajoutés (disposition à bord, faim et soif) — 21/12/2026.
- [ ] Montrer les deux niveaux à bord (femmes et enfants au fond, hommes sur les bancs) : la
      scène n'a qu'un niveau de silhouettes. Enrichir le récit avec les éléments non utilisés
      de la dépêche AFP.
- [ ] Mer plus physique (houle, écume, pluie), passage du jour à la nuit, compteur de jours.
- [ ] Version légère rendue côté serveur, puis décision d'indexation.
- [x] Le récit vit dans ce dépôt ; prototype `migration-la-traversee` archivé — 21/12/2026.
- [ ] Passer le dépôt `migration-la-traversee` en lecture seule sur GitHub (administrateur de
      l'organisation), après avoir vérifié que les bornes n'en dépendent plus.
- [ ] Version à installer sur les bornes (les scripts de borne sont restés dans le dépôt
      archivé).
- [x] Entrées ouvertes (`MIGRATIONS_CROSSING_LIVE = true`) — 21/12/2026.
- [ ] Retirer « Maquette de travail » une fois le contenu validé ; ajouter l'événement de
      mesure d'audience.

## 11. Plus tard

Chantiers documentés mais non décidés — formulaire de signalement, recherche de personnes,
circuit de validation, automatisation, collections Directus, cartographie historique, site
indépendant : [`site-dedie-pistes.md`](./site-dedie-pistes.md).
