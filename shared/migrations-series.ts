/**
 * Observatoire des migrations — séries intégrées le 21/12/2026 (module PUR, types seulement) :
 *
 * 1. détections annuelles Frontex par NATIONALITÉ sur la route ouest-africaine ;
 * 2. détections annuelles Frontex par ROUTE et type de frontière (comparaison, hors parcours
 *    principal) ;
 * 3. décès et disparitions par ZONE DE DÉPART sur la route atlantique (Caminando Fronteras),
 *    bilans annuels et bilans janvier – mai, jamais mêlés ;
 * 4. départs signalés au Sénégal de 2020 à 2023 (anciens bulletins de l'OIM), à part des
 *    bulletins récents.
 *
 * Règles communes : aucune valeur n'est saisie ici ; une donnée absente reste `null` (jamais
 * zéro) ; seules les sommes explicitement décrites sont calculées, et elles sont signalées.
 */
import type {
  MigrationsDataRow,
  MigrationsDepartureHistory,
  MigrationsDetectionSeries,
  MigrationsDetectionSet,
  MigrationsDetectionTable,
  MigrationsSnapshot,
  MigrationsTollZoneGroup,
  MigrationsTollZoneRow,
  MigrationsTollZoneYear,
} from '../types/migrations';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

const slug = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const MONTH_SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];
const MONTH_LONG = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

const parts = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { y: y!, m: m!, d: d! };
};
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const dayLabel = (d: number) => (d === 1 ? '1er' : String(d));

/** « 2026-01-01 », « 2026-09-30 » → « Janv.–sept. 2026 » (mois entiers). */
export function monthSpanShort(start: string, end: string): string {
  const a = parts(start);
  const b = parts(end);
  return `${cap(MONTH_SHORT[a.m - 1]!)}–${MONTH_SHORT[b.m - 1]} ${b.y}`;
}

/** « 2024-01-01 », « 2024-12-15 » → « 1er janv.–15 déc. 2024 » ; sans date d'arrêt → « 2023 ». */
export function collectRangeLabel(start: string, end: string | null): string {
  if (!end) return String(parts(start).y);
  const a = parts(start);
  const b = parts(end);
  return `${dayLabel(a.d)} ${MONTH_SHORT[a.m - 1]}–${dayLabel(b.d)} ${MONTH_SHORT[b.m - 1]} ${b.y}`;
}

