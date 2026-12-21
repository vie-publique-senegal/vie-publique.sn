import type {
  MigrationsTerritories,
  MigrationsTerritory,
  MigrationsTerritoryNature,
  MigrationsTerritoryObservation,
  MigrationsTerritorySourceType,
} from '../types/migrations';

/**
 * Territoires documentés hors des cartes chiffrées de l'OIM.
 *
 * Les bulletins de l'OIM ne placent sur leur carte que les départs signalés à leurs
 * points focaux : une dizaine de localités sur huit mois. D'autres zones de départ sont
 * documentées par l'OIM elle-même (dans son texte), par les autorités, par les agences
 * de presse. Ce module les décrit SANS jamais leur donner d'effectif :
 *
 *   - une observation = une source, une date, une nature, ses limites ;
 *   - les chiffres d'une source restent dans son texte : rien ne s'additionne, rien
 *     n'entre dans les cumuls de l'OIM ;
 *   - un lieu de secours, de naufrage ou de résidence ne fait pas une zone de départ.
 *
 * Module pur (aucune dépendance au navigateur) : utilisé par l'import, la carte et les tests.
 */

export const TERRITORY_NATURES: Record<MigrationsTerritoryNature, string> = {
  'zone-citee': 'Citée comme zone de départ',
  depart: 'Départ rapporté',
  preparatifs: 'Tentative de départ déjouée à terre',
  secours: 'Secours ou interception en mer',
  naufrage: 'Naufrage ou chavirement',
  residence: 'Localité des personnes concernées',
  terrain: 'Reportage de terrain',
};

export const TERRITORY_SOURCE_TYPES: Record<MigrationsTerritorySourceType, string> = {
  organisation: 'Organisation internationale',
  officielle: 'Source officielle',
  agence: 'Agence de presse',
  presse: 'Presse',
  terrain: 'Reportage de Vie Publique',
};

/**
 * Natures qui documentent un DÉPART depuis la localité. Un secours, un naufrage ou une
 * localité de résidence n'en font pas partie : ils ne disent pas d'où l'embarcation est partie.
 */
export const DEPARTURE_NATURES: readonly MigrationsTerritoryNature[] = [
  'zone-citee',
  'depart',
  'preparatifs',
];

export const isDepartureObservation = (o: MigrationsTerritoryObservation) =>
  DEPARTURE_NATURES.includes(o.nature);

/** La localité est-elle documentée comme zone de départ (et pas seulement citée pour un drame) ? */
export const isDepartureZone = (territory: MigrationsTerritory) =>
  territory.observations.some(isDepartureObservation);

/** Zones de départ documentées, du nord au sud tel que le fichier les range. */
export const departureZones = (data: MigrationsTerritories) =>
  data.territoires.filter(isDepartureZone);

/**
 * Niveau de documentation d'une zone de départ, dit en clair. Il décrit les SOURCES,
 * pas l'ampleur des départs : aucune localité n'est classée par rapport à une autre.
 */
export function territoryReliability(territory: MigrationsTerritory): string {
  const departures = territory.observations.filter(isDepartureObservation);
  if (!departures.length) return 'Aucune source ne situe ici un départ';
  const types = new Set(departures.map((o) => o.source.type));
  const firstHand = types.has('organisation') || types.has('officielle');
  const publishers = new Set(departures.map((o) => o.source.organisme)).size;
  if (firstHand && publishers > 1) return 'Zone de départ documentée par plusieurs sources';
  if (firstHand) return 'Zone de départ citée par une source institutionnelle';
  if (departures.every((o) => o.nature === 'zone-citee'))
    return 'Citée comme zone de départ par la presse, à recouper';
  if (types.has('agence')) return 'Départs ou préparatifs rapportés par une agence de presse';
  return 'Départs ou préparatifs rapportés par la presse, à recouper';
}

/** Résumé d'une ligne pour les listes : « Citée comme zone de départ · 2 sources ». */
export function territorySummary(territory: MigrationsTerritory): string {
  const departures = territory.observations.filter(isDepartureObservation);
  const publishers = new Set(departures.map((o) => o.source.organisme)).size;
  return `${publishers} source${publishers > 1 ? 's' : ''}`;
}

const DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const PRIVATE_LINK = /(drive|docs)\.google\.com|@[a-z0-9-]+\.[a-z]{2,}/i;

interface PlaceRegistry {
  lieux: Record<string, Record<string, unknown>>;
  reperes: Record<string, Record<string, unknown>>;
}
interface CatalogueSource {
  id: string;
  organisme: string;
  publication: string;
  url: string;
}

