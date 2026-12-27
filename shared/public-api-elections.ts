/**
 * API publique des données électorales (`/api/public/v1`) : contrat et mise en forme.
 *
 * Source unique des colonnes : le JSON, le CSV, la description OpenAPI et la page
 * `/api-publique` en sont tous tirés. Aucune donnée hors de ces listes ne sort de l'API
 * (`projectRow`), même si une route en lit davantage.
 *
 * ⚠️ Contrat public : dans la v1, on peut AJOUTER une colonne ou une route, jamais renommer,
 * retirer ni changer le sens de l'existant. Un tel changement se fait dans une v2.
 *
 * ⚠️ `null` = non publié ou non renseigné, jamais zéro.
 */

export const PUBLIC_API_BASE = '/api/public/v1';
export const PUBLIC_API_PAGE = '/api-publique';
export const PUBLIC_API_VERSION = '1.0.0';
/** Requêtes par minute et par adresse IP, toutes routes de l'API confondues. */
export const PUBLIC_API_RATE_LIMIT = 60;

export const PUBLIC_API_LICENSE = {
  nom: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
  url: 'https://creativecommons.org/licenses/by/4.0/deed.fr',
} as const;

export type PublicApiValue = string | number | null;
export type PublicApiRow = Record<string, PublicApiValue>;

export interface PublicApiColumn {
  key: string;
  type: 'string' | 'integer' | 'number' | 'date';
  description: string;
  values?: readonly string[];
}

const column = (
  key: string,
  type: PublicApiColumn['type'],
  description: string,
  values?: readonly string[],
): PublicApiColumn => ({ key, type, description, ...(values ? { values } : {}) });

// --- Vocabulaire public ------------------------------------------------------------------------
// Les valeurs du CMS sont traduites ; une valeur inconnue sort telle quelle plutôt que d'être
// masquée ou rattachée à une autre.

const ELECTION_TYPES: Record<string, string> = {
  presidential: 'presidentielle',
  legislative: 'legislatives',
  locale: 'locales',
};
const ELECTION_STATUSES: Record<string, string> = {
  upcoming: 'a-venir',
  ongoing: 'en-cours',
  completed: 'termine',
};
const ENTITY_TYPES: Record<string, string> = {
  party: 'parti',
  coalition: 'coalition',
  independent: 'independant',
};
const CONSTITUENCY_TYPES = [
  'departement',
  'commune',
  'ville',
  'zone-diaspora',
  'national',
] as const;

const translate = (map: Record<string, string>, value: unknown): string | null =>
  typeof value === 'string' && value ? (map[value] ?? value) : null;

// --- Colonnes ----------------------------------------------------------------------------------

const ELECTION_COLUMNS: PublicApiColumn[] = [
  column('slug', 'string', 'Identifiant du scrutin, à utiliser dans les autres routes'),
  column('nom', 'string', 'Nom du scrutin'),
  column('type', 'string', 'Type de scrutin', Object.values(ELECTION_TYPES)),
  column('annee', 'integer', 'Année'),
  column('statut', 'string', 'État du scrutin', Object.values(ELECTION_STATUSES)),
  column('date_tour_1', 'date', 'Date du scrutin ou du premier tour'),
  column('date_tour_2', 'date', 'Date du second tour, s’il y en a un'),
  column('page', 'string', 'Page du scrutin sur le site'),
];

const ELECTION_DETAIL_COLUMNS: PublicApiColumn[] = [
  ...ELECTION_COLUMNS,
  column('inscrits', 'integer', 'Électeurs inscrits'),
  column('votants', 'integer', 'Votants'),
  column('bulletins_nuls', 'integer', 'Bulletins nuls'),
  column('suffrages_exprimes', 'integer', 'Suffrages valablement exprimés'),
  column('taux_participation', 'number', 'Taux de participation, en %'),
  column('majorite_absolue', 'integer', 'Majorité absolue, en voix'),
  column('quotient_national', 'number', 'Quotient national (législatives)'),
];

