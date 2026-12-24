import { PUBLIC_API_ROUTES } from '#shared/public-api-elections';

/** Résultats d'un scrutin par circonscription. */
export default definePublicApiHandler(PUBLIC_API_ROUTES.resultats, PUBLIC_API_MAX_AGE, ({ slug }) =>
  loadPublicResults(slug),
);