/** Forme saisie dans `scripts/migrations/source/territoires.json`. */
export interface TerritoriesSource {
  controleLe: string;
  territoires: {
    cle: string;
    observations: (Omit<MigrationsTerritoryObservation, 'source'> & {
      source:
        | MigrationsTerritoryObservation['source']
        /** Document déjà au catalogue : organisme, titre et lien y sont lus. */
        | { type: MigrationsTerritorySourceType; idSource: string; repere?: string };
    })[];
  }[];
}

/**
 * Construit le fichier public à partir de la saisie : position et nom lus dans le
 * référentiel des lieux, sources du catalogue résolues, observations triées. Renvoie
 * aussi les anomalies : l'import refuse le fichier s'il y en a une.
 */
export function buildTerritories(
  source: TerritoriesSource,
  registry: PlaceRegistry,
  catalogue: CatalogueSource[],
  publishedOn: Record<string, string | null> = {},
): { data: MigrationsTerritories; errors: string[] } {
  const errors: string[] = [];
  const places = { ...registry.lieux, ...registry.reperes };
  const seen = new Set<string>();
  if (!DATE.test(source.controleLe)) errors.push('Territoires : date de contrôle absente');

  const territoires: MigrationsTerritory[] = [];
  for (const entry of source.territoires) {
    const where = `Territoire « ${entry.cle} »`;
    const place = places[entry.cle];
    if (!place) {
      errors.push(`${where} : absent du référentiel des lieux (lieux.json)`);
      continue;
    }
    if (seen.has(entry.cle)) errors.push(`${where} : saisi deux fois`);
    seen.add(entry.cle);
    // Pas de repère sans position référencée : même règle que les lieux des bulletins.
    if (place.placement !== 'place' || place.confiance === 'faible') {
      errors.push(`${where} : lieu non placé, aucune zone ne peut y être dessinée`);
    }
    if (!entry.observations.length) errors.push(`${where} : aucune observation`);

    const observations: MigrationsTerritoryObservation[] = [];
    for (const o of entry.observations) {
      const at = `${where}, ${o.dateLibelle || o.date}`;
      if (!(o.nature in TERRITORY_NATURES)) errors.push(`${at} : nature inconnue « ${o.nature} »`);
      if (!DATE.test(o.date)) errors.push(`${at} : date illisible « ${o.date} »`);
      if (!o.dateLibelle?.trim()) errors.push(`${at} : date affichée absente`);
      if (!o.texte?.trim()) errors.push(`${at} : texte absent`);
      if (!(o.source.type in TERRITORY_SOURCE_TYPES)) {
        errors.push(`${at} : type de source inconnu « ${o.source.type} »`);
      }
      let resolved: MigrationsTerritoryObservation['source'];
      if ('idSource' in o.source) {
        const { idSource, repere, type } = o.source;
        const known = catalogue.find((s) => s.id === idSource);
        if (!known) {
          errors.push(`${at} : source « ${idSource} » absente du catalogue`);
          continue;
        }
        resolved = {
          type,
          organisme: known.organisme,
          titre: repere ? `${known.publication} (${repere})` : known.publication,
          url: known.url,
          publieLe: publishedOn[idSource] ?? null,
        };
      } else {
        resolved = o.source;
      }
      if (!/^https:\/\//.test(resolved.url ?? '')) errors.push(`${at} : lien de source absent`);
      if (!resolved.organisme?.trim() || !resolved.titre?.trim()) {
        errors.push(`${at} : organisme ou titre de la source absent`);
      }
      if (resolved.publieLe !== null && !DATE.test(resolved.publieLe)) {
        errors.push(`${at} : date de publication illisible`);
      }
      // Jamais de lien interne ni d'adresse électronique dans une donnée publique.
      if (PRIVATE_LINK.test(JSON.stringify({ ...o, source: resolved }))) {
        errors.push(`${at} : lien interne ou adresse électronique`);
      }
      observations.push({
        nature: o.nature,
        date: o.date,
        dateLibelle: o.dateLibelle,
        texte: o.texte,
        limites: o.limites ?? null,
        source: resolved,
      });
    }
    observations.sort((a, b) => b.date.localeCompare(a.date));
    territoires.push({
      cle: entry.cle,
      nom: place.nom as string,
      region: (place.region as string | null) ?? null,
      departement: (place.departement as string | null) ?? null,
      commune: (place.commune as string | null) ?? null,
      confiance: place.confiance as MigrationsTerritory['confiance'],
      observations,
    });
  }
  return { data: { controleLe: source.controleLe, territoires }, errors };
}
