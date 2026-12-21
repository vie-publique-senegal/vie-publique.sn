// Observatoire des migrations — logique PURE, partagée par la page, les tests et
// le script d'import (`scripts/migrations/import-snapshot.ts`). Aucun import de
// valeur ici (seulement des types) : le fichier doit rester exécutable par Node seul.
import type {
  MigrationsArrivals,
  MigrationsAuditStatus,
  MigrationsCoverage,
  MigrationsDataRow,
  MigrationsDeparturePeriod,
  MigrationsFrontexYear,
  MigrationsGeoConfidence,
  MigrationsHeadline,
  MigrationsHeadlineFigure,
  MigrationsLibrary,
  MigrationsModel,
  MigrationsMonthlyArrivals,
  MigrationsMonthlyShare,
  MigrationsObservation,
  MigrationsOperationYear,
  MigrationsOperations,
  MigrationsPlace,
  MigrationsPlaceTotal,
  MigrationsPlacesPeriod,
  MigrationsSenegaleseYear,
  MigrationsSexAgePeriod,
  MigrationsShareItem,
  MigrationsSnapshot,
  MigrationsSource,
  MigrationsTollMmp,
  MigrationsTollPeriod,
  MigrationsValue,
  MigrationsValueStatus,
  MigrationsYearValue,
} from '../types/migrations';
// Seul import de valeur du fichier. L'extension est requise par Node, qui exécute ce
// module tel quel depuis le script d'import ; tsc la refuse hors de ce cas.
// La directive ne couvre que la ligne suivante : l'import reste donc sur une seule ligne.
// prettier-ignore
// @ts-expect-error TS5097 : extension `.ts` imposée par l'exécution directe sous Node
import { annualReportLabel, coverageEnd, formatStatPeriod, parseStatPeriod } from './migrations-periods.ts';
// prettier-ignore
// @ts-expect-error TS5097 : extension `.ts` imposée par l'exécution directe sous Node
import { buildDepartureHistory, buildFrontexNationalities, buildFrontexRoutes, buildTollZoneYears, validateSeries } from './migrations-series.ts';

// ─── Intitulés du classeur (un seul endroit) ─────────────────────────────────

export const IND = {
  arrivals: 'Arrivées par voie maritime',
  arrivalBoats: 'Embarcations arrivées',
  senegalese: 'Arrivées de ressortissants sénégalais',
  toll: 'Victimes documentées',
  /** Série OIM / Missing Migrants Project : jamais mêlée à `toll` (Caminando Fronteras). */
  tollMmp: 'Décès et disparitions documentés',
  sexAge: 'Sexe / âge selon catégories OIM',
  nationality: 'Nationalité des personnes observées',
  departurePersons: 'Personnes à bord de départs signalés',
  departureBoats: 'Embarcations parties (signalées)',
  embarkation: 'Pays d’embarquement comparés',
  arrested: 'Personnes interpellées',
  interceptions: 'Interceptions',
  intercepted: 'Personnes interceptées',
  arrestedForeigners: 'Étrangers parmi les personnes interpellées',
  seizedBoats: 'Embarcations arraisonnées',
} as const;

export const SEG = {
  allRoutes: 'Toutes routes',
  atlantic: 'Route atlantique',
} as const;

