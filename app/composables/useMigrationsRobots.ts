import { migrationsPageKind, migrationsRobots } from '#shared/migrations-seo';
import { MIGRATIONS_INDEXABLE } from '~/config/migrations';

/**
 * Directive robots d'une page de l'Observatoire : balise `<meta name="robots">` ET en-tête
 * `X-Robots-Tag`, toujours identiques (la règle est dans `shared/migrations-seo.ts`).
 *
 * Appelé par le layout pour toute la section ; une fiche d'événement ou de portrait le
 * rappelle avec `documented` (fiche d'événement trop mince, fiche de portrait marquée
 * `indexable: false` : `noindex`). Page indexable = rien n'est posé : la directive par
 * défaut du site s'applique.
 *
 * L'hôte est comparé à l'hôte canonique : une préproduction, une démonstration ou le
 * serveur de développement ne sont jamais indexables, quelle que soit leur configuration.
 */
export function useMigrationsRobots(options: { documented?: boolean } = {}) {
  const route = useRoute();
  const site = useSiteConfig();
  const canonicalHost = (() => {
    try {
      return new URL(String(site.url)).host;
    } catch {
      return 'www.vie-publique.sn';
    }
  })();
  const host = import.meta.server ? (useRequestHeaders(['host']).host ?? '') : window.location.host;

  const rule = computed(() =>
    migrationsRobots({
      kind: migrationsPageKind(route.path),
      launched: MIGRATIONS_INDEXABLE,
      siteIndexable: site.indexable !== false,
      host,
      canonicalHost,
      documented: options.documented,
    }),
  );

  // Rendu serveur : en-tête HTTP + balise, par le mécanisme du module robots.
  if (import.meta.server && rule.value) useRobotsRule(rule.value);
  // Navigation dans la section : la balise suit la page affichée.
  useHead({
    meta: computed(() => (rule.value ? [{ name: 'robots', content: rule.value }] : [])),
  });
  return rule;
}
