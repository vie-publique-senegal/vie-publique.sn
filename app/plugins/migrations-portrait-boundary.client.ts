import { isPortraitSheetPath } from '#shared/migrations-privacy';

/**
 * Une fiche de portrait est toujours chargée comme un document à part entière.
 *
 * Pourquoi : son adresse porte le nom de la personne. Lors d'une navigation interne
 * (sans rechargement), les outils tiers lisent eux-mêmes la nouvelle adresse dans le
 * navigateur — la page vue automatique de GA4 ignore toute surcharge de `page_location`
 * (constaté sur les requêtes émises, 16/12/2026), Clarity redémarre son enregistrement à
 * chaque changement d'historique. Aucun réglage côté page ne l'empêche de façon sûre.
 *
 * Un chargement complet rend la chose déterministe : à l'arrivée sur une fiche, l'outil
 * de mesure démarre avec une adresse et un titre génériques, Clarity et le pixel Meta ne
 * démarrent pas (`analytics-idle.client.ts`, chargeur Clarity de `nuxt.config.ts`) ; au
 * départ, la page suivante repart de zéro et ne reçoit que l'origine comme provenance
 * (`Referrer-Policy: strict-origin` sur les fiches).
 *
 * Concerne toute navigation dont le départ OU l'arrivée est une fiche, y compris d'une
 * fiche à une autre. Une ancre dans la même fiche reste une navigation ordinaire.
 */
export default defineNuxtPlugin(() => {
  useRouter().beforeEach((to, from) => {
    // Premier affichage : `from` n'a aucune route — rien à faire.
    if (!from.matched.length || to.path === from.path) return;
    if (!isPortraitSheetPath(to.path) && !isPortraitSheetPath(from.path)) return;
    window.location.assign(to.fullPath);
    return false;
  });
});
