/* eslint-disable @typescript-eslint/no-explicit-any -- arbres JSON-LD lus tels quels */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import libraryJson from '../../../app/assets/data/migrations/bibliotheque.json';
import eventsJson from '../../../app/assets/data/migrations/evenements.json';
import portraitsIndex from '../../../app/assets/data/migrations/portraits-index.json';
import portraitsJson from '../../../app/assets/data/migrations/portraits.json';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import { toPublicEvents, toPublicPortraits } from '../../../shared/migrations-editorial';
import {
  DIRECTORY_SEARCH_PARAM,
  IDENTIFYING_PAGE_JS,
  PORTRAIT_ANALYTICS_PATH,
  analyticsUrl,
  isIdentifyingPage,
  isPortraitSheetPath,
} from '../../../shared/migrations-privacy';
import {
  buildDashboardDataset,
  buildFacesCollection,
  buildPortraitPerson,
  isPortraitIndexable,
  portraitPhotoRobotsRules,
  portraitSeo,
  portraitSituation,
  buildEventsCollection,
  buildMigrationsBreadcrumb,
  buildResourcesGraph,
  isEventIndexable,
  migrationsPageKind,
  migrationsRobots,
  migrationsSitemapEntries,
  type MigrationsRobotsInput,
} from '../../../shared/migrations-seo';
import type {
  MigrationsLibrary,
  MigrationsPortrait,
  MigrationsPortraitCard,
  MigrationsSnapshot,
} from '../../../types/migrations';

/**
 * Non-régression du référencement de l'Observatoire (ouvert le 16/12/2026).
 *
 * Accidents à empêcher : le retour du `noindex` sur les pages publiques — annuaire et
 * fiches de portrait compris depuis la doctrine du 16/12/2026 —, l'indexation d'une
 * fiche non publiée ou que la rédaction n'ouvre pas aux moteurs, un titre qui déduirait
 * un décès d'une disparition, et un nom transmis à un outil de mesure. Ces tests lisent la
 * règle (`shared/migrations-seo.ts`), la configuration et les données ; le HTML réellement
 * servi est contrôlé par `npm run migrations:seo-verifier`.
 */
const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const SITE = 'https://www.vie-publique.sn';
const snapshot = snapshotJson as unknown as MigrationsSnapshot;
const library = libraryJson as unknown as MigrationsLibrary;
const events = toPublicEvents(eventsJson.evenements);
const cards = portraitsIndex.portraits as MigrationsPortraitCard[];
const sheets = portraitsJson.portraits as MigrationsPortrait[];

const production: Omit<MigrationsRobotsInput, 'kind'> = {
  launched: true,
  siteIndexable: true,
  host: 'www.vie-publique.sn',
  canonicalHost: 'www.vie-publique.sn',
};

describe('référencement : configuration', () => {
  const config = read('app/config/migrations.ts');
  const nuxt = read('nuxt.config.ts');

  it('la section est ouverte au référencement', () => {
    expect(config).toMatch(/export const MIGRATIONS_INDEXABLE = true;/);
  });

  it('le sitemap n’exclut ni la section ni les portraits', () => {
    const exclude = nuxt.match(/exclude:\s*\[([\s\S]*?)\]/)?.[1] ?? '';
    // Seules exceptions : deux pages `noindex` hors navigation (support de conférence,
    // récit immersif à l'essai). Aucun motif large, rien sur les pages référencées.
    const excluded = [...exclude.matchAll(/'(\/migrations[^']*)'/g)].map((m) => m[1]);
    expect(excluded).toEqual(['/migrations/conference-dakar-2026', '/migrations/traversee']);
  });

  it('plus de noindex systématique : ni règle de route, ni drapeau, ni en-tête global des photos', () => {
    expect(nuxt).not.toMatch(/'\/migrations\/visages[^']*':\s*\{\s*robots:/);
    expect(nuxt).not.toMatch(/'\/migrations-media\/portraits\/\*\*'/);
    expect(config).not.toContain('MIGRATIONS_FACES_INDEXABLE');
    // L'exception se consigne fiche par fiche : les règles sont calculées depuis la donnée.
    expect(nuxt).toContain('portraitPhotoRobotsRules(');
  });

  it('aucun Disallow robots.txt sur la section (un robot bloqué ne lit pas le noindex)', () => {
    const disallow = nuxt.match(/disallow:\s*\[([\s\S]*?)\]/)?.[1] ?? '';
    expect(disallow).not.toContain('migrations');
  });

  it('le layout confie la décision à la règle partagée', () => {
    expect(read('app/layouts/migrations.vue')).toContain('useMigrationsRobots()');
  });
});

