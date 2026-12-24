import { aggregate, readItems } from '@directus/sdk';
import {
  candidacyToPublic,
  electionToPublic,
  resultToPublic,
  stationToPublic,
} from '#shared/public-api-elections';
import { isMunicipalConstituencyType } from '#shared/election-constituency';

/**
 * Lectures de l'API publique des élections. Contrairement aux routes internes du site :
 * - une panne du CMS remonte en erreur, jamais en liste vide ni en données de repli : un
 *   réutilisateur ne pourrait pas distinguer « rien de publié » de « lecture impossible » ;
 * - les anciennes collections (`carte`, `election_map_*`) ne sont pas lues : `carte` ne
 *   distingue pas les scrutins et attribuerait la participation de l'un à l'autre.
 */

type Row = Record<string, unknown>;

const read = async (collection: string, query: Row): Promise<Row[]> =>
  (await getCmsClient().request(readItems(collection, query as never))) as Row[];

const PUBLISHED = { status: { _eq: 'published' } };
export const PUBLIC_API_MAX_AGE = 5 * 60;

const cacheOptions = (name: string) => ({
  name: `public-api-v1-${name}`,
  maxAge: PUBLIC_API_MAX_AGE,
  // Sans `swr` : après une période calme, le premier appel recevrait des données périmées
  swr: false,
  getKey: (...args: unknown[]) => args.map((arg) => String(arg ?? 'dernier')).join('_') || 'tout',
});

const FILE_FIELDS = ['id', 'name', 'scope', 'year', 'status', 'period_start', 'period_end'];

const readElections = defineCachedFunction(
  () =>
    read('elections', {
      fields: [
        'id',
        'slug',
        'name',
        'type',
        'year',
        'status',
        'election_date',
        'election_date_round_2',
        'registered_voters',
        'voters_count',
        'null_ballots',
        'valid_votes',
        'participation_rate',
        'absolute_majority',
        'national_quotient',
        'documents.documents_id.id',
        'documents.documents_id.slug',
        'documents.documents_id.title',
        'documents.documents_id.publish_date',
        'documents.documents_id.status',
        ...FILE_FIELDS.map((field) => `electoral_file_national.${field}`),
        ...FILE_FIELDS.map((field) => `electoral_file_diaspora.${field}`),
      ],
      filter: { status: { _nin: ['draft', 'archived'] }, slug: { _nnull: true } },
      sort: ['-election_date', '-id'],
      limit: -1,
    }),
  cacheOptions('scrutins'),
);

async function findElection(slug: string | undefined): Promise<Row> {
  const election = (await readElections()).find((row) => row.slug === slug);
  if (!election) throw publicApiError(404, `Scrutin « ${slug} » introuvable.`);
  return election;
}

export async function loadPublicElections(): Promise<PublicApiPayload> {
  const siteUrl = publicSiteUrl();
  return { rows: (await readElections()).map((row) => electionToPublic(row, siteUrl)) };
}

export async function loadPublicElection(slug: string | undefined): Promise<PublicApiPayload> {
  const election = await findElection(slug);
  const siteUrl = publicSiteUrl();
  const links = (Array.isArray(election.documents) ? election.documents : []) as Row[];
  return {
    rows: [electionToPublic(election, siteUrl)],
    meta: {
      documents: links
        .map((link) => link.documents_id as Row | null)
        .filter((document): document is Row => document?.status === 'published')
        .map((document) => ({
          titre: document.title ?? null,
          date_publication: document.publish_date ?? null,
          page: `${siteUrl}/documents/${document.id}${document.slug ? `/${document.slug}` : ''}`,
        })),
    },
  };
}

