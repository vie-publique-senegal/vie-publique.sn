/**
 * L'assistant de l'Observatoire est-il allumé sur ce déploiement ?
 *
 * Lu par le bouton « Poser une question » APRÈS le montage : le HTML servi reste le même
 * pour tous, et un site sans la clé n'affiche rien. Ne dit rien d'autre que oui ou non.
 */
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store');
  setResponseHeader(event, 'X-Robots-Tag', 'noindex');
  return { enabled: Boolean(process.env.NUXT_MIGRATIONS_ASSISTANT_KEY) };
});
