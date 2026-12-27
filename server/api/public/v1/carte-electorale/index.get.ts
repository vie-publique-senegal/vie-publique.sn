import { PUBLIC_API_ROUTES } from '#shared/public-api-elections';

/** Électeurs et bureaux par département et zone de la diaspora. */
export default definePublicApiHandler(PUBLIC_API_ROUTES.carte, PUBLIC_API_MAX_AGE, ({ election }) =>
  loadPublicMap(election),
);
