import { buildOpenApi } from '#shared/public-api-elections';

/** Description OpenAPI 3.1 de l'API, tirée du même contrat que les réponses. */
export default defineEventHandler((event) => {
  openPublicApi(event);
  setResponseHeader(event, 'cache-control', 'public, max-age=3600');
  return buildOpenApi(publicSiteUrl());
});