const CANDIDACY_COLUMNS: PublicApiColumn[] = [
  column('ordre', 'integer', 'Ordre de présentation officiel'),
  column('formation', 'string', 'Identifiant du parti ou de la coalition, stable entre scrutins'),
  column('nom', 'string', 'Nom du parti, de la coalition ou de la liste'),
  column('sigle', 'string', 'Sigle'),
  column('type', 'string', 'Nature de la formation', Object.values(ENTITY_TYPES)),
  column('tete_de_liste_prenom', 'string', 'Prénom du candidat ou de la tête de liste'),
  column('tete_de_liste_nom', 'string', 'Nom du candidat ou de la tête de liste'),
  column('voix_tour_1', 'integer', 'Voix (premier tour)'),
  column('pourcentage_tour_1', 'number', '% des suffrages exprimés (premier tour)'),
  column('voix_tour_2', 'integer', 'Voix au second tour'),
  column('pourcentage_tour_2', 'number', '% des suffrages exprimés au second tour'),
  column('sieges', 'integer', 'Sièges obtenus, au total'),
  column('sieges_departementaux', 'integer', 'dont sièges au scrutin majoritaire départemental'),
  column('sieges_nationaux', 'integer', 'dont sièges à la proportionnelle nationale'),
];

const RESULT_COLUMNS: PublicApiColumn[] = [
  column('circonscription', 'string', 'Identifiant de la circonscription'),
  column('nom', 'string', 'Nom de la circonscription'),
  column('type', 'string', 'Nature de la circonscription', CONSTITUENCY_TYPES),
  column('departement', 'string', 'Département'),
  column('region', 'string', 'Région'),
  column('inscrits', 'integer', 'Électeurs inscrits'),
  column('sieges', 'integer', 'Sièges à pourvoir'),
  column('participation_10h', 'number', 'Participation à 10 h, en %'),
  column('participation_12h', 'number', 'Participation à 12 h, en %'),
  column('participation_14h', 'number', 'Participation à 14 h, en %'),
  column('participation_17h', 'number', 'Participation à 17 h, en %'),
  ...([1, 2] as const).flatMap((round) => {
    const label = round === 1 ? 'premier tour' : 'second tour';
    return [
      column(`votants_tour_${round}`, 'integer', `Votants (${label})`),
      column(`bulletins_nuls_tour_${round}`, 'integer', `Bulletins nuls (${label})`),
      column(`suffrages_exprimes_tour_${round}`, 'integer', `Suffrages exprimés (${label})`),
      column(
        `taux_participation_tour_${round}`,
        'number',
        `Taux de participation (${label}), en %`,
      ),
      column(`en_tete_tour_${round}`, 'string', `Formation arrivée en tête (${label})`),
      column(`en_tete_nom_tour_${round}`, 'string', `Nom de cette formation (${label})`),
      column(`en_tete_voix_tour_${round}`, 'integer', `Voix de cette formation (${label})`),
      column(`en_tete_pourcentage_tour_${round}`, 'number', `% de cette formation (${label})`),
    ];
  }),
];

const MAP_COLUMNS: PublicApiColumn[] = [
  column('circonscription', 'string', 'Identifiant de la circonscription'),
  column('nom', 'string', 'Nom du département ou de la zone de la diaspora'),
  column('perimetre', 'string', 'Sénégal ou étranger', ['national', 'diaspora']),
  column('region', 'string', 'Région (Sénégal seulement)'),
  column('electeurs', 'integer', 'Électeurs inscrits'),
  column('bureaux', 'integer', 'Bureaux de vote'),
  column('lieux', 'integer', 'Lieux de vote de noms différents'),
  column('communes', 'integer', 'Communes (Sénégal seulement)'),
  column('pays', 'integer', 'Pays (diaspora seulement)'),
];

const STATION_COLUMNS: PublicApiColumn[] = [
  column('commune', 'string', 'Commune (Sénégal seulement)'),
  column('pays', 'string', 'Pays (diaspora seulement)'),
  column('representation_diplomatique', 'string', 'Ambassade ou consulat (diaspora seulement)'),
  column('localite', 'string', 'Localité (diaspora seulement)'),
  column('lieu', 'string', 'Lieu de vote'),
  column('bureau', 'string', 'Numéro du bureau'),
  column('electeurs', 'integer', 'Électeurs inscrits'),
];

// --- Routes ------------------------------------------------------------------------------------