export const MONTH_NAMES = [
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

const UNKNOWN_RE = /^non renseign/i;

// ─── Statuts d'audit ─────────────────────────────────────────────────────────

/** Statut à partir de la pastille du classeur (🟢 / 🟠 / 🟡). */
export function parseAuditStatus(raw: string): MigrationsAuditStatus | null {
  if (raw.startsWith('🟢')) return 'verifie';
  if (raw.startsWith('🟠')) return 'secondaire';
  if (raw.startsWith('🟡')) return 'officiel-incomplet';
  return null;
}

/** Libellé public d'un statut : compréhensible sans la couleur. */
export const AUDIT_LABELS: Record<MigrationsAuditStatus, string> = {
  verifie: 'Vérifié dans le document d’origine',
  secondaire: 'Source secondaire, à confirmer',
  'officiel-incomplet': 'Site officiel, rapport complet à obtenir',
};

// ─── Périodes ────────────────────────────────────────────────────────────────

const MONTHS: Record<string, string> = {
  'janv.': 'janvier',
  'févr.': 'février',
  'avr.': 'avril',
  'juill.': 'juillet',
  'sept.': 'septembre',
  'oct.': 'octobre',
  'nov.': 'novembre',
  'déc.': 'décembre',
  // « juil. » : forme abrégée produite par `shortStatPeriod`.
  'juil.': 'juillet',
};

/** Dernière année citée dans un libellé de période, ou `null`. */
export function periodYear(periode: string): number | null {
  const all = periode.match(/\b((?:19|20)\d{2})\b/g);
  return all ? Number(all[all.length - 1]) : null;
}

/** « 2025 · année complète » → 2025 ; autre chose → `null`. */
export function fullYearOf(periode: string): number | null {
  const m = periode.match(/^((?:19|20)\d{2}) · année complète$/);
  return m ? Number(m[1]) : null;
}

/**
 * Découpe un cumul « 1er janv.–30 nov. 2026 » en plage (sans l'année) et année.
 * `null` si le libellé n'est pas un cumul borné par deux dates.
 */
export function splitRange(periode: string): { range: string; year: number } | null {
  const m = periode.match(/^(.+–.+) ((?:19|20)\d{2})$/);
  return m ? { range: m[1]!, year: Number(m[2]) } : null;
}

/** Développe les abréviations de mois : « 30 nov. » → « 30 novembre ». */
export function expandMonths(text: string): string {
  return text.replace(/[a-zéû]+\./gi, (abbr) => {
    const full = MONTHS[abbr.toLowerCase()];
    if (!full) return abbr;
    return abbr[0] === abbr[0]!.toUpperCase() ? full[0]!.toUpperCase() + full.slice(1) : full;
  });
}

/** « 1er janv.–30 nov. » → « du 1er janvier au 30 novembre ». */
export function rangeToSentence(range: string): string {
  const [from, to] = expandMonths(range).split('–');
  return to ? `du ${from!.trim()} au ${to.trim()}` : expandMonths(range);
}

/** « du 1er janvier au 30 novembre » → « janvier – novembre » (mois entiers seulement). */
export function monthSpanLabel(range: string): string {
  const m = range.match(/^du 1er (\S+) au \d+ (\S+)$/);
  return m ? `${m[1]} – ${m[2]}` : range;
}

/** Libellé long d'une période : « 1er janv.–15 déc. 2024 » → « du 1er janvier au 15 décembre 2024 ». */
export function periodToSentence(periode: string): string {
  const split = splitRange(periode);
  if (split && /^\d|^1er/.test(split.range)) return `${rangeToSentence(split.range)} ${split.year}`;
  return expandMonths(periode);
}

/** Clé d'URL stable : « Avril–mai 2026 » → `avril-mai-2026`. */
export function periodKey(periode: string): string {
  return periode
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ─── Calculs ─────────────────────────────────────────────────────────────────

/** Variation de `value` par rapport à `base`, en % non arrondi (`null` si base nulle). */
export function changePct(value: number, base: number): number | null {
  return base === 0 ? null : ((value - base) / base) * 100;
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

// ─── Construction du modèle ──────────────────────────────────────────────────

function toValue(obs: MigrationsObservation | undefined): MigrationsValue | null {
  return obs && obs.valeur !== null ? { value: obs.valeur, obs } : null;
}

function buildArrivals(observations: MigrationsObservation[]): MigrationsArrivals {
  const persons = observations.filter((o) => o.indicateur === IND.arrivals && o.valeur !== null);
  const boats = observations.filter((o) => o.indicateur === IND.arrivalBoats && o.valeur !== null);

  const years: MigrationsYearValue[] = persons
    .map((obs) => ({ year: fullYearOf(obs.periode), value: obs.valeur as number, obs }))
    .filter((y): y is MigrationsYearValue => y.year !== null)
    .sort((a, b) => a.year - b.year);

  const latest = years.at(-1) ?? null;
  const previous = years.at(-2) ?? null;

  const ranged = (list: MigrationsObservation[]) =>
    list
      .map((obs) => ({ split: splitRange(obs.periode), obs }))
      .filter((r): r is { split: { range: string; year: number }; obs: MigrationsObservation } =>
        Boolean(r.split),
      );
  const personRanges = ranged(persons);
  // La plage retenue est celle de l'année la plus récente ; on ne compare qu'à date égale.
  const lastRange = personRanges.sort((a, b) => b.split.year - a.split.year)[0]?.split.range;

  const sameRange = (list: MigrationsObservation[]): MigrationsYearValue[] =>
    ranged(list)
      .filter((r) => r.split.range === lastRange)
      .map((r) => ({ year: r.split.year, value: r.obs.valeur as number, obs: r.obs }))
      .sort((a, b) => a.year - b.year);

  const partialPersons = lastRange ? sameRange(persons) : [];
  const pLast = partialPersons.at(-1);
  const pPrev = partialPersons.at(-2);

  return {
    years,
    latest,
    previous,
    changePct: latest && previous ? changePct(latest.value, previous.value) : null,
    partial:
      lastRange && partialPersons.length
        ? {
            rangeLabel: rangeToSentence(lastRange),
            persons: partialPersons,
            boats: sameRange(boats),
            changePct: pLast && pPrev ? changePct(pLast.value, pPrev.value) : null,
          }
        : null,
  };
}

/** « 1er janv.–30 nov. » → 11 (mois de fin de la plage), ou `null`. */
function rangeEndMonth(range: string): number | null {
  const end = expandMonths(range).split('–')[1]?.trim().split(' ').at(-1);
  const index = end ? MONTH_NAMES.indexOf(end.toLowerCase()) : -1;
  return index < 0 ? null : index + 1;
}

/**
 * Arrivées mensuelles aux Canaries, toutes nationalités : chaque valeur est la différence
 * entre deux cumuls officiels de fin de mois successifs (janvier = son propre cumul).
 * Un mois sans cumul reste `null` : jamais zéro, jamais interpolé. Série distincte des
 * détections mensuelles de Frontex (ressortissants sénégalais) : jamais rapprochées.
 */
export function buildMonthlyArrivals(
  snapshot: MigrationsSnapshot,
): MigrationsMonthlyArrivals | null {
  const series = snapshot.arriveesMensuelles;
  if (!series?.cumuls.length) return null;

  const years = [...new Set(series.cumuls.map((c) => c.annee))]
    .sort((a, b) => a - b)
    .map((year) => {
      const byMonth = new Map(
        series.cumuls.filter((c) => c.annee === year).map((c) => [c.mois, c.cumul]),
      );
      const months: (number | null)[] = [];
      let published = 0;
      for (let m = 1; m <= 12; m += 1) {
        const cumul = byMonth.get(m);
        const previous = m === 1 ? 0 : byMonth.get(m - 1);
        // Sans le cumul du mois précédent, aucune différence n'est calculable.
        const value = cumul === undefined || previous === undefined ? null : cumul - previous;
        months.push(value);
        if (value !== null && published === m - 1) published = m;
      }
      return { year, months, published, total: byMonth.get(published) ?? 0 };
    });

  const last = years.at(-1)!;
  const ranked = last.months
    .map((value, month) => ({ value, month }))
    .filter((m): m is { value: number; month: number } => m.value !== null)
    .sort((a, b) => b.value - a.value);
  const share = (items: { value: number; month: number }[]): MigrationsMonthlyShare => {
    const value = sum(items.map((i) => i.value));
    return {
      months: items.map((i) => i.month).sort((a, b) => a - b),
      value,
      pct: (value / last.total) * 100,
    };
  };

  return {
    years,
    max: Math.max(...years.flatMap((y) => y.months.map((v) => v ?? 0)), 1),
    concentration:
      ranked.length >= 3 && last.total > 0
        ? {
            year: last.year,
            published: last.published,
            total: last.total,
            peak: share(ranked.slice(0, 1)),
            topTwo: share(ranked.slice(0, 2)),
          }
        : null,
  };
}

/** Lignes du tableau et du CSV : une par mois publié, avec le lien de son bulletin. */
export function monthlyArrivalRows(snapshot: MigrationsSnapshot): MigrationsDataRow[] {
  const series = snapshot.arriveesMensuelles;
  const model = buildMonthlyArrivals(snapshot);
  if (!series || !model) return [];
  return model.years.flatMap((y) =>
    y.months.flatMap((valeur, index) => {
      const cumul = series.cumuls.find((c) => c.annee === y.year && c.mois === index + 1);
      if (valeur === null || !cumul) return [];
      return [
        {
          indicateur: `${series.indicateur} · mois`,
          segment: series.segment,
          periode: `${MONTH_NAMES[index]![0]!.toUpperCase()}${MONTH_NAMES[index]!.slice(1)} ${y.year}`,
          valeur,
          unite: series.unite,
          perimetre: series.perimetre,
          idSource: cumul.idSource,
          repere: `${series.repere} · cumul au mois : ${cumul.cumul}`,
          statut: 'Calculé par différence entre deux cumuls officiels successifs · provisoire',
          url: cumul.url,
        },
      ];
    }),
  );
}

function buildSenegalese(snapshot: MigrationsSnapshot): MigrationsSenegaleseYear[] {
  // On ne rapproche que les années pour lesquelles les DEUX mesures existent côté CILMI.
  const cilmi = snapshot.observations.filter((o) => o.indicateur === IND.senegalese);
  const frontexYears = buildFrontexYears(snapshot);
  return cilmi
    .map((obs) => ({ obs, year: periodYear(obs.periode) }))
    .filter((c): c is { obs: MigrationsObservation; year: number } => c.year !== null)
    .sort((a, b) => b.year - a.year)
    .map(({ obs, year }) => {
      // Année entière seulement, et sur les valeurs RETENUES (aucun mois à confirmer).
      const fy = frontexYears.find((y) => y.year === year);
      const months = fy?.complete ? (fy.months as number[]) : null;
      return {
        year,
        cilmi: toValue(obs),
        frontexTotal: months ? sum(months) : null,
        frontexJanNov: months ? sum(months.slice(0, 11)) : null,
        frontexDec: months ? months[11]! : null,
      };
    });
}

/** Libellé d'un mois sans valeur retenue : jamais « 0 », jamais un tiret muet. */
export const MONTH_STATUS_LABEL: Record<MigrationsValueStatus, string> = {
  observe: '',
  provisoire: 'provisoire',
  a_confirmer: 'à confirmer',
  indisponible: 'non publié',
};

/** Une valeur dans cet état est affichée et additionnée. */
const isRetained = (status: MigrationsValueStatus) =>
  status === 'observe' || status === 'provisoire';

/**
 * Série mensuelle Frontex : 12 cases par année. Une valeur n'est RETENUE que si
 * elle est publiée et qu'aucune décision éditoriale ne la met en attente
 * (`frontex.statuts`). La valeur brute reste dans l'instantané ; elle n'est ni
 * tracée, ni additionnée, ni exportée tant qu'elle est « à confirmer ».
 */
export function buildFrontexYears(snapshot: MigrationsSnapshot): MigrationsFrontexYear[] {
  const flags = new Map((snapshot.frontex.statuts ?? []).map((f) => [f.mois, f.statut]));
  return Object.entries(snapshot.frontex.mois)
    .map(([year, published]) => {
      const statuses = Array.from({ length: 12 }, (_, i): MigrationsValueStatus => {
        if (i >= published.length) return 'indisponible';
        return flags.get(`${year}-${String(i + 1).padStart(2, '0')}`) ?? 'observe';
      });
      const months = statuses.map((status, i) => (isRetained(status) ? published[i]! : null));
      return {
        year: Number(year),
        months,
        statuses,
        total: sum(months.filter((v): v is number => v !== null)),
        complete: statuses.every(isRetained),
      };
    })
    .sort((a, b) => a.year - b.year);
}

function buildToll(
  observations: MigrationsObservation[],
  sources: MigrationsSource[],
): MigrationsTollPeriod[] {
  const rows = observations.filter((o) => o.indicateur === IND.toll);
  const periods = [...new Set(rows.map((o) => o.periode))];
  return periods
    .map((periode) => {
      // La nature du bilan (annuel ou intermédiaire) vient de la publication citée.
      const idSource = rows.find((o) => o.periode === periode)?.idSource;
      const period = parseStatPeriod(periode, sources.find((s) => s.id === idSource) ?? {});
      return { periode, period };
    })
    .map(({ periode, period }) => ({
      periode,
      label: periodToSentence(periode),
      shortLabel: formatStatPeriod(period, 'court'),
      period,
      year: period.referenceYear ?? periodYear(periode) ?? 0,
      // Un bilan arrêté au 15 décembre reste le bilan ANNUEL de son année de référence.
      partial: period.publication !== 'annuel',
      total: toValue(rows.find((o) => o.periode === periode && o.segment === SEG.allRoutes)),
      atlantic: toValue(rows.find((o) => o.periode === periode && o.segment === SEG.atlantic)),
    }))
    .map((p) => ({
      ...p,
      others: p.total && p.atlantic ? p.total.value - p.atlantic.value : null,
    }))
    .sort((a, b) => a.year - b.year);
}

/**
 * Série OIM / Missing Migrants Project sur la route atlantique : une valeur par année
 * entière, puis le DERNIER cumul publié de l'année en cours. Un cumul antérieur de la même
 * année (premier semestre) reste dans l'historique : il n'est ni tracé, ni soustrait — on ne
 * recalcule jamais un cumul à partir de deux éditions différentes.
 */
export function buildTollMmp(observations: MigrationsObservation[]): MigrationsTollMmp {
  const rows = observations.filter((o) => o.indicateur === IND.tollMmp && o.valeur !== null);
  const years: MigrationsYearValue[] = rows
    .filter((o) => /^(?:19|20)\d{2}$/.test(o.periode))
    .map((obs) => ({ year: Number(obs.periode), value: obs.valeur as number, obs }))
    .sort((a, b) => a.year - b.year);
  const lastFull = years.at(-1)?.year ?? 0;
  const partials = rows
    .map((obs) => ({ obs, split: splitRange(obs.periode), end: parseStatPeriod(obs.periode).end }))
    .filter(
      (
        p,
      ): p is { obs: MigrationsObservation; split: { range: string; year: number }; end: string } =>
        Boolean(p.split && p.end) && p.split!.year > lastFull,
    )
    .sort((a, b) => a.end.localeCompare(b.end));
  const last = partials.at(-1);
  return {
    years,
    ongoing: last
      ? { year: last.split.year, value: last.obs.valeur as number, obs: last.obs, end: last.end }
      : null,
    history: partials.slice(0, -1).map((p) => ({ value: p.obs.valeur as number, obs: p.obs })),
  };
}

/** Lecture d'une ligne de la série OIM : la valeur tracée, ou une édition antérieure. */
export const TOLL_MMP_READING = {
  retained: 'Valeur retenue',
  earlier: 'Cumul antérieur de la même année (non tracé)',
} as const;

/** Tableau et CSV de la série OIM : années, dernier cumul, puis cumuls antérieurs conservés. */
export function tollMmpRows(mmp: MigrationsTollMmp): MigrationsDataRow[] {
  return [
    ...[...mmp.years, ...(mmp.ongoing ? [mmp.ongoing] : [])].map((v) => ({
      ...observationToRow(v.obs),
      lecture: TOLL_MMP_READING.retained,
    })),
    ...mmp.history.map((v) => ({ ...observationToRow(v.obs), lecture: TOLL_MMP_READING.earlier })),
  ];
}

/**
 * Bilan humain à mettre en avant : le plus RÉCENT par période couverte sur la
 * route atlantique, qu'il soit annuel ou intermédiaire. À date de fin égale, le
 * bilan annuel l'emporte. Rien n'est extrapolé : la valeur reste celle publiée.
 */
export function latestTollPeriod(toll: MigrationsTollPeriod[]): MigrationsTollPeriod | null {
  return (
    toll
      .filter((t) => t.atlantic)
      .sort(
        (a, b) =>
          coverageEnd(b.period).localeCompare(coverageEnd(a.period)) ||
          Number(a.partial) - Number(b.partial),
      )[0] ?? null
  );
}

/** Parts d'une répartition : classées par valeur, « non renseignée » toujours en dernier. */
function toShares(rows: MigrationsObservation[], ranked: boolean): MigrationsShareItem[] {
  const items = rows
    .filter((o) => o.valeur !== null)
    .map((obs) => ({
      label: obs.segment,
      value: obs.valeur as number,
      unknown: UNKNOWN_RE.test(obs.segment),
      obs,
    }));
  if (!ranked) return items;
  return items.sort((a, b) => Number(a.unknown) - Number(b.unknown) || b.value - a.value);
}

/** Libellé public du niveau de confiance d'une géolocalisation. */
export const GEO_STATUS: Record<MigrationsGeoConfidence, string> = {
  elevee: 'localisation confirmée',
  moyenne: 'localisation probable, à confirmer',
  faible: 'localité à confirmer, non placée sur la carte',
};

/**
 * Cumul des lieux de départ sur plusieurs bulletins. Il n'a de sens que si les
 * périodes sont DISJOINTES et issues du même dispositif : on ne retient que les
 * cartes OIM, et un toponyme repris sous deux graphies (« Joal », « Joal Fadiouth »)
 * est réuni sous son nom normalisé.
 */
export function buildPlacesCumul(
  departures: MigrationsDeparturePeriod[],
): MigrationsModel['placesCumul'] {
  const periods = departures.filter((d) => d.places.length > 0);
  const byName = new Map<string, MigrationsPlaceTotal>();
  for (const period of periods) {
    for (const place of period.places) {
      const known = byName.get(place.nom);
      const detail = {
        periode: period.periode,
        idSource: period.idSource,
        pirogues: place.pirogues,
        personnes: place.personnes,
      };
      if (known) {
        known.pirogues += place.pirogues;
        known.personnes += place.personnes;
        known.parPeriode.push(detail);
      } else {
        // Clé de sélection et de repère : la graphie du premier bulletin qui cite le lieu.
        byName.set(place.nom, { ...place, parPeriode: [detail] });
      }
    }
  }
  const places = [...byName.values()];
  return {
    periodes: periods.map((p) => p.periode),
    persons: sum(places.map((p) => p.personnes)),
    boats: sum(places.map((p) => p.pirogues)),
    places,
  };
}

/**
 * Couverture géographique : ce que la carte représente du total recensé. Le total
 * inclut TOUJOURS les lieux non placés.
 */
export function placesCoverage(
  places: MigrationsPlace[],
  pick: 'personnes' | 'pirogues',
): MigrationsCoverage {
  const of = (confiance: MigrationsGeoConfidence) =>
    sum(places.filter((p) => p.confiance === confiance).map((p) => p[pick]));
  const confirme = of('elevee');
  const probable = of('moyenne');
  const total = sum(places.map((p) => p[pick]));
  return { total, confirme, probable, nonPlace: total - confirme - probable };
}

/** Années complètes proposées dans les chiffres clés de l'ouverture, en plus de l'année en cours. */
export const HEADLINE_FULL_YEARS = 3;

/**
 * Chiffres clés de l'ouverture, par période. Règle : l'année en cours n'est
 * comparée qu'à la même période de l'année précédente ; une année complète qu'à
 * une année complète. Chaque chiffre garde SA période et SA source — les
 * organismes n'arrêtent pas leurs comptes à la même date.
 */
export function buildHeadlines(
  arrivals: MigrationsArrivals,
  toll: MigrationsTollPeriod[],
  sources: MigrationsSource[],
): MigrationsHeadline[] {
  const groupOf = (id: string) => sources.find((s) => s.id === id)?.groupe ?? id;
  const tollOf = (year: number): MigrationsHeadlineFigure | null => {
    const period = toll.find((t) => t.year === year && t.atlantic);
    return period?.atlantic
      ? {
          value: period.atlantic.value,
          periode: period.label === String(year) ? 'année complète' : period.label,
          // « Bilan annuel 2025 » : année de référence du rapport, pas une année civile.
          periodeCourte: annualReportLabel(period.period),
          source: groupOf(period.atlantic.obs.idSource),
          idSource: period.atlantic.obs.idSource,
        }
      : null;
  };

  const out: MigrationsHeadline[] = [];
  const partial = arrivals.partial;
  const pLast = partial?.persons.at(-1);
  const pPrev = partial?.persons.at(-2);
  // Année en cours : seulement si elle dépasse la dernière année complète.
  if (partial && pLast && (!arrivals.latest || pLast.year > arrivals.latest.year)) {
    out.push({
      key: String(pLast.year),
      year: pLast.year,
      provisional: true,
      arrivals: {
        value: pLast.value,
        periode: `${partial.rangeLabel} ${pLast.year}`,
        periodeCourte: formatStatPeriod(parseStatPeriod(pLast.obs.periode), 'intermediaire'),
        source: groupOf(pLast.obs.idSource),
        idSource: pLast.obs.idSource,
      },
      toll: tollOf(pLast.year),
      change:
        pPrev && partial.changePct !== null
          ? { pct: partial.changePct, basis: `par rapport à la même période de ${pPrev.year}` }
          : null,
      changeMissing: pPrev ? null : 'Aucune période comparable n’est publiée.',
      boats: partial.boats.find((b) => b.year === pLast.year)?.value ?? null,
    });
  }
  // Les chiffres clés restent ceux des dernières années : la série longue (1994 →) se lit
  // dans le graphique des arrivées, pas dans le sélecteur de l'ouverture.
  for (const current of [...arrivals.years].reverse().slice(0, HEADLINE_FULL_YEARS)) {
    const previous = arrivals.years.find((y) => y.year === current.year - 1);
    const pct = previous ? changePct(current.value, previous.value) : null;
    out.push({
      key: String(current.year),
      year: current.year,
      provisional: false,
      arrivals: {
        value: current.value,
        periode: 'année complète',
        periodeCourte: `Année ${current.year}`,
        source: groupOf(current.obs.idSource),
        idSource: current.obs.idSource,
      },
      toll: tollOf(current.year),
      change:
        previous && pct !== null
          ? { pct, basis: `par rapport à ${previous.year}, années complètes` }
          : null,
      changeMissing: previous
        ? null
        : `L’année ${current.year - 1} n’est pas dans les données de l’Observatoire.`,
      boats: null,
    });
  }
  return out;
}

/**
 * Évolution d'un bulletin à l'autre : seulement entre deux périodes CONSÉCUTIVES
 * (la seconde commence le lendemain de la fin de la première) du même dispositif.
 * Pourcentages non arrondis. Ce sont des départs SIGNALÉS dans les zones couvertes :
 * jamais une évolution de l'ensemble des départs.
 */
export function departureChange(
  departures: MigrationsDeparturePeriod[],
  key?: string,
): {
  current: MigrationsDeparturePeriod;
  previous: MigrationsDeparturePeriod;
  personsPct: number | null;
  boatsPct: number | null;
} | null {
  const i = key ? departures.findIndex((d) => d.key === key) : departures.length - 1;
  const current = departures[i];
  const previous = departures[i - 1];
  if (!current || !previous) return null;
  const end = parseStatPeriod(previous.periode).end;
  const start = parseStatPeriod(current.periode).start;
  if (!end || !start) return null;
  const next = new Date(`${end}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  if (next.toISOString().slice(0, 10) !== start) return null;
  const pct = (a: number | null, b: number | null) =>
    a === null || b === null ? null : changePct(a, b);
  return {
    current,
    previous,
    personsPct: pct(current.persons, previous.persons),
    boatsPct: pct(current.boats, previous.boats),
  };
}

/**
 * Dernière période, jusqu'à celle choisie incluse, qui publie la ventilation voulue.
 * Un bulletin qui ne la publie pas garde l'affichage de la plus récente — avec SA
 * période ; ses pourcentages ne sont jamais attribués au bulletin suivant.
 */
export function latestPublishedProfile(
  departures: MigrationsDeparturePeriod[],
  key: string,
  pick: 'nationalities' | 'sexAge',
): MigrationsDeparturePeriod | null {
  const i = departures.findIndex((d) => d.key === key);
  for (let j = i; j >= 0; j--) if (departures[j]![pick].length) return departures[j]!;
  return null;
}

/** Lignes de tableau des lieux d'une carte OIM (personnes puis embarcations, par lieu). */
export function placeRows(period: MigrationsPlacesPeriod, repere: string): MigrationsDataRow[] {
  return period.lieux.flatMap((place) =>
    (
      [
        ['Personnes estimées, par lieu de départ signalé', place.personnes, 'personnes'],
        ['Embarcations, par lieu de départ signalé', place.pirogues, 'embarcations'],
      ] as const
    ).map(([indicateur, valeur, unite]) => ({
      indicateur,
      segment: place.nom,
      periode: period.periode,
      valeur,
      unite,
      perimetre: 'Littoral sénégalais suivi',
      idSource: period.idSource,
      repere,
      statut: `Transcrit de la carte du bulletin (« ${place.lieu} ») · ${GEO_STATUS[place.confiance]}`,
    })),
  );
}

function buildDepartures(snapshot: MigrationsSnapshot): MigrationsDeparturePeriod[] {
  const { observations, cartesOIM } = snapshot;
  const persons = observations.filter((o) => o.indicateur === IND.departurePersons);
  const boats = observations.filter((o) => o.indicateur === IND.departureBoats);
  const nationalities = observations.filter((o) => o.indicateur === IND.nationality);
  const sexAge = observations.filter((o) => o.indicateur === IND.sexAge);

  // Ordre des bulletins = ordre chronologique. Une période connue seulement par
  // un total (sans carte) est ajoutée à la suite.
  const periodes = [
    ...new Set([...cartesOIM.periodes.map((p) => p.periode), ...persons.map((o) => o.periode)]),
  ];

  return periodes.map((periode) => {
    const map = cartesOIM.periodes.find((p) => p.periode === periode);
    const p = persons.find((o) => o.periode === periode);
    const b = boats.find((o) => o.periode === periode);
    const observed = Boolean(p || b);
    const places = map?.lieux ?? [];
    return {
      key: periodKey(periode),
      periode,
      idSource: p?.idSource ?? b?.idSource ?? map?.idSource ?? '',
      persons: p?.valeur ?? (places.length ? sum(places.map((l) => l.personnes)) : null),
      boats: b?.valeur ?? (places.length ? sum(places.map((l) => l.pirogues)) : null),
      totalsFromMap: !observed && places.length > 0,
      rows: observed
        ? [p, b].filter((o): o is MigrationsObservation => Boolean(o)).map(observationToRow)
        : map
          ? placeRows(map, cartesOIM.repere)
          : [],
      nationalities: toShares(
        nationalities.filter((o) => o.periode === periode),
        true,
      ),
      sexAge: toShares(
        sexAge.filter((o) => o.periode === periode),
        false,
      ),
      places,
    };
  });
}

function buildSexAge(observations: MigrationsObservation[]): MigrationsSexAgePeriod[] {
  const rows = observations.filter((o) => o.indicateur === IND.sexAge);
  return [...new Set(rows.map((o) => o.periode))].map((periode) => ({
    periode,
    segments: toShares(
      rows.filter((o) => o.periode === periode),
      false,
    ),
  }));
}

/**
 * Indicateurs des personnes concernées par une opération des autorités. Chaque
 * source garde son mot (« interpellées », « interceptions », « interceptées ») :
 * la série les rapproche parce que le ministère de l'Intérieur les compare lui-même.
 */
const OPERATION_PERSONS: string[] = [IND.arrested, IND.interceptions, IND.intercepted];

/**
 * Série annuelle d'un jeu d'observations : une valeur par année. Une année entière
 * l'emporte sur un cumul ; deux sources qui donnent la même valeur ne font qu'un
 * point (la première consignée est la référence, l'autre la confirme).
 */
function operationSeries(rows: MigrationsObservation[]): {
  years: MigrationsOperationYear[];
  conflicts: string[];
} {
  const byYear = new Map<number, MigrationsOperationYear>();
  const conflicts: string[] = [];
  for (const obs of rows) {
    if (obs.valeur === null) continue;
    const period = parseStatPeriod(obs.periode);
    const year = period.referenceYear;
    if (year === null) continue;
    const complete = period.calendarYear || (!period.start && period.publication === 'annuel');
    // Un cumul part du 1er janvier ; toute autre plage est une sous-période (voir `focus`).
    if (!complete && !period.start?.endsWith('-01-01')) continue;
    const point: MigrationsOperationYear = {
      year,
      value: obs.valeur,
      obs,
      complete,
      end: complete ? null : period.end,
      confirmations: [],
    };
    const known = byYear.get(year);
    if (!known) byYear.set(year, point);
    else if (known.complete === complete && known.end === point.end) {
      if (known.value === obs.valeur) known.confirmations.push(obs);
      else
        conflicts.push(
          `${obs.indicateur} ${year} : ${known.obs.idSource} donne ${known.value}, ${obs.idSource} donne ${obs.valeur}`,
        );
    } else if (complete && !known.complete) byYear.set(year, point);
    else if (!complete && !known.complete && point.end! > known.end!) byYear.set(year, point);
  }
  return { years: [...byYear.values()].sort((a, b) => a.year - b.year), conflicts };
}

/** Divergences entre sources sur les opérations : l'import les refuse, rien n'est arbitré en silence. */
export function operationConflicts(observations: MigrationsObservation[]): string[] {
  return [
    ...operationSeries(observations.filter((o) => OPERATION_PERSONS.includes(o.indicateur)))
      .conflicts,
    ...operationSeries(observations.filter((o) => o.indicateur === IND.seizedBoats)).conflicts,
  ];
}

function buildOperations(observations: MigrationsObservation[]): MigrationsOperations {
  const personRows = observations.filter((o) => OPERATION_PERSONS.includes(o.indicateur));
  const persons = operationSeries(personRows).years;
  const seized = operationSeries(observations.filter((o) => o.indicateur === IND.seizedBoats));
  const years = [...new Set([...persons, ...seized.years].map((p) => p.year))].sort();

  // Sous-période d'un cumul : même source, même date d'arrêt, début après le 1er janvier.
  let focus: MigrationsOperations['focus'] = null;
  for (const obs of personRows) {
    const period = parseStatPeriod(obs.periode);
    const of = persons.find(
      (p) => !p.complete && p.end === period.end && p.obs.idSource === obs.idSource,
    );
    if (obs.valeur === null || !of || !period.start || period.start.endsWith('-01-01')) continue;
    if (obs.valeur <= of.value) {
      focus = { value: obs.valeur, obs, of, sharePct: (obs.valeur / of.value) * 100 };
    }
  }

  // Étrangers parmi les personnes d'une année : même année, même période, valeur contenue.
  let origin: MigrationsOperations['origin'] = null;
  for (const obs of observations.filter((o) => o.indicateur === IND.arrestedForeigners)) {
    const total = persons.find(
      (p) => [p.obs, ...p.confirmations].some((o) => o.periode === obs.periode) && p.complete,
    );
    if (obs.valeur === null || !total || obs.valeur > total.value) continue;
    origin = {
      year: total.year,
      total,
      foreigners: { value: obs.valeur, obs },
      others: total.value - obs.valeur,
      foreignPct: (obs.valeur / total.value) * 100,
    };
  }

  return {
    persons,
    boats: years.map((year) => ({
      year,
      point: seized.years.find((p) => p.year === year) ?? null,
    })),
    focus,
    origin,
  };
}

/** Mentions de lecture des lignes des opérations (tableau et CSV). */
export const OPERATION_READING = {
  retained: 'Valeur retenue',
  confirmation: 'Confirmation de la valeur retenue, autre source : ne pas additionner',
  subset: 'Sous-ensemble d’une valeur retenue : ne pas additionner',
} as const;

/**
 * Lignes du bloc des interceptions, chacune avec sa place : une valeur retenue par
 * année, puis ses confirmations, puis les sous-ensembles (part d'un cumul, étrangers).
 * Additionner la colonne des valeurs compterait les mêmes personnes plusieurs fois :
 * la colonne « lecture » le dit ligne par ligne.
 */
export function operationRows(operations: MigrationsOperations): MigrationsDataRow[] {
  const row = (obs: MigrationsObservation, lecture: string): MigrationsDataRow => ({
    ...observationToRow(obs),
    lecture,
  });
  const series = (points: MigrationsOperationYear[]) =>
    points.flatMap((p) => [
      row(p.obs, OPERATION_READING.retained),
      ...p.confirmations.map((o) => row(o, OPERATION_READING.confirmation)),
    ]);
  const subset = (obs: MigrationsObservation, of: MigrationsOperationYear) =>
    row(
      obs,
      `${OPERATION_READING.subset} (${of.value} ${of.obs.unite ?? ''}, ${of.obs.periode})`.replace(
        ' ,',
        ',',
      ),
    );
  return [
    ...series(operations.persons),
    ...(operations.focus ? [subset(operations.focus.obs, operations.focus.of)] : []),
    ...(operations.origin
      ? [subset(operations.origin.foreigners.obs, operations.origin.total)]
      : []),
    ...series(operations.boats.flatMap((b) => (b.point ? [b.point] : []))),
  ];
}

export function buildMigrationsModel(snapshot: MigrationsSnapshot): MigrationsModel {
  const { observations } = snapshot;
  const embarkation = observations.find((o) => o.indicateur === IND.embarkation);

  const usedIds = new Set<string>([
    ...observations.map((o) => o.idSource),
    ...snapshot.cartesOIM.periodes.map((p) => p.idSource),
    snapshot.frontex.idSource,
    ...[
      ...(snapshot.bilanZonesDepart?.annuel ?? []),
      ...(snapshot.bilanZonesDepart?.janvierMai ?? []),
      ...(snapshot.departsHistoriqueOIM?.lignes ?? []),
    ].map((row) => row.idSource),
  ]);

  const arrivals = buildArrivals(observations);
  const toll = buildToll(observations, snapshot.sources);
  const departures = buildDepartures(snapshot);

  return {
    dateConsolidation: snapshot.dateConsolidation,
    arrivals,
    monthlyArrivals: buildMonthlyArrivals(snapshot),
    senegalese: buildSenegalese(snapshot),
    toll,
    tollMmp: buildTollMmp(observations),
    departures,
    frontexNationalities: buildFrontexNationalities(snapshot),
    frontexRoutes: buildFrontexRoutes(snapshot),
    tollZones: snapshot.bilanZonesDepart
      ? {
          annual: buildTollZoneYears(snapshot.bilanZonesDepart.annuel),
          janMay: buildTollZoneYears(snapshot.bilanZonesDepart.janvierMai),
        }
      : null,
    departuresHistory: buildDepartureHistory(snapshot),
    headlines: buildHeadlines(arrivals, toll, snapshot.sources),
    placesCumul: buildPlacesCumul(departures),
    sexAge: buildSexAge(observations),
    operations: buildOperations(observations),
    embarkation: embarkation
      ? { countries: embarkation.segment.split(',').map((c) => c.trim()), obs: embarkation }
      : null,
    frontex: (() => {
      const years = buildFrontexYears(snapshot);
      // Dernier mois RETENU : un mois à confirmer ne clôt pas la série.
      const last = [...years].reverse().find((fy) => fy.months.some((v) => v !== null));
      const lastMonth = last ? last.months.findLastIndex((v) => v !== null) : -1;
      return {
        years,
        max: Math.max(...years.flatMap((fy) => fy.months.map((v) => v ?? 0)), 1),
        lastMonthLabel: last ? `${MONTH_NAMES[lastMonth]} ${last.year}` : '',
      };
    })(),
    sources: snapshot.sources.filter((s) => usedIds.has(s.id)),
  };
}

// ─── Lignes de tableau & export CSV ──────────────────────────────────────────

export function observationToRow(obs: MigrationsObservation): MigrationsDataRow {
  return {
    indicateur: obs.indicateur,
    segment: obs.segment,
    periode: obs.periode,
    valeur: obs.valeur,
    unite: obs.unite,
    perimetre: obs.perimetre,
    idSource: obs.idSource,
    repere: obs.repere,
    statut: obs.auditLibelle,
  };
}

/**
 * Lignes mensuelles Frontex d'une année : mois dont la valeur est RETENUE seulement.
 * Un mois absent ou à confirmer n'est pas une ligne (ni au tableau, ni au CSV).
 */
export function frontexRows(snapshot: MigrationsSnapshot, year: number): MigrationsDataRow[] {
  const { frontex } = snapshot;
  const fy = buildFrontexYears(snapshot).find((y) => y.year === year);
  return (fy?.months ?? []).flatMap((valeur, i) =>
    valeur === null
      ? []
      : [
          {
            indicateur: 'Détections de franchissements irréguliers (non dédoublonnées)',
            segment: 'Nationalité sénégalaise',
            periode: `${MONTH_NAMES[i]} ${year}`,
            valeur,
            unite: frontex.unite,
            perimetre: 'Route ouest-africaine, voie maritime',
            idSource: frontex.idSource,
            repere: frontex.repere,
            statut:
              fy!.statuses[i] === 'provisoire'
                ? 'Extrait du fichier public de l’éditeur · valeur provisoire'
                : 'Extrait du fichier public de l’éditeur',
          },
        ],
  );
}

const CSV_COLUMNS = [
  'indicateur',
  'segment',
  'periode',
  'valeur',
  'unite',
  'perimetre',
  'organisme',
  'publication',
  'repere',
  'statut',
  'url_source',
  'date_consolidation',
] as const;

const csvCell = (value: string | number | null) => {
  if (value === null) return '';
  const text = String(value);
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/**
 * CSV des lignes affichées (séparateur « ; », lisible par un tableur français),
 * avec les seules métadonnées publiques. Les nombres restent bruts ; une donnée
 * absente est une cellule vide, jamais un zéro.
 */
export function toCsv(
  rows: MigrationsDataRow[],
  sources: MigrationsSource[],
  dateConsolidation: string,
): string {
  const byId = new Map(sources.map((s) => [s.id, s]));
  // Colonne « lecture » : seulement pour une figure dont des lignes se recoupent.
  const withReading = rows.some((row) => row.lecture);
  const lines = rows.map((row) => {
    const source = byId.get(row.idSource);
    return [
      ...(withReading ? [row.lecture ?? ''] : []),
      row.indicateur,
      row.segment,
      row.periode,
      row.valeur,
      row.unite,
      row.perimetre,
      source?.organisme ?? row.organisme ?? '',
      source?.publication ?? row.publication ?? '',
      row.repere,
      row.statut,
      row.url ?? source?.url ?? '',
      dateConsolidation,
    ]
      .map(csvCell)
      .join(';');
  });
  const header = [...(withReading ? ['lecture'] : []), ...CSV_COLUMNS];
  return [header.join(';'), ...lines].join('\r\n');
}

/** Identifiant d'ancre à partir d'un terme : minuscules, sans accent, tirets. */
export function slugifyAnchor(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ─── Validation de l'instantané ──────────────────────────────────────────────

const PRIVATE_URL_RE = /drive\.google\.com|docs\.google\.com/i;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]+/;

/**
 * Contrôle un instantané avant publication. Retourne la liste des anomalies
 * (vide = publiable). Utilisée par le script d'import et par les tests.
 */
export function validateMigrationsSnapshot(snapshot: MigrationsSnapshot): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(snapshot.dateConsolidation)) {
    errors.push(`Date de consolidation invalide : « ${snapshot.dateConsolidation} »`);
  }

  for (const source of snapshot.sources) {
    if (ids.has(source.id)) errors.push(`ID source en double : ${source.id}`);
    ids.add(source.id);
    if (!/^https:\/\//.test(source.url)) errors.push(`${source.id} : lien d’origine absent`);
    for (const url of [source.url, source.urlDocument]) {
      if (url && PRIVATE_URL_RE.test(url)) errors.push(`${source.id} : lien de travail interne`);
    }
  }

  const texts = JSON.stringify(snapshot);
  if (PRIVATE_URL_RE.test(texts)) errors.push('Un lien Drive ou Docs figure dans l’instantané');
  if (EMAIL_RE.test(texts)) errors.push('Une adresse e-mail figure dans l’instantané');

  snapshot.observations.forEach((obs, i) => {
    const where = `Observation ${i + 1} (${obs.indicateur} · ${obs.segment} · ${obs.periode})`;
    if (!ids.has(obs.idSource)) errors.push(`${where} : source inconnue « ${obs.idSource} »`);
    if (obs.valeur === null) {
      if (obs.unite !== null) errors.push(`${where} : unité sans valeur`);
      return;
    }
    if (typeof obs.valeur !== 'number' || !Number.isFinite(obs.valeur)) {
      errors.push(`${where} : la valeur n’est pas un nombre`);
      return;
    }
    if (obs.valeur < 0) errors.push(`${where} : valeur négative`);
    if (!obs.unite) errors.push(`${where} : unité absente`);
    if (obs.unite === '%' && obs.valeur > 100) errors.push(`${where} : pourcentage hors 0–100`);
  });

  // Une répartition en % doit totaliser 100 (part « non renseignée » comprise).
  const distributions = new Map<string, number>();
  for (const obs of snapshot.observations) {
    if (obs.unite !== '%' || obs.valeur === null) continue;
    const key = `${obs.indicateur} · ${obs.periode}`;
    distributions.set(key, (distributions.get(key) ?? 0) + obs.valeur);
  }
  for (const [key, total] of distributions) {
    if (total !== 100) errors.push(`Répartition « ${key} » : total ${total} % au lieu de 100 %`);
  }

  // Opérations des autorités : deux sources ne peuvent pas se contredire sur une année.
  errors.push(...operationConflicts(snapshot.observations).map((c) => `Opérations — ${c}`));

  // La route atlantique est incluse dans le total des routes.
  for (const period of buildToll(snapshot.observations, snapshot.sources)) {
    if (period.total && period.atlantic && period.atlantic.value > period.total.value) {
      errors.push(`Bilan humain ${period.periode} : route atlantique supérieure au total`);
    }
  }

  // Frontex : années passées complètes, dernière année arrêtée au dernier mois publié.
  const [lastYear, lastMonth] = snapshot.frontex.dernierMois.split('-').map(Number);
  for (const [year, months] of Object.entries(snapshot.frontex.mois)) {
    const expected = Number(year) === lastYear ? lastMonth : 12;
    if (Number(year) > (lastYear ?? 0))
      errors.push(`Frontex ${year} : année après le dernier mois publié`);
    if (months.length !== expected) {
      errors.push(`Frontex ${year} : ${months.length} mois au lieu de ${expected}`);
    }
    if (months.some((m) => !Number.isInteger(m) || m < 0)) {
      errors.push(`Frontex ${year} : valeur mensuelle invalide`);
    }
  }
  if (!ids.has(snapshot.frontex.idSource)) errors.push('Complément Frontex : source inconnue');
  // Décisions éditoriales : un mois réellement publié, un motif, des sources connues.
  for (const flag of snapshot.frontex.statuts ?? []) {
    const [fy, fm] = flag.mois.split('-').map(Number);
    const published = snapshot.frontex.mois[String(fy)];
    if (!published || !fm || fm > published.length) {
      errors.push(`Frontex ${flag.mois} : statut posé sur un mois non publié`);
    }
    if (!['provisoire', 'a_confirmer', 'indisponible'].includes(flag.statut)) {
      errors.push(`Frontex ${flag.mois} : statut inconnu « ${flag.statut} »`);
    }
    if (!flag.motif || !flag.reexamen) {
      errors.push(`Frontex ${flag.mois} : motif ou échéance de réexamen manquant`);
    }
    for (const ref of flag.references) {
      if (!ids.has(ref)) errors.push(`Frontex ${flag.mois} : source « ${ref} » inconnue`);
    }
  }

  // Bilan humain, Caminando Fronteras : la route atlantique n'existe pas sans son total
  // (les « autres routes » sont une différence), et une période n'a qu'une valeur par segment.
  const tollSeen = new Set<string>();
  for (const obs of snapshot.observations.filter((o) => o.indicateur === IND.toll)) {
    const key = `${obs.periode} · ${obs.segment}`;
    if (tollSeen.has(key)) errors.push(`Bilan humain ${key} : valeur en double`);
    tollSeen.add(key);
  }
  for (const period of buildToll(snapshot.observations, snapshot.sources)) {
    if (period.atlantic && !period.total) {
      errors.push(`Bilan humain ${period.periode} : route atlantique sans total toutes routes`);
    }
  }
  // Série OIM / MMP : une valeur par année entière ; les cumuls d'une même année ne décroissent pas.
  const mmp = buildTollMmp(snapshot.observations);
  if (new Set(mmp.years.map((y) => y.year)).size !== mmp.years.length) {
    errors.push('Bilan OIM / MMP : deux valeurs pour une même année');
  }
  if (mmp.ongoing && mmp.history.some((h) => h.value > mmp.ongoing!.value)) {
    errors.push('Bilan OIM / MMP : un cumul antérieur dépasse le dernier cumul de l’année');
  }

  errors.push(...validateOimComplements(snapshot, ids));
  errors.push(...validateMonthlyArrivals(snapshot, ids));
  // Séries du 21/12/2026 : chacune doit retrouver ce que le tableau de bord publie déjà.
  errors.push(
    ...validateSeries(snapshot, {
      ids,
      frontexMonths: snapshot.frontex.mois,
      frontexHeld: new Set(
        (snapshot.frontex.statuts ?? []).filter((f) => !isRetained(f.statut)).map((f) => f.mois),
      ),
      tollAtlantic: buildToll(snapshot.observations, snapshot.sources).flatMap((t) =>
        t.atlantic
          ? [{ year: t.year, end: t.period.end, annual: !t.partial, value: t.atlantic.value }]
          : [],
      ),
      departures: buildDepartures(snapshot).map((d) => {
        const period = parseStatPeriod(d.periode);
        return { periode: d.periode, start: period.start, end: period.end };
      }),
    }),
  );

  // Cartes OIM : les lieux VENTILENT le total du bulletin, ils doivent le retrouver.
  for (const period of snapshot.cartesOIM.periodes) {
    if (!ids.has(period.idSource)) errors.push(`Carte ${period.periode} : source inconnue`);
    const totals: [string, number][] = [
      [IND.departurePersons, sum(period.lieux.map((l) => l.personnes))],
      [IND.departureBoats, sum(period.lieux.map((l) => l.pirogues))],
    ];
    for (const [indicateur, total] of totals) {
      const published = snapshot.observations.find(
        (o) => o.indicateur === indicateur && o.periode === period.periode,
      );
      if (published && published.valeur !== total) {
        errors.push(
          `Carte ${period.periode} : somme des lieux ${total} ≠ total publié ${published.valeur} (${indicateur})`,
        );
      }
    }
    for (const place of period.lieux) {
      if (place.personnes < 0 || place.pirogues < 0) {
        errors.push(`Carte ${period.periode} : valeur négative pour ${place.lieu}`);
      }
      // Un repère suppose une localisation au moins probable, et une source citée.
      const placed = place.placement === 'place';
      if (placed !== (place.confiance !== 'faible')) {
        errors.push(
          `Carte ${period.periode} : placement et confiance incohérents pour ${place.lieu}`,
        );
      }
      if (placed && !place.references?.length) {
        errors.push(`Carte ${period.periode} : ${place.lieu} placé sans source de géolocalisation`);
      }
    }
  }

  return errors;
}

/**
 * Arrivées mensuelles : les cumuls de fin de mois doivent se suivre sans trou depuis
 * janvier, ne jamais décroître (une arrivée mensuelle négative trahit une erreur de saisie)
 * et RETROUVER les chiffres déjà publiés de la même source : le bilan annuel (décembre) et
 * le cumul à date (« 1er janv.–30 nov. »). Un écart refuse l'import.
 */
export function validateMonthlyArrivals(snapshot: MigrationsSnapshot, ids: Set<string>): string[] {
  const series = snapshot.arriveesMensuelles;
  if (!series) return [];
  const errors: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(series.controleLe)) {
    errors.push('Arrivées mensuelles : date de contrôle invalide');
  }
  const byYear = new Map<number, Map<number, number>>();
  for (const c of series.cumuls) {
    const where = `Arrivées mensuelles ${c.annee}-${String(c.mois).padStart(2, '0')}`;
    if (!ids.has(c.idSource)) errors.push(`${where} : source inconnue « ${c.idSource} »`);
    if (!/^https:\/\//.test(c.url)) errors.push(`${where} : lien du bulletin absent`);
    if (!Number.isInteger(c.mois) || c.mois < 1 || c.mois > 12)
      errors.push(`${where} : mois invalide`);
    if (!Number.isInteger(c.cumul) || c.cumul < 0) errors.push(`${where} : cumul invalide`);
    if (!byYear.has(c.annee)) byYear.set(c.annee, new Map());
    if (byYear.get(c.annee)!.has(c.mois)) errors.push(`${where} : mois en double`);
    byYear.get(c.annee)!.set(c.mois, c.cumul);
  }
  for (const [year, months] of byYear) {
    const last = Math.max(...months.keys());
    for (let m = 1; m <= last; m += 1) {
      if (!months.has(m)) errors.push(`Arrivées mensuelles ${year} : cumul manquant au mois ${m}`);
      else if (m > 1 && months.has(m - 1) && months.get(m)! < months.get(m - 1)!) {
        errors.push(`Arrivées mensuelles ${year} : le cumul décroît au mois ${m}`);
      }
    }
  }
  // Recoupement avec les observations de la même mesure (même périmètre, même unité).
  for (const obs of snapshot.observations) {
    if (obs.indicateur !== series.indicateur || obs.segment !== series.segment) continue;
    if (obs.valeur === null) continue;
    const fullYear = fullYearOf(obs.periode);
    const split = splitRange(obs.periode);
    const year = fullYear ?? split?.year;
    const month = fullYear !== null ? 12 : split ? rangeEndMonth(split.range) : null;
    const cumul = year && month ? byYear.get(year)?.get(month) : undefined;
    if (cumul !== undefined && cumul !== obs.valeur) {
      errors.push(
        `Arrivées mensuelles ${year} : cumul ${cumul} au mois ${month} ≠ ${obs.valeur} publié (${obs.periode})`,
      );
    }
  }
  return errors;
}

/**
 * Compléments des bulletins OIM : chaque chiffre doit retrouver ceux du même
 * bulletin (catégories ⇄ total, interceptions ⊂ incidents, départs + passages en
 * haute mer = agrégat publié). Un écart refuse l'import : rien n'est arbitré en
 * silence. Un bulletin qui ne publie pas une ventilation (`profils`) ne peut pas en
 * avoir dans les observations — et inversement.
 */
export function validateOimComplements(
  snapshot: MigrationsSnapshot,
  ids: Set<string> = new Set(snapshot.sources.map((s) => s.id)),
): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  const published = (indicateur: string, periode: string) =>
    snapshot.observations.find((o) => o.indicateur === indicateur && o.periode === periode)
      ?.valeur ?? null;
  for (const b of snapshot.complementsOIM ?? []) {
    const where = `Complément OIM ${b.idSource} (${b.periode})`;
    if (!ids.has(b.idSource)) errors.push(`${where} : source inconnue`);
    if (seen.has(b.idSource)) errors.push(`${where} : bulletin en double`);
    seen.add(b.idSource);
    const persons = snapshot.observations.find(
      (o) => o.indicateur === IND.departurePersons && o.periode === b.periode,
    );
    if (!persons || persons.idSource !== b.idSource) {
      errors.push(`${where} : aucun total de départs du même bulletin pour cette période`);
    }
    const boats = published(IND.departureBoats, b.periode);

    const categories = b.evenements.categories;
    const count = (cle: string) => categories.find((c) => c.cle === cle)?.nombre ?? null;
    if (new Set(categories.map((c) => c.cle)).size !== categories.length) {
      errors.push(`${where} : catégorie d’événements en double`);
    }
    if (sum(categories.map((c) => c.nombre)) !== b.evenements.total) {
      errors.push(`${where} : la somme des catégories ne retrouve pas ${b.evenements.total}`);
    }
    if (boats !== null && count('depart') !== null && count('depart') !== boats) {
      errors.push(`${where} : ${count('depart')} départs recensés ≠ ${boats} embarcations`);
    }
    if (b.incidents) {
      const i = b.incidents;
      if (count('incident') !== null && i.evenements !== count('incident')) {
        errors.push(`${where} : nombre d’incidents incohérent`);
      }
      if (i.interceptions > i.evenements) {
        errors.push(`${where} : plus d’interceptions que d’incidents`);
      }
      if (i.personnesInterceptees + i.personnesTraverseeEchouee > i.personnes) {
        errors.push(`${where} : les sous-ensembles des incidents dépassent ${i.personnes}`);
      }
    }
    if (b.passagesHauteMer && count('passageHauteMer') !== null) {
      if (b.passagesHauteMer.embarcations !== count('passageHauteMer')) {
        errors.push(`${where} : passages en haute mer incohérents`);
      }
    }
    if (b.recrutement && count('recrutement') !== null) {
      if (b.recrutement.evenements !== count('recrutement')) {
        errors.push(`${where} : nombre de recrutements incohérent`);
      }
    }
    for (const bound of [b.recrutement?.personnes, b.preparatifsDepart?.personnes]) {
      if (bound && !['>', '='].includes(bound.operateur)) {
        errors.push(`${where} : qualificatif « ${bound.operateur} » inconnu`);
      }
    }
    // L'agrégat publié = départs signalés + pirogues aperçues en haute mer, rien d'autre.
    if (b.departsEtPassages && persons?.valeur != null && b.passagesHauteMer) {
      if (persons.valeur + b.passagesHauteMer.personnes !== b.departsEtPassages.personnes) {
        errors.push(
          `${where} : départs + passages en haute mer ≠ ${b.departsEtPassages.personnes}`,
        );
      }
    }
    if (b.arriveesCanaries) {
      const [from, to] = b.arriveesCanaries.valeurs;
      const pct = b.arriveesCanaries.variationPublieePct;
      if (from && to && pct !== null) {
        const computed = changePct(to.valeur, from.valeur);
        if (computed === null || Math.abs(computed - pct) >= 1) {
          errors.push(`${where} : variation publiée ${pct} % ≠ variation calculée`);
        }
      }
    }
    // Ventilations : absentes du bulletin ⇒ absentes des données (jamais un zéro, jamais une reprise).
    const hasShares = (indicateur: string) =>
      snapshot.observations.some((o) => o.indicateur === indicateur && o.periode === b.periode);
    if (b.profils.nationalite !== hasShares(IND.nationality)) {
      errors.push(
        `${where} : nationalités ${b.profils.nationalite ? 'annoncées mais absentes' : 'non publiées mais présentes'}`,
      );
    }
    if ((b.profils.sexe || b.profils.age) !== hasShares(IND.sexAge)) {
      errors.push(`${where} : sexe / âge incohérents avec le bulletin`);
    }
  }
  return errors;
}

/**
 * Contrôle la bibliothèque documentaire avant publication. `dashboardSource` est
 * le code de la page principale : chaque graphique cité par un organisme doit y
 * exister (une ancre renommée casserait le lien « voir le graphique »).
 */
export function validateMigrationsLibrary(
  library: MigrationsLibrary,
  snapshot: MigrationsSnapshot,
  dashboardSource: string,
): string[] {
  const errors: string[] = [];
  const texts = JSON.stringify(library);
  if (PRIVATE_URL_RE.test(texts)) errors.push('Un lien Drive ou Docs figure dans la bibliothèque');
  if (EMAIL_RE.test(texts)) errors.push('Une adresse e-mail figure dans la bibliothèque');

  const sourceIds = snapshot.sources.map((s) => s.id);
  const documentIds = library.documents.map((d) => d.id);
  if (sourceIds.join() !== documentIds.join()) {
    errors.push(
      'Les documents de la bibliothèque ne correspondent pas aux sources de l’instantané',
    );
  }
  for (const doc of library.documents) {
    if (!/^\d{4}-\d{2}$/.test(doc.tri)) errors.push(`${doc.id} : clé de tri absente (AAAA-MM)`);
    if (!doc.description) errors.push(`${doc.id} : description absente`);
    if (!doc.annees.length) errors.push(`${doc.id} : années couvertes absentes`);
    for (const other of doc.alternatives ?? []) {
      if (!documentIds.includes(other))
        errors.push(`${doc.id} : consultation « ${other} » inconnue`);
    }
    if (doc.couverture && !doc.recupere)
      errors.push(`${doc.id} : couverture sans document récupéré`);
  }

  const groups = new Set(library.documents.map((d) => d.groupe));
  for (const group of groups) {
    if (!library.organismes.some((o) => o.groupe === group)) {
      errors.push(`Organisme « ${group} » absent du catalogue`);
    }
  }
  for (const org of library.organismes) {
    if (!groups.has(org.groupe)) errors.push(`${org.id} : aucun document rattaché`);
    if (!/^https:\/\//.test(org.site.url)) errors.push(`${org.id} : site officiel absent`);
    for (const figure of org.figures) {
      if (!dashboardSource.includes(`id="${figure.ancre}"`)) {
        errors.push(`${org.id} : graphique « ${figure.ancre} » introuvable sur le tableau de bord`);
      }
    }
  }

  const terms = new Set(library.glossaire.map((g) => g.terme));
  for (const sigle of snapshot.sigles) {
    if (!terms.has(sigle.sigle)) errors.push(`Sigle « ${sigle.sigle} » absent du glossaire`);
  }
  if (new Set(library.glossaire.map((g) => g.id)).size !== library.glossaire.length) {
    errors.push('Deux entrées du glossaire ont le même identifiant');
  }
  return errors;
}
