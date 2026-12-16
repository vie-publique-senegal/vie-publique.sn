import type { H3Event } from 'h3';

/**
 * Politique de cache des proxys d'assets CMS (`/cms/**`, `/docs/**`).
 *
 * Règle : un cache long UNIQUEMENT sur une réponse réussie. Toute erreur (502 d'une
 * panne passagère de Directus, 404, 403…) part en `no-store`.
 *
 * Pourquoi : Cloudflare met en cache ce que l'origine déclare cacheable. L'ancienne
 * routeRule `/cms/**` posait `max-age=31536000, immutable` sur TOUTES les réponses,
 * erreurs comprises : une seule panne de Directus suffisait à figer une 502 en cache
 * edge. Constaté au relevé du 16/12/2026 : 305 690 réponses 502 servies DEPUIS le cache
 * Cloudflare (nœuds de Dakar) pour une seule image, soit 99,5 % des 5xx de la zone,
 * alors que l'origine répondait 200.
 */
export const ASSET_ERROR_CACHE_CONTROL = 'no-store';

export function applyAssetCacheHeaders(
  event: H3Event,
  status: number,
  successCacheControl: string,
): void {
  if (status >= 200 && status < 300) {
    setResponseHeader(event, 'cache-control', successCacheControl);
  } else if (status !== 304) {
    setResponseHeader(event, 'cache-control', ASSET_ERROR_CACHE_CONTROL);
  }
}

/**
 * Relaye un asset et applique la politique ci-dessus. Si l'origine est injoignable
 * (`proxyRequest` lève une 502 sans passer par `onResponse`), la réponse d'erreur part
 * elle aussi en `no-store`.
 */
export async function proxyAsset(
  event: H3Event,
  target: string,
  successCacheControl: string,
  extraHeaders?: (event: H3Event, status: number) => void,
) {
  try {
    return await proxyRequest(event, target, {
      onResponse(evt, response) {
        applyAssetCacheHeaders(evt, response.status, successCacheControl);
        extraHeaders?.(evt, response.status);
      },
    });
  } catch (error) {
    setResponseHeader(event, 'cache-control', ASSET_ERROR_CACHE_CONTROL);
    throw error;
  }
}
