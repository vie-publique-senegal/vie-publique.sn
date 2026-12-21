/**
 * Observatoire des migrations — import reproductible de l'instantané.
 *
 *   npm run migrations:import   # source brute → instantané public
 *   npm run migrations:check    # contrôle l'instantané public existant
 *
 * Entrées (versionnées) :
 *   scripts/migrations/source/annexe-v2.json  export brut du classeur de référence
 *   scripts/migrations/source/lieux.json      placement vérifié des toponymes des cartes OIM
 *   scripts/migrations/source/editorial.json  compléments publics (période, sigles) et contenu
 *                                             de la bibliothèque (documents, organismes, glossaire)
 *   scripts/migrations/source/territoires.json zones de départ documentées hors cartes OIM
 * Sorties :
 *   app/assets/data/migrations/snapshot.json      chiffres + références des sources (tableau de bord)
 *   app/assets/data/migrations/bibliotheque.json  bibliothèque documentaire (/migrations/ressources)
 *   app/assets/data/migrations/territoires.json   zones documentées, sans effectif (carte)
 *
 * Seuls les champs publics sont repris. Le site ne contacte jamais Google Sheets.
 * Exécuté par Node directement (≥ 23.6, types TypeScript retirés à la volée).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  AUDIT_LABELS,
  parseAuditStatus,
  slugifyAnchor,
  validateMigrationsLibrary,
  validateMigrationsSnapshot,
} from '../../shared/migrations.ts';
import { buildTerritories, isDepartureZone } from '../../shared/migrations-territories.ts';
import type {
  MigrationsLibrary,
  MigrationsDetectionTable,
  MigrationsLibraryDocument,
  MigrationsObservation,
  MigrationsOimComplement,
  MigrationsOimEventCategory,
  MigrationsSnapshot,
  MigrationsSource,
  MigrationsTollZoneRow,
} from '../../types/migrations.ts';

const path = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));
const SOURCE = path('./source/annexe-v2.json');
const LIEUX = path('./source/lieux.json');
const EDITORIAL = path('./source/editorial.json');
const COVERS = path('../../public/migrations-media/couvertures/');
const OUTPUT = path('../../app/assets/data/migrations/snapshot.json');
const LIBRARY = path('../../app/assets/data/migrations/bibliotheque.json');
const DASHBOARD = path('../../app/pages/migrations/index.vue');
const TERRITORIES_SOURCE = path('./source/territoires.json');
const TERRITORIES = path('../../app/assets/data/migrations/territoires.json');

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8'));

/** Transforme un tableau de lignes en objets, d'après la liste des colonnes. */
function toObjects(columns: string[], rows: unknown[][]): Record<string, unknown>[] {
  return rows.map((row) => Object.fromEntries(columns.map((name, i) => [name, row[i] ?? null])));
}

