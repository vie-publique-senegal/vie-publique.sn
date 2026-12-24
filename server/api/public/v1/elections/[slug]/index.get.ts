import { PUBLIC_API_ROUTES } from '#shared/public-api-elections';

/** Un scrutin : dates, participation et totaux. */
export default definePublicApiHandler(PUBLIC_API_ROUTES.election, PUBLIC_API_MAX_AGE, ({ slug }) =>
  loadPublicElection(slug),
);