describe('référencement : règle robots', () => {
  it('reconnaît la nature de chaque page', () => {
    expect(migrationsPageKind('/migrations')).toBe('general');
    expect(migrationsPageKind('/migrations/')).toBe('general');
    expect(migrationsPageKind('/migrations/ressources')).toBe('general');
    expect(migrationsPageKind('/migrations/evenements')).toBe('general');
    expect(migrationsPageKind('/migrations/evenements/un-naufrage')).toBe('event');
    expect(migrationsPageKind('/migrations/visages')).toBe('directory');
    expect(migrationsPageKind('/migrations/visages/')).toBe('directory');
    expect(migrationsPageKind('/migrations/visages/prenom-nom')).toBe('sheet');
    expect(migrationsPageKind('/migrations/visages/prenom-nom?compat=1')).toBe('sheet');
  });

  it('en production : pages générales et fiches d’événement documentées indexables', () => {
    expect(migrationsRobots({ ...production, kind: 'general' })).toBeNull();
    expect(migrationsRobots({ ...production, kind: 'event', documented: true })).toBeNull();
  });

  it('annuaire et fiches de portrait publiées sont indexables', () => {
    expect(migrationsRobots({ ...production, kind: 'directory' })).toBeNull();
    expect(migrationsRobots({ ...production, kind: 'sheet' })).toBeNull();
    expect(migrationsRobots({ ...production, kind: 'sheet', documented: true })).toBeNull();
  });

  it('une fiche que la rédaction n’ouvre pas aux moteurs reste en noindex', () => {
    expect(migrationsRobots({ ...production, kind: 'sheet', documented: false })).toBe(
      'noindex, follow',
    );
    expect(isPortraitIndexable({})).toBe(true);
    expect(isPortraitIndexable({ indexable: false })).toBe(false);
  });

  it('une fiche d’événement trop mince reste en noindex', () => {
    expect(migrationsRobots({ ...production, kind: 'event', documented: false })).toBe(
      'noindex, follow',
    );
  });

  it('hors production publique, rien n’est indexable', () => {
    const kinds = ['general', 'event', 'directory', 'sheet'] as const;
    for (const kind of kinds) {
      for (const override of [
        { siteIndexable: false },
        { host: 'localhost:3000' },
        { host: 'preprod.vie-publique.sn' },
        { host: 'vie-publique.sn' },
        { host: '' },
        { launched: false },
      ]) {
        expect(migrationsRobots({ ...production, ...override, kind, documented: true })).toBe(
          'noindex, nofollow',
        );
      }
    }
  });
});