export interface PublicApiParam {
  name: string;
  in: 'path' | 'query';
  description: string;
  example?: string;
}

export interface PublicApiRoute {
  id: string;
  /** Chemin relatif à PUBLIC_API_BASE, paramètres entre accolades. */
  path: string;
  title: string;
  description: string;
  single?: boolean;
  columns: PublicApiColumn[];
  params: PublicApiParam[];
}

const SLUG_PARAM: PublicApiParam = {
  name: 'slug',
  in: 'path',
  description: 'Identifiant du scrutin (route /elections)',
  example: 'presidentielle-2024',
};
const ELECTION_QUERY: PublicApiParam = {
  name: 'election',
  in: 'query',
  description:
    'Identifiant d’un scrutin, pour lire le fichier électoral qui s’y applique. Sans ce paramètre : le dernier fichier publié.',
  example: 'legislatives-2024',
};

export const PUBLIC_API_ROUTES = {
  elections: {
    id: 'elections',
    path: '/elections',
    title: 'Liste des scrutins',
    description: 'Tous les scrutins publiés, du plus récent au plus ancien.',
    columns: ELECTION_COLUMNS,
    params: [],
  },
  election: {
    id: 'election',
    path: '/elections/{slug}',
    title: 'Un scrutin',
    description:
      'Dates, participation et totaux nationaux. En JSON, les documents publiés sur ce scrutin s’y ajoutent, sous « meta.documents ».',
    single: true,
    columns: ELECTION_DETAIL_COLUMNS,
    params: [SLUG_PARAM],
  },
  candidatures: {
    id: 'candidatures',
    path: '/elections/{slug}/candidatures',
    title: 'Candidatures et résultats nationaux',
    description:
      'Une ligne par candidat (présidentielle) ou par liste (législatives), avec ses voix et ses sièges.',
    columns: CANDIDACY_COLUMNS,
    params: [SLUG_PARAM],
  },
  resultats: {
    id: 'resultats',
    path: '/elections/{slug}/resultats',
    title: 'Résultats par circonscription',
    description:
      'Participation et formation arrivée en tête dans chaque circonscription. Liste vide si rien n’est encore publié pour ce scrutin.',
    columns: RESULT_COLUMNS,
    params: [SLUG_PARAM],
  },
  carte: {
    id: 'carte',
    path: '/carte-electorale',
    title: 'Carte électorale',
    description: 'Électeurs, bureaux et lieux de vote par département et par zone de la diaspora.',
    columns: MAP_COLUMNS,
    params: [ELECTION_QUERY],
  },
  bureaux: {
    id: 'bureaux',
    path: '/carte-electorale/{circonscription}',
    title: 'Bureaux de vote',
    description: 'Tous les bureaux de vote d’un département ou d’une zone de la diaspora.',
    columns: STATION_COLUMNS,
    params: [
      {
        name: 'circonscription',
        in: 'path',
        description: 'Identifiant de la circonscription (route /carte-electorale)',
        example: 'dakar',
      },
      ELECTION_QUERY,
    ],
  },
} as const satisfies Record<string, PublicApiRoute>;

export const PUBLIC_API_ROUTE_LIST: PublicApiRoute[] = Object.values(PUBLIC_API_ROUTES);

// --- Mise en forme -----------------------------------------------------------------------------

/** Nombre fini, ou null. Directus rend certains décimaux en texte. */
export const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toText = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text === '' ? null : text;
};

/** Ne garde que les colonnes du contrat, dans l'ordre ; une valeur absente devient null. */
export const projectRow = (
  columns: readonly PublicApiColumn[],
  source: Record<string, unknown>,
): PublicApiRow =>
  Object.fromEntries(
    columns.map(({ key, type }) => [
      key,
      type === 'integer' || type === 'number' ? toNumber(source[key]) : toText(source[key]),
    ]),
  );

type Source = Record<string, unknown>;
const asSource = (value: unknown): Source =>
  value && typeof value === 'object' ? (value as Source) : {};

