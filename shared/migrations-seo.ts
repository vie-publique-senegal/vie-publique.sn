import { periodYear } from './migrations';
import type {
  MigrationsEvent,
  MigrationsLibrary,
  MigrationsPortrait,
  MigrationsPortraitCard,
  MigrationsSnapshot,
} from '../types/migrations';

/**
 * Référencement de l'Observatoire des migrations : UNE seule source de décision pour la
 * balise et l'en-tête robots, les dates du sitemap et les données structurées.
 *
 * Fonctions pures (aucun composable) : elles servent au layout, aux pages, à la source du
 * sitemap (`server/api/__sitemap__/urls.ts`) et aux tests de non-régression
 * (`test/unit/migrations/seo.test.ts`).
 *
 * Règles qui ne se négocient pas ici :
 *  - « Les visages du drame » est une base documentaire publique (doctrine du
 *    16/12/2026) : l'annuaire et chaque fiche PUBLIÉE sont indexables, sauf la fiche
 *    que la rédaction a marquée `indexable: false` ;
 *  - une fiche non publiée n'existe pas (404) : rien à indexer, rien dans le sitemap ;
 *  - le titre d'une fiche suit le statut réel : une disparition n'est jamais un décès,
 *    un signalement daté n'est jamais présenté comme la situation d'aujourd'hui ;
 *  - hors de l'hôte public de production, rien n'est indexable ;
 *  - Vie Publique n'est jamais déclaré producteur (`creator`) d'une donnée d'un tiers ;
 *  - aucune licence, date ou adresse de téléchargement n'est inventée : champ absent
 *    de la donnée = propriété absente du JSON-LD.
 */

/** Nom de la plateforme — source UNIQUE, ré-exportée par `app/config/migrations.ts`. */
export const MIGRATIONS_NAME = 'Observatoire des migrations irrégulières';

// ─── Robots ──────────────────────────────────────────────────────────────────

export type MigrationsPageKind = 'general' | 'event' | 'directory' | 'sheet';

const FACES = '/migrations/visages';
const EVENTS = '/migrations/evenements';

