import type { H3Event } from 'h3';
import {
  PUBLIC_API_BASE,
  PUBLIC_API_LICENSE,
  PUBLIC_API_PAGE,
  PUBLIC_API_RATE_LIMIT,
  projectRow,
  toCsv,
  type PublicApiRoute,
} from '#shared/public-api-elections';

/**
 * Socle des routes `/api/public/v1` : accès depuis tout site, limite de requêtes, choix du
 * format, enveloppe et erreurs. Le contrat (colonnes) est dans `shared/public-api-elections.ts`.
 */

const WINDOW_MS = 60_000;
const MAX_TRACKED_CLIENTS = 20_000;
const clients = new Map<string, { count: number; resetAt: number }>();

const STATUS_TEXT: Record<number, string> = {
  400: 'Bad Request',
  404: 'Not Found',
  429: 'Too Many Requests',
  503: 'Service Unavailable',
};

/** Erreur destinée à l'utilisateur de l'API : le message est public. */
export const publicApiError = (statusCode: number, message: string) =>
  createError({ statusCode, statusMessage: STATUS_TEXT[statusCode], message });

/**
 * Adresse du visiteur. Derrière Cloudflare, `cf-connecting-ip` est réécrit par le proxy ;
 * `x-forwarded-for` ne sert que de repli, car sa première valeur peut être fournie par le client.
 */
const clientIp = (event: H3Event): string =>
  getRequestHeader(event, 'cf-connecting-ip') ||
  getRequestIP(event, { xForwardedFor: true }) ||
  'inconnue';

/**
 * Limite propre à l'API, une seule réserve par adresse pour toutes les routes. Le `rateLimiter`
 * de nuxt-security n'est pas utilisé ici : `interval: 'minute'` (nuxt.config.ts) n'est pas un
 * nombre, il ne bloque donc jamais. `checkRateLimit` compte par adresse complète, paramètres
 * compris : le changer suffirait à la contourner.
 */
function limitRequests(event: H3Event) {
  const now = Date.now();
  if (clients.size >= MAX_TRACKED_CLIENTS) {
    for (const [ip, entry] of clients) if (entry.resetAt <= now) clients.delete(ip);
    if (clients.size >= MAX_TRACKED_CLIENTS) clients.clear();
  }

  const ip = clientIp(event);
  let entry = clients.get(ip);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    clients.set(ip, entry);
  }
  entry.count += 1;

  const resetIn = Math.ceil((entry.resetAt - now) / 1000);
  setResponseHeaders(event, {
    'x-ratelimit-limit': PUBLIC_API_RATE_LIMIT,
    'x-ratelimit-remaining': Math.max(0, PUBLIC_API_RATE_LIMIT - entry.count),
    'x-ratelimit-reset': resetIn,
  });
  if (entry.count > PUBLIC_API_RATE_LIMIT) {
    setResponseHeader(event, 'retry-after', resetIn);
    throw publicApiError(429, `Limite de ${PUBLIC_API_RATE_LIMIT} requêtes par minute atteinte.`);
  }
}

/** Ouvre la route à tout site et applique la limite de requêtes. */
export function openPublicApi(event: H3Event) {
  setResponseHeaders(event, {
    'access-control-allow-origin': '*',
    'access-control-expose-headers':
      'x-ratelimit-limit, x-ratelimit-remaining, x-ratelimit-reset, retry-after, link',
    'cross-origin-resource-policy': 'cross-origin',
    'x-robots-tag': 'noindex',
  });
  limitRequests(event);
}

export const publicSiteUrl = (): string =>
  ((useRuntimeConfig().public.siteUrl as string) || 'https://www.vie-publique.sn').replace(
    /\/$/,
    '',
  );

export interface PublicApiPayload {
  rows: Record<string, unknown>[];
  meta?: Record<string, unknown>;
}

type Params = Record<string, string | undefined>;

const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/;

function readParams(event: H3Event, route: PublicApiRoute): Params {
  const query = getQuery(event);
  const params: Params = {};
  for (const { name, in: place } of route.params) {
    const raw = place === 'path' ? getRouterParam(event, name) : query[name];
    if (raw === undefined && place === 'query') continue;
    if (typeof raw !== 'string' || !SLUG_PATTERN.test(raw)) {
      throw publicApiError(400, `Paramètre « ${name} » non valide.`);
    }
    params[name] = raw;
  }
  return params;
}

/** Déclare une route de l'API à partir de son contrat et de sa lecture de données. */
export function definePublicApiHandler(
  route: PublicApiRoute,
  maxAge: number,
  load: (params: Params) => Promise<PublicApiPayload>,
) {
  return defineEventHandler(async (event) => {
    openPublicApi(event);

    const format = getQuery(event).format ?? 'json';
    if (format !== 'json' && format !== 'csv') {
      throw publicApiError(400, 'Paramètre « format » non valide : « json » ou « csv ».');
    }
    const params = readParams(event, route);

    let payload: PublicApiPayload;
    try {
      payload = await load(params);
    } catch (error) {
      if (isError(error)) throw error;
      reportServerError(error, `api/public/v1/${route.id}`, params);
      throw publicApiError(503, 'Données momentanément indisponibles. Réessayez plus tard.');
    }

    const rows = payload.rows.map((row) => projectRow(route.columns, row));
    setResponseHeaders(event, {
      'cache-control': `public, max-age=${maxAge}`,
      link: `<${PUBLIC_API_LICENSE.url}>; rel="license", <${publicSiteUrl()}${PUBLIC_API_BASE}/openapi.json>; rel="service-desc"`,
    });

    if (format === 'csv') {
      const name = [route.id, ...Object.values(params)].filter(Boolean).join('-');
      setResponseHeaders(event, {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="${name}.csv"`,
      });
      return toCsv(route.columns, rows);
    }

    return {
      donnees: route.single ? (rows[0] ?? null) : rows,
      meta: {
        total: rows.length,
        ...payload.meta,
        licence: PUBLIC_API_LICENSE,
        attribution: 'Vie-Publique.sn',
        documentation: `${publicSiteUrl()}${PUBLIC_API_PAGE}`,
      },
    };
  });
}
