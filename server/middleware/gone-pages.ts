import { isGonePage } from '#shared/gone-pages';

/** Pages supprimées sans redirection : vrai code 410, page d'erreur du site. */
export default defineEventHandler((event) => {
  if (!isGonePage(getRequestURL(event).pathname)) return;
  throw createError({ statusCode: 410, statusMessage: 'Gone' });
});