/** Nature d'une page de la section, d'après son chemin (sans paramètres). */
export function migrationsPageKind(rawPath: string): MigrationsPageKind {
  const path = (rawPath.split(/[?#]/)[0] ?? '').replace(/\/+$/, '');
  if (path === FACES) return 'directory';
  if (path.startsWith(`${FACES}/`)) return 'sheet';
  if (path.startsWith(`${EVENTS}/`)) return 'event';
  return 'general';
}

export interface MigrationsRobotsInput {
  kind: MigrationsPageKind;
  /** `MIGRATIONS_INDEXABLE` : le référencement de la section est décidé. */
  launched: boolean;
  /** Le site se déclare indexable (`site.env === 'production'`, module `@nuxtjs/seo`). */
  siteIndexable: boolean;
  /** Hôte de la requête (rendu serveur) ; `null` côté navigateur. */
  host: string | null;
  /** Hôte canonique de production (`www.vie-publique.sn`). */
  canonicalHost: string;
  /**
   * Fiche d'événement : suffisamment documentée (`isEventIndexable`). Fiche de portrait :
   * indexation autorisée (`isPortraitIndexable`). `false` = publiée, mais en `noindex`.
   */
  documented?: boolean;
}

/**
 * Directive robots d'une page de la section. `null` = page indexable : on laisse la
 * directive par défaut du site (`index, follow, max-image-preview:large…`).
 */
export function migrationsRobots(input: MigrationsRobotsInput): string | null {
  const publicHost = input.host === null || input.host === input.canonicalHost;
  if (!input.launched || !input.siteIndexable || !publicHost) return 'noindex, nofollow';
  if ((input.kind === 'event' || input.kind === 'sheet') && input.documented === false) {
    return 'noindex, follow';
  }
  return null;
}

/** Une fiche publiée est indexable, sauf exception consignée par la rédaction. */
export const isPortraitIndexable = (portrait: { indexable?: false }): boolean =>
  portrait.indexable !== false;

/** Photographie proposée aux moteurs d'images : fiche indexable et photo sans réserve. */
export const isPortraitPhotoIndexable = (portrait: {
  indexable?: false;
  photo: { indexable?: false } | null;
}): boolean =>
  !!portrait.photo && isPortraitIndexable(portrait) && portrait.photo.indexable !== false;

/**
 * Règles d'en-tête des photographies NON proposées aux moteurs (`X-Robots-Tag: noindex`),
 * une par fichier et par vignette. Calculées depuis la donnée publiée au moment du build
 * (`nuxt.config.ts`) : aucune règle tant qu'aucune exception n'est consignée.
 */
export function portraitPhotoRobotsRules(
  portraits: { indexable?: false; photo: { src: string; indexable?: false } | null }[],
): Record<string, { headers: Record<string, string> }> {
  const rules: Record<string, { headers: Record<string, string> }> = {};
  for (const portrait of portraits) {
    if (!portrait.photo || isPortraitPhotoIndexable(portrait)) continue;
    const { src } = portrait.photo;
    for (const path of [src, src.replace(/\.(jpe?g|png|webp)$/i, '-360.$1')]) {
      rules[path] = { headers: { 'X-Robots-Tag': 'noindex' } };
    }
  }
  return rules;
}

/** Longueur minimale du résumé d'une fiche d'événement référencée. */
export const EVENT_MIN_SUMMARY = 200;

/**
 * Une fiche d'événement n'est proposée aux moteurs que si elle est validée (jamais un
 * brouillon), datée, sourcée par au moins un article public et assez rédigée pour ne
 * pas être une page pauvre. Sinon elle reste consultable, en `noindex`, hors sitemap.
 */
export function isEventIndexable(event: MigrationsEvent): boolean {
  if (event.brouillon) return false;
  if (!event.dateFait || !event.lieu?.nom) return false;
  if (!event.sources.some((source) => /^https?:\/\//.test(source.url))) return false;
  const text = [event.resume, ...event.recitTexte].join(' ').trim();
  return text.length >= EVENT_MIN_SUMMARY;
}

// ─── Dates de dernière modification (sitemap, JSON-LD) ───────────────────────

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
const latest = (dates: (string | null | undefined)[]): string | undefined =>
  dates
    .filter((d): d is string => typeof d === 'string' && ISO_DAY.test(d))
    .map((d) => d.slice(0, 10))
    .sort()
    .at(-1);

/** Dernière modification d'une fiche : dernier bilan vérifié, publication ou révision. */
export function eventLastmod(event: MigrationsEvent): string | undefined {
  return latest([event.dateMaj, event.datePublication, ...event.revisions.map((r) => r.date)]);
}

export interface MigrationsSitemapEntry {
  loc: string;
  lastmod?: string;
  /** Photographie de la fiche, si elle est proposée aux moteurs d'images. */
  images?: { loc: string; title: string }[];
}

/**
 * Entrées de la section dans le sitemap, chacune avec sa vraie date : les pages
 * générales, les fiches d'événement référencées, l'annuaire des portraits et chaque
 * fiche de portrait PUBLIÉE et indexable. Une fiche retirée de la publication sort du
 * fichier de données, donc du sitemap, au même build.
 */
export function migrationsSitemapEntries(data: {
  snapshotDate: string;
  libraryDate: string;
  events: MigrationsEvent[];
  /** Cartes des portraits publiés (`portraits-index.json`). */
  portraits?: MigrationsPortraitCard[];
  /** Date d'actualisation du lot de portraits. */
  portraitsDate?: string | null;
}): MigrationsSitemapEntry[] {
  const indexable = data.events.filter(isEventIndexable);
  const eventsDate = latest(indexable.map(eventLastmod));
  const sheets = (data.portraits ?? []).filter(isPortraitIndexable);
  return [
    { loc: '/migrations', lastmod: latest([data.snapshotDate, eventsDate]) },
    { loc: '/migrations/ressources', lastmod: latest([data.libraryDate]) },
    { loc: EVENTS, lastmod: eventsDate },
    ...indexable.map((event) => ({
      loc: `${EVENTS}/${event.slug}`,
      lastmod: eventLastmod(event),
    })),
    ...(sheets.length
      ? [{ loc: FACES, lastmod: latest([data.portraitsDate, ...sheets.map((p) => p.miseAJour)]) }]
      : []),
    ...sheets.map((portrait) => ({
      loc: `${FACES}/${portrait.slug}`,
      lastmod: latest([portrait.miseAJour]),
      ...(isPortraitPhotoIndexable(portrait) && {
        images: [{ loc: portrait.photo!.src, title: `Portrait de ${portrait.nomPublic}` }],
      }),
    })),
  ];
}

// ─── Fiches de portrait : titre et description ───────────────────────────────

/**
 * Situation d'une fiche, en une formule datée. Le statut décide de tout : un
 * signalement garde son mois (« Signalé sans nouvelles en octobre 2024 ») et n'affirme
 * rien d'aujourd'hui ; « Sans nouvelles depuis … » est réservé à une disparition
 * vérifiée ; un décès n'est écrit que confirmé. Rien n'est déduit ni complété.
 */
export function portraitSituation(
  portrait: Pick<MigrationsPortrait, 'statut' | 'signalement' | 'dernieresNouvelles'>,
): string {
  switch (portrait.statut) {
    case 'signale':
      return `Signalé sans nouvelles en ${portrait.signalement}`;
    case 'disparu':
      return `Sans nouvelles depuis ${portrait.dernieresNouvelles}`;
    case 'decede':
      return 'Décès confirmé';
    case 'retrouve':
      return 'Contact rétabli';
    default:
      return 'Fiche en cours de validation';
  }
}

/**
 * Titre et description d'une fiche, composés des seuls champs validés. Un champ absent
 * n'est pas remplacé : ni lieu, ni âge, ni date, ni circonstance inventés.
 */
export function portraitSeo(
  portrait: Pick<
    MigrationsPortrait,
    | 'nomPublic'
    | 'statut'
    | 'age'
    | 'signalement'
    | 'dernieresNouvelles'
    | 'localite'
    | 'departLieu'
    | 'departDate'
  >,
): { title: string; description: string } {
  const who = portrait.age ? `${portrait.nomPublic}, ${portrait.age}` : portrait.nomPublic;
  const situation: Record<string, string> = {
    signale: `signalé sans nouvelles en ${portrait.signalement}`,
    disparu: `sans nouvelles depuis ${portrait.dernieresNouvelles}`,
    decede: 'décès confirmé',
    retrouve: 'contact rétabli avec ses proches',
  };
  const departure = [portrait.departLieu, portrait.departDate].filter(Boolean).join(', ');
  const verified = portrait.statut !== 'signale' && portrait.statut !== 'a-verifier';
  const sentences = [
    `${who} : ${situation[portrait.statut] ?? 'fiche en cours de validation'}.`,
    portrait.localite && `Localité d’origine : ${portrait.localite}.`,
    departure && `${verified ? 'Départ' : 'Départ rapporté'} : ${departure}.`,
    verified &&
      portrait.statut !== 'disparu' &&
      portrait.dernieresNouvelles &&
      `Dernières nouvelles : ${portrait.dernieresNouvelles}.`,
    'Ce que l’on sait, les sources et la date de vérification. Correction ou retrait sur demande.',
  ];
  return {
    title: `${portrait.nomPublic} – ${portraitSituation(portrait)}`,
    description: sentences.filter(Boolean).join(' '),
  };
}

// ─── Données structurées ─────────────────────────────────────────────────────

type Json = Record<string, unknown>;

const PUBLISHER = (siteUrl: string): Json => ({
  '@type': 'Organization',
  name: 'Vie Publique Sénégal',
  url: siteUrl,
});

/** Fil d'Ariane de la section (elle n'utilise pas `<AppBreadcrumb>` : aucun doublon). */
export function buildMigrationsBreadcrumb(
  siteUrl: string,
  items: { name: string; path: string }[],
): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Accueil', path: '/' }, ...items].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${siteUrl}${item.path === '/' ? '' : item.path}`,
    })),
  };
}