const readCandidacies = defineCachedFunction(async (electionId: number) => {
  const lists = await read('election_electoral_lists', {
    fields: ['coalition'],
    filter: { election: { _eq: electionId }, ...PUBLISHED },
    limit: -1,
  });
  const ids = [...new Set(lists.map((list) => list.coalition))].filter(Boolean);
  if (ids.length === 0) return [];

  const coalitions = await read('election_coalition', {
    fields: [
      'list_order',
      'voix',
      'pourcentage',
      'round_2_voix',
      'round_2_pourcentage',
      'sieges',
      'sieges_departement',
      'head_of_list.person.first_name',
      'head_of_list.person.last_name',
      'political_entity.slug',
      'political_entity.name',
      'political_entity.acronym',
      'political_entity.type',
    ],
    filter: { id: { _in: ids }, ...PUBLISHED },
    sort: ['list_order', 'id'],
    limit: -1,
  });
  const rows = coalitions.map((coalition) =>
    candidacyToPublic({
      ...mergeEntityIdentity(coalition),
      head_of_list: coalition.head_of_list
        ? mergePersonIdentity(coalition.head_of_list as Row)
        : null,
    }),
  );
  // Sans droit sur la relation, Directus peut répondre 200 avec une identité vide
  if (rows.length > 0 && rows.every((row) => !row.nom)) {
    throw new Error('Candidatures sans aucun nom : droits de lecture du jeton à vérifier');
  }
  return rows;
}, cacheOptions('candidatures'));

export async function loadPublicCandidacies(slug: string | undefined): Promise<PublicApiPayload> {
  const election = await findElection(slug);
  return { rows: await readCandidacies(election.id as number) };
}

const readResults = defineCachedFunction(async (electionId: number) => {
  const winner = (relation: string) =>
    ['slug', 'name', 'acronym', 'type'].map((field) => `${relation}.political_entity.${field}`);
  const [rows, snapshot] = await Promise.all([
    read('election_constituency_results', {
      fields: [
        'voters',
        'seat',
        'participation_10h',
        'participation_12h',
        'participation_14h',
        'participation_17h',
        'voters_count',
        'null_ballots',
        'valid_votes',
        'participation_rate',
        'winning_votes',
        'winning_percentage',
        'round_2_voters_count',
        'round_2_null_ballots',
        'round_2_valid_votes',
        'round_2_participation_rate',
        'round_2_winning_votes',
        'round_2_winning_percentage',
        ...winner('winning_coalition'),
        ...winner('round_2_winning_coalition'),
        'constituency.name',
        'constituency.slug',
        'constituency.type',
        'constituency.nationale_type',
        ...GEO_UNIT_FIELDS.map((field) => `constituency.${field}`),
      ],
      filter: { election: { _eq: electionId }, ...PUBLISHED },
      limit: -1,
      sort: ['constituency.name', 'id'],
    }),
    getGeoSnapshot(),
  ]);

  return rows.map((row) => {
    const constituency = row.constituency as Row | null;
    const geo = resolveGeoUnit(constituency, snapshot);
    const nationalType = constituency?.nationale_type as string | null | undefined;
    const name = geo?.name || (constituency?.name as string) || null;
    const merge = (value: unknown) => (value ? mergeEntityIdentity(value as Row) : null);
    return resultToPublic(
      {
        ...row,
        winning_coalition: merge(row.winning_coalition),
        round_2_winning_coalition: merge(row.round_2_winning_coalition),
      },
      {
        nom: name,
        departement: isMunicipalConstituencyType(nationalType)
          ? (geo?.parent?.name ?? null)
          : nationalType === 'departement'
            ? name
            : null,
        region: geo?.region?.name ?? null,
      },
    );
  });
}, cacheOptions('resultats'));

export async function loadPublicResults(slug: string | undefined): Promise<PublicApiPayload> {
  const election = await findElection(slug);
  return { rows: await readResults(election.id as number) };
}

/** Fichiers électoraux (Sénégal, diaspora) d'un scrutin, ou les derniers publiés. */
async function readElectoralFiles(electionSlug: string | undefined): Promise<Row[]> {
  if (electionSlug) {
    const election = await findElection(electionSlug);
    return [election.electoral_file_national, election.electoral_file_diaspora].filter(
      (file): file is Row => (file as Row | null)?.status === 'published',
    );
  }
  const files = await read('election_electoral_files', {
    fields: FILE_FIELDS,
    filter: PUBLISHED,
    sort: ['-year', '-id'],
    limit: -1,
  });
  return ['national', 'diaspora']
    .map((scope) => files.find((file) => file.scope === scope))
    .filter((file): file is Row => Boolean(file));
}