describe('référencement : sitemap', () => {
  const entries = migrationsSitemapEntries({
    snapshotDate: snapshot.dateConsolidation,
    libraryDate: library.dateConsolidation,
    events,
    portraits: cards,
    portraitsDate: portraitsIndex.dateActualisation,
  });
  const locs = entries.map((entry) => entry.loc);

  it('contient les trois pages générales et les fiches d’événement référencées', () => {
    expect(locs).toContain('/migrations');
    expect(locs).toContain('/migrations/ressources');
    expect(locs).toContain('/migrations/evenements');
    const sheets = events.filter(isEventIndexable);
    expect(sheets.length).toBeGreaterThan(0);
    for (const event of sheets) expect(locs).toContain(`/migrations/evenements/${event.slug}`);
  });

  it('contient l’annuaire et chaque fiche de portrait publiée et indexable, datée', () => {
    expect(cards.length).toBeGreaterThan(0);
    expect(locs).toContain('/migrations/visages');
    for (const card of cards.filter(isPortraitIndexable)) {
      const entry = entries.find((e) => e.loc === `/migrations/visages/${card.slug}`);
      expect(entry?.lastmod).toBe(card.miseAJour);
    }
    expect(locs.filter((loc) => loc.startsWith('/migrations/visages/'))).toHaveLength(
      cards.filter(isPortraitIndexable).length,
    );
  });

  it('une fiche retirée, non publiée ou fermée aux moteurs sort du sitemap', () => {
    const [first, second, ...rest] = cards;
    const after = migrationsSitemapEntries({
      snapshotDate: snapshot.dateConsolidation,
      libraryDate: library.dateConsolidation,
      events,
      // La première est retirée du lot ; la deuxième reste publiée, sans indexation.
      portraits: [{ ...second!, indexable: false }, ...rest],
    }).map((entry) => entry.loc);
    expect(after).not.toContain(`/migrations/visages/${first!.slug}`);
    expect(after).not.toContain(`/migrations/visages/${second!.slug}`);
    expect(after).toContain(`/migrations/visages/${rest[0]!.slug}`);
    // Sans aucune fiche, l'annuaire n'est pas proposé non plus.
    expect(
      migrationsSitemapEntries({
        snapshotDate: snapshot.dateConsolidation,
        libraryDate: library.dateConsolidation,
        events,
        portraits: [],
      }).some((entry) => entry.loc.startsWith('/migrations/visages')),
    ).toBe(false);
  });

  it('la photographie d’une fiche n’est proposée que si rien ne s’y oppose', () => {
    const card = cards.find((c) => c.photo)!;
    const entryOf = (portrait: MigrationsPortraitCard) =>
      migrationsSitemapEntries({
        snapshotDate: snapshot.dateConsolidation,
        libraryDate: library.dateConsolidation,
        events,
        portraits: [portrait],
      }).find((entry) => entry.loc.endsWith(`/${portrait.slug}`));
    expect(entryOf(card)!.images?.[0]?.loc).toBe(card.photo!.src);
    const closed = { ...card, photo: { ...card.photo!, indexable: false as const } };
    expect(entryOf(closed)!.images).toBeUndefined();
    expect(Object.keys(portraitPhotoRobotsRules([card]))).toEqual([]);
    expect(portraitPhotoRobotsRules([closed])).toEqual({
      [card.photo!.src]: { headers: { 'X-Robots-Tag': 'noindex' } },
      [card.photo!.src.replace(/\.jpg$/, '-360.jpg')]: { headers: { 'X-Robots-Tag': 'noindex' } },
    });
  });

  it('ne contient aucune adresse à paramètre', () => {
    expect(locs.every((loc) => !/[?#]/.test(loc))).toBe(true);
  });

  it('chaque entrée porte une vraie date, tirée des données', () => {
    for (const entry of entries) expect(entry.lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const dashboard = entries.find((entry) => entry.loc === '/migrations')!;
    expect(dashboard.lastmod! >= snapshot.dateConsolidation).toBe(true);
    expect(entries.find((entry) => entry.loc === '/migrations/ressources')!.lastmod).toBe(
      library.dateConsolidation,
    );
  });

  it('un brouillon ou une fiche sans source publique n’est jamais référencé', () => {
    const base = events[0]!;
    expect(isEventIndexable({ ...base, brouillon: true })).toBe(false);
    expect(isEventIndexable({ ...base, sources: [] })).toBe(false);
    expect(isEventIndexable({ ...base, resume: 'Trop court.', recitTexte: [] })).toBe(false);
  });
});

describe('référencement : données structurées', () => {
  const dataset = buildDashboardDataset(snapshot, {
    siteUrl: SITE,
    name: 'Nom',
    description: 'Description.',
    spatial: 'Sénégal',
  });
  const resources = buildResourcesGraph(library, {
    siteUrl: SITE,
    name: 'Observatoire',
    title: 'Titre',
    description: 'Description.',
  });
  const graph = resources['@graph'] as Record<string, any>[];
  const datasets = graph.filter((node) => node['@type'] === 'Dataset');
  const isVp = (org: any) => /vie.?publique/i.test(JSON.stringify(org ?? ''));

  it('Vie Publique n’est jamais déclaré producteur d’une donnée', () => {
    expect(dataset.creator).toBeUndefined();
    expect(isVp(dataset.publisher)).toBe(true);
    expect(datasets.length).toBeGreaterThan(0);
    for (const node of datasets) {
      expect(node.creator?.name).toBeTruthy();
      expect(isVp(node.creator)).toBe(false);
    }
    for (const work of dataset.isBasedOn as any[]) expect(isVp(work.publisher)).toBe(false);
  });

  it('chaque jeu de données cite son producteur d’origine tel que décrit dans le catalogue', () => {
    const names = library.organismes.map((org) => org.nom);
    for (const node of datasets) expect(names).toContain(node.creator.name);
  });

  it('aucune licence ni adresse de téléchargement n’est inventée', () => {
    const all = JSON.stringify([dataset, resources]);
    expect(all).not.toContain('"license"');
    expect(all).not.toContain('"distribution"');
    expect(all).not.toContain('"contentUrl"');
  });

  it('aucun nom de portrait dans les données structurées', () => {
    const all = JSON.stringify([
      dataset,
      resources,
      buildEventsCollection(events, { siteUrl: SITE, title: 'T', description: 'D' }),
    ]);
    for (const portrait of portraitsIndex.portraits as { slug: string; nomPublic: string }[]) {
      expect(all).not.toContain(portrait.slug);
      expect(all).not.toContain(portrait.nomPublic);
    }
  });

  it('dates et couverture viennent des données', () => {
    expect(dataset.dateModified).toBe(snapshot.dateConsolidation);
    expect(String(dataset.temporalCoverage)).toMatch(/^\d{4}(\/\d{4})?$/);
    const catalog = graph.find((node) => node['@type'] === 'DataCatalog')!;
    expect(catalog.dateModified).toBe(library.dateConsolidation);
    expect(catalog.dataset).toHaveLength(datasets.length);
  });

  it('la chronologie ne liste que des fiches référencées, en adresses absolues', () => {
    const collection = buildEventsCollection(events, {
      siteUrl: SITE,
      title: 'T',
      description: 'D',
    }) as any;
    const items = collection.mainEntity.itemListElement as any[];
    expect(items).toHaveLength(events.filter(isEventIndexable).length);
    for (const item of items)
      expect(item.url).toMatch(
        /^https:\/\/www\.vie-publique\.sn\/migrations\/evenements\/[a-z0-9-]+$/,
      );
  });

  it('fil d’Ariane : positions continues, adresses absolues', () => {
    const crumb = buildMigrationsBreadcrumb(SITE, [{ name: 'Observatoire', path: '/migrations' }]);
    const items = crumb.itemListElement as any[];
    expect(items.map((item) => item.position)).toEqual([1, 2]);
    expect(items[0].item).toBe(SITE);
    expect(items[1].item).toBe(`${SITE}/migrations`);
  });

  it('les JSON-LD des pages portent une clé et passent par innerHTML', () => {
    for (const page of [
      'app/pages/migrations/index.vue',
      'app/pages/migrations/ressources.vue',
      'app/pages/migrations/evenements/index.vue',
      'app/pages/migrations/evenements/[slug].vue',
      'app/pages/migrations/visages/index.vue',
      'app/pages/migrations/visages/[slug].vue',
    ]) {
      const source = read(page);
      const scripts = source.match(/type: 'application\/ld\+json'/g) ?? [];
      const keys = source.match(/key: 'ld-/g) ?? [];
      expect(scripts.length).toBeGreaterThan(0);
      expect(keys.length).toBe(scripts.length);
      expect(source).not.toMatch(/children:\s*JSON\.stringify/);
    }
  });
});

describe('référencement : personnes privées et mesure d’audience', () => {
  it('plus de `data-nosnippet` sur les noms : la rubrique doit pouvoir être trouvée', () => {
    for (const file of [
      'app/components/Migrations/FacesBand.vue',
      'app/components/Migrations/PortraitGrid.vue',
      'app/pages/migrations/index.vue',
      'app/pages/migrations/visages/index.vue',
      'app/pages/migrations/visages/[slug].vue',
    ]) {
      expect(read(file)).not.toContain('data-nosnippet');
    }
  });

  it('aucun événement de mesure ne transmet un nom, un identifiant de portrait ou une recherche', () => {
    for (const file of [
      'app/pages/migrations/visages/index.vue',
      'app/pages/migrations/visages/[slug].vue',
      'app/components/Migrations/PortraitGrid.vue',
      'app/components/Migrations/FacesBand.vue',
      'app/components/Migrations/Portraits.vue',
    ]) {
      const calls = read(file).match(/track(Once)?\([\s\S]*?\);/g) ?? [];
      for (const call of calls) expect(call).not.toMatch(/slug|nom|search|portrait\./i);
    }
  });

  it('chaque photographie éditoriale a ses variantes allégées', () => {
    const photos = JSON.parse(read('app/assets/data/migrations/photos.json'))
      .emplacements as Record<string, { src: string; width?: number } | null>;
    for (const photo of Object.values(photos)) {
      if (!photo || !/^\/migrations-media\/(photos|illustrations)\//.test(photo.src)) continue;
      for (const width of [800, 900])
        expect(existsSync(join(root, 'public', photo.src.replace(/\.jpg$/, `-${width}.jpg`)))).toBe(
          true,
        );
      if ((photo.width ?? 0) > 1600)
        expect(existsSync(join(root, 'public', photo.src.replace(/\.jpg$/, '-1600.jpg')))).toBe(
          true,
        );
    }
  });

  it('chaque photographie d’événement a sa vignette allégée', () => {
    for (const row of eventsJson.evenements as { photo?: { src?: string } | null }[]) {
      const src = row.photo?.src;
      if (!src?.startsWith('/migrations-media/evenements/')) continue;
      expect(existsSync(join(root, 'public', src.replace(/\.jpg$/, '-480.jpg')))).toBe(true);
    }
  });
});

describe('fiches de portrait : titre, description, données structurées', () => {
  const base: MigrationsPortrait = {
    id: 'T-1',
    slug: 'personne-fictive',
    nomPublic: 'Personne Fictive',
    statut: 'signale',
    age: '31 ans',
    dernieresNouvelles: '',
    signalement: 'octobre 2024',
    annee: 2024,
    localite: null,
    departDate: null,
    departLieu: null,
    recit: '',
    chronologie: [],
    photo: { src: '/migrations-media/portraits/personne-fictive.jpg', credit: 'crédit' },
    liens: [],
    sourcePublique: null,
    miseAJour: '2026-12-13',
    evenementId: null,
  };

  it('accorde la formule au statut réel, sans jamais déduire un décès', () => {
    expect(portraitSituation(base)).toBe('Signalé sans nouvelles en octobre 2024');
    expect(
      portraitSituation({ ...base, statut: 'disparu', dernieresNouvelles: 'novembre 2023' }),
    ).toBe('Sans nouvelles depuis novembre 2023');
    expect(portraitSituation({ ...base, statut: 'decede' })).toBe('Décès confirmé');
    expect(portraitSituation({ ...base, statut: 'retrouve' })).toBe('Contact rétabli');
    for (const statut of ['signale', 'disparu', 'retrouve'] as const) {
      const { title, description } = portraitSeo({
        ...base,
        statut,
        dernieresNouvelles: 'novembre 2023',
      });
      expect(`${title} ${description}`).not.toMatch(/décès|décéd|mort|victime/i);
    }
  });

  it('un signalement garde son mois et n’affirme rien d’aujourd’hui', () => {
    const { title, description } = portraitSeo(base);
    expect(title).toBe('Personne Fictive – Signalé sans nouvelles en octobre 2024');
    expect(description).toContain('signalé sans nouvelles en octobre 2024');
    expect(`${title} ${description}`).not.toMatch(/depuis/);
  });

  it('n’écrit que les champs présents : ni lieu, ni âge, ni date inventés', () => {
    const bare = portraitSeo({ ...base, age: null });
    expect(bare.description).toMatch(/^Personne Fictive : /);
    expect(bare.description).not.toMatch(/Départ|Localité|\d ans/);
    const full = portraitSeo({
      ...base,
      localite: 'Localité fictive',
      departLieu: 'Ville fictive',
      departDate: '30 octobre 2023',
    });
    expect(full.description).toContain('Localité d’origine : Localité fictive.');
    // Signalement : le départ est « rapporté », pas établi.
    expect(full.description).toContain('Départ rapporté : Ville fictive, 30 octobre 2023.');
  });

  it('chaque fiche publiée a un titre et une description qui lui sont propres', () => {
    const seo = sheets.map((sheet) => portraitSeo(sheet));
    expect(new Set(seo.map((s) => s.title)).size).toBe(sheets.length);
    expect(new Set(seo.map((s) => s.description)).size).toBe(sheets.length);
    for (const [i, sheet] of sheets.entries()) {
      expect(seo[i]!.title.startsWith(`${sheet.nomPublic} – `)).toBe(true);
      expect(/décès/i.test(seo[i]!.title)).toBe(sheet.statut === 'decede');
    }
  });

  it('Person : rien que la fiche ne dise, et pas de ProfilePage', () => {
    const person = buildPortraitPerson(
      {
        ...base,
        liens: [
          {
            type: 'publication',
            titre: 'Publication',
            media: 'Média',
            url: 'https://exemple.sn/a',
          },
        ],
      },
      { siteUrl: SITE, description: 'Signalé sans nouvelles en octobre 2024.' },
    ) as any;
    expect(person['@type']).toBe('Person');
    expect(person.name).toBe('Personne Fictive');
    expect(person.mainEntityOfPage).toBe(`${SITE}/migrations/visages/personne-fictive`);
    expect(person.image).toBe(`${SITE}/migrations-media/portraits/personne-fictive.jpg`);
    expect(person.subjectOf[0].url).toBe('https://exemple.sn/a');
    for (const invented of [
      'birthDate',
      'deathDate',
      'address',
      'gender',
      'nationality',
      'homeLocation',
    ]) {
      expect(person).not.toHaveProperty(invented);
    }
    expect(JSON.stringify(person)).not.toContain('ProfilePage');
    // Photographie fermée aux moteurs : absente des données structurées.
    const closed = buildPortraitPerson(
      { ...base, photo: { ...base.photo!, indexable: false } },
      { siteUrl: SITE, description: '' },
    ) as any;
    expect(closed).not.toHaveProperty('image');
  });

  it('annuaire : la liste ne cite que les fiches indexables', () => {
    const list = buildFacesCollection([cards[0]!, { ...cards[1]!, indexable: false }], {
      siteUrl: SITE,
      title: 't',
      description: 'd',
      updatedAt: '2026-12-13',
    }) as any;
    expect(list['@type']).toBe('CollectionPage');
    expect(list.mainEntity.numberOfItems).toBe(1);
    expect(list.mainEntity.itemListElement[0].url).toBe(
      `${SITE}/migrations/visages/${cards[0]!.slug}`,
    );
  });

  it('la fiche pose la règle robots, le fil d’Ariane, la date et le lien de retrait', () => {
    const page = read('app/pages/migrations/visages/[slug].vue');
    expect(page).toContain('useMigrationsRobots({ documented: isPortraitIndexable(portrait) })');
    expect(page).toContain("key: 'ld-migrations-fil'");
    expect(page).toContain('articleModifiedTime');
    expect(page).toContain('<time :datetime="portrait.miseAJour">');
    expect(page).toMatch(/to="\/contact"[^>]*>Demander une correction ou un retrait/);
    expect(page).toContain('statusCode: 404');
  });
});

describe('portraits : mineurs et autorisations', () => {
  const row = {
    id: 'T-9',
    validation: 'publie',
    accord_diffusion: 'oui',
    mineur: 'non',
    suspendu: 'non',
    nom_public: 'Personne Fictive',
    statut: 'signale',
    signalement: 'octobre 2024',
    mise_a_jour: '2026-12-13',
    photo: 'personne-fictive.jpg',
    photo_credit: 'crédit',
  };

  it('l’âge seul n’écarte plus personne : une fiche de mineur validée en propre est publiée', () => {
    expect(toPublicPortraits([{ ...row, mineur: 'oui', validation_mineur: 'oui' }])).toHaveLength(
      1,
    );
  });

  it('sans validation éditoriale propre, une fiche de mineur n’est pas publiée', () => {
    expect(toPublicPortraits([{ ...row, mineur: 'oui' }])).toEqual([]);
    expect(toPublicPortraits([{ ...row, mineur: 'oui', validation_mineur: 'non' }])).toEqual([]);
    // La colonne reste obligatoire : une fiche qui ne dit rien est incomplète.
    expect(toPublicPortraits([{ ...row, mineur: '' }])).toEqual([]);
  });

  it('validation, accord et suspension gardent la main, mineur ou non', () => {
    const minor = { ...row, mineur: 'oui', validation_mineur: 'oui' };
    expect(toPublicPortraits([{ ...minor, validation: 'a-valider' }])).toEqual([]);
    expect(toPublicPortraits([{ ...minor, accord_diffusion: '' }])).toEqual([]);
    expect(toPublicPortraits([{ ...minor, suspendu: 'oui' }])).toEqual([]);
  });

  it('aucune information administrative ne sort : seule l’exception d’indexation est écrite', () => {
    const [open] = toPublicPortraits([{ ...row, mineur: 'oui', validation_mineur: 'oui' }]);
    expect(open).not.toHaveProperty('indexable');
    expect(open!.photo).not.toHaveProperty('indexable');
    expect(JSON.stringify(open)).not.toMatch(/mineur|validation|accord/);
    const [closed] = toPublicPortraits([{ ...row, indexation: 'non', photo_indexation: 'non' }]);
    expect(closed!.indexable).toBe(false);
    expect(closed!.photo!.indexable).toBe(false);
  });

  it('les données publiées ne portent aucune colonne administrative', () => {
    expect(JSON.stringify(portraitsJson.portraits)).not.toMatch(
      /"(mineur|validation|validation_mineur|accord_diffusion|suspendu|indexation)"/,
    );
  });
});

describe('outils de mesure : aucune identité transmise', () => {
  const O = SITE;

  it('reconnaît une fiche nominative, jamais l’annuaire', () => {
    expect(isPortraitSheetPath('/migrations/visages/prenom-nom')).toBe(true);
    expect(isPortraitSheetPath('/migrations/visages/prenom-nom/?x=1')).toBe(true);
    expect(isPortraitSheetPath('/migrations/visages')).toBe(false);
    expect(isPortraitSheetPath('/migrations/visages/')).toBe(false);
    expect(isPortraitSheetPath('/migrations/evenements/prenom-nom')).toBe(false);
  });

  it('remplace l’adresse d’une fiche par un chemin générique, campagne conservée', () => {
    expect(analyticsUrl(`${O}/migrations/visages/prenom-nom`, O)).toBe(
      `${O}${PORTRAIT_ANALYTICS_PATH}`,
    );
    expect(analyticsUrl(`${O}/migrations/visages/prenom-nom?utm_source=wa&compat=1#recit`, O)).toBe(
      `${O}${PORTRAIT_ANALYTICS_PATH}?utm_source=wa`,
    );
    for (const slug of cards.map((card) => card.slug)) {
      expect(analyticsUrl(`${O}/migrations/visages/${slug}`, O)).not.toContain(slug);
    }
  });

  it('retire la recherche par nom de l’adresse de l’annuaire', () => {
    expect(analyticsUrl(`${O}/migrations/visages?nom=Prenom+Nom&annee=2024`, O)).toBe(
      `${O}/migrations/visages?annee=2024`,
    );
    expect(isIdentifyingPage('/migrations/visages', '?nom=Prenom')).toBe(true);
    expect(isIdentifyingPage('/migrations/visages', '?annee=2024')).toBe(false);
    // Jamais un nom de paramètre que GA4 lit comme une recherche du site.
    expect(['q', 's', 'search', 'query', 'keyword']).not.toContain(DIRECTORY_SEARCH_PARAM);
    expect(read('app/pages/migrations/visages/index.vue')).toContain("queryValue('nom')");
  });

  it('laisse intactes les autres adresses, du site ou d’ailleurs', () => {
    for (const url of [
      `${O}/migrations?periode=2026`,
      `${O}/migrations/visages`,
      'https://x.com/a/status/1',
      '',
    ]) {
      expect(analyticsUrl(url, O)).toBe(url);
    }
  });

  it('la condition du chargeur Clarity suit la même règle', () => {
    const blocked = (pathname: string, search = '') =>
      new Function('location', `return ${IDENTIFYING_PAGE_JS}`)({ pathname, search }) as boolean;
    expect(blocked('/migrations/visages/prenom-nom')).toBe(true);
    expect(blocked('/migrations/visages', '?nom=x')).toBe(true);
    expect(blocked('/migrations/visages')).toBe(false);
    expect(blocked('/migrations')).toBe(false);
    expect(blocked('/')).toBe(false);
    expect(read('nuxt.config.ts')).toContain('if(${IDENTIFYING_PAGE_JS})return;');
  });

  it('une fiche n’est jamais atteinte ni quittée par navigation interne', () => {
    const guard = read('app/plugins/migrations-portrait-boundary.client.ts');
    expect(guard).toContain('isPortraitSheetPath(to.path)');
    expect(guard).toContain('isPortraitSheetPath(from.path)');
    expect(guard).toContain('window.location.assign(to.fullPath)');
  });

  it('GA4 est réglé avant la configuration du module ; le pixel Meta ne démarre pas sur une fiche', () => {
    const identity = read('app/plugins/migrations-analytics-identity.client.ts');
    // Avant le greffon de nuxt-gtag, qui met `config` en file dès le démarrage.
    expect(identity).toContain("enforce: 'pre'");
    expect(identity).toContain('options.config = { ...options.config, ...neutral }');
    expect(identity).toContain("})('set', neutral)");
    expect(identity).toContain('page_location: pageLocation');
    expect(identity).toContain('page_referrer: pageReferrer');
    expect(identity).toContain('page_title: PORTRAIT_ANALYTICS_TITLE');
    expect(read('app/plugins/analytics-idle.client.ts')).toMatch(
      /fbPixelId && !w\.fbq && !identifying/,
    );
  });

  it('la provenance d’une fiche se réduit à l’origine', () => {
    expect(read('nuxt.config.ts')).toMatch(
      /'\/migrations\/visages\/\*\*':\s*\{\s*security:\s*\{\s*headers:\s*\{\s*referrerPolicy:\s*'strict-origin'/,
    );
  });

  it('les blocs nominatifs des pages collectives sont masqués dans Clarity', () => {
    for (const file of [
      'app/components/Migrations/FacesBand.vue',
      'app/components/Migrations/PortraitGrid.vue',
      'app/components/Migrations/Explorer.vue',
      'app/pages/migrations/evenements/[slug].vue',
    ]) {
      expect(read(file)).toContain('data-clarity-mask="true"');
    }
    expect(read('app/layouts/migrations.vue')).toContain("clarity('stop')");
  });
});