const yearsCoverage = (years: number[]): string | undefined => {
  if (!years.length) return undefined;
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(min) : `${min}/${max}`;
};

/** Identifiant stable du jeu de données d'un organisme (page Ressources). */
const datasetId = (siteUrl: string, id: string) => `${siteUrl}/migrations/ressources#source-${id}`;

/**
 * Tableau de bord : la COMPILATION publiée par l'Observatoire. Vie Publique en est
 * l'éditeur (`publisher`), pas le producteur : pas de `creator`, les publications
 * d'origine sont dans `isBasedOn` avec leur organisme.
 */
export function buildDashboardDataset(
  snapshot: MigrationsSnapshot,
  options: { siteUrl: string; name: string; description: string; spatial: string },
): Json {
  const { siteUrl } = options;
  const years = [
    ...snapshot.observations.map((o) => periodYear(o.periode)),
    ...Object.keys(snapshot.frontex.mois).map((y) => Number.parseInt(y.slice(0, 4), 10)),
  ].filter((y): y is number => typeof y === 'number' && Number.isFinite(y));
  const producers = [...new Set(snapshot.sources.map((s) => s.organisme))];
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': `${siteUrl}/migrations#donnees`,
    name: options.name,
    description: `${options.description} Compilation de chiffres publiés par : ${producers.join(' ; ')}. Vie Publique Sénégal rassemble et cite ces publications, sans en être le producteur ; les sources ne sont ni additionnées ni moyennées entre elles.`,
    url: `${siteUrl}/migrations`,
    inLanguage: 'fr',
    isAccessibleForFree: true,
    dateModified: snapshot.dateConsolidation,
    temporalCoverage: yearsCoverage(years),
    spatialCoverage: { '@type': 'Place', name: options.spatial },
    variableMeasured: [...new Set(snapshot.observations.map((o) => o.indicateur))],
    publisher: PUBLISHER(siteUrl),
    includedInDataCatalog: { '@id': `${siteUrl}/migrations/ressources#catalogue` },
    isBasedOn: snapshot.sources.map((source) => ({
      '@type': 'CreativeWork',
      name: `${source.publication}${source.periode ? ` (${source.periode})` : ''}`,
      url: source.url,
      publisher: { '@type': 'Organization', name: source.organisme },
    })),
  };
}