/** « 2026-10 » → « octobre 2026 ». */
export const monthLabel = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTH_LONG[m! - 1]} ${y}`;
};

// ─── 1 et 2 · Détections annuelles de Frontex ───────────────────────────────

/** Terme imposé pour cette mesure : jamais « personnes », « arrivées » ni « départs ». */
export const DETECTION_INDICATOR = 'Détections de franchissements irréguliers (non dédoublonnées)';

/** Catégories de la source sans nationalité identifiée : conservées, tracées en gris. */
export const FRONTEX_UNKNOWN_LABELS = ['Unknown', 'Unspecified sub-Saharan nationals'];

/** Nationalité mise en avant et présélectionnée. */
export const FRONTEX_FOCUS_NATIONALITY = 'Senegal';
/** Route du tableau de bord : la seule du parcours principal. */
export const FRONTEX_FOCUS_ROUTE = { route: 'Western African Route', frontiere: 'Sea' } as const;

/** Libellés de la source (anglais) → français. Le libellé d'origine reste au tableau et au CSV. */
export const FRONTEX_NATIONALITY_FR: Record<string, string> = {
  Afghanistan: 'Afghanistan',
  Algeria: 'Algérie',
  Angola: 'Angola',
  Bangladesh: 'Bangladesh',
  Benin: 'Bénin',
  Brazil: 'Brésil',
  'Burkina Faso': 'Burkina Faso',
  Burundi: 'Burundi',
  Cameroon: 'Cameroun',
  'Cape Verde': 'Cap-Vert',
  'Central African Republic': 'République centrafricaine',
  Chad: 'Tchad',
  Comoros: 'Comores',
  'Congo (Brazzaville)': 'Congo (Brazzaville)',
  'Congo (Kinshasa)': 'Congo (Kinshasa)',
  "Côte d'Ivoire": 'Côte d’Ivoire',
  Egypt: 'Égypte',
  'Equatorial Guinea': 'Guinée équatoriale',
  Eritrea: 'Érythrée',
  Ethiopia: 'Éthiopie',
  Gabon: 'Gabon',
  Gambia: 'Gambie',
  Ghana: 'Ghana',
  Gibraltar: 'Gibraltar',
  Guinea: 'Guinée',
  'Guinea-Bissau': 'Guinée-Bissau',
  India: 'Inde',
  Iraq: 'Irak',
  Kenya: 'Kenya',
  Lebanon: 'Liban',
  Liberia: 'Liberia',
  Libya: 'Libye',
  Malawi: 'Malawi',
  Mali: 'Mali',
  Mauritania: 'Mauritanie',
  Morocco: 'Maroc',
  Namibia: 'Namibie',
  Niger: 'Niger',
  Nigeria: 'Nigeria',
  Pakistan: 'Pakistan',
  'Palestine^': 'Palestine',
  Russia: 'Russie',
  Senegal: 'Sénégal',
  'Sierra Leone': 'Sierra Leone',
  Somalia: 'Somalie',
  'South Africa': 'Afrique du Sud',
  'South Sudan': 'Soudan du Sud',
  'Sri Lanka': 'Sri Lanka',
  Sudan: 'Soudan',
  Syria: 'Syrie',
  Tanzania: 'Tanzanie',
  Togo: 'Togo',
  Tunisia: 'Tunisie',
  Türkiye: 'Turquie',
  Uganda: 'Ouganda',
  Unknown: 'Nationalité inconnue',
  'Unspecified sub-Saharan nationals': 'Subsahariens, nationalité non précisée',
  'Western Sahara': 'Sahara occidental',
  Yemen: 'Yémen',
  Zambia: 'Zambie',
  Zimbabwe: 'Zimbabwe',
};

/** Routes telles que Frontex les nomme → français. Une route n'est jamais un pays d'embarquement. */
export const FRONTEX_ROUTE_FR: Record<string, string> = {
  'Black Sea Route': 'Mer Noire',
  'Central Mediterranean Route': 'Méditerranée centrale',
  'Circular Route from Albania to Greece': 'Route circulaire Albanie – Grèce',
  'Eastern Borders Route': 'Frontières orientales',
  'Eastern Mediterranean Route': 'Méditerranée orientale',
  Other: 'Autres routes',
  'Western African Route': 'Afrique de l’Ouest (Canaries)',
  'Western Balkan Route': 'Balkans occidentaux',
  'Western Mediterranean Route': 'Méditerranée occidentale',
};
const BORDER_FR: Record<string, string> = { Sea: 'mer', Land: 'terre' };

function toSet(
  table: MigrationsDetectionTable,
  perimetre: string,
  describe: (
    row: MigrationsDetectionTable['lignes'][number],
  ) => Pick<MigrationsDetectionSeries, 'label' | 'sourceLabel' | 'unknown' | 'focus' | 'repere'>,
): MigrationsDetectionSet {
  return {
    idSource: table.idSource,
    unite: table.unite,
    perimetre,
    years: table.annees,
    partial: table.partiel
      ? {
          year: table.partiel.annee,
          start: table.partiel.debut,
          end: table.partiel.fin,
          excluded: table.partiel.moisExclus,
        }
      : null,
    series: table.lignes.map((row) => {
      const described = describe(row);
      return {
        key: slug(described.sourceLabel),
        ...described,
        values: row.valeurs,
        partial: row.partiel,
      };
    }),
  };
}

/** Détections annuelles par nationalité, route ouest-africaine : 61 catégories, toutes gardées. */
export function buildFrontexNationalities(snapshot: MigrationsSnapshot) {
  const table = snapshot.frontexNationalites;
  if (!table) return null;
  return toSet(table, 'Route ouest-africaine, voie maritime', (row) => ({
    label: FRONTEX_NATIONALITY_FR[row.libelle] ?? row.libelle,
    sourceLabel: row.libelle,
    unknown: FRONTEX_UNKNOWN_LABELS.includes(row.libelle),
    focus: row.libelle === FRONTEX_FOCUS_NATIONALITY,
    repere: `onglet ${table.onglet}, ligne ${row.ligne} · libellé de la source : « ${row.libelle} »`,
  }));
}

/** Détections annuelles par route et type de frontière : toutes nationalités, « Unknown » compris. */
export function buildFrontexRoutes(snapshot: MigrationsSnapshot) {
  const table = snapshot.frontexRoutes;
  if (!table) return null;
  return toSet(table, 'Frontières extérieures de l’Union européenne, par route', (row) => {
    const sourceLabel = `${row.libelle} · ${row.frontiere}`;
    return {
      label: `${FRONTEX_ROUTE_FR[row.libelle] ?? row.libelle} · ${BORDER_FR[row.frontiere ?? ''] ?? row.frontiere}`,
      sourceLabel,
      unknown: false,
      focus:
        row.libelle === FRONTEX_FOCUS_ROUTE.route &&
        row.frontiere === FRONTEX_FOCUS_ROUTE.frontiere,
      repere: `onglet ${table.onglet} · libellé de la source : « ${sourceLabel} » · somme de ${row.categories} catégories de nationalité`,
    };
  });
}

/** Années d'un jeu, année en cours comprise (elle porte la valeur partielle). */
export const detectionYears = (set: MigrationsDetectionSet) => [
  ...set.years,
  ...(set.partial ? [set.partial.year] : []),
];

/** Valeur d'une série pour une année : annuelle, ou partielle pour l'année en cours. */
export function detectionValue(
  set: MigrationsDetectionSet,
  series: MigrationsDetectionSeries,
  year: number,
): number | null {
  if (set.partial?.year === year) return series.partial;
  const i = set.years.indexOf(year);
  return i < 0 ? null : (series.values[i] ?? null);
}

/**
 * Séries classées par volume sur les années affichées (année en cours comprise) : règle
 * mécanique qui choisit les nationalités proposées d'abord — jamais une liste écrite à la main.
 * Les catégories sans nationalité identifiée suivent les autres, à volume égal ou non.
 */
export function rankDetectionSeries(
  set: MigrationsDetectionSet,
  years: number[],
): MigrationsDetectionSeries[] {
  const total = (s: MigrationsDetectionSeries) =>
    sum(years.map((y) => detectionValue(set, s, y) ?? 0));
  return [...set.series].sort(
    (a, b) =>
      Number(b.focus) - Number(a.focus) ||
      Number(a.unknown) - Number(b.unknown) ||
      total(b) - total(a) ||
      a.label.localeCompare(b.label, 'fr'),
  );
}

/** Lignes du tableau et du CSV : une par série et par année affichées. */
export function detectionRows(
  set: MigrationsDetectionSet,
  series: MigrationsDetectionSeries[],
  years: number[],
): MigrationsDataRow[] {
  return series.flatMap((s) =>
    years.flatMap((year) => {
      const valeur = detectionValue(set, s, year);
      if (valeur === null) return [];
      const partial = set.partial?.year === year ? set.partial : null;
      return [
        {
          indicateur: DETECTION_INDICATOR,
          segment: s.label,
          periode: partial ? monthSpanShort(partial.start, partial.end) : String(year),
          valeur,
          unite: set.unite,
          perimetre: set.perimetre,
          idSource: set.idSource,
          repere: s.repere,
          statut: partial
            ? `Somme des valeurs mensuelles du fichier public de l’éditeur · année en cours${partial.excluded.length ? `, ${partial.excluded.map(monthLabel).join(', ')} exclu (valeur à confirmer)` : ''}`
            : 'Somme des valeurs mensuelles du fichier public de l’éditeur',
        },
      ];
    }),
  );
}

// ─── 3 · Bilan humain par zone de départ ────────────────────────────────────

/**
 * Regroupements de lecture, dans l'ordre d'empilement (du bas vers le haut). Seul
 * « Sénégal–Gambie » réunit plusieurs zones publiées : l'édition 2024 ne publie que la valeur
 * combinée, qui n'est JAMAIS répartie entre les deux pays.
 */
export const TOLL_ZONE_FAMILIES = [
  { id: 'senegal-gambie', label: 'Sénégal–Gambie' },
  { id: 'mauritanie', label: 'Mauritanie' },
  { id: 'maroc-sahara', label: 'Agadir / Guelmin – Dakhla' },
  { id: 'guinee', label: 'Guinée-Conakry' },
] as const;

export const TOLL_ZONE_READING = {
  published: 'Valeur publiée',
  computed: 'Calculé : somme de zones publiées déjà listées, ne pas additionner',
  total: 'Total publié de la route atlantique : ne pas additionner aux zones',
  unallocated: 'Total publié ; répartition par zone de départ non publiée',
} as const;

export function buildTollZoneYears(rows: MigrationsTollZoneRow[]): MigrationsTollZoneYear[] {
  return [...new Set(rows.map((r) => r.annee))]
    .sort((a, b) => a - b)
    .map((year) => {
      const own = rows.filter((r) => r.annee === year);
      const first = own[0]!;
      const valued = own.filter((r) => r.valeur !== null && r.zone !== null);
      const groups: MigrationsTollZoneGroup[] = TOLL_ZONE_FAMILIES.flatMap((family) => {
        const members = valued.filter((r) => r.famille === family.id);
        if (!members.length) return [];
        return [
          {
            family: family.id,
            label: members.length > 1 ? family.label : members[0]!.zone!,
            value: sum(members.map((r) => r.valeur!)),
            computed: members.length > 1,
            parts: members,
          },
        ];
      });
      return {
        year,
        start: first.debut,
        end: first.fin,
        total: first.totalAtlantique,
        groups,
        unallocated: valued.length === 0,
        idSource: first.idSource,
        repere: first.repere,
        url: first.url,
      };
    });
}

/**
 * Libellé d'un regroupement dans la légende des années affichées : celui du regroupement dès
 * qu'une valeur y est calculée ; sinon le ou les libellés publiés, avec leur année quand ils
 * diffèrent (« Guelmin–Dakhla (2024) · Agadir–Dakhla (2025) »).
 */
export function tollZoneLegend(
  years: MigrationsTollZoneYear[],
): { family: string; label: string }[] {
  return TOLL_ZONE_FAMILIES.flatMap((family) => {
    const seen = years.flatMap((y) =>
      y.groups.filter((g) => g.family === family.id).map((g) => ({ year: y.year, g })),
    );
    if (!seen.length) return [];
    if (seen.some((s) => s.g.computed)) return [{ family: family.id, label: family.label }];
    const labels = [...new Set(seen.map((s) => s.g.label))];
    return [
      {
        family: family.id,
        label:
          labels.length === 1
            ? labels[0]!
            : labels
                .map(
                  (label) =>
                    `${label} (${seen
                      .filter((s) => s.g.label === label)
                      .map((s) => s.year)
                      .join(', ')})`,
                )
                .join(' · '),
      },
    ];
  });
}

/**
 * Tableau et CSV : la ventilation D'ORIGINE (une ligne par zone publiée), puis les valeurs
 * calculées et le total publié, chacun avec sa lecture pour que rien ne soit compté deux fois.
 */
export function tollZoneRows(
  years: MigrationsTollZoneYear[],
  meta: { indicateur: string; unite: string; perimetre: string },
): MigrationsDataRow[] {
  return years.flatMap((y) => {
    const periode = collectRangeLabel(y.start, y.end);
    const base = { unite: meta.unite, perimetre: meta.perimetre, periode };
    const statut = 'Vérifié dans le document d’origine';
    return [
      ...y.groups.flatMap((g) =>
        g.parts.map((p) => ({
          ...base,
          lecture: TOLL_ZONE_READING.published,
          indicateur: meta.indicateur,
          segment: p.zone!,
          valeur: p.valeur,
          idSource: p.idSource,
          repere: p.repere,
          statut,
          url: p.url,
        })),
      ),
      ...y.groups
        .filter((g) => g.computed)
        .map((g) => ({
          ...base,
          lecture: TOLL_ZONE_READING.computed,
          indicateur: meta.indicateur,
          segment: `${g.label} (${g.parts.map((p) => p.zone).join(' + ')})`,
          valeur: g.value,
          idSource: g.parts[0]!.idSource,
          repere: g.parts.map((p) => p.repere).join(' ; '),
          statut: 'Calculé par l’Observatoire à partir de valeurs publiées',
          url: g.parts[0]!.url,
        })),
      {
        ...base,
        lecture: y.unallocated ? TOLL_ZONE_READING.unallocated : TOLL_ZONE_READING.total,
        indicateur: 'Décès et disparitions, total de la route atlantique',
        segment: 'Route atlantique',
        valeur: y.total,
        idSource: y.idSource,
        repere: y.repere,
        statut,
        url: y.url,
      },
    ];
  });
}

// ─── 4 · Départs signalés, 2020–2023 ────────────────────────────────────────

const dayAfter = (iso: string) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};
const dayBefore = (iso: string) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
};

/**
 * Périodes de deux mois, dans l'ordre, et intervalles sans bulletin intégré entre elles. Un
 * intervalle n'est ni estimé ni interpolé : il est seulement nommé.
 */
export function buildDepartureHistory(
  snapshot: MigrationsSnapshot,
): MigrationsDepartureHistory | null {
  const table = snapshot.departsHistoriqueOIM;
  if (!table?.lignes.length) return null;
  const periods = [...table.lignes]
    .sort((a, b) => a.debut.localeCompare(b.debut))
    .map((row) => ({ ...row, key: slug(row.periode) }));
  const gaps = periods.flatMap((period, i) => {
    const next = periods[i + 1];
    if (!next || dayAfter(period.fin) === next.debut) return [];
    const start = dayAfter(period.fin);
    const end = dayBefore(next.debut);
    const a = parts(start);
    const b = parts(end);
    return [{ after: period.key, start, end, months: (b.y - a.y) * 12 + b.m - a.m + 1 }];
  });
  return { perimetre: table.perimetre, periods, gaps };
}

/** « 2021-05-01 », « 2021-08-31 » → « Mai – août 2021 » ; à cheval sur deux années, les deux sont dites. */
export function gapLabel(start: string, end: string): string {
  const a = parts(start);
  const b = parts(end);
  const from = a.y === b.y ? MONTH_LONG[a.m - 1]! : `${MONTH_LONG[a.m - 1]} ${a.y}`;
  return `${cap(from)} – ${MONTH_LONG[b.m - 1]} ${b.y}`;
}

const HISTORY_STATUS = {
  archived: 'Vérifié dans le document d’origine',
  online: 'Relu dans le document en ligne de l’éditeur · copie non archivée par la rédaction',
};

/** Tableau et CSV : personnes puis embarcations, par période ; une donnée absente n'a pas de ligne. */
export function departureHistoryRows(history: MigrationsDepartureHistory): MigrationsDataRow[] {
  return history.periods.flatMap((p) =>
    (
      [
        ['Personnes à bord de départs signalés', p.personnes, 'personnes'],
        ['Embarcations parties (signalées)', p.embarcations, 'embarcations'],
      ] as const
    ).flatMap(([indicateur, valeur, unite]) =>
      valeur === null
        ? []
        : [
            {
              indicateur,
              segment: 'Pays d’embarquement : Sénégal',
              periode: p.periode,
              valeur,
              unite,
              perimetre: 'Littoral sénégalais suivi',
              idSource: p.idSource,
              repere: p.repere,
              statut: p.archive ? HISTORY_STATUS.archived : HISTORY_STATUS.online,
              url: p.url,
            },
          ],
    ),
  );
}

// ─── Contrôles à l'import ───────────────────────────────────────────────────

export interface SeriesValidationContext {
  /** Identifiants du catalogue. */
  ids: Set<string>;
  /** Série mensuelle déjà en place (nationalité sénégalaise) : valeurs BRUTES par année. */
  frontexMonths: Record<string, number[]>;
  /** Mois de cette série qu'une décision éditoriale ne retient pas (AAAA-MM). */
  frontexHeld: Set<string>;
  /** Bilans de la route atlantique déjà publiés par le tableau de bord. */
  tollAtlantic: { year: number; end: string | null; annual: boolean; value: number }[];
  /** Périodes des bulletins récents (`model.departures`) : aucune ne doit être reprise ici. */
  departures: { periode: string; start: string | null; end: string | null }[];
}

const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const HTTPS = /^https:\/\//;

function validateDetectionTable(
  name: string,
  table: MigrationsDetectionTable,
  ctx: SeriesValidationContext,
): string[] {
  const errors: string[] = [];
  if (!ctx.ids.has(table.idSource)) errors.push(`${name} : source inconnue « ${table.idSource} »`);
  const keys = new Set<string>();
  for (const row of table.lignes) {
    const key = `${row.libelle} · ${row.frontiere ?? ''}`;
    if (keys.has(key)) errors.push(`${name} : ligne en double « ${key} »`);
    keys.add(key);
    if (row.valeurs.length !== table.annees.length) {
      errors.push(
        `${name} « ${key} » : ${row.valeurs.length} valeurs pour ${table.annees.length} années`,
      );
    }
    if (!row.valeurs.every(isCount) || (row.partiel !== null && !isCount(row.partiel))) {
      errors.push(`${name} « ${key} » : valeur invalide`);
    }
    if (table.partiel && row.partiel === null) {
      errors.push(`${name} « ${key} » : année en cours sans valeur`);
    }
  }
  // Un mois écarté du cumul doit l'être par une décision saisie, jamais par simple omission.
  for (const month of table.partiel?.moisExclus ?? []) {
    if (!ctx.frontexHeld.has(month)) {
      errors.push(`${name} : ${month} exclu du cumul sans décision dans frontexStatutsMensuels`);
    }
  }
  return errors;
}

export function validateSeries(
  snapshot: MigrationsSnapshot,
  ctx: SeriesValidationContext,
): string[] {
  const errors: string[] = [];
  const nat = snapshot.frontexNationalites;
  const routes = snapshot.frontexRoutes;

  if (nat) {
    const name = 'Frontex, nationalités';
    errors.push(...validateDetectionTable(name, nat, ctx));
    // La nationalité mise en avant doit retrouver la série mensuelle déjà publiée.
    const focus = nat.lignes.find((r) => r.libelle === FRONTEX_FOCUS_NATIONALITY);
    if (!focus) errors.push(`${name} : ligne « ${FRONTEX_FOCUS_NATIONALITY} » absente`);
    else {
      nat.annees.forEach((year, i) => {
        const months = ctx.frontexMonths[String(year)];
        if (months && months.length === 12 && sum(months) !== focus.valeurs[i]) {
          errors.push(`${name} ${year} : ${focus.valeurs[i]} ≠ somme mensuelle ${sum(months)}`);
        }
      });
      if (nat.partiel) {
        const months = ctx.frontexMonths[String(nat.partiel.annee)] ?? [];
        const last = Number(nat.partiel.fin.slice(5, 7));
        if (months.length >= last && sum(months.slice(0, last)) !== focus.partiel) {
          errors.push(`${name} ${nat.partiel.libelle} : ${focus.partiel} ≠ somme des mois retenus`);
        }
      }
    }
  }

  if (routes) {
    const name = 'Frontex, routes';
    errors.push(...validateDetectionTable(name, routes, ctx));
    if (routes.lignes.some((r) => !r.frontiere)) errors.push(`${name} : type de frontière absent`);
    // Les nationalités d'une route en font le total : les deux tableaux doivent se retrouver.
    const own = nat
      ? routes.lignes.find((r) => r.libelle === nat.route && r.frontiere === nat.frontiere)
      : null;
    if (nat && !own) errors.push(`${name} : route « ${nat.route} · ${nat.frontiere} » absente`);
    if (nat && own) {
      if (own.categories !== nat.lignes.length) {
        errors.push(
          `${name} : ${own.categories} catégories annoncées, ${nat.lignes.length} importées`,
        );
      }
      nat.annees.forEach((year, i) => {
        const total = sum(nat.lignes.map((r) => r.valeurs[i] ?? 0));
        if (routes.annees[i] !== year || own.valeurs[i] !== total) {
          errors.push(
            `${name} ${year} : total de la route ${own.valeurs[i]} ≠ somme des nationalités ${total}`,
          );
        }
      });
      const partial = sum(nat.lignes.map((r) => r.partiel ?? 0));
      if (own.partiel !== partial) {
        errors.push(`${name} : cumul partiel ${own.partiel} ≠ somme des nationalités ${partial}`);
      }
    }
  }

  const zones = snapshot.bilanZonesDepart;
  if (zones) {
    const families = new Set<string>(TOLL_ZONE_FAMILIES.map((f) => f.id));
    for (const [name, rows, annual] of [
      ['Zones de départ, bilans annuels', zones.annuel, true],
      ['Zones de départ, janvier – mai', zones.janvierMai, false],
    ] as const) {
      const seen = new Set<string>();
      for (const row of rows) {
        const where = `${name} ${row.annee} « ${row.zone ?? 'sans ventilation'} »`;
        if (!ctx.ids.has(row.idSource))
          errors.push(`${where} : source inconnue « ${row.idSource} »`);
        if (!HTTPS.test(row.url)) errors.push(`${where} : lien absent`);
        if ((row.zone === null) !== (row.valeur === null)) {
          errors.push(`${where} : une zone sans valeur, ou une valeur sans zone`);
        }
        if (row.valeur !== null && !isCount(row.valeur)) errors.push(`${where} : valeur invalide`);
        if (row.zone !== null && !families.has(row.famille ?? '')) {
          errors.push(`${where} : zone sans regroupement connu`);
        }
        const key = `${row.annee} · ${row.zone}`;
        if (seen.has(key)) errors.push(`${where} : ligne en double`);
        seen.add(key);
      }
      for (const year of buildTollZoneYears(rows)) {
        const own = rows.filter((r) => r.annee === year.year);
        if (new Set(own.map((r) => r.totalAtlantique)).size > 1) {
          errors.push(`${name} ${year.year} : deux totaux de la route atlantique`);
        }
        const total = sum(year.groups.map((g) => g.value));
        if (!year.unallocated && total !== year.total) {
          errors.push(
            `${name} ${year.year} : somme des zones ${total} ≠ total publié ${year.total}`,
          );
        }
        // Recoupement avec le bilan de la route atlantique que le tableau de bord publie déjà.
        const known = ctx.tollAtlantic.find(
          (t) =>
            t.year === year.year &&
            t.annual === annual &&
            (annual || (t.end !== null && t.end === year.end)),
        );
        if (known && known.value !== year.total) {
          errors.push(
            `${name} ${year.year} : total ${year.total} ≠ bilan déjà publié ${known.value}`,
          );
        }
        if (annual && !known) {
          errors.push(
            `${name} ${year.year} : aucun bilan annuel de la route atlantique à recouper`,
          );
        }
      }
    }
  }

  const history = snapshot.departsHistoriqueOIM;
  if (history) {
    const name = 'Départs signalés, historique';
    const sorted = [...history.lignes].sort((a, b) => a.debut.localeCompare(b.debut));
    const labels = new Set<string>();
    sorted.forEach((row, i) => {
      const where = `${name} « ${row.periode} »`;
      if (!ctx.ids.has(row.idSource)) errors.push(`${where} : source inconnue « ${row.idSource} »`);
      if (!HTTPS.test(row.url)) errors.push(`${where} : lien absent`);
      if (!(row.debut < row.fin)) errors.push(`${where} : dates incohérentes`);
      if (row.personnes === null && row.embarcations === null)
        errors.push(`${where} : aucune valeur`);
      for (const v of [row.personnes, row.embarcations]) {
        if (v !== null && !isCount(v)) errors.push(`${where} : valeur invalide`);
      }
      if (labels.has(row.periode)) errors.push(`${where} : période en double`);
      labels.add(row.periode);
      const previous = sorted[i - 1];
      if (previous && row.debut <= previous.fin)
        errors.push(`${where} : chevauche « ${previous.periode} »`);
      // Une période déjà portée par un bulletin récent ne s'intègre pas deux fois.
      for (const d of ctx.departures) {
        if (
          d.periode === row.periode ||
          (d.start && d.end && row.debut <= d.end && d.start <= row.fin)
        ) {
          errors.push(`${where} : déjà présente dans les départs signalés (« ${d.periode} »)`);
        }
      }
    });
    for (const control of history.controles) {
      const inside = sorted.filter((r) => r.debut >= control.debut && r.fin <= control.fin);
      const persons = sum(inside.map((r) => r.personnes ?? 0));
      const boats = sum(inside.map((r) => r.embarcations ?? 0));
      if (persons !== control.personnes || boats !== control.embarcations) {
        errors.push(
          `${name}, contrôle ${control.libelle} : ${persons} personnes et ${boats} embarcations au lieu de ${control.personnes} et ${control.embarcations}`,
        );
      }
    }
  }
  return errors;
}
