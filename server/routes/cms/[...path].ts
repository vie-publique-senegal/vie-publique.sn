/**
 * Proxy des assets CMS `/cms/<uuid-fichier>[?width=…]` vers `<CMS>/assets/…`.
 *
 * Remplace la routeRule proxy `/cms/**` (nuxt.config), qui posait un cache d'un an sur
 * toutes les réponses, erreurs comprises → 502 figées en cache Cloudflare. La politique
 * (cache long sur 2xx seulement) vit dans `server/utils/asset-proxy-cache.ts`.
 *
 * En dev avec `CMS_API_URL` défini, le `devProxy` de nuxt.config intercepte `/cms`
 * avant ce handler : c'est voulu (comportement de dev inchangé).
 */
const SUCCESS_CACHE_CONTROL = 'public, max-age=2592000'; // 30 j — valeur servie jusqu'ici par Directus

export default defineEventHandler((event) => {
  const path = getRouterParam(event, 'path') || '';
  const { search } = getRequestURL(event);
  const cmsBase = useRuntimeConfig().cmsApiUrl || 'https://cms.vie-publique.sn';
  return proxyAsset(event, `${cmsBase}/assets/${path}${search}`, SUCCESS_CACHE_CONTROL);
});