/**
 * Page Ressources : le catalogue des sources (`DataCatalog`) et un `Dataset` par
 * organisme producteur — `creator` = l'organisme d'origine. Ni licence ni fichier à
 * télécharger : la donnée n'en déclare pas.
 */
export function buildResourcesGraph(
  library: MigrationsLibrary,
  options: { siteUrl: string; name: string; title: string; description: string },
): Json {
  const { siteUrl } = options;
  const pageUrl = `${siteUrl}/migrations/ressources`;
  const datasets = library.organismes
    .filter((org) => org.indicateurs.length > 0)
    .map((org) => {
      const docs = library.documents.filter((doc) => org.documents.includes(doc.id));
      return {
        '@type': 'Dataset',
        '@id': datasetId(siteUrl, org.id),
        name: `${org.nom} : ${org.indicateurs.join(', ')}`,
        description: `${org.donnees} ${org.limites}`.trim(),
        url: datasetId(siteUrl, org.id),
        inLanguage: 'fr',
        isAccessibleForFree: true,
        creator: {
          '@type': 'Organization',
          name: org.nom,
          ...(org.sigle && { alternateName: org.sigle }),
          url: org.site.url,
        },
        spatialCoverage: { '@type': 'Place', name: org.perimetre },
        temporalCoverage: yearsCoverage(docs.flatMap((doc) => doc.annees)),
        variableMeasured: org.indicateurs,
        includedInDataCatalog: { '@id': `${pageUrl}#catalogue` },
        isBasedOn: docs.map((doc) => doc.url),
      };
    });
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#page`,
        url: pageUrl,
        name: options.title,
        description: options.description,
        inLanguage: 'fr',
        dateModified: library.dateConsolidation,
        isPartOf: { '@type': 'WebSite', url: siteUrl },
        hasPart: library.documents.map((doc) => ({
          '@type': 'CreativeWork',
          name: `${doc.publication}${doc.periode ? ` (${doc.periode})` : ''}`,
          url: doc.urlDocument ?? doc.url,
          publisher: { '@type': 'Organization', name: doc.organisme },
          ...(doc.description && { description: doc.description }),
        })),
      },
      {
        '@type': 'DataCatalog',
        '@id': `${pageUrl}#catalogue`,
        name: `${options.name} : catalogue des sources`,
        description: options.description,
        url: `${pageUrl}#sources`,
        inLanguage: 'fr',
        dateModified: library.dateConsolidation,
        publisher: PUBLISHER(siteUrl),
        dataset: datasets.map((d) => ({ '@id': d['@id'] })),
      },
      ...datasets,
      {
        '@type': 'DefinedTermSet',
        '@id': `${pageUrl}#glossaire`,
        name: 'Glossaire et sigles',
        url: `${pageUrl}#glossaire`,
        inLanguage: 'fr',
        hasDefinedTerm: library.glossaire.map((entry) => ({
          '@type': 'DefinedTerm',
          name: entry.terme,
          ...(entry.developpe && { alternateName: entry.developpe }),
          description: entry.definition,
          url: `${pageUrl}#glossaire-${entry.id}`,
        })),
      },
    ],
  };
}

