# Observatoire des migrations — pistes pour un futur site dédié

> Note de cadrage, **rien de ce qui suit n'est développé**. Ce qui existe est décrit dans
> [`observatoire-migrations.md`](./observatoire-migrations.md) ; ce qui est à faire à court
> terme, dans la [feuille de route](./todo-feuille-de-route.md). Ici : les pistes plus
> lointaines. Quand une piste devient une décision, elle quitte ce document pour la feuille
> de route.

## Acquis sur lesquels s'appuyer

- Une section à plusieurs pages (tableau de bord, Ressources, chronologie et fiches
  d'événement, annuaire et fiches de portrait), aux ancres publiques stables.
- Un layout et un thème isolés du reste du site (variables `--obs-*`).
- Des données en instantané local, validées à l'import ; des adaptateurs en liste blanche pour
  les événements et les portraits.
- Une carte unique pré-projetée, des figures exportables (CSV, PNG), un mode présentation.

## Pistes (à instruire, non décidées)

**Nouvelles pages.** À instruire : `/migrations/actualites` (composants prêts) et
`/migrations/politiques` (cadrage : « Accords et politiques publiques » dans la feuille de
route). La conférence a sa page dans la rubrique Événements du site : pas de
`/migrations/conference`.

**Domaine autonome.** Possible plus tard ; à arbitrer avec le SEO (autorité du domaine
`vie-publique.sn`, hôte canonique `www`) et l'hébergement. Le layout isolé rend la bascule
peu coûteuse côté interface.

**Références à étudier** (formes et méthodes, pas des sources de données reprises telles
quelles) :

| Référence | Ce qu'on y regarde |
| --- | --- |
| Mo Ibrahim Foundation — IIAG, <https://iiag.online/data.html> | Explorateur d'indicateurs, comparaison par pays, téléchargements |
| CICR — Trace the Face | Galerie de personnes recherchées : consentement, sobriété, parcours de contact |
| fronterasur.es | Suivi d'événements à la frontière sud de l'Espagne |
| migrometer.es | Tableau de bord d'arrivées, mise à jour régulière |
| caminandofronteras.org | Recensement des victimes, méthode par alertes et familles |

**Territoires d'origine.** N'afficher des régions ou départements d'origine que si **une source
les mesure** (ANSD : recensement, enquêtes). Jamais d'extrapolation à partir des lieux de
départ, des nationalités ou des portraits.

**Autre chantier évoqué.** Espace de recherche des disparus avec un canal de contact dédié
et modéré.

## Chantiers documentés, non développés

| Chantier | Ce qu'il suppose | Point d'appui existant |
| --- | --- | --- |
| Formulaire de signalement | Modération, consentement, protection des mineurs, Turnstile, stockage hors site public | Page `/contact` ; règles de `toPublicPortraits` |
| Recherche de personnes | Index des seuls portraits publiés ; jamais de recherche dans les données de travail | Recherche locale de la galerie |
| Workflow de validation | États `a-valider` → `publie` → `suspendu`, journal des décisions, double relecture | Colonnes `validation`, `accord_diffusion`, `suspendu` du lot CSV |
| Automatisation n8n | Veille d'articles → brouillons d'événements ; **jamais** de publication automatique | Format `evenements.csv` |
| Collections Directus | `migration_event`, `migration_portrait` (famille « module métier »), droits de lecture sur les jonctions | [`schema-directus-propose.md`](./schema-directus-propose.md) ; aucune collection créée à ce jour |
| Cartographie historique | Bulletins OIM antérieurs à décembre 2025, mêmes règles de confiance | `lieux.json`, `buildPlacesCumul` |
| Langues (wolof) | Explications écrites et audio, puis assistant : voir « Comprendre les données » dans [`todo-feuille-de-route.md`](./todo-feuille-de-route.md) | Vocal du chat (`docs/modules/chat/voix.md`) |
| Site indépendant | Voir « Domaine autonome » | Layout isolé |
| Thèmes alternatifs | Écartés : l'identité bleu océan + blanc est validée | Variables `--obs-*` |

## Ce qu'il faudrait trancher avant de commencer

1. Qui valide et tient à jour les événements et les portraits (rythme, responsabilité).
2. Collections Directus : voir [`schema-directus-propose.md`](./schema-directus-propose.md).
3. Canal de correction / retrait dédié (aujourd'hui : page `/contact`).
4. Mise à jour des chiffres : export manuel du classeur (actuel) ou saisie dans le CMS.
