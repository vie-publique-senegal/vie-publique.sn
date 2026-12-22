# Schéma Directus et démonstration du module électoral

Tout ce qu'il faut pour lancer la [plateforme électorale](https://www.vie-publique.sn/elections-senegal)
sans repartir de zéro : le schéma Directus **tel qu'il tourne en production**, ses scripts
d'import et un petit jeu de données **fictif**.

| Dossier              | Contenu                                                                             |
| -------------------- | ----------------------------------------------------------------------------------- |
| `schema/`            | 30 collections (451 champs, 99 relations), un fichier JSON par collection           |
| `demo/`              | 301 lignes de démonstration, un PDF et quatre logos                                 |
| `scripts/`           | import, accès du site, contrôle ; Node.js seul, aucune dépendance                   |
| `docker-compose.yml` | Directus 11.12.0, PostgreSQL 16 + PostGIS 3.4, Redis 7 : les versions de production |

## Démarrage

Prérequis : Docker et Node.js 22 ou plus récent. Depuis la racine du dépôt :

```bash
# 1. Directus en local
cp directus/elections/.env.example directus/elections/.env
docker compose -f directus/elections/docker-compose.yml up -d --wait

# 2. Schéma, accès en lecture du site, données de démonstration
node directus/elections/scripts/importer-schema.mjs --execute
node directus/elections/scripts/creer-acces-site.mjs --execute
node directus/elections/scripts/importer-demo.mjs --execute

# 3. Contrôle
node directus/elections/scripts/verifier.mjs
```

Puis le site. Créer un fichier `.env` à la racine du dépôt avec ces seules lignes :

```bash
CMS_API_URL=http://localhost:8055
NUXT_CMS_API_KEY=demo-jeton-lecture-site-local
NUXT_PUBLIC_SITE_URL=http://localhost:3000
```

```bash
npm install
npm run dev
```

- Site : <http://localhost:3000/elections-senegal>
- Directus : <http://localhost:8055>, avec `ADMIN_EMAIL` et `ADMIN_PASSWORD` du fichier `.env`

Tout effacer : `docker compose -f directus/elections/docker-compose.yml down -v`.

> Le site garde des réponses en cache dans `.nuxt/cache/nitro`. Si d'anciennes données
> s'affichent après un changement de Directus, supprimer ce dossier et relancer.

## Les scripts

Sans `--execute`, un script d'import affiche son plan et n'écrit rien. Tous se relancent sans
créer de doublon.

| Script                 | Rôle                                                                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `importer-schema.mjs`  | Crée les collections, champs et relations manquants. Ne modifie ni ne supprime jamais l'existant.                                       |
| `creer-acces-site.mjs` | Crée le rôle en lecture seule et le jeton utilisés par le site ; ouvre la lecture publique des fichiers, que le site affiche sans jeton |
| `importer-demo.mjs`    | Charge la démonstration. Refuse une instance qui contient de vraies élections.                                                          |
| `verifier.mjs`         | Compare l'instance au schéma versionné, compte les données, teste le jeton du site                                                      |
| `generer-demo.mjs`     | Refabrique `demo/donnees.json` ; à modifier pour adapter la démonstration                                                               |
| `exporter-schema.mjs`  | Pour les mainteneurs : relit le schéma de production (lecture seule), ou le compare avec `--verifier`                                   |

**Autre instance que la machine locale** : renseigner `DIRECTUS_URL` et `DIRECTUS_ADMIN_TOKEN`,
puis ajouter `--hote=<nom d'hôte>` pour confirmer la cible. Changer alors toutes les valeurs de
`.env.example`, qui sont publiques.

## Les données de démonstration

**Fictif** : élections, partis, personnes, électeurs, bureaux de vote, populations et
résultats. **Réel** : les noms des régions, départements et communes, nécessaires pour
afficher les contours de `public/geo/`. Aucun chiffre ne décrit la réalité de ces territoires.

| Scrutin                      | Contenu                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `presidentielle-demo` (2020) | 4 candidats, deux tours, un programme                                                  |
| `legislatives-demo` (2021)   | 3 listes, 13 sièges : 9 au scrutin majoritaire local, 4 à la proportionnelle nationale |

Les deux partagent 5 départements, 10 communes, une zone de la diaspora et 44 bureaux de vote.
Deux actualités alimentent l'accueil du module. Les totaux sont cohérents : les voix d'une circonscription somment à ses suffrages exprimés,
et les circonscriptions au total national (`test/unit/elections/demo.test.ts`).

Collections laissées vides : `carte`, `election_map_national` et `election_map_diaspora`
(anciennes, lues seulement en repli), `election_electoral_guide`, `election_coalition_videos`,
`election_pvs`, `geo_entity_names`, `geo_event_entities`, `document_types` et
`document_families`. Les pages concernées affichent leur état vide.

Non couvert : les **élections locales**, dont les pages par circonscription
(`/candidats/circonscription/…`) restent donc sans liste. Les autres rubriques du site (budget,
assemblée, actualités de l'accueil général…) lisent des collections absentes d'ici et
s'affichent vides ou en erreur.

## À savoir sur le schéma

- Il est publié **sans retouche** : des champs d'une version antérieure y figurent encore
  (`first_name`, `last_name`, `photo`… de `election_candidates` ; `name`, `acronym`… de
  `election_coalition`). L'identité de référence est dans `election_persons` et
  `election_political_entities`.
- L'hémicycle des résultats législatifs compte **165 sièges**, ceux de l'Assemblée nationale du
  Sénégal (`TOTAL_SEATS` dans `app/components/elections/dashboard/ResultChart.vue`) : la
  démonstration n'en attribue que 13. À changer pour un autre pays.
- `_dossiers.json` regroupe les dossiers d'affichage de Directus.
- Le rôle des observateurs qui déposent des procès-verbaux n'est pas créé ici : voir
  [pvs-upload-deploiement.md](../../docs/modules/elections/pvs-upload-deploiement.md).

Modèle de données : [elections-model.md](../../docs/modules/elections/elections-model.md).
Adaptation à un autre pays :
[guide de réplication](../../docs/modules/elections/replication-guide.md).

Licence : [AGPL v3](../../LICENSE), comme le reste du dépôt.