export const electionToPublic = (election: Source, siteUrl: string): Source => ({
  slug: election.slug,
  nom: election.name,
  type: translate(ELECTION_TYPES, election.type),
  annee: election.year,
  statut: translate(ELECTION_STATUSES, election.status),
  date_tour_1: election.election_date,
  date_tour_2: election.election_date_round_2,
  page: `${siteUrl}/elections-senegal/${election.slug}`,
  inscrits: election.registered_voters,
  votants: election.voters_count,
  bulletins_nuls: election.null_ballots,
  suffrages_exprimes: election.valid_votes,
  taux_participation: election.participation_rate,
  majorite_absolue: election.absolute_majority,
  quotient_national: election.national_quotient,
});

/** `coalition` : identité déjà fusionnée (entité politique et personne). */
export const candidacyToPublic = (coalition: Source): Source => {
  const head = asSource(coalition.head_of_list);
  // ⚠️ Dans le CMS, `sieges` = sièges NATIONAUX seuls ; le total s'obtient en ajoutant
  // `sieges_departement`, comme le fait le site. `sieges_national` n'est lu nulle part.
  const seats = [coalition.sieges, coalition.sieges_departement]
    .map(toNumber)
    .filter((value): value is number => value !== null);
  return {
    ordre: coalition.list_order,
    formation: asSource(coalition.political_entity).slug,
    nom: coalition.name,
    sigle: coalition.acronym,
    type: translate(ENTITY_TYPES, coalition.type),
    tete_de_liste_prenom: head.first_name,
    tete_de_liste_nom: head.last_name,
    voix_tour_1: coalition.voix,
    pourcentage_tour_1: coalition.pourcentage,
    voix_tour_2: coalition.round_2_voix,
    pourcentage_tour_2: coalition.round_2_pourcentage,
    sieges: seats.length > 0 ? seats.reduce((total, value) => total + value, 0) : null,
    sieges_departementaux: coalition.sieges_departement,
    sieges_nationaux: coalition.sieges,
  };
};

export const constituencyTypeToPublic = (constituency: Source): string | null => {
  if (constituency.type === 'diaspora') return 'zone-diaspora';
  return toText(constituency.nationale_type) ?? toText(constituency.type);
};

export interface PublicGeoNames {
  nom: string | null;
  departement: string | null;
  region: string | null;
}

export const resultToPublic = (row: Source, geo: PublicGeoNames): Source => {
  const constituency = asSource(row.constituency);
  const first = asSource(row.winning_coalition);
  const second = asSource(row.round_2_winning_coalition);
  return {
    circonscription: constituency.slug,
    type: constituencyTypeToPublic(constituency),
    ...geo,
    inscrits: row.voters,
    sieges: row.seat,
    participation_10h: row.participation_10h,
    participation_12h: row.participation_12h,
    participation_14h: row.participation_14h,
    participation_17h: row.participation_17h,
    votants_tour_1: row.voters_count,
    bulletins_nuls_tour_1: row.null_ballots,
    suffrages_exprimes_tour_1: row.valid_votes,
    taux_participation_tour_1: row.participation_rate,
    en_tete_tour_1: asSource(first.political_entity).slug,
    en_tete_nom_tour_1: first.name,
    en_tete_voix_tour_1: row.winning_votes,
    en_tete_pourcentage_tour_1: row.winning_percentage,
    votants_tour_2: row.round_2_voters_count,
    bulletins_nuls_tour_2: row.round_2_null_ballots,
    suffrages_exprimes_tour_2: row.round_2_valid_votes,
    taux_participation_tour_2: row.round_2_participation_rate,
    en_tete_tour_2: asSource(second.political_entity).slug,
    en_tete_nom_tour_2: second.name,
    en_tete_voix_tour_2: row.round_2_winning_votes,
    en_tete_pourcentage_tour_2: row.round_2_winning_percentage,
  };
};

export const stationToPublic = (station: Source): Source => ({
  commune: station.municipality,
  pays: station.country,
  representation_diplomatique: station.diplomatic_representation,
  localite: station.locality,
  lieu: station.polling_place,
  bureau: station.office_number,
  electeurs: station.voters,
});

// --- CSV ---------------------------------------------------------------------------------------

/**
 * Une cellule texte qui commence par = + - @ serait exécutée comme une formule par un tableur :
 * elle est précédée d'une apostrophe. Les nombres ne sont pas concernés.
 */
