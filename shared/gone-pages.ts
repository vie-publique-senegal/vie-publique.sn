/**
 * Pages supprimées pour de bon, sans redirection : l'adresse répond 410 (Gone).
 *
 * Lu par `server/middleware/gone-pages.ts` (réponse HTTP) et par le service worker, qui
 * efface sa copie de ces pages (`app/service-worker/sw.ts`).
 * ⚠️ Ne pas les ajouter au `Disallow` de robots.txt : un moteur doit pouvoir lire le 410.
 */
export const GONE_PAGES: readonly string[] = [
  // Supprimée le 27/12/2026. Une nouvelle version sera écrite sur viepubliquesenegal.org ;
  // une fois en ligne, remplacer cette ligne par une redirection 301 (`routeRules`).
  '/a-propos/financement-independance',
];

export function isGonePage(pathname: string): boolean {
  return GONE_PAGES.includes(pathname.replace(/\/+$/, ''));
}
