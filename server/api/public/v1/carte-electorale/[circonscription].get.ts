import { PUBLIC_API_ROUTES } from '#shared/public-api-elections';

/** Bureaux de vote d'une circonscription. */
export default definePublicApiHandler(PUBLIC_API_ROUTES.bureaux, PUBLIC_API_MAX_AGE, ({ circonscription, election }) =>
  loadPublicStations(circonscription, election),
);
