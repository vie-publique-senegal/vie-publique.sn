/**
 * Observatoire des migrations — identités et outils tiers de mesure.
 *
 * Les fiches de portrait ont une adresse et un titre NOMINATIFS : c'est voulu pour les
 * moteurs de recherche et les liens publics. Ces identités n'ont en revanche rien à faire
 * dans un outil de mesure d'audience ou de publicité (GA4, Clarity, pixel Meta).
 *
 * Fonctions pures, sans dépendance : elles servent au greffon d'initialisation des outils
 * (`app/plugins/analytics-idle.client.ts`), à la garde de navigation
 * (`app/plugins/migrations-portrait-boundary.client.ts`) et aux tests.
 */

const FACES = '/migrations/visages';

/** Chemin transmis à la place de celui d'une fiche : la mesure reste agrégée. */
export const PORTRAIT_ANALYTICS_PATH = `${FACES}/portrait`;
/** Titre transmis à la place du titre nominatif d'une fiche. */
export const PORTRAIT_ANALYTICS_TITLE = 'Fiche de portrait | Les visages du drame';

/** Vrai pour `/migrations/visages/<slug>` (jamais pour l'annuaire lui-même). */
export function isPortraitSheetPath(rawPath: string): boolean {
  const path = (rawPath.split(/[?#]/)[0] ?? '').replace(/\/+$/, '');
  return path.startsWith(`${FACES}/`) && path.length > FACES.length + 1;
}

/**
 * Paramètre de la recherche par nom de l'annuaire. Surtout pas `q`, `s`, `search`, `query`
 * ni `keyword` : la mesure améliorée de GA4 émet d'elle-même un événement de recherche,
 * avec le texte, pour ces noms-là (constaté sur les requêtes émises, 16/12/2026).
 */
export const DIRECTORY_SEARCH_PARAM = 'nom';

/** Vrai si l'adresse de l'annuaire porte une recherche par nom (`?nom=`). */
export function hasDirectorySearch(rawPath: string, search: string): boolean {
  const path = (rawPath.split(/[?#]/)[0] ?? '').replace(/\/+$/, '');
  return path === FACES && new URLSearchParams(search).has(DIRECTORY_SEARCH_PARAM);
}

/**
 * Une page de la section qui ne doit être ni enregistrée (Clarity) ni suivie (pixel Meta) :
 * une fiche nominative, ou l'annuaire ouvert sur une recherche par nom.
 */
export const isIdentifyingPage = (path: string, search = ''): boolean =>
  isPortraitSheetPath(path) || hasDirectorySearch(path, search);

/**
 * Adresse telle qu'elle peut être transmise à un outil de mesure (page ou provenance).
 *  - fiche nominative → chemin générique ; seuls les paramètres de campagne (`utm_*`) restent ;
 *  - annuaire → sans le paramètre de recherche par nom ;
 *  - toute autre adresse du site, et toute adresse d'un autre site → inchangée.
 * Une chaîne vide ou illisible est rendue telle quelle.
 */
export function analyticsUrl(raw: string, origin: string): string {
  if (!raw) return raw;
  let url: URL;
  try {
    url = new URL(raw, origin);
  } catch {
    return raw;
  }
  if (url.origin !== origin) return raw;
  if (isPortraitSheetPath(url.pathname)) {
    const kept = new URLSearchParams();
    for (const [key, value] of url.searchParams)
      if (key.startsWith('utm_')) kept.append(key, value);
    const query = kept.toString();
    return `${origin}${PORTRAIT_ANALYTICS_PATH}${query ? `?${query}` : ''}`;
  }
  if (hasDirectorySearch(url.pathname, url.search)) {
    url.searchParams.delete(DIRECTORY_SEARCH_PARAM);
    return url.toString();
  }
  return raw;
}

/**
 * Condition, en JavaScript de navigateur, sous laquelle un outil d'enregistrement ne doit
 * PAS être chargé — écrite pour le chargeur en ligne de Clarity (`nuxt.config.ts`), qui
 * s'exécute avant toute application. Même règle que `isIdentifyingPage`.
 */
export const IDENTIFYING_PAGE_JS =
  '/^\\/migrations\\/visages\\/[^/]/.test(location.pathname)||(/^\\/migrations\\/visages\\/?$/.test(location.pathname)&&/[?&]nom=/.test(location.search))';