function build(): MigrationsSnapshot {
  const raw = readJson(SOURCE);
  const editorial = readJson(EDITORIAL);

  // Sources documentaires ajoutées par la rédaction (elles ne viennent pas du classeur).
  const sourceRows = [
    ...toObjects(raw.colonnesSources, raw.sources),
    ...((editorial.sourcesComplementaires ?? []) as Record<string, unknown>[]),
  ];
  const sources: MigrationsSource[] = sourceRows.map((s) => {
    const extra = editorial.sources[s.id as string];
    if (!extra) throw new Error(`editorial.json : source « ${s.id} » sans complément`);
    const url = s.urlOrigine as string;
    const urlDocument = s.urlControle as string | null;
    return {
      id: s.id as string,
      organisme: s.organisme as string,
      groupe: extra.groupe,
      publication: s.publication as string,
      periode: extra.periode ?? null,
      // Nature de la publication : déclarée, jamais déduite de la période.
      typePublication: extra.typePublication ?? null,
      anneeReference: extra.anneeReference ?? null,
      provisoire: extra.provisoire === true,
      // Précision propre à l'édition (périmètre, date d'arrêt), dite près du graphique.
      note: (extra.noteSerie as string | undefined) ?? null,
      noteDetail: (extra.noteMethode as string | undefined) ?? null,
      url,
      // Inutile de proposer deux fois le même lien.
      urlDocument: urlDocument && urlDocument !== url.split('#')[0] ? urlDocument : null,
    };
  });

  const observations: MigrationsObservation[] = toObjects(
    raw.colonnesObservations,
    raw.observations,
  ).map((o, i) => {
    const audit = parseAuditStatus(o.audit as string);
    if (!audit) throw new Error(`Observation ${i + 1} : statut d’audit illisible « ${o.audit} »`);
    return {
      vue: o.vue as string,
      indicateur: o.indicateur as string,
      segment: o.segment as string,
      periode: o.periode as string,
      valeur: o.valeur as number | null,
      unite: o.unite as string | null,
      perimetre: o.perimetre as string,
      idSource: o.idSource as string,
      audit,
      auditLibelle: AUDIT_LABELS[audit],
      repere: o.repere as string,
    };
  });

  // Cartes OIM : chaque toponyme transcrit doit avoir une décision de placement.
  const lieux = readJson(LIEUX);
  const cartesOIM = {
    repere: raw.cartesOIM.repere as string,
    attribution: lieux.attribution as string,
    periodes: (raw.cartesOIM.periodes as [string, string, [string, number, number][]][]).map(
      ([idSource, periode, rows]) => ({
        idSource,
        periode,
        lieux: rows.map(([lieu, pirogues, personnes]) => {
          const known = lieux.lieux[lieu];
          if (!known) throw new Error(`lieux.json : toponyme « ${lieu} » sans décision de placement`);
          return {
            lieu,
            nom: known.nom as string,
            pirogues,
            personnes,
            placement: known.placement as 'place' | 'suspendu',
            confiance: known.confiance,
            region: known.region ?? null,
            departement: known.departement ?? null,
            commune: known.commune ?? null,
            references: known.references ?? [],
            note: (known.note as string | null) ?? null,
          };
        }),
      }),
    ),
  };

  // Compléments des bulletins OIM : repris tels quels (seuils « plus de » compris),
  // pour contrôle. Ils n'alimentent aucune série.
  type Row = [MigrationsOimEventCategory['cle'], string, number];
  type RawComplement = Omit<MigrationsOimComplement, 'evenements' | 'arriveesCanaries'> & {
    evenements: { total: number; categories: Row[] };
    arriveesCanaries?:
      | (Omit<NonNullable<MigrationsOimComplement['arriveesCanaries']>, 'valeurs'> & {
          valeurs: [string, number][];
        })
      | null;
  };
  const complementsOIM: MigrationsOimComplement[] = (
    (raw.complementsOIM?.bulletins ?? []) as RawComplement[]
  ).map((b) => ({
    idSource: b.idSource,
    periode: b.periode,
    repere: b.repere,
    pointsFocaux: b.pointsFocaux ?? null,
    couverture: b.couverture,
    couvertureLibelle: b.couvertureLibelle ?? null,
    evenements: {
      total: b.evenements.total,
      categories: b.evenements.categories.map(([cle, libelle, nombre]) => ({
        cle,
        libelle,
        nombre,
      })),
    },
    incidents: b.incidents ?? null,
    passagesHauteMer: b.passagesHauteMer ?? null,
    recrutement: b.recrutement ?? null,
    preparatifsDepart: b.preparatifsDepart ?? null,
    departsEtPassages: b.departsEtPassages ?? null,
    arriveesCanaries: b.arriveesCanaries
      ? {
          source: b.arriveesCanaries.source,
          perimetre: b.arriveesCanaries.perimetre,
          valeurs: b.arriveesCanaries.valeurs.map(([periode, valeur]) => ({
            periode,
            valeur,
          })),
          variationPublieePct: b.arriveesCanaries.variationPublieePct ?? null,
        }
      : null,
    profils: b.profils,
  }));

  // Arrivées mensuelles : les CUMULS officiels de fin de mois sont repris tels quels, avec le
  // bulletin où chacun a été relevé. Les valeurs mensuelles sont des différences, calculées
  // par le modèle. Un mois sans cumul n'a pas de ligne (jamais zéro).
  const am = raw.arriveesMensuelles;
  const arriveesMensuelles = am
    ? {
        indicateur: am.indicateur as string,
        segment: am.segment as string,
        unite: am.unite as string,
        perimetre: am.perimetre as string,
        repere: am.repere as string,
        methode: am.methode as string,
        controleLe: am.controleLe as string,
        cumuls: (am.annees as number[]).flatMap((annee, index) =>
          (am.cumuls as [number, ...(number | string | null)[]][]).flatMap((row) => {
            const mois = row[0];
            const cumul = row[1 + index] as number | null;
            if (cumul === null || cumul === undefined) return [];
            // Le cumul de décembre est le bilan annuel, quand l'année en a un.
            const idSource: string =
              (mois === 12 && am.sourcesAnnuelles?.[annee]) || am.sources[annee];
            return [{ annee, mois, cumul, idSource, url: row[row.length - 1] as string }];
          }),
        ),
      }
    : undefined;

  // Détections annuelles de Frontex (nationalités, routes) : valeurs du classeur, telles quelles.
  type RawDetections = {
    idSource: string;
    edition: string;
    onglet: string;
    route?: string;
    frontiere?: string;
    unite: string;
    annees: number[];
    partiel: MigrationsDetectionTable['partiel'];
    lignes: unknown[][];
  };
  const detections = (
    table: RawDetections | undefined,
    row: (line: unknown[]) => MigrationsDetectionTable['lignes'][number],
  ): MigrationsDetectionTable | undefined =>
    table && {
      idSource: table.idSource,
      edition: table.edition,
      onglet: table.onglet,
      route: table.route ?? null,
      frontiere: table.frontiere ?? null,
      unite: table.unite,
      annees: table.annees,
      partiel: table.partiel ?? null,
      lignes: table.lignes.map(row),
    };
  const frontexNationalites = detections(raw.frontexNationalites, (l) => ({
    libelle: l[0] as string,
    frontiere: null,
    ligne: l[1] as number,
    categories: null,
    valeurs: l[2] as number[],
    partiel: (l[3] as number | null) ?? null,
  }));
  const frontexRoutes = detections(raw.frontexRoutes, (l) => ({
    libelle: l[0] as string,
    frontiere: l[1] as string,
    ligne: null,
    categories: l[2] as number,
    valeurs: l[3] as number[],
    partiel: (l[4] as number | null) ?? null,
  }));

  // Bilan humain par zone de départ : la ventilation publiée, zone par zone. Le regroupement
  // (« famille ») est une lecture, jamais une valeur ; une zone inconnue refuse l'import.
  const bz = raw.bilanZonesDepart;
  const zoneRows = (rows: unknown[][]): MigrationsTollZoneRow[] =>
    toObjects(bz.colonnes, rows).map((r) => {
      const zone = r.zone as string | null;
      if (zone !== null && !bz.familles[zone]) {
        throw new Error(`bilanZonesDepart : zone « ${zone} » sans regroupement de lecture`);
      }
      return {
        annee: r.annee as number,
        debut: r.debut as string,
        fin: r.fin as string | null,
        zone,
        famille: zone === null ? null : (bz.familles[zone] as string),
        valeur: r.valeur as number | null,
        idSource: r.idSource as string,
        repere: r.repere as string,
        url: r.url as string,
        totalAtlantique: r.totalAtlantique as number,
      };
    });
  const bilanZonesDepart = bz && {
    indicateur: bz.indicateur as string,
    unite: bz.unite as string,
    perimetre: bz.perimetre as string,
    annuel: zoneRows(bz.annuel),
    janvierMai: zoneRows(bz.janvierMai),
  };

  // Départs signalés de 2020 à 2023 : la note de travail et l'adresse de l'archive restent
  // dans le fichier source ; seul le fait qu'une copie est archivée est publié.
  const dh = raw.departsHistoriqueOIM;
  const departsHistoriqueOIM = dh && {
    perimetre: dh.perimetre as string,
    lignes: toObjects(dh.colonnes, dh.lignes).map((r) => ({
      debut: r.debut as string,
      fin: r.fin as string,
      periode: r.periode as string,
      personnes: r.personnes as number | null,
      embarcations: r.embarcations as number | null,
      idSource: r.idSource as string,
      repere: r.repere as string,
      url: r.url as string,
      archive: r.archive === true,
    })),
    controles: dh.controles,
  };

  const fx = raw.complementFrontex;
  return {
    dateConsolidation: raw.dateConsolidation,
    sources,
    observations,
    frontex: {
      idSource: fx.idSource,
      edition: fx.edition,
      route: fx.route,
      frontiere: fx.frontiere,
      nationalite: fx.nationalite,
      unite: fx.unite,
      repere: `onglet ${fx.onglet}, ligne ${fx.ligne}`,
      // Valeurs brutes du fichier, jamais retouchées ; les décisions sont à part.
      mois: fx.moisParAnnee,
      dernierMois: fx.dernierMois,
      statuts: editorial.frontexStatutsMensuels ?? [],
    },
    cartesOIM,
    complementsOIM,
    ...(arriveesMensuelles && { arriveesMensuelles }),
    ...(frontexNationalites && { frontexNationalites }),
    ...(frontexRoutes && { frontexRoutes }),
    ...(bilanZonesDepart && { bilanZonesDepart }),
    ...(departsHistoriqueOIM && { departsHistoriqueOIM }),
    sigles: editorial.sigles,
  };
}


