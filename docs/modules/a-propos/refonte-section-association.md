# Section « À propos » : ce qui reste sur vie-publique.sn

> **Statut** : 🚧 En cours · **Créé le** 05/07/2026 · **Réécrit le** 27/12/2026
>
> Le plan d'origine (un mini-site de l'association sous `/a-propos`) est abandonné : l'association
> a son propre site, <https://viepubliquesenegal.org>, en ligne depuis le 27/12/2026. Ancienne
> version : `git log --follow` sur ce fichier.

## 1. Un rôle par site

| Site | Rôle |
| --- | --- |
| **vie-publique.sn** | L'information publique : documents, budget, Assemblée, nominations, élections |
| **viepubliquesenegal.org** | L'association : qui elle est, gouvernance, financement, actions, actualités, partenariats |

**Ne pas créer ici** de contenu sur la vie de l'association. Il a déjà sa place :

| Sujet | Page de viepubliquesenegal.org |
| --- | --- |
| Présentation, équipe | `/fr/l-association/`, `/fr/l-association/collectif/` |
| Gouvernance, financement et indépendance | `/fr/l-association/gouvernance/` (`#financement`) |
| Statuts, règlement intérieur | `/fr/l-association/textes-de-reference/` |
| Projets et réalisations | `/fr/nos-actions/`, `/fr/plateformes/` |
| Actualités de l'association | `/fr/actualites/` |
| Partenariats, adhésion | `/fr/collaborer/proposer-un-partenariat/`, `/fr/collaborer/rejoindre-l-association/` |

Conséquence : pas de page d'accueil `/a-propos`, ni de sous-pages actualités, projets, partenaires,
rapports, textes ou « nous rejoindre » ; pas de collections Directus `vp_news` et `vp_projects`
pour ce site.

Adresse du site et nom de l'association dans le code : `app/config/association.ts`, source unique.

## 2. Pages de la section

| Page | Sort |
| --- | --- |
| `/a-propos/qui-sommes-nous` | **Garder**, à raccourcir (§3). Conserver l'avertissement (site non gouvernemental, sources officielles) et la licence : ils concernent la plateforme et son application |
| `/a-propos/gouvernance` | **À rediriger** (§3) |
| `/a-propos/travailler-avec-nous` | **À rediriger** (§3) |
| `/a-propos/recrutement` et fiches | **Garder** : offres `vp_jobs`, `JobPosting` sur les offres ouvertes seulement, adresses conservées |
| `/a-propos/confidentialite`, `/a-propos/charte-dons`, `/a-propos/barometre-politique` | **Garder** : propres à la plateforme |
| `/a-propos/financement-independance` | **Supprimée** le 27/12/2026, 301 vers `/fr/l-association/gouvernance/#financement` |

## 3. Reste à faire

### À l'ouverture de viepubliquesenegal.org aux moteurs

> ⚠️ Relevé du 27/12/2026 : le site est en ligne, mais ses pages portent `noindex, nofollow` et son
> `robots.txt` contient `Disallow: /`. Rediriger avant ferait sortir ces pages de Google sans
> remplaçante. Vérifier :
> `curl -s https://viepubliquesenegal.org/fr/ | grep -i 'name="robots"'` et
> `curl -s https://viepubliquesenegal.org/robots.txt`.

- [ ] 301 `/a-propos/gouvernance` → `https://viepubliquesenegal.org/fr/l-association/gouvernance/`
- [ ] 301 `/a-propos/travailler-avec-nous` →
      `https://viepubliquesenegal.org/fr/collaborer/proposer-un-partenariat/`
- [ ] Mettre à jour les liens : `app/pages/menu.vue`, `qui-sommes-nous.vue`,
      `recrutement/index.vue`, `server/utils/llms.ts` ; ajouter les deux adresses à `REMOVED_PAGES`
      (procédure : [`cache-strategy.md`](../../guidelines/cache-strategy.md), « Retirer une page »)
- [ ] Raccourcir `qui-sommes-nous.vue` : ne garder que la plateforme, remplacer la liste des
      contributeurs par un lien vers la page Collectif
- [ ] Données structurées : l'association éditrice du site, avec l'identifiant
      `https://viepubliquesenegal.org/#association`. Sur l'accueil, un seul `WebSite` et une seule
      organisation (retirer `Organization` et `NewsMediaOrganization` de `app/pages/index.vue`,
      adapter `schemaOrg.identity`), puis aligner les autres pages qui déclarent un `publisher`

### Nettoyage SEO, à tout moment

- [ ] Retirer le `BreadcrumbList` écrit en page, en double de celui d'`<AppBreadcrumb>` :
      qui-sommes-nous, charte-dons, confidentialite, travailler-avec-nous, barometre-politique
- [ ] Retirer la marque des titres (le `titleTemplate` l'ajoute déjà)
- [ ] Reconsidérer le `Disallow` de `/a-propos/charte-dons` dans robots.txt

## 4. Date de lancement

**2024** : c'est la seule forme à écrire sur ce site (décision du 27/12/2026). Le nouveau site
précise « mai 2024 ». Ne plus utiliser 2020.