/** Chronologie : la liste des fiches référencées (jamais un brouillon). */
export function buildEventsCollection(
  events: MigrationsEvent[],
  options: { siteUrl: string; title: string; description: string },
): Json {
  const { siteUrl } = options;
  const listed = events.filter(isEventIndexable);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: `${siteUrl}${EVENTS}`,
    name: options.title,
    description: options.description,
    inLanguage: 'fr',
    dateModified: latest(listed.map(eventLastmod)),
    isPartOf: { '@type': 'WebSite', url: siteUrl },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: listed.length,
      itemListElement: listed.map((event, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: event.titre,
        url: `${siteUrl}${EVENTS}/${event.slug}`,
      })),
    },
  };
}

/**
 * Fiche de portrait : la personne (`Person`), sans rien affirmer que la fiche ne dise.
 * Ni date de naissance, ni date de décès, ni adresse : ces champs n'existent pas dans
 * la donnée. `ProfilePage` n'est pas employé — Google le réserve aux profils tenus par
 * la personne elle-même (créateur, auteur, membre), ce qu'une fiche documentaire
 * rédigée par un tiers n'est pas.
 */
export function buildPortraitPerson(
  portrait: MigrationsPortrait,
  options: { siteUrl: string; description: string },
): Json {
  const { siteUrl } = options;
  const pageUrl = `${siteUrl}${FACES}/${portrait.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${pageUrl}#personne`,
    name: portrait.nomPublic,
    description: options.description,
    mainEntityOfPage: pageUrl,
    ...(isPortraitPhotoIndexable(portrait) && { image: `${siteUrl}${portrait.photo!.src}` }),
    ...(portrait.localite && { homeLocation: { '@type': 'Place', name: portrait.localite } }),
    ...(portrait.liens.length && {
      subjectOf: portrait.liens.map((link) => ({
        '@type': link.type === 'video' ? 'VideoObject' : 'CreativeWork',
        name: link.titre,
        url: link.url,
        ...(link.media && { publisher: { '@type': 'Organization', name: link.media } }),
      })),
    }),
  };
}

/** Annuaire : la liste des fiches publiées et indexables. */
export function buildFacesCollection(
  portraits: MigrationsPortraitCard[],
  options: { siteUrl: string; title: string; description: string; updatedAt: string | null },
): Json {
  const { siteUrl } = options;
  const listed = portraits.filter(isPortraitIndexable);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: `${siteUrl}${FACES}`,
    name: options.title,
    description: options.description,
    inLanguage: 'fr',
    dateModified: latest([options.updatedAt, ...listed.map((p) => p.miseAJour)]),
    isPartOf: { '@type': 'WebSite', url: siteUrl },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: listed.length,
      itemListElement: listed.map((portrait, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: portrait.nomPublic,
        url: `${siteUrl}${FACES}/${portrait.slug}`,
      })),
    },
  };
}
