import {
  PORTRAIT_ANALYTICS_TITLE,
  analyticsUrl,
  isPortraitSheetPath,
} from '#shared/migrations-privacy';

/**
 * GA4 ne reçoit jamais l'identité d'une fiche de portrait (`shared/migrations-privacy.ts`).
 *
 * `enforce: 'pre'` est indispensable : le greffon de `nuxt-gtag` met en file sa commande
 * `config` dès le démarrage de l'application (seul le chargement de gtag.js est différé par
 * `analytics-idle.client.ts`), et c'est elle qui émet la page vue initiale. Les valeurs
 * neutres doivent donc être en place AVANT lui :
 *  - dans la configuration du module, pour la page vue initiale ;
 *  - par `gtag('set', …)`, pour tous les événements suivants de la page (défilement, clics
 *    sortants, engagement, événements `migrations_*`).
 * Rien n'est modifié sur les autres pages du site. La page n'étant jamais quittée par
 * navigation interne (`migrations-portrait-boundary.client.ts`), ce réglage initial suffit.
 */
export default defineNuxtPlugin({
  name: 'migrations-analytics-identity',
  enforce: 'pre',
  setup() {
    const { origin, href, pathname } = window.location;
    const pageLocation = analyticsUrl(href, origin);
    const pageReferrer = analyticsUrl(document.referrer, origin);
    if (pageLocation === href && pageReferrer === document.referrer) return;

    const neutral = {
      page_location: pageLocation,
      page_referrer: pageReferrer,
      ...(isPortraitSheetPath(pathname) && { page_title: PORTRAIT_ANALYTICS_TITLE }),
    };
    const options = useRuntimeConfig().public.gtag as { config?: Record<string, unknown> };
    if (options) options.config = { ...options.config, ...neutral };

    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer || [];
    // gtag.js n'accepte que l'objet `arguments`, pas un tableau.
    (function gtag(..._args: unknown[]) {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    })('set', neutral);
  },
});