const readMap = defineCachedFunction(async (electionSlug: string | undefined) => {
  const files = await readElectoralFiles(electionSlug);
  if (files.length === 0) return { files, rows: [] as Row[] };

  const stats = (await getCmsClient().request(
    aggregate('election_polling_stations', {
      aggregate: {
        count: ['office_number'],
        sum: ['voters'],
        countDistinct: ['polling_place', 'municipality', 'country'],
      },
      groupBy: ['electoral_file', 'constituency'],
      query: {
        filter: { electoral_file: { _in: files.map((file) => file.id) }, ...PUBLISHED },
        limit: -1,
      },
    } as never),
  )) as unknown as (Row & Record<'count' | 'sum' | 'countDistinct', Record<string, string>>)[];

  const [constituencies, snapshot] = await Promise.all([
    read('election_constituencies', {
      fields: ['id', 'name', 'slug', 'type', 'nationale_type', ...GEO_UNIT_FIELDS],
      filter: { id: { _in: [0, ...stats.map((row) => Number(row.constituency)).filter(Boolean)] } },
      limit: -1,
    }),
    getGeoSnapshot(),
  ]);
  const byId = new Map(constituencies.map((row) => [Number(row.id), row]));
  const scopeOf = new Map(files.map((file) => [Number(file.id), file.scope as string]));

  const rows: Row[] = stats.map((row) => {
    const constituency = byId.get(Number(row.constituency)) ?? null;
    const geo = resolveGeoUnit(constituency, snapshot);
    const scope = scopeOf.get(Number(row.electoral_file)) ?? null;
    const isNational = scope === 'national';
    return {
      fileId: Number(row.electoral_file),
      constituencyId: Number(row.constituency),
      circonscription: constituency?.slug ?? null,
      nom: geo?.name || constituency?.name || null,
      perimetre: scope,
      region: geo?.region?.name ?? null,
      electeurs: row.sum?.voters ?? null,
      bureaux: row.count?.office_number ?? null,
      lieux: row.countDistinct?.polling_place ?? null,
      communes: isNational ? (row.countDistinct?.municipality ?? null) : null,
      pays: isNational ? null : (row.countDistinct?.country ?? null),
    };
  });
  rows.sort(
    (a, b) =>
      String(b.perimetre).localeCompare(String(a.perimetre)) ||
      String(a.nom).localeCompare(String(b.nom), 'fr'),
  );
  return { files, rows };
}, cacheOptions('carte'));

const filesMeta = (files: Row[]) =>
  files.map((file) => ({
    nom: file.name ?? null,
    perimetre: file.scope ?? null,
    annee: file.year ?? null,
    periode_debut: file.period_start ?? null,
    periode_fin: file.period_end ?? null,
  }));

export async function loadPublicMap(electionSlug: string | undefined): Promise<PublicApiPayload> {
  const { files, rows } = await readMap(electionSlug);
  return { rows, meta: { fichiers_electoraux: filesMeta(files) } };
}

const readStations = defineCachedFunction(
  async (fileId: number, constituencyId: number) =>
    (
      await read('election_polling_stations', {
        fields: [
          'municipality',
          'country',
          'diplomatic_representation',
          'locality',
          'polling_place',
          'office_number',
          'voters',
        ],
        filter: {
          electoral_file: { _eq: fileId },
          constituency: { _eq: constituencyId },
          ...PUBLISHED,
        },
        sort: ['country', 'municipality', 'locality', 'polling_place', 'office_number', 'id'],
        limit: -1,
      })
    ).map(stationToPublic),
  cacheOptions('bureaux'),
);

export async function loadPublicStations(
  constituencySlug: string | undefined,
  electionSlug: string | undefined,
): Promise<PublicApiPayload> {
  const { files, rows } = await readMap(electionSlug);
  const match = rows.find((row) => row.circonscription === constituencySlug);
  if (!match) throw publicApiError(404, `Circonscription « ${constituencySlug} » introuvable.`);
  return {
    rows: await readStations(match.fileId as number, match.constituencyId as number),
    meta: {
      circonscription: match.nom,
      fichiers_electoraux: filesMeta(files.filter((file) => file.id === match.fileId)),
    },
  };
}
