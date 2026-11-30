import { readItems } from '@directus/sdk';
import type { VpJobListItem, VpJobsResponse } from '~~/types/vp-job';

/** Champs de liste : `content` volontairement exclu (~2-3 Ko par offre, inutile ici). */
const LIST_FIELDS = [
  'id',
  'title',
  'slug',
  'job_status',
  'category',
  'description',
  'contract_type',
  'duration',
  'publish_date',
  'deadline',
  'location',
  'remote',
  'city',
  'country',
  'salary',
  'salary_min',
  'salary_max',
  'salary_currency',
  'salary_period',
  'apply_email',
  'apply_url',
  'seo_title',
  'seo_description',
] as const;

/**
 * GET /api/vp-jobs
 * Offres de recrutement PUBLIÉES, groupées par état métier.
 *
 * ⚠️ SÉCURITÉ — le filtre `status: published` est OBLIGATOIRE ici.
 * La policy du token CMS accorde la lecture SANS filtre sur `status` : sans ce
 * filtre serveur, les brouillons (offres non validées, tirées de documents
 * internes) seraient exposés publiquement. Ne jamais déplacer ce filtre côté page.
 *
 * `job_status` ne sert qu'à l'affichage : une offre `closed`/`filled` reste
 * publiée (URL indexée, pas de 404) et part dans `expired`.
 */
export default defineCachedEventHandler(
  async (): Promise<VpJobsResponse> => {
    try {
      const directus = getCmsClient();

      const rows = (await directus.request(
        readItems('vp_jobs', {
          fields: [...LIST_FIELDS],
          filter: { status: { _eq: 'published' } },
          sort: ['sort'],
          limit: -1,
        }),
      )) as VpJobListItem[];

      const jobs = Array.isArray(rows) ? rows : [];

      return {
        open: jobs.filter((job) => job.job_status === 'open'),
        // `closed` (expirée) et `filled` (pourvue) : états distincts à l'affichage,
        // même section. Tout état inconnu ajouté au CMS atterrit ici plutôt que
        // d'être silencieusement masqué.
        expired: jobs.filter((job) => job.job_status !== 'open'),
        total: jobs.length,
      };
    } catch (error) {
      // Dégradation propre : une panne CMS rend une page « aucune offre », pas un 500.
      reportServerError(error, 'api/vp-jobs/index');
      return { open: [], expired: [], total: 0 };
    }
  },
  {
    maxAge: getCacheMaxAge(CacheDuration.MEDIUM, 0), // prod : 1 h · dev : pas de cache
    name: 'vp-jobs-list',
    getKey: () => 'vp-jobs-list',
  },
);