const csvCell = (value: PublicApiValue): string => {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** CSV (RFC 4180) : virgule, décimales avec un point, UTF-8 avec BOM pour les tableurs. */
export const toCsv = (
  columns: readonly PublicApiColumn[],
  rows: readonly PublicApiRow[],
): string => {
  const lines = [
    columns.map(({ key }) => key).join(','),
    ...rows.map((row) => columns.map(({ key }) => csvCell(row[key] ?? null)).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
};

// --- OpenAPI -----------------------------------------------------------------------------------

const columnSchema = ({ type, description, values }: PublicApiColumn) => ({
  type: [type === 'date' ? 'string' : type, 'null'],
  ...(type === 'date' ? { format: 'date' } : {}),
  // `examples` et non `enum` : une valeur nouvelle peut apparaître sans changer de version
  ...(values ? { examples: [...values] } : {}),
  description,
});

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Erreur' } } },
});

export const buildOpenApi = (siteUrl: string) => ({
  openapi: '3.1.0',
  info: {
    title: 'API publique des données électorales — Vie-Publique.sn',
    version: PUBLIC_API_VERSION,
    description:
      'Scrutins, candidatures, résultats et bureaux de vote du Sénégal. Lecture seule, sans clé. Une valeur `null` signifie « non publié ou non renseigné », jamais zéro.',
    license: { name: PUBLIC_API_LICENSE.nom, url: PUBLIC_API_LICENSE.url },
    contact: { name: 'Vie Publique Sénégal', url: `${siteUrl}/contact` },
  },
  externalDocs: { description: 'Documentation', url: `${siteUrl}${PUBLIC_API_PAGE}` },
  servers: [{ url: `${siteUrl}${PUBLIC_API_BASE}` }],
  paths: Object.fromEntries(
    PUBLIC_API_ROUTE_LIST.map((route) => [
      route.path,
      {
        get: {
          operationId: route.id,
          summary: route.title,
          description: route.description,
          parameters: [
            ...route.params.map((param) => ({
              name: param.name,
              in: param.in,
              required: param.in === 'path',
              description: param.description,
              schema: { type: 'string', pattern: '^[a-z0-9-]+$' },
              ...(param.example ? { example: param.example } : {}),
            })),
            {
              name: 'format',
              in: 'query',
              required: false,
              description: 'Format de la réponse',
              schema: { type: 'string', enum: ['json', 'csv'], default: 'json' },
            },
          ],
          responses: {
            200: {
              description: 'Données demandées',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['donnees', 'meta'],
                    properties: {
                      donnees: route.single
                        ? { $ref: `#/components/schemas/${route.id}` }
                        : { type: 'array', items: { $ref: `#/components/schemas/${route.id}` } },
                      meta: { $ref: '#/components/schemas/Meta' },
                    },
                  },
                },
                'text/csv': { schema: { type: 'string' } },
              },
            },
            400: errorResponse('Paramètre non valide'),
            ...(route.params.length > 0
              ? { 404: errorResponse('Scrutin ou circonscription introuvable') }
              : {}),
            429: errorResponse(`Plus de ${PUBLIC_API_RATE_LIMIT} requêtes par minute`),
            503: errorResponse('Données momentanément indisponibles'),
          },
        },
      },
    ]),
  ),
  components: {
    schemas: {
      ...Object.fromEntries(
        PUBLIC_API_ROUTE_LIST.map((route) => [
          route.id,
          {
            type: 'object',
            required: route.columns.map(({ key }) => key),
            properties: Object.fromEntries(
              route.columns.map((item) => [item.key, columnSchema(item)]),
            ),
          },
        ]),
      ),
      Meta: {
        type: 'object',
        required: ['total', 'licence', 'attribution', 'documentation'],
        properties: {
          total: { type: 'integer', description: 'Nombre de lignes' },
          licence: {
            type: 'object',
            properties: { nom: { type: 'string' }, url: { type: 'string' } },
          },
          attribution: { type: 'string' },
          documentation: { type: 'string' },
        },
      },
      Erreur: {
        type: 'object',
        properties: {
          statusCode: { type: 'integer' },
          message: { type: 'string', description: 'Explication en français' },
        },
      },
    },
  },
});