/**
 * Bibliothèque documentaire : la référence de chaque source, complétée par ses
 * champs documentaires, le catalogue des organismes et le glossaire. Les
 * indicateurs sont DÉRIVÉS des observations : on ne déclare pas à la main ce
 * qu'un document alimente.
 */
function buildLibrary(snapshot: MigrationsSnapshot): MigrationsLibrary {
  const editorial = readJson(EDITORIAL);
  const unique = (values: string[]) => [...new Set(values)];

  const indicatorsOf = (id: string) =>
    unique([
      ...snapshot.observations.filter((o) => o.idSource === id).map((o) => o.indicateur),
      ...(snapshot.frontex.idSource === id
        ? [`Détections mensuelles · nationalité : ${snapshot.frontex.nationalite}`]
        : []),
      ...(snapshot.cartesOIM.periodes.some((p) => p.idSource === id)
        ? ['Lieux de départ (carte du bulletin)']
        : []),
      ...(snapshot.frontexNationalites?.idSource === id
        ? ['Détections annuelles par nationalité · route ouest-africaine']
        : []),
      ...(snapshot.frontexRoutes?.idSource === id ? ['Détections annuelles par route'] : []),
      ...([
        ...(snapshot.bilanZonesDepart?.annuel ?? []),
        ...(snapshot.bilanZonesDepart?.janvierMai ?? []),
      ].some((r) => r.idSource === id && r.zone !== null)
        ? ['Décès et disparitions par zone de départ · route atlantique']
        : []),
      ...(snapshot.departsHistoriqueOIM?.lignes.some((r) => r.idSource === id)
        ? ['Départs signalés au Sénégal · personnes et embarcations']
        : []),
    ]);

  const documents: MigrationsLibraryDocument[] = snapshot.sources.map((source) => {
    const extra = editorial.sources[source.id];
    const cover = `${source.id.toLowerCase()}.jpg`;
    const years: number[] =
      extra.annees ?? Object.keys(snapshot.frontex.mois).map(Number).filter(Number.isFinite);
    return {
      ...source,
      langue: extra.langue ?? null,
      categorie: extra.categorie ?? null,
      nature: extra.nature ?? null,
      description: extra.description ?? null,
      limites: extra.limites ?? null,
      publieLe: extra.publieLe ?? null,
      tri: extra.tri,
      annees: [...years].sort((a, b) => a - b),
      indicateurs: indicatorsOf(source.id),
      recupere: extra.recupere === true,
      alternatives: (extra.alternatives as string[] | undefined) ?? [],
      citation: (extra.citation as string | undefined) ?? null,
      // Couverture réelle : seulement pour un document effectivement récupéré.
      couverture:
        extra.recupere === true && existsSync(COVERS + cover)
          ? `/migrations-media/couvertures/${cover}`
          : null,
    };
  });

  return {
    dateConsolidation: snapshot.dateConsolidation,
    documents,
    organismes: editorial.organismes.map((o: Record<string, unknown>) => {
      const own = documents.filter((d) => d.groupe === o.groupe);
      return {
        ...o,
        indicateurs: unique(own.flatMap((d) => d.indicateurs)),
        documents: own.map((d) => d.id),
      };
    }),
    glossaire: editorial.glossaire
      .map((g: { terme: string }) => ({ id: slugifyAnchor(g.terme), ...g }))
      .sort((a: { terme: string }, b: { terme: string }) => a.terme.localeCompare(b.terme, 'fr')),
  };
}

