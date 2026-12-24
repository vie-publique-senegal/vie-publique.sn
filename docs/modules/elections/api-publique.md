# API publique des données électorales

**Mis à jour le** : 24/12/2026

API en lecture seule, sans clé, sous `/api/public/v1`. La documentation destinée aux
réutilisateurs est la page [`/api-publique`](https://www.vie-publique.sn/api-publique) ; ce
document s'adresse à ceux qui maintiennent l'API.

## Routes

| Route | Contenu |
| --- | --- |
| `/elections` | scrutins publiés |
| `/elections/{slug}` | un scrutin : dates, participation, totaux, documents |
| `/elections/{slug}/candidatures` | candidats ou listes, voix, pourcentages, sièges |
| `/elections/{slug}/resultats` | participation et formation arrivée en tête par circonscription |
| `/carte-electorale` | électeurs, bureaux et lieux par département et zone de la diaspora |
| `/carte-electorale/{circonscription}` | bureaux de vote d'une circonscription |
| `/openapi.json` | description OpenAPI 3.1 |

Toutes acceptent `?format=csv`, sauf la dernière. Les deux routes de la carte acceptent
`?election={slug}` (fichier électoral de ce scrutin ; sans lui, le dernier publié).

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `shared/public-api-elections.ts` | **contrat** : routes, colonnes, vocabulaire, CSV, OpenAPI |
| `server/utils/publicApi.ts` | accès, limite de requêtes, formats, erreurs |
| `server/utils/publicApiElections.ts` | lectures dans Directus |
| `server/api/public/v1/` | une route par fichier |
| `app/pages/api-publique.vue` | documentation publique, tirée du contrat |
| `test/unit/elections/public-api.test.ts` | contrat, valeurs, CSV, OpenAPI |

## Règles

- **Le contrat ne casse pas.** Dans la v1, on peut ajouter une route, ou une colonne en fin de
  liste. Renommer, retirer, déplacer une colonne ou changer son sens demande une v2. Un test fige
  la liste des colonnes.
- **Seules les colonnes du contrat sortent.** Ne jamais y ajouter : date et lieu de naissance,
  numéro d'électeur, coordonnées, réseaux sociaux, notes internes, procès-verbaux.
- **`null` n'est jamais zéro** : la valeur n'est pas publiée ou pas renseignée.
- **Une panne donne une erreur 503**, jamais une liste vide : le réutilisateur doit pouvoir
  distinguer « rien de publié » de « lecture impossible ».
- **Pas de repli sur les anciennes collections** (`carte`, `election_map_*`) : `carte` ne distingue
  pas les scrutins et attribuerait la participation de l'un à l'autre.
- **Sièges** : dans le CMS, `sieges` ne porte que les sièges nationaux ; l'API publie le total
  (`sieges` + `sieges_departement`), comme le site.
- **Contenus publiés seulement** (`status`), comme sur le site.

## Limite de requêtes et cache

60 requêtes par minute et par adresse IP, toutes routes confondues ; au-delà, réponse 429 avec
`Retry-After`. Le compteur est en mémoire, propre à chaque processus. L'adresse vient de
`cf-connecting-ip` (Cloudflare) ; sans Cloudflare, de `x-forwarded-for`, que le proxy doit alors
réécrire pour qu'un client ne puisse pas la choisir.

Lectures gardées 5 minutes. Une correction dans Directus est visible en une dizaine de minutes au
plus.

## Droits dans Directus

Le rôle du jeton du site doit pouvoir lire `status` et les champs demandés sur `elections`,
`election_electoral_lists`, `election_coalition`, `election_political_entities`,
`election_persons`, `election_constituencies`, `election_constituency_results`,
`election_electoral_files`, `election_polling_stations`, ainsi que `documents` et sa table de
jonction, ainsi que le référentiel `geo_*` (sans lui, les noms et les régions sont dégradés). Un
droit manquant donne en général une erreur 503.
