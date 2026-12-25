import { PUBLIC_API_ROUTES } from '#shared/public-api-elections';

/** Liste des scrutins publiés. */
export default definePublicApiHandler(PUBLIC_API_ROUTES.elections, PUBLIC_API_MAX_AGE, () =>
  loadPublicElections(),
);