const checkOnly = process.argv.includes('--check');
const snapshot: MigrationsSnapshot = checkOnly ? readJson(OUTPUT) : build();
const errors = validateMigrationsSnapshot(snapshot);

if (errors.length) {
  console.error(`✖ Instantané refusé — ${errors.length} anomalie(s) :`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

// Décisions éditoriales en cours : rappelées à chaque exécution, pour être réexaminées
// dès que le fichier de l'éditeur change (elles ne se lèvent jamais toutes seules).
for (const flag of snapshot.frontex.statuts ?? []) {
  console.warn(
    `⚠ Frontex ${flag.mois} : « ${flag.statut} » depuis le ${flag.decideLe} (édition du fichier : ${snapshot.frontex.edition}). À réexaminer — ${flag.reexamen}.`,
  );
}

// Bibliothèque : produite du même geste, contrôlée de la même façon.
const library: MigrationsLibrary = checkOnly ? readJson(LIBRARY) : buildLibrary(snapshot);
const libraryErrors = validateMigrationsLibrary(library, snapshot, readFileSync(DASHBOARD, 'utf8'));
if (libraryErrors.length) {
  console.error(`✖ Bibliothèque refusée — ${libraryErrors.length} anomalie(s) :`);
  for (const error of libraryErrors) console.error(`  - ${error}`);
  process.exit(1);
}

// Territoires : toujours reconstruits depuis la saisie (positions du référentiel des lieux,
// sources du catalogue). En contrôle, le fichier public doit être celui que la saisie produit.
const territories = buildTerritories(
  readJson(TERRITORIES_SOURCE),
  readJson(LIEUX),
  snapshot.sources,
);
const territoriesJson = `${JSON.stringify(territories.data, null, 2)}\n`;
if (checkOnly && existsSync(TERRITORIES) && readFileSync(TERRITORIES, 'utf8') !== territoriesJson) {
  territories.errors.push('Territoires : fichier public périmé (relancer npm run migrations:import)');
}
if (territories.errors.length) {
  console.error(`✖ Territoires refusés — ${territories.errors.length} anomalie(s) :`);
  for (const error of territories.errors) console.error(`  - ${error}`);
  process.exit(1);
}

if (!checkOnly) {
  writeFileSync(TERRITORIES, territoriesJson);
  writeFileSync(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`);
  writeFileSync(LIBRARY, `${JSON.stringify(library, null, 2)}\n`);
}
console.log(
  `✔ Instantané ${checkOnly ? 'valide' : 'écrit'} — ${snapshot.observations.length} observations, ` +
    `${snapshot.sources.length} sources, consolidation du ${snapshot.dateConsolidation}.`,
);
console.log(
  `✔ Bibliothèque ${checkOnly ? 'valide' : 'écrite'} — ${library.documents.length} documents, ` +
    `${library.organismes.length} organismes, ${library.glossaire.length} entrées de glossaire.`,
);
console.log(
  `✔ Territoires ${checkOnly ? 'valides' : 'écrits'} — ${territories.data.territoires.length} localités documentées, ` +
    `dont ${territories.data.territoires.filter(isDepartureZone).length} zones de départ, sources contrôlées le ${territories.data.controleLe}.`,
);
