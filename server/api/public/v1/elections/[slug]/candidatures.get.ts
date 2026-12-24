import { PUBLIC_API_ROUTES } from '#shared/public-api-elections';

/** Candidats ou listes d'un scrutin, voix et sièges. */
export default definePublicApiHandler(PUBLIC_API_ROUTES.candidatures, PUBLIC_API_MAX_AGE, ({ slug }) =>
  loadPublicCandidacies(slug),
);
