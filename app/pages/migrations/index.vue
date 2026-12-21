<script setup lang="ts">
import { formatNumber } from '#shared/format';
import {
  changePct,
  departureChange,
  expandMonths,
  frontexRows,
  latestPublishedProfile,
  latestTollPeriod,
  MONTH_NAMES,
  monthlyArrivalRows,
  monthSpanLabel,
  OPERATION_READING,
  observationToRow,
  operationRows,
  periodYear,
  tollMmpRows,
} from '#shared/migrations';
import {
  compactHistorySpan,
  defaultHistorySpan,
  filterHistorySpan,
  type HistorySpanId,
  historySpanOptions,
  inHistorySpan,
  notablePeaks,
  usesLine,
} from '#shared/migrations-columns';
import { countryCodeOf } from '#shared/migrations-countries';
import {
  collectRangeLabel,
  departureHistoryRows,
  detectionRows,
  detectionValue,
  detectionYears,
  gapLabel,
  monthLabel,
  rankDetectionSeries,
  tollZoneLegend,
  tollZoneRows,
} from '#shared/migrations-series';
import { buildDashboardDataset, buildMigrationsBreadcrumb } from '#shared/migrations-seo';
import {
  cutoffLabel,
  formatStatPeriod,
  monthRangeLabel,
  parseStatPeriod,
  reportStatusLabel,
  shortStatPeriod,
  yearEndCaveat,
} from '#shared/migrations-periods';
import {
  MIGRATIONS_DEPARTURES_SCOPE,
  MIGRATIONS_DEPARTURES_NOTE,
  MIGRATIONS_LEGACY_ANCHORS,
  MIGRATIONS_HERO_FALLBACK,
  MIGRATIONS_LEGACY_FIGURES,
  MIGRATIONS_NAME,
  MIGRATIONS_SPATIAL_COVERAGE,
  MIGRATIONS_MAP_DEFAULT_VIEW,
  MIGRATIONS_MAP_VIEWS,
  MIGRATIONS_PATHS,
  MIGRATIONS_SECTIONS,
  type MigrationsMapView,
  useMigrationsCompat,
  useMigrationsPresenting,
} from '~/config/migrations';
import photosJson from '~/assets/data/migrations/photos.json';
import type { BarRow } from '~/components/Migrations/BarRows.vue';
import type {
  MigrationsDataRow,
  MigrationsDetectionSeries,
  MigrationsDetectionSet,
  MigrationsPhoto,
  MigrationsRelatedContent,
  MigrationsRelatedItem,
  MigrationsValue,
} from '~~/types/migrations';

/**
 * Tableau de bord de l'Observatoire des migrations : ouverture, puis six sections en défilement
 * continu, centrées sur les données. La bibliothèque documentaire, le catalogue
 * des sources, la méthodologie et le glossaire vivent sur `/migrations/ressources` ;
 * l'annuaire des portraits sur `/migrations/visages`.
 */
// Layout propre à l'Observatoire ; page forcée en clair, même si le système est sombre.
definePageMeta({ layout: 'migrations', colorMode: 'light' });

const route = useRoute();
const { snapshot, model } = useMigrationsData();
const { arrivals, toll, departures, sexAge, operations, embarkation, frontex } = model;
const monthly = model.monthlyArrivals;

// ─── Helpers ─────────────────────────────────────────────────────────────────

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const signedPct = (pct: number) => `${pct < 0 ? '−' : '+'}${Math.abs(Math.round(pct))} %`;
/** Une décimale, pour les évolutions citées comme chiffre clé. */
const signedPct1 = (pct: number) =>
  `${pct < 0 ? '−' : '+'}${Math.abs(pct).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
/** « De Saint-Louis à Ziguinchor » → « de Saint-Louis à Ziguinchor » (noms propres intacts). */
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const absPct = (pct: number) => `${Math.abs(Math.round(pct))} %`;
const rowsOf = (...values: (MigrationsValue | null | undefined)[]): MigrationsDataRow[] =>
  values.filter((v): v is MigrationsValue => Boolean(v)).map((v) => observationToRow(v.obs));
// ─── Section 03 · interceptions des autorités sénégalaises ───
// Tout vient du modèle : années, valeurs, date d'arrêt, part de la sous-période.
const groupOfSource = (id: string) => snapshot.sources.find((s) => s.id === id)?.groupe ?? id;
const detailedPeriod = (periode: string) => formatStatPeriod(parseStatPeriod(periode), 'detaille');
const opsPartial = operations.persons.find((p) => !p.complete) ?? null;
const opsCutoff = opsPartial?.end ? cutoffLabel(opsPartial.end) : null;
const opsPeriod = operations.persons.length
  ? opsCutoff
    ? `${operations.persons[0]!.year} – ${opsCutoff}`
    : `${operations.persons[0]!.year} – ${operations.persons.at(-1)!.year}`
  : '';
const opsItems = operations.persons.map((p) => ({
  label: String(p.year),
  value: p.value,
  partial: !p.complete,
  note: p.end ? `au ${cutoffLabel(p.end, true)}` : undefined,
  hint: p.end ? `${detailedPeriod(p.obs.periode)}, année incomplète` : 'Année entière',
}));
// Lignes du tableau et du CSV : chacune dit sa place (retenue, confirmation, sous-ensemble).
const opsRows = operationRows(operations);
const opsFocus = operations.focus
  ? {
      periode: detailedPeriod(operations.focus.obs.periode),
      value: operations.focus.value,
      share: Math.round(operations.focus.sharePct),
    }
  : null;
/** Mots de chaque organisme pour les personnes concernées, avec les périodes où il les emploie. */
const opsWording = [...new Set(opsRows.map((r) => groupOfSource(r.idSource)))]
  .map((groupe) => {
    const own = opsRows.filter(
      (r) =>
        groupOfSource(r.idSource) === groupe &&
        r.unite !== 'embarcations' &&
        !r.lecture?.startsWith(OPERATION_READING.subset),
    );
    return {
      groupe,
      terms: [...new Set(own.map((r) => r.indicateur))]
        .map((term) => {
          const periods = own
            .filter((r) => r.indicateur === term)
            .map((r) => periodYear(r.periode));
          return `« ${term.toLowerCase()} » (${[...new Set(periods)].join(', ')})`;
        })
        .join(', '),
    };
  })
  .filter((w) => w.terms);
const opsConfirmed = operations.persons
  .filter((p) => p.confirmations.length)
  .map((p) => ({
    year: p.year,
    value: p.value,
    count: p.confirmations.length + 1,
    groups: [...new Set([p.obs, ...p.confirmations].map((o) => groupOfSource(o.idSource)))].join(
      ', ',
    ),
  }));
const opsBoatsMissing = operations.boats.filter((b) => !b.point).map((b) => b.year);

// Filtres locaux : lus dans l'URL de façon SYNCHRONE (rendu serveur correct sur un
// lien partagé), puis gardés en mémoire. Un clic ne touche ni l'URL ni l'historique.
const queryValue = (key: string) => {
  const raw = route.query[key];
  return typeof raw === 'string' ? raw : null;
};
// Étrangers parmi les personnes interpellées : part calculée depuis les deux valeurs publiées.
const pct1 = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const opsOrigin = operations.origin
  ? {
      year: operations.origin.year,
      total: operations.origin.total.value,
      foreigners: operations.origin.foreigners.value,
      others: operations.origin.others,
      foreignShare: pct1(operations.origin.foreignPct),
      source: (() => {
        const source = snapshot.sources.find(
          (s) => s.id === operations.origin!.foreigners.obs.idSource,
        );
        return source ? source.organisme : '';
      })(),
    }
  : null;
const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : null;

const consolidation = formatDate(`${model.dateConsolidation}T00:00:00Z`);

// ─── Contenus éditoriaux : événements et portraits ───────────────────────────

// Validés (fichiers versionnés) ou, en développement avec `?demo=1`, fictifs.
// Portraits : une sélection de quatre — l'annuaire a sa propre page. Événements :
// les fiches validées ; sur le serveur de développement, les brouillons en plus.
const { events, drafts, portraits, demo, priv } = await useMigrationsEditorial();

/** Photographies éditoriales validées, par emplacement (`null` = rien n'est rendu). */
const photos = photosJson.emplacements as Record<string, MigrationsPhoto | null>;

// ─── Ouverture ──────────────────────────────────────────────────────────

const latestToll = toll.filter((t) => !t.partial && t.atlantic).at(-1) ?? null;
const lastDeparture = departures.at(-1) ?? null;

// Chiffres clés : période au choix (paramètre d'URL `chiffres`). Par défaut, la plus
// récente. Chaque chiffre garde sa période et sa source : rien n'est aligné de force.
const { headlines } = model;
const initialHeadline = queryValue('chiffres');
const headlineKey = ref(
  headlines.some((h) => h.key === initialHeadline) ? initialHeadline! : (headlines[0]?.key ?? ''),
);
const headline = computed(() => headlines.find((h) => h.key === headlineKey.value) ?? headlines[0]);
/** Année aux chiffres provisoires : rappelée près de la date de mise à jour sur petit écran. */
const provisionalYear = headlines.find((h) => h.provisional)?.year ?? null;

/** Base de comparaison de l'évolution (« Par rapport à janvier – novembre 2025 »). */
const headlineBasis = computed(() => {
  const h = headline.value;
  if (!h?.change) return '';
  return h.provisional && arrivals.partial
    ? `Par rapport à ${monthSpanLabel(arrivals.partial.rangeLabel)} ${h.year - 1}`
    : `Par rapport à ${h.year - 1}`;
});

/** Ouverture : carte recadrée sur la côte (même projection, mêmes positions). */
const HERO_FRAME = '130 70 590 590';
// Carte de l'ouverture : le survol nomme le pays, le clic ouvre la carte détaillée.
const heroHover = ref<string | null>(null);
const heroNote = ref(false);
const heroPlaceLabel = computed(() => {
  if (!heroHover.value) return null;
  if (heroHover.value === 'canaries') return 'Îles Canaries · destination';
  const country = embarkation?.countries.find(
    (label) =>
      label
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') === heroHover.value,
  );
  return country ? `${country} · pays d’embarquement cité par l’OIM` : null;
});

// ─── 02 · Arrivées ───────────────────────────────────────────────────────────

/** Cumul à date égale : une série (personnes ou embarcations), ses deux années, son évolution. */
const partialSeries = (values: { year: number; value: number; obs: MigrationsValue['obs'] }[]) => {
  const last = values.at(-1);
  const prev = values.at(-2);
  return last && prev ? { last, prev, pct: changePct(last.value, prev.value), values } : null;
};
const partialPersonsSeries = arrivals.partial ? partialSeries(arrivals.partial.persons) : null;
const partialBoatsSeries = arrivals.partial ? partialSeries(arrivals.partial.boats) : null;
const partialSpan = arrivals.partial ? monthSpanLabel(arrivals.partial.rangeLabel) : '';

// Année en cours : le dernier cumul publié, s'il porte sur une année plus récente que la
// dernière année complète. Colonne hachurée, jamais comparée en pourcentage à une année entière.
const arrivalsOngoing = (() => {
  const last = arrivals.partial?.persons.at(-1);
  if (!last || (arrivals.latest && last.year <= arrivals.latest.year)) return null;
  const end = parseStatPeriod(last.obs.periode).end;
  return end ? { ...last, end } : null;
})();
const arrivalsCutoff = arrivalsOngoing ? cutoffLabel(arrivalsOngoing.end) : null;

// Arrivées mois par mois (différences de cumuls officiels) : parts calculées, jamais saisies.
const share1 = (pct: number) =>
  `${pct.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const monthNames = (months: number[]) => months.map((m) => MONTH_NAMES[m]).join(' et ');
const monthlyRows = monthlyArrivalRows(snapshot);
const monthlyFocus = monthly?.concentration ?? null;
/** « de janvier à novembre 2026 » : la période que couvre le cumul de l'année en cours. */
const monthlySpan = monthlyFocus
  ? `de janvier à ${MONTH_NAMES[monthlyFocus.published - 1]} ${monthlyFocus.year}`
  : '';
const monthlyYears = monthly ? monthly.years.map((y) => y.year) : [];
const monthlyPeriod = monthly
  ? `${cap(MONTH_NAMES[0]!)} ${monthlyYears[0]} – ${MONTH_NAMES[monthly.years.at(-1)!.published - 1]} ${monthlyYears.at(-1)}`
  : '';
/** Mois de la dernière année sans bulletin : dits « non disponibles », jamais comptés zéro. */
const monthlyMissing = monthly
  ? monthly.years.at(-1)!.months.flatMap((v, m) => (v === null ? [MONTH_NAMES[m]!] : []))
  : [];
// Série longue (historique à venir) : fenêtre de période locale à la figure. Le tableau,
// le CSV et la période du pied suivent les colonnes affichées.
const arrivalsValues = [...arrivals.years, ...(arrivalsOngoing ? [arrivalsOngoing] : [])];
const arrivalsSpanOptions = historySpanOptions(arrivalsValues.map((v) => v.year));
const arrivalsSpan = ref(defaultHistorySpan(arrivalsValues.map((v) => v.year)));
const arrivalsShown = computed(() =>
  filterHistorySpan(arrivalsValues, (v) => v.year, arrivalsSpan.value),
);
const arrivalsItems = computed(() =>
  arrivalsShown.value.map((v) =>
    arrivalsOngoing && v === arrivalsOngoing
      ? {
          label: String(v.year),
          value: v.value,
          partial: true,
          note: `au ${cutoffLabel(arrivalsOngoing.end, true)}`,
          hint: `${detailedPeriod(arrivalsOngoing.obs.periode)}, année incomplète`,
        }
      : { label: String(v.year), value: v.value, hint: 'Année entière' },
  ),
);
// Historique complet : une courbe (33 colonnes ne se lisent plus), années marquantes annotées.
const arrivalsAsLine = computed(() => usesLine(arrivalsItems.value.length));
const arrivalsMarks = computed(() =>
  notablePeaks(
    arrivalsItems.value.map((i) => i.value),
    (index) => Boolean(arrivalsItems.value[index]?.partial),
  ),
);
/** Historique complet : le titre nomme la série ; la tendance récente reste en sous-titre. */
const arrivalsLongTitle = computed(
  () => `Arrivées maritimes aux Canaries depuis ${arrivalsShown.value[0]?.year ?? ''}`,
);
/** Bilans d'où vient la série affichée : un par édition, dans l'ordre des années. */
const arrivalsEditions = computed(
  () => new Set(arrivalsShown.value.map((v) => v.obs.idSource)).size,
);
/**
 * Titre du graphique, court (20/12/2026) : les deux variations en chiffres. Celle de l'année
 * en cours est établie **à période égale** (janvier – novembre des deux années), jamais entre
 * une année entière et une année en cours : le sous-titre dit cette base de comparaison.
 */
const arrivalsTitle = (() => {
  const { latest, previous, changePct: annual, partial } = arrivals;
  if (arrivalsOngoing && partial && partial.changePct !== null) {
    const before =
      latest && previous && annual !== null ? `, après ${signedPct(annual)} en ${latest.year}` : '';
    return `Arrivées aux Canaries : ${signedPct(partial.changePct)} en ${arrivalsOngoing.year}${before}`;
  }
  return latest && previous && annual !== null
    ? `En ${latest.year}, les arrivées aux Canaries ont ${annual < 0 ? 'diminué' : 'augmenté'} de ${absPct(annual)} par rapport à ${previous.year}`
    : 'Arrivées par la mer aux îles Canaries';
})();
/** Le titre en colonnes porte déjà la variation de l'année en cours ; pas la vue « historique ». */
const arrivalsTitleHasChange = computed(
  () => !arrivalsAsLine.value && !!arrivals.partial && arrivals.partial.changePct !== null,
);
/** Sous le titre : le chiffre qui le fonde, sa période et sa base de comparaison. */
const arrivalsSubtitle = computed(() =>
  arrivalsOngoing && partialPersonsSeries && partialPersonsSeries.pct !== null
    ? `${cap(partialSpan)} ${arrivalsOngoing.year} : ${formatNumber(arrivalsOngoing.value)} personnes, toutes nationalités, ${arrivalsTitleHasChange.value ? 'comparé à' : `${signedPct(partialPersonsSeries.pct)} par rapport à`} la même période de ${partialPersonsSeries.prev.year}`
    : arrivalsOngoing
      ? 'Personnes arrivées par la mer, toutes nationalités, années complètes et année en cours'
      : 'Personnes arrivées par la mer, toutes nationalités, années complètes',
);
const arrivalsPeriod = computed(() => {
  const first = arrivalsShown.value[0];
  if (!first || !arrivals.latest) return '';
  return arrivalsCutoff
    ? `${first.year} – ${arrivalsCutoff}`
    : `${first.year}–${arrivals.latest.year}`;
});

const yearBars = (values: { year: number; value: number }[]): BarRow[] =>
  values.map((v, i) => ({
    label: String(v.year),
    value: v.value,
    tone: i === values.length - 1 ? 'strong' : 'soft',
  }));

// Les Sénégalais sur la route des Canaries : détections Frontex (série mensuelle).
const RECENT_LINES = 3;
const RECENT_MATRIX = 4;
const frontexLineYears = frontex.years.slice(-RECENT_LINES);
const frontexLatest = frontex.years.at(-1) ?? null;
const frontexUnit = snapshot.frontex.unite;
/** Deux dernières années ENTIÈRES : les seules dont on compare les totaux. */
const frontexFull = frontex.years.filter((y) => y.complete).slice(-2);
const frontexChange =
  frontexFull.length === 2 ? changePct(frontexFull[1]!.total, frontexFull[0]!.total) : null;
/** Année en cours, incomplète : son total est donné sans évolution. */
const frontexCurrent = frontexLatest && !frontexLatest.complete ? frontexLatest : null;
const frontexCurrentLabel = frontexCurrent
  ? `Janvier – ${frontex.lastMonthLabel} · Provisoire`
  : '';

// Une seule visualisation à la fois (paramètre d'URL `serie`).

const FRONTEX_VIEWS = [
  { id: 'courbe', label: 'Courbe' },
  { id: 'chaleur', label: 'Carte thermique' },
  { id: 'tableau', label: 'Tableau' },
] as const;
type FrontexView = (typeof FRONTEX_VIEWS)[number]['id'];
const initialSerie = queryValue('serie');
const showHistory = ref(queryValue('historique') === '1');
const frontexView = ref<FrontexView>(
  FRONTEX_VIEWS.some((v) => v.id === initialSerie)
    ? (initialSerie as FrontexView)
    : showHistory.value
      ? 'chaleur'
      : 'courbe',
);
const frontexMatrixYears = computed(() =>
  [...(showHistory.value ? frontex.years : frontex.years.slice(-RECENT_MATRIX))].reverse(),
);
/** Années de la vue affichée : elles alimentent aussi le tableau de données et le CSV. */
const frontexShownYears = computed(() =>
  frontexView.value === 'chaleur' ? [...frontexMatrixYears.value].reverse() : frontexLineYears,
);
const frontexRowsOf = (years: { year: number }[]) =>
  years.flatMap((y) => frontexRows(snapshot, y.year));

const senegaleseRows: MigrationsDataRow[] = model.senegalese.flatMap((y) => [
  ...rowsOf(y.cilmi),
  ...frontexRows(snapshot, y.year),
]);
/** Années du tableau CILMI / Frontex, de la plus ancienne à la plus récente. */
const senegaleseYears = [...model.senegalese].sort((a, b) => a.year - b.year);

// ─── 01 · Bilan humain ───────────────────────────────────────────────────────

const tollAnnual = toll.filter((t) => !t.partial);
/** Bilans annuels de la route atlantique : la seule série du graphique d'évolution. */
const tollAnnualAtlantic = tollAnnual.filter((t) => t.atlantic);
/** « Les bilans 2024 et 2025 sont arrêtés au 15 décembre. » — si les périodes diffèrent. */
const tollCaveat = yearEndCaveat(tollAnnualAtlantic.map((t) => t.period));
/**
 * Bilan provisoire de l'année en cours : montré en colonne hachurée après les bilans annuels,
 * avec sa date d'arrêt. Seulement s'il porte sur une année postérieure au dernier bilan
 * annuel ; jamais comparé en pourcentage à un bilan annuel.
 */
const tollOngoing = (() => {
  const last = toll.filter((t) => t.partial && t.atlantic).at(-1);
  const lastAnnual = tollAnnualAtlantic.at(-1);
  if (!last || !last.period.end || (lastAnnual && last.year <= lastAnnual.year)) return null;
  return { ...last, end: last.period.end };
})();
const tollCutoff = tollOngoing ? cutoffLabel(tollOngoing.end) : null;
/** Colonnes empilées : route atlantique + autres routes = total publié, bilan par bilan. */
const tollStacked = [...tollAnnual, ...(tollOngoing ? [tollOngoing] : [])].filter(
  (t) => t.total && t.atlantic && t.others !== null,
);
const tollSpanOptions = historySpanOptions(tollStacked.map((t) => t.year));
const tollSpan = ref(defaultHistorySpan(tollStacked.map((t) => t.year)));
const tollShown = computed(() => filterHistorySpan(tollStacked, (t) => t.year, tollSpan.value));
const tollStackItems = computed(() =>
  tollShown.value.map((t) => {
    const ongoing = tollOngoing?.periode === t.periode;
    return {
      label: ongoing ? String(t.year) : t.shortLabel,
      main: t.atlantic!.value,
      other: t.others!,
      partial: ongoing,
      note: ongoing ? `au ${cutoffLabel(tollOngoing!.end, true)}` : undefined,
      hint: `Période de collecte : ${t.label}${ongoing ? ', bilan provisoire' : ''}`,
    };
  }),
);
/** Précisions propres à une édition (périmètre, date d'arrêt), pour les bilans affichés. */
const tollEditionNotes = computed(() =>
  tollShown.value.flatMap((t) => {
    const source = snapshot.sources.find((s) => s.id === t.total?.obs.idSource);
    return source?.note
      ? [{ year: t.year, note: source.note, detail: source.noteDetail ?? source.note }]
      : [];
  }),
);
/** Version courte, sous le graphique : les années de même périmètre sont réunies. */
const tollNotes = computed(() => {
  const byNote = new Map<string, number[]>();
  for (const n of tollEditionNotes.value)
    byNote.set(n.note, [...(byNote.get(n.note) ?? []), n.year]);
  return [...byNote].map(([note, years]) => ({
    note,
    years: years.length > 1 ? `${years.slice(0, -1).join(', ')} et ${years.at(-1)}` : `${years[0]}`,
  }));
});
/** « En 2025 : 3 090 décès et disparitions documentés, dont 1 906 sur la route atlantique ». */
const tollLeadSentence =
  latestToll?.total && latestToll.atlantic
    ? `En ${latestToll.shortLabel} : ${formatNumber(latestToll.total.value)} décès et disparitions documentés sur les routes vers l’Espagne, dont ${formatNumber(latestToll.atlantic.value)} sur la route atlantique vers les Canaries`
    : undefined;

// Série OIM / Missing Migrants Project : à part, jamais additionnée à Caminando Fronteras.
const tollMmp = model.tollMmp;
const tollMmpCutoff = tollMmp.ongoing ? cutoffLabel(tollMmp.ongoing.end) : null;
const tollMmpYears = [...tollMmp.years, ...(tollMmp.ongoing ? [tollMmp.ongoing] : [])].map(
  (v) => v.year,
);
const tollMmpSpanOptions = historySpanOptions(tollMmpYears);
const tollMmpSpan = ref(defaultHistorySpan(tollMmpYears));
/** La série OIM réduite à la fenêtre : années, dernier cumul et cumuls antérieurs gardés. */
const tollMmpShown = computed(() => {
  const last = Math.max(...tollMmpYears);
  const keep = (year: number) => inHistorySpan(year, last, tollMmpSpan.value);
  return {
    years: tollMmp.years.filter((y) => keep(y.year)),
    ongoing: tollMmp.ongoing,
    history: tollMmp.history.filter((h) => keep(periodYear(h.obs.periode) ?? last)),
  };
});
/**
 * Millésimes de la série OIM : la base du Missing Migrants Project est révisée en continu,
 * chaque valeur est donc datée par l'édition où elle a été relevée.
 */
const tollMmpEditions = computed(() => {
  const shown = [
    ...tollMmpShown.value.years,
    ...(tollMmpShown.value.ongoing ? [tollMmpShown.value.ongoing] : []),
  ];
  const editions: { id: string; publication: string; from: number; to: number }[] = [];
  for (const v of shown) {
    const lastEdition = editions.at(-1);
    if (lastEdition?.id === v.obs.idSource) lastEdition.to = v.year;
    else
      editions.push({
        id: v.obs.idSource,
        publication: snapshot.sources.find((s) => s.id === v.obs.idSource)?.publication ?? '',
        from: v.year,
        to: v.year,
      });
  }
  return editions;
});
const tollMmpItems = computed(() => [
  ...tollMmpShown.value.years.map((y) => ({
    label: String(y.year),
    value: y.value,
    hint: 'Année entière',
  })),
  ...(tollMmp.ongoing
    ? [
        {
          label: String(tollMmp.ongoing.year),
          value: tollMmp.ongoing.value,
          partial: true,
          note: `au ${cutoffLabel(tollMmp.ongoing.end, true)}`,
          hint: `${detailedPeriod(tollMmp.ongoing.obs.periode)}, année incomplète`,
        },
      ]
    : []),
]);
const tollRows = (periods: typeof toll) => periods.flatMap((t) => rowsOf(t.total, t.atlantic));
/** Bilan mis en avant : le plus récent par période couverte, annuel ou non. */
const leadToll = latestTollPeriod(toll);
/** « Janvier – mai 2026 · Bilan provisoire » ou « Bilan annuel 2025 » : jamais l'un pour l'autre. */
const leadTollKicker = leadToll
  ? leadToll.partial
    ? `${monthRangeLabel(leadToll.period)} · ${reportStatusLabel(leadToll.period)}`
    : reportStatusLabel(leadToll.period)
  : '';
const sourceGroup = (id: string) => snapshot.sources.find((s) => s.id === id)?.groupe ?? '';

// ─── 01 · Bilan humain par zone de départ (Caminando Fronteras) ──────────────

// Même série que le graphique principal, détaillée par zone de départ des embarcations. Les
// bilans annuels et les bilans janvier – mai sont deux lectures : jamais dans la même vue,
// jamais additionnés.
const joinYears = (years: number[]) =>
  years.length > 1 ? `${years.slice(0, -1).join(', ')} et ${years.at(-1)}` : `${years[0] ?? ''}`;
const tollZones = model.tollZones;
const ZONES_VIEWS = [
  { id: 'annuel', label: 'Bilans annuels' },
  { id: 'janvier-mai', label: 'Janvier – mai' },
] as const;
type ZonesView = (typeof ZONES_VIEWS)[number]['id'];
const zonesView = ref<ZonesView>(queryValue('zones') === 'janvier-mai' ? 'janvier-mai' : 'annuel');
const zonesShown = computed(
  () => (zonesView.value === 'annuel' ? tollZones?.annual : tollZones?.janMay) ?? [],
);
const zonesLegend = computed(() => tollZoneLegend(zonesShown.value));
const zonesItems = computed(() =>
  zonesShown.value.map((y) => ({
    label: String(y.year),
    // Bilan annuel arrêté avant le 31 décembre : sa date d'arrêt est dite sous l'année.
    note: zonesView.value === 'annuel' && y.end ? `au ${cutoffLabel(y.end, true)}` : undefined,
    total: y.total,
    unallocated: y.unallocated,
    segments: y.groups.map((g) => ({
      family: g.family,
      label: g.label,
      value: g.value,
      computed: g.computed,
    })),
    hint: `Période de collecte : ${collectRangeLabel(y.start, y.end)}`,
  })),
);
/** Années où Sénégal–Gambie est une somme calculée, et années où la source publie une seule valeur. */
const zonesMerged = computed(() => {
  const yearsWhere = (computed: boolean) =>
    zonesShown.value
      .filter((y) => y.groups.some((g) => g.family === 'senegal-gambie' && g.computed === computed))
      .map((y) => y.year);
  return { summed: yearsWhere(true), single: yearsWhere(false) };
});
const zonesUnallocated = computed(() =>
  zonesShown.value.filter((y) => y.unallocated).map((y) => y.year),
);
const zonesRows = computed(() =>
  snapshot.bilanZonesDepart ? tollZoneRows(zonesShown.value, snapshot.bilanZonesDepart) : [],
);

// ─── 02 · Détections par nationalité, puis par route (Frontex, séries annuelles) ───

// Comparateur : trois nationalités présélectionnées, les autres s'ajoutent par « + Comparer »
// (cinq séries au plus). La lecture par route reste dans le modèle mais n'est PAS proposée
// (décision du 21/12/2026 : première lecture simple) ; `DETECTION_ROUTES_SHOWN` la rouvre.
const DETECTION_ROUTES_SHOWN = false;
const DETECTION_MODES = [
  { id: 'nationalites', label: 'Par nationalité' },
  { id: 'routes', label: 'Par route' },
] as const;
type DetectionMode = (typeof DETECTION_MODES)[number]['id'];
const detectionSets: Record<DetectionMode, MigrationsDetectionSet | null> = {
  nationalites: model.frontexNationalities,
  routes: model.frontexRoutes,
};
const detectionModes = DETECTION_MODES.filter(
  (m) => detectionSets[m.id] && (m.id !== 'routes' || DETECTION_ROUTES_SHOWN),
);
const detectionMode = ref<DetectionMode>(
  DETECTION_ROUTES_SHOWN && queryValue('detections') === 'routes' && detectionSets.routes
    ? 'routes'
    : 'nationalites',
);
const detectionSet = computed(() => detectionSets[detectionMode.value]);
const detectionAllYears = computed(() =>
  detectionSet.value ? detectionYears(detectionSet.value) : [],
);
const detectionSpanOptions = computed(() => historySpanOptions(detectionAllYears.value));
// Ouverture sur les cinq dernières années, sur tous les écrans.
const detectionSpan = ref<HistorySpanId>('5');
const detectionShownYears = computed(() =>
  filterHistorySpan(detectionAllYears.value, (y) => y, detectionSpan.value),
);
/** Séries au plus dans le graphique ; nationalités proposées d'emblée, les autres dans la liste. */
const DETECTION_MAX = 5;
const DETECTION_SUGGESTED = 8;
// Couleur attachée à la série tant qu'elle est choisie : en retirer une ne repeint pas les autres.
const DETECTION_COLORS = [
  'var(--obs-data-1)',
  'var(--obs-data-2)',
  'var(--obs-data-3)',
  'var(--obs-data-4)',
  'var(--obs-data-5)',
];
const placeDetection = (set: MigrationsDetectionSet, slots: (string | null)[], key: string) => {
  const series = set.series.find((s) => s.key === key);
  if (!series || slots.includes(key)) return false;
  // La première place est réservée à la série mise en avant (Sénégal ; route ouest-africaine).
  const at = series.focus ? 0 : slots.findIndex((v, i) => i > 0 && v === null);
  if (at < 0 || slots[at] !== null) return false;
  slots[at] = key;
  return true;
};
/** Ouverture : la série mise en avant et les deux plus fortes de la dernière année complète (règle mécanique). */
const defaultDetectionKeys = (set: MigrationsDetectionSet | null) =>
  set
    ? rankDetectionSeries(set, set.years.slice(-1))
        .filter((s) => !s.unknown)
        .slice(0, 3)
        .map((s) => s.key)
    : [];
const detectionSlotsOf = (set: MigrationsDetectionSet | null, keys: string[]) => {
  const slots: (string | null)[] = Array.from({ length: DETECTION_MAX }, () => null);
  if (set) for (const key of keys) placeDetection(set, slots, key);
  return slots;
};
const sharedNationalities = (queryValue('nationalites') ?? '').split(',').filter(Boolean);
const detectionSlots = reactive<Record<DetectionMode, (string | null)[]>>({
  nationalites: detectionSlotsOf(detectionSets.nationalites, sharedNationalities),
  routes: detectionSlotsOf(detectionSets.routes, defaultDetectionKeys(detectionSets.routes)),
});
if (!detectionSlots.nationalites.some(Boolean)) {
  detectionSlots.nationalites = detectionSlotsOf(
    detectionSets.nationalites,
    defaultDetectionKeys(detectionSets.nationalites),
  );
}
const detectionPicked = computed(() =>
  detectionSlots[detectionMode.value].flatMap((key, slot) => {
    const series = detectionSet.value?.series.find((s) => s.key === key);
    return series ? [{ series, slot }] : [];
  }),
);
const detectionLines = computed(() =>
  detectionPicked.value.map(({ series, slot }) => ({
    key: series.key,
    label: series.label,
    color: series.unknown ? 'var(--obs-data-unknown)' : DETECTION_COLORS[slot]!,
    unknown: series.unknown,
    focus: series.focus,
    values: detectionShownYears.value.map((y) => detectionValue(detectionSet.value!, series, y)),
  })),
);
const isDetectionPicked = (key: string) => detectionSlots[detectionMode.value].includes(key);
const canAddDetection = (series: MigrationsDetectionSeries) => {
  const slots = detectionSlots[detectionMode.value];
  return series.focus ? slots[0] === null : slots.slice(1).includes(null);
};
const toggleDetection = (key: string) => {
  const slots = detectionSlots[detectionMode.value];
  const at = slots.indexOf(key);
  // La dernière série ne se retire pas : le graphique ne reste jamais vide.
  if (at >= 0) {
    if (slots.filter(Boolean).length > 1) slots[at] = null;
  } else if (detectionSet.value) placeDetection(detectionSet.value, slots, key);
};
/** Liste de « + Comparer » : les plus détectées de la fenêtre, les catégories sans nationalité
 *  identifiée, puis toutes les autres par ordre alphabétique. Rien n'est retiré de la source. */
const detectionRanked = computed(() =>
  detectionSet.value ? rankDetectionSeries(detectionSet.value, detectionShownYears.value) : [],
);
const detectionChoices = computed(() => {
  const free = detectionRanked.value.filter((s) => !isDetectionPicked(s.key) && canAddDetection(s));
  const top = free.filter((s) => !s.unknown).slice(0, DETECTION_SUGGESTED);
  return {
    top,
    unknown: free.filter((s) => s.unknown),
    others: free
      .filter((s) => !s.unknown && !top.includes(s))
      .sort((a, b) => a.label.localeCompare(b.label, 'fr')),
  };
});
const addDetection = (event: Event) => {
  const select = event.target as HTMLSelectElement;
  if (select.value) toggleDetection(select.value);
  select.value = '';
};
const detectionFull = computed(() => !detectionSlots[detectionMode.value].slice(1).includes(null));
const detectionPartial = computed(() => {
  const partial = detectionSet.value?.partial;
  if (!partial || !detectionShownYears.value.includes(partial.year)) return null;
  const from = MONTH_NAMES[Number(partial.start.slice(5, 7)) - 1]!;
  const to = MONTH_NAMES[Number(partial.end.slice(5, 7)) - 1]!;
  return { ...partial, span: `${from} – ${to}`, to };
});
const detectionPeriod = computed(() => {
  const years = detectionShownYears.value;
  return detectionPartial.value
    ? `${years[0]} – ${detectionPartial.value.to} ${detectionPartial.value.year}`
    : `${years[0]}–${years.at(-1)}`;
});
/**
 * Années de la fenêtre où au moins un cinquième des détections de la route n'a pas de
 * nationalité identifiée : les valeurs par nationalité y sont minorées d'autant. Règle
 * mécanique, calculée sur toutes les catégories de la source.
 */
const unknownHeavyYears = (years: number[]) => {
  const set = detectionSets.nationalites;
  if (!set || detectionMode.value !== 'nationalites') return [];
  return years.filter((year) => {
    const total = (unknown: boolean | null) =>
      set.series
        .filter((s) => unknown === null || s.unknown === unknown)
        .reduce((acc, s) => acc + (detectionValue(set, s, year) ?? 0), 0);
    return total(null) > 0 && total(true) / total(null) >= 0.2;
  });
};
const detectionUnknownYears = computed(() => unknownHeavyYears(detectionShownYears.value));
const detectionUnknownAll = computed(() => unknownHeavyYears(detectionAllYears.value));
const monthSpanLong = (start: string, end: string) =>
  `${MONTH_NAMES[Number(start.slice(5, 7)) - 1]} – ${MONTH_NAMES[Number(end.slice(5, 7)) - 1]}`;
/** « de 2019 à 2022 » pour des années qui se suivent, sinon la liste. */
const yearsPhrase = (years: number[]) =>
  years.length > 2 && years.at(-1)! - years[0]! === years.length - 1
    ? `de ${years[0]} à ${years.at(-1)}`
    : `en ${joinYears(years)}`;
const detectionTableRows = computed(() =>
  detectionSet.value
    ? detectionRows(
        detectionSet.value,
        detectionPicked.value.map((p) => p.series),
        detectionShownYears.value,
      )
    : [],
);
/** Les nationalités choisies ne voyagent dans le lien partagé que si elles diffèrent de l'ouverture. */
const detectionShareKeys = computed(() => {
  const keys = detectionSlots.nationalites.filter((k): k is string => Boolean(k));
  const initial = defaultDetectionKeys(detectionSets.nationalites);
  return detectionMode.value === 'nationalites' && keys.join() !== initial.join()
    ? keys.join(',')
    : '';
});

// ─── 03 · Qui part du Sénégal ? — sélecteur LOCAL de période ─────────────────

// Une seule période choisie pour toute la page : elle pilote aussi la carte des départs.
const initialPeriod = queryValue('periode');
const periodKeySelected = ref(
  departures.some((d) => d.key === initialPeriod) ? initialPeriod! : (lastDeparture?.key ?? ''),
);
const departure = computed(
  () => departures.find((d) => d.key === periodKeySelected.value) ?? lastDeparture,
);
/**
 * Bulletin dont viennent les répartitions affichées : la période choisie ou, si son
 * bulletin ne les publie pas, la plus récente qui les publie — toujours avec SA
 * période (jamais attribuée au bulletin choisi). `null` : rien de publié jusque-là.
 */
const nationalityFrom = computed(() =>
  departure.value ? latestPublishedProfile(departures, departure.value.key, 'nationalities') : null,
);
const sexAgeFrom = computed(() =>
  departure.value ? latestPublishedProfile(departures, departure.value.key, 'sexAge') : null,
);
/**
 * Mention sous le titre d'un graphique de profil quand le bulletin choisi ne publie
 * pas la répartition : « Dernières données disponibles · Avril–mai 2026 ». Rien si
 * la répartition est celle de la période choisie. L'explication complète est dans
 * le panneau Méthode de la figure.
 */
const profileFallbackNote = (from: { key: string; periode: string } | null | undefined) =>
  from && from.key !== departure.value?.key
    ? `Dernières données disponibles · ${expandMonths(from.periode)}`
    : undefined;
const nationalityBars = computed<BarRow[]>(() =>
  (nationalityFrom.value?.nationalities ?? []).map((n) => ({
    label: n.label,
    value: n.value,
    tone: n.unknown ? 'unknown' : 'strong',
    // Drapeau pour une nationalité identifiée ; jamais pour « non renseignée ».
    flag: n.unknown ? null : countryCodeOf(n.label),
  })),
);
/** Source du bulletin de la période choisie (mention sous les indicateurs). */
const departureSource = computed(
  () => snapshot.sources.find((s) => s.id === departure.value?.idSource) ?? null,
);
/** Part des ressortissants sénégalais, si le bulletin de la période la publie. */
const senegaleseShare = computed(
  () => departure.value?.nationalities.find((n) => /sénégal/i.test(n.label))?.value ?? null,
);
/**
 * Hommes, femmes, enfants : « Répartition » (la période choisie, comme les
 * nationalités) ou « Évolution » (toutes les périodes, en barres empilées).
 */
const profileMode = ref<'repartition' | 'evolution'>(
  queryValue('profil') === 'evolution' ? 'evolution' : 'repartition',
);
const sexAgeCurrent = computed(
  () => sexAge.find((p) => p.periode === sexAgeFrom.value?.periode) ?? null,
);
/** Évolution du dernier bulletin par rapport au précédent (périodes consécutives seulement). */
const departureTrend = departureChange(departures);
/** Compléments publiés par le dernier bulletin (points focaux, couverture). */
const lastBulletin =
  snapshot.complementsOIM?.find((c) => c.periode === lastDeparture?.periode) ?? null;
const sexAgeShown = computed(() =>
  profileMode.value === 'evolution' ? sexAge : sexAgeCurrent.value ? [sexAgeCurrent.value] : [],
);
const departureBars = (pick: 'persons' | 'boats'): BarRow[] =>
  departures
    .filter((d) => d[pick] !== null)
    .map((d) => ({
      label: shortStatPeriod(d.periode),
      value: d[pick]!,
      tone: d.key === periodKeySelected.value ? 'strong' : 'soft',
    }));

// Départs signalés de 2020 à 2023 : seconde lecture de la même figure. Série à part — elle
// n'alimente ni le sélecteur de période, ni les profils, ni la carte, ni le cumul.
const departuresHistory = model.departuresHistory;
type DeparturesView = 'recents' | 'historique';
const departuresView = ref<DeparturesView>(
  queryValue('departs') === 'historique' && departuresHistory ? 'historique' : 'recents',
);
const yearSpan = (from: string, to: string) =>
  from.slice(0, 4) === to.slice(0, 4) ? from.slice(0, 4) : `${from.slice(0, 4)}–${to.slice(0, 4)}`;
const departuresViews = departuresHistory
  ? ([
      {
        id: 'recents',
        label: `Bulletins ${yearSpan(
          parseStatPeriod(departures[0]?.periode ?? '').start ?? '',
          parseStatPeriod(departures.at(-1)?.periode ?? '').end ?? '',
        )}`,
      },
      {
        id: 'historique',
        label: `Historique ${yearSpan(departuresHistory.periods[0]!.debut, departuresHistory.periods.at(-1)!.fin)}`,
      },
    ] as const)
  : [];
const HISTORY_METRICS = [
  { id: 'personnes', label: 'Personnes' },
  { id: 'embarcations', label: 'Embarcations' },
] as const;
const historyMetric = ref<(typeof HISTORY_METRICS)[number]['id']>('personnes');
const historyBars = (pick: 'personnes' | 'embarcations'): BarRow[] =>
  (departuresHistory?.periods ?? []).flatMap((p) => {
    const gap = departuresHistory!.gaps.find((g) => g.after === p.key);
    return [
      { label: p.periode, value: p[pick] },
      // Intervalle sans bulletin : nommé, jamais estimé.
      ...(gap
        ? [
            {
              label: `${gapLabel(gap.start, gap.end)} : aucun bulletin intégré`,
              value: null,
              gap: true,
            },
          ]
        : []),
    ];
  });
const historyRows = departuresHistory ? departureHistoryRows(departuresHistory) : [];
const historyUnarchived = departuresHistory
  ? new Set(departuresHistory.periods.filter((p) => !p.archive).map((p) => p.idSource)).size
  : 0;
const historySources = departuresHistory
  ? new Set(departuresHistory.periods.map((p) => p.idSource)).size
  : 0;
/** Mois sans aucun bulletin entre la fin de l'historique et le premier bulletin récent. */
const historyToRecent = (() => {
  const last = departuresHistory?.periods.at(-1)?.fin;
  const next = parseStatPeriod(departures[0]?.periode ?? '').start;
  if (!last || !next) return null;
  const start = new Date(`${last}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() + 1);
  const end = new Date(`${next}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() - 1);
  return end > start
    ? gapLabel(start.toISOString().slice(0, 10), end.toISOString().slice(0, 10))
    : null;
})();

// ─── 04 · La carte des départs et des événements ───────────────────────────────────────────

const initialView = queryValue('vue');
const mapView = ref<MigrationsMapView>(
  MIGRATIONS_MAP_VIEWS.some((v) => v.id === initialView)
    ? (initialView as MigrationsMapView)
    : MIGRATIONS_MAP_DEFAULT_VIEW,
);
const mapIndicator = ref<'personnes' | 'pirogues'>(
  queryValue('indicateur') === 'pirogues' ? 'pirogues' : 'personnes',
);
const mapSelected = ref(queryValue('lieu') ?? '');
/**
 * Arrivée naturelle (défilement, menu) : le cumul des bulletins compatibles, qui
 * montre tous les territoires documentés. Un lien qui porte une période
 * (`periode=…`, lien partagé ou bouton de la section 03) ouvre cette période.
 */
const mapCumul = ref(
  queryValue('cumul') === '1' ||
    (queryValue('cumul') === null &&
      queryValue('periode') === null &&
      model.placesCumul.periodes.length > 1),
);

/** « Voir les départs au Sénégal » / « Voir sur la carte » : l'ancre fait défiler, on règle la vue. */
const showDepartures = () => {
  mapView.value = 'departs';
  mapCumul.value = false;
  mapSelected.value = '';
};
/** Clic sur un pays de la carte d'ouverture : même pays, dans la carte détaillée. */
/** Description de la carte de l'ouverture : lue sur la carte comme sur son image de secours. */
const heroMapSummary = computed(
  () =>
    `Le Sénégal est mis en évidence. Pays d’embarquement cités par l’OIM : ${embarkation?.countries.join(', ') ?? 'non disponibles'}. Destination : îles Canaries. Les courbes sont schématiques.`,
);
const openRoutePlace = (id: string) => {
  mapView.value = 'route';
  mapSelected.value = id;
  window.location.hash = 'carte';
};

// ─── 05 · Actualités et chronologie ──────────────────────────────────────────

// Directus en lecture seule. Un échec ne casse rien : le bloc est simplement omis.
// Seuls les articles voyagent dans la page : les documents liés sont sur Ressources.
const { data: articles } = await useAsyncData<MigrationsRelatedItem[]>(
  'migrations-articles',
  () => $fetch<MigrationsRelatedContent>('/api/migrations/ressources').then((r) => r.articles),
  { default: () => [] },
);
/** Trois articles illustrés en tête de rubrique ; les suivants en brèves. */
const leadArticles = computed(() => articles.value.slice(0, 3));
/** Le tableau de bord montre les cinq événements les plus récents. */
const EVENTS_ON_DASHBOARD = 5;
const latestEvents = events.slice(0, EVENTS_ON_DASHBOARD);

// ─── 06 · Les visages du drame ───────────────────────────────────────────────

// Ancien lien partagé `?fiche=<id>` (V2) : les portraits ont désormais leur page.
if (queryValue('fiche')) {
  await navigateTo(MIGRATIONS_PATHS.faces, { redirectCode: 301 });
}

// ─── Section active, anciennes ancres, mode présentation ─────────────────────

const presenting = useMigrationsPresenting();
/** Mode de compatibilité : `image` remplace la carte de l'ouverture par une image fixe. */
const compat = useMigrationsCompat();
const heroMapBox = ref<HTMLElement | null>(null);
/**
 * Garde-fou : si, une fois la page montée, la carte de l'ouverture n'occupe pas une place
 * plausible dans son bandeau (hauteur ou largeur écrasée, carte hors du bandeau), l'image de
 * secours la remplace. Ne détecte qu'une mise en page fausse : une carte bien placée mais
 * mal peinte (masque, filtre) ne se voit pas d'ici — d'où `?compat=1`.
 */
const checkHeroMap = () => {
  const box = heroMapBox.value;
  const map = box?.querySelector('svg');
  const band = box?.closest('.obs-hero-band');
  if (!box || !map || !band || compat.value === 'image') return;
  const m = map.getBoundingClientRect();
  const b = band.getBoundingClientRect();
  const seen = Math.min(m.bottom, b.bottom) - Math.max(m.top, b.top);
  if (m.width < 160 || m.height < 160 || seen < 160) compat.value = 'image';
};

useMigrationsSectionSpy(
  MIGRATIONS_SECTIONS.map((s) => s.id),
  // `/migrations#sources`, `#documents`, `#methodologie`, `#glossaire` (et l'ancien
  // `#ressources`) : ces contenus sont désormais sur la page Ressources.
  (id) => {
    const target = MIGRATIONS_LEGACY_ANCHORS[id];
    if (target) {
      navigateTo({ path: MIGRATIONS_PATHS.resources, hash: `#${target}` }, { replace: true });
    }
  },
);

// Téléphone : les trois séries longues s'ouvrent sur leur fenêtre la plus courte (5 ans).
// Après le montage, jamais au rendu serveur : il ne connaît pas la largeur de l'écran, et le
// HTML servi (mis en cache) doit rester le même pour tous. Sans effet en mode présentation.
onMounted(() => {
  if (queryValue('presentation') === '1' || !window.matchMedia('(max-width: 639px)').matches)
    return;
  arrivalsSpan.value = compactHistorySpan(arrivalsValues.map((v) => v.year));
  tollSpan.value = compactHistorySpan(tollStacked.map((t) => t.year));
  tollMmpSpan.value = compactHistorySpan(tollMmpYears);
});

onMounted(() => {
  // Anciens liens partagés vers la courbe ou la matrice : même figure, bonne vue.
  const legacy: Record<string, FrontexView> = {
    '#fig-frontex-courbe': 'courbe',
    '#fig-frontex-matrice': 'chaleur',
  };
  // Anciennes figures du bilan humain (bilan provisoire, répartition par route) : colonnes empilées.
  const moved = MIGRATIONS_LEGACY_FIGURES[window.location.hash.slice(1)];
  if (moved) nextTick(() => document.getElementById(moved)?.scrollIntoView());
  const wanted = legacy[window.location.hash];
  if (wanted) {
    frontexView.value = wanted;
    nextTick(() => document.getElementById('fig-frontex-senegal')?.scrollIntoView());
  }
  checkHeroMap();
  // « Mode présentation » demandé depuis une autre page de l'Observatoire.
  if (queryValue('presentation') === '1') nextTick(() => (presenting.value = true));
});

// ─── Mesure d'audience (liste fermée : `useMigrationsAnalytics`) ─────────────

const analytics = useMigrationsAnalytics();
useMigrationsSectionAnalytics('tableau-de-bord', {
  actualites: 'migrations_view_timeline',
  visages: 'migrations_view_portraits',
});
watch(headlineKey, (key) =>
  analytics.track('migrations_select_year', { scope: 'chiffres-cles', period: String(key) }),
);
watch(periodKeySelected, (key) =>
  analytics.track('migrations_select_year', { scope: 'departs', period: String(key) }),
);
watch(mapView, (view) => analytics.track('migrations_map_view', { view }));
watch(presenting, (on) => {
  if (on) analytics.track('migrations_presentation_start');
});

// ─── SEO (en dernier : rien au-dessus ne doit être déclaré après) ────────────

const seoTitle = 'Migration irrégulière au Sénégal et route des Canaries | Vie Publique';
const seoDescription =
  'Chiffres de la migration irrégulière au Sénégal, départs en pirogue, arrivées aux Canaries, naufrages et disparitions en mer. Données, cartes et témoignages.';

// Capturé en setup : `@nuxtjs/seo` ne déduit pas seul l'og:url de cette route.
const siteUrl = String(useRuntimeConfig().public.siteUrl || 'https://www.vie-publique.sn').replace(
  /\/$/,
  '',
);

useSeoMeta({
  title: seoTitle,
  ogUrl: `${siteUrl}${MIGRATIONS_PATHS.dashboard}`,
  description: seoDescription,
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  twitterTitle: seoTitle,
  twitterDescription: seoDescription,
});
// Titre exact demandé : il porte déjà la marque, on neutralise le suffixe global.
// Données structurées : la compilation publiée ici. Vie Publique en est l'éditeur, jamais
// le producteur — chaque publication d'origine est citée avec son organisme.
const datasetSchema = buildDashboardDataset(snapshot, {
  siteUrl,
  name: `${MIGRATIONS_NAME} : chiffres de la route atlantique, du Sénégal aux îles Canaries`,
  description: seoDescription,
  spatial: MIGRATIONS_SPATIAL_COVERAGE,
});
const breadcrumbSchema = buildMigrationsBreadcrumb(siteUrl, [
  { name: MIGRATIONS_NAME, path: MIGRATIONS_PATHS.dashboard },
]);

useHead({
  titleTemplate: '%s',
  // Adresse canonique sans paramètre : période, vue de carte, lien de partage, mode de
  // compatibilité, présentation et balises de campagne désignent tous la même page.
  link: [{ rel: 'canonical', href: `${siteUrl}${MIGRATIONS_PATHS.dashboard}` }],
  script: [
    {
      key: 'ld-migrations-donnees',
      type: 'application/ld+json',
      innerHTML: JSON.stringify(datasetSchema),
    },
    {
      key: 'ld-migrations-fil',
      type: 'application/ld+json',
      innerHTML: JSON.stringify(breadcrumbSchema),
    },
  ],
});
</script>

<template>
  <div>
    <!-- Aperçu de développement : rappelle ce qui n'est pas en ligne -->
    <DevOnly>
      <p v-if="demo" class="obs-demo" role="status">
        Aperçu de développement · portraits et événements <strong>fictifs</strong>, absents du site
        public.
      </p>
      <p v-else-if="drafts" class="obs-demo" role="status">
        Aperçu de développement · {{ drafts }} événement{{ drafts > 1 ? 's' : '' }} en
        <strong>brouillon</strong>, absent{{ drafts > 1 ? 's' : '' }} du site public tant que la
        rédaction ne les a pas validés.
      </p>
    </DevOnly>

    <!-- ══ Ouverture : bandeau bleu océan, pleine largeur ══ -->
    <section id="vue-ensemble" class="obs-hero" aria-labelledby="vue-ensemble-titre">
      <div class="obs-dark obs-hero-band">
        <div class="obs-wrap obs-hero-inner">
          <div class="obs-hero-text">
            <p class="obs-hero-kicker obs-accent font-semibold uppercase">
              {{ MIGRATIONS_NAME }}
            </p>
            <!-- Un seul titre, en deux temps typographiques -->
            <h1 id="vue-ensemble-titre" tabindex="-1" class="obs-serif obs-hero-title">
              <!-- L'espace garde le titre lisible d'un seul tenant (lecteurs d'écran, moteurs) -->
              <span>Le drame migratoire</span>{{ ' ' }}<em>sur la route des Canaries</em>
            </h1>
            <p class="obs-hero-lead obs-t2">
              Des côtes sénégalaises aux îles Canaries, explorez les chiffres des traversées, les
              naufrages et les histoires des personnes disparues.
            </p>
            <p class="obs-hero-actions">
              <!-- Le bouton mène aux trois indicateurs, juste sous le bandeau -->
              <a
                href="#chiffres-cles"
                class="obs-cta is-primary"
                @click="
                  analytics.track('migrations_explore_data', {
                    source: 'ouverture',
                    target: 'chiffres-cles',
                  })
                "
                >Explorer les données</a
              >
              <!-- Deux entrées : les chiffres, puis les personnes -->
              <MigrationsNavLink :path="MIGRATIONS_PATHS.faces" class="obs-cta">
                Découvrir les visages du drame
              </MigrationsNavLink>
            </p>
          </div>
        </div>

        <!-- Carte réelle de la côte ouest-africaine, fondue dans le bandeau -->
        <div class="obs-hero-map">
          <div ref="heroMapBox" class="obs-hero-mapcrop">
            <!-- Image de secours (`?compat=2`, ou carte mal placée) : capture de la même carte -->
            <img
              v-if="compat === 'image'"
              class="obs-hero-mapimg"
              :src="MIGRATIONS_HERO_FALLBACK.src"
              :srcset="`${MIGRATIONS_HERO_FALLBACK.small} 700w, ${MIGRATIONS_HERO_FALLBACK.src} 1400w`"
              sizes="(min-width: 1024px) 50rem, 100vw"
              :width="MIGRATIONS_HERO_FALLBACK.size"
              :height="MIGRATIONS_HERO_FALLBACK.size"
              :alt="`Carte de la côte ouest-africaine et des îles Canaries. ${heroMapSummary}`"
              decoding="async"
            />
            <MigrationsMap
              v-else
              uid="obs-ouverture-carte"
              view="route"
              arcs
              animate
              title="Carte de la côte ouest-africaine et des îles Canaries"
              :description="`${heroMapSummary} Choisir un pays ouvre la carte détaillée.`"
              :cited="embarkation?.countries ?? []"
              :selected="heroHover"
              atmosphere
              :frame="HERO_FRAME"
              @hover="heroHover = $event"
              @select="openRoutePlace"
            />
          </div>
          <!-- Pays survolé, ou note sur le tracé (à la demande) -->
          <div class="obs-hero-legend" :class="{ 'is-open': heroNote }">
            <p v-if="heroPlaceLabel" class="obs-t1 font-semibold" aria-live="polite">
              {{ heroPlaceLabel }}
            </p>
            <!-- Image de secours : elle n'est pas cliquable, ce lien mène à la carte interactive -->
            <a
              v-if="compat === 'image'"
              href="#carte"
              class="obs-hero-info obs-hero-maplink"
              @click="mapView = 'route'"
            >
              Ouvrir la carte interactive <span aria-hidden="true">↓</span>
            </a>
            <!-- Le bouton reste dans la page pendant qu'un pays est nommé (seulement masqué) :
                 sinon la tabulation le sauterait en quittant le dernier repère de la carte. -->
            <button
              type="button"
              class="obs-hero-info"
              :class="{ 'is-covered': heroPlaceLabel }"
              :aria-expanded="heroNote"
              aria-controls="obs-hero-note"
              @click="heroNote = !heroNote"
              @keydown.esc="heroNote = false"
            >
              <UIcon name="i-heroicons-information-circle-20-solid" class="h-4 w-4" />
              Tracé schématique
            </button>
            <p v-show="!heroPlaceLabel" id="obs-hero-note" class="obs-hero-note" role="note">
              Les courbes relient les pays d’embarquement cités aux Canaries. Elles ne figurent ni
              itinéraire ni volume.
            </p>
          </div>
        </div>

        <!-- Chiffres clés : période au choix, chaque chiffre mène à sa section -->
        <div v-if="headline" id="chiffres-cles" class="obs-wrap obs-hero-figures scroll-mt-14">
          <div class="obs-hero-period">
            <div
              class="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Période des chiffres clés"
            >
              <button
                v-for="h in headlines"
                :key="h.key"
                type="button"
                class="obs-chip is-small"
                :class="{ 'is-on': h.key === headline.key }"
                :aria-pressed="h.key === headline.key"
                @click="headlineKey = h.key"
              >
                <!-- Très petit écran : la mention quitte le bouton (toujours lue par les
                     lecteurs d'écran) et s'affiche près de la date de mise à jour. Espace
                     insécable : le bouton est un conteneur flex sur écran tactile. -->
                {{ h.year
                }}<span v-if="h.provisional" class="obs-hero-chipnote">{{
                  '\u00a0· Provisoire'
                }}</span>
              </button>
            </div>
            <p class="obs-t3 text-[13px]">
              Mis à jour le {{ consolidation
              }}<span v-if="provisionalYear" class="obs-hero-provisional">
                · {{ provisionalYear }} : données provisoires</span
              >
            </p>
          </div>

          <ul class="obs-hero-stats" aria-live="polite">
            <!-- Bilan humain en premier (20/12/2026), même présentation que les deux autres. -->
            <li>
              <a href="#bilan-humain" class="obs-hero-stat">
                <span class="obs-hero-num obs-num">
                  {{ headline.toll ? formatNumber(headline.toll.value) : '—' }}
                </span>
                <span class="min-w-0">
                  <span class="obs-hero-label">Décès et disparitions documentés</span>
                  <template v-if="headline.toll">
                    <span class="obs-hero-when">{{ headline.toll.periodeCourte }}</span>
                    <span class="obs-hero-meta">Route atlantique</span>
                    <span class="obs-hero-meta">{{ headline.toll.source }}</span>
                  </template>
                  <span v-else class="obs-hero-meta"
                    >Aucun bilan publié pour {{ headline.year }}</span
                  >
                </span>
              </a>
            </li>
            <li v-if="headline.arrivals">
              <a href="#arrivees" class="obs-hero-stat">
                <span class="obs-hero-num obs-num">{{
                  formatNumber(headline.arrivals.value)
                }}</span>
                <span class="min-w-0">
                  <span class="obs-hero-label">Personnes arrivées aux Canaries</span>
                  <span class="obs-hero-when">
                    {{ headline.arrivals.periodeCourte }}
                  </span>
                  <span class="obs-hero-meta">
                    Toutes nationalités<template v-if="headline.boats !== null">
                      · {{ formatNumber(headline.boats) }} embarcations</template
                    >
                  </span>
                  <span class="obs-hero-meta">{{ headline.arrivals.source }}</span>
                </span>
              </a>
            </li>
            <li>
              <a href="#arrivees" class="obs-hero-stat">
                <span class="obs-hero-num obs-num">
                  {{ headline.change ? signedPct(headline.change.pct) : '—' }}
                </span>
                <span class="min-w-0">
                  <span class="obs-hero-label">Évolution des arrivées</span>
                  <span :class="headline.change ? 'obs-hero-when' : 'obs-hero-meta'">
                    {{ headline.change ? headlineBasis : headline.changeMissing }}
                  </span>
                  <!-- Même périmètre et même source que le chiffre des arrivées : dits, pas sous-entendus -->
                  <template v-if="headline.change && headline.arrivals">
                    <span class="obs-hero-meta">Arrivées aux Canaries, toutes nationalités</span>
                    <span class="obs-hero-meta">{{ headline.arrivals.source }}</span>
                  </template>
                </span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Les visages du drame : quatre portraits publiés, ou rien -->
    <MigrationsFacesBand v-if="portraits.featured.length" :portraits="portraits.featured" />

    <!-- La Traversée (récit immersif, à l'essai) : entrée commandée par MIGRATIONS_CROSSING_LIVE -->
    <MigrationsCrossingTeaser />

    <!-- ══ Après l'ouverture : sommaire latéral collant + sections ══ -->
    <div class="obs-wrap lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-14">
      <aside class="hidden pt-16 lg:block">
        <MigrationsSommaire :sections="MIGRATIONS_SECTIONS" />
      </aside>

      <div class="min-w-0 pb-16">
        <!-- ══ 01 · Bilan humain : un chiffre posé sur une image, puis le détail ══ -->
        <MigrationsSection
          id="bilan-humain"
          numero="01"
          kicker="Bilan humain"
          title="Le bilan humain des traversées"
        >
          <!-- 1 · Le dernier bilan documenté, annuel ou intermédiaire : sa période d'abord -->
          <div
            v-if="leadToll?.atlantic"
            class="obs-dark obs-sequence"
            :class="{ 'has-photo': photos['bilan-humain'] }"
          >
            <div class="obs-sequence-text">
              <p class="obs-sequence-kicker">{{ leadTollKicker }}</p>
              <p class="obs-sequence-num obs-serif obs-num">
                {{ formatNumber(leadToll.atlantic.value) }}
              </p>
              <p class="obs-t1 mt-4 max-w-md text-xl leading-snug sm:text-2xl">
                Personnes mortes ou disparues sur la route atlantique vers les Canaries
              </p>
              <p class="obs-t2 mt-4 text-[15px] leading-relaxed">
                Selon {{ sourceGroup(leadToll.atlantic.obs.idSource) }}
              </p>
              <p class="mt-7">
                <a href="#visages" class="obs-cta">
                  Découvrir les visages du drame <span aria-hidden="true">&nbsp;→</span>
                </a>
              </p>
            </div>
            <MigrationsPhoto
              v-if="photos['bilan-humain']"
              :photo="photos['bilan-humain']"
              ratio="4/3"
              sizes="(min-width: 1280px) 76rem, 100vw"
              class="obs-sequence-photo"
              fold
            />
          </div>

          <!-- 2 · Le bilan de Caminando Fronteras : route atlantique + autres routes = total -->
          <MigrationsFigure
            v-if="tollStacked.length"
            id="fig-bilan-humain"
            method="bilan-humain"
            class="mt-14"
            title="Décès et disparitions sur les routes vers l’Espagne"
            :subtitle="tollLeadSentence"
            :periode="
              tollCutoff
                ? `${tollShown[0]!.year} – ${tollCutoff}`
                : `${tollShown[0]!.year}–${tollShown.at(-1)!.year}`
            "
            unite="personnes (décès et disparitions réunis)"
            :rows="tollRows(tollShown)"
            csv-name="observatoire-migrations-bilan-humain"
          >
            <MigrationsHistorySpan
              v-model="tollSpan"
              :options="tollSpanOptions"
              label="Période du bilan de Caminando Fronteras"
            />
            <MigrationsStackedColumns
              :items="tollStackItems"
              main-label="Route atlantique vers les Canaries"
              other-label="Autres routes vers l’Espagne"
              total-label="total toutes routes"
              :partial-legend="
                tollCutoff ? `Bilan provisoire : chiffres arrêtés au ${tollCutoff}.` : undefined
              "
            />
            <!-- Ce qui change d'un bilan à l'autre, en bref ; le détail est dans « Méthode » -->
            <p class="obs-t3 obs-present-hide mt-4 text-[13px] leading-relaxed">
              Éditions annuelles d’origine, que le collectif a pu réviser depuis.
              <template v-if="tollNotes.length">
                <template v-for="(n, i) in tollNotes" :key="n.note">
                  {{ n.years }}&nbsp;: {{ n.note }}{{ i < tollNotes.length - 1 ? ' ; ' : '.' }}
                </template>
              </template>
              <template v-if="tollCaveat">{{ ' ' }}{{ tollCaveat }}</template>
            </p>
            <template #method>
              <p>
                Le total affiché au-dessus de chaque colonne est celui que publie Caminando
                Fronteras. « Autres routes vers l’Espagne » est calculé par différence : total
                publié moins route atlantique.
              </p>
              <p>
                Les bilans ne sont pas révisés ici : chaque valeur est reprise de l’édition parue
                pour son année, jamais d’une édition ultérieure. Ils ne s’additionnent pas à la
                série de l’OIM.
              </p>
              <p v-if="tollEditionNotes.length">
                Le périmètre varie d’une édition à l’autre.
                <template v-for="n in tollEditionNotes" :key="n.year">
                  {{ n.year }} : {{ n.detail }}.
                </template>
              </p>
              <p v-if="tollCutoff">
                Le bilan en cours s’arrête au {{ tollCutoff }} : il n’est pas comparé en pourcentage
                à un bilan annuel.
              </p>
            </template>
          </MigrationsFigure>
          <p v-else class="obs-empty mt-14">Le bilan humain n’est pas disponible.</p>

          <!-- 2 bis · Le même bilan, par zone de départ des embarcations -->
          <MigrationsFigure
            v-if="tollZones && zonesItems.length"
            id="fig-bilan-humain-zones"
            method="bilan-humain"
            class="mt-16"
            title="Décès et disparitions sur la route atlantique, par zone de départ"
            subtitle="Zone de départ des embarcations, toutes nationalités : ce n’est pas la nationalité des victimes"
            :periode="
              zonesView === 'annuel'
                ? `${zonesShown[0]!.year}–${zonesShown.at(-1)!.year}`
                : `Janvier – mai ${joinYears(zonesShown.map((y) => y.year))}`
            "
            unite="personnes (décès et disparitions réunis)"
            :rows="zonesRows"
            :csv-name="`observatoire-migrations-bilan-humain-zones${zonesView === 'annuel' ? '' : '-janvier-mai'}`"
            :share-query="{ zones: zonesView === 'annuel' ? '' : zonesView }"
          >
            <div
              class="obs-export-hide mb-5 flex flex-wrap gap-2"
              role="group"
              aria-label="Bilans affichés"
            >
              <button
                v-for="v in ZONES_VIEWS"
                :key="v.id"
                type="button"
                class="obs-chip is-small"
                :class="{ 'is-on': zonesView === v.id }"
                :aria-pressed="zonesView === v.id"
                @click="zonesView = v.id"
              >
                {{ v.label }}
              </button>
            </div>
            <MigrationsZoneColumns
              :items="zonesItems"
              :legend="zonesLegend"
              :unallocated-label="
                zonesUnallocated.length ? 'Répartition par zone non publiée' : undefined
              "
              total-label="total de la route atlantique"
            />
            <p
              class="obs-t3 obs-fig-note mt-4 text-[13px] leading-relaxed"
              :class="{ 'obs-present-hide': zonesView !== 'annuel' || !zonesMerged.summed.length }"
            >
              <template v-if="zonesView === 'annuel' && zonesMerged.summed.length">
                * Sénégal–Gambie : somme des deux zones publiées séparément en
                {{ joinYears(zonesMerged.summed)
                }}<template v-if="zonesMerged.single.length">
                  ; en {{ joinYears(zonesMerged.single) }}, la source ne publie qu’une valeur
                  commune aux deux pays, reprise telle quelle</template
                >.
              </template>
              <template v-if="zonesView === 'janvier-mai'">
                Bilans provisoires des cinq premiers mois, à lire à part des bilans annuels. Les
                zones publiées changent d’une édition à l’autre : leurs libellés d’origine sont
                conservés.
                <template v-if="zonesUnallocated.length">
                  En {{ joinYears(zonesUnallocated) }}, la répartition par zone n’est pas publiée :
                  le total n’est attribué à aucune zone.
                </template>
              </template>
            </p>
            <template #method>
              <p>
                Caminando Fronteras répartit les victimes de la route atlantique selon la zone d’où
                l’embarcation est partie. Une personne partie du Sénégal n’est pas nécessairement
                sénégalaise : ces chiffres ne disent rien des nationalités.
              </p>
              <p>
                Le total écrit au-dessus de chaque colonne est celui du graphique précédent. Une
                zone absente d’une édition n’est pas un zéro : elle n’y est pas publiée.
              </p>
              <p v-if="zonesMerged.summed.length">
                Pour comparer les années, le Sénégal et la Gambie sont réunis. La valeur est
                calculée par addition quand les deux zones sont publiées séparément ; quand la
                source ne publie qu’une valeur commune, elle n’est jamais répartie entre les deux
                pays. Le tableau des données garde la ventilation d’origine.
              </p>
              <p>
                Les bilans de janvier à mai sont provisoires : ils ne s’ajoutent pas aux bilans
                annuels et ne leur sont pas comparés.
              </p>
            </template>
          </MigrationsFigure>

          <!-- 3 · Un autre décompte, à part : l'OIM (Missing Migrants Project) -->
          <div v-if="tollMmpItems.length" class="mt-16">
            <h3 class="obs-block-title">Un autre décompte : celui de l’OIM</h3>
            <p class="obs-block-who">
              Caminando Fronteras recense les victimes à partir des alertes reçues et des familles,
              sur toutes les routes vers l’Espagne. L’<MigrationsSigle s="OIM" />, par son
              <MigrationsSigle s="MMP">Missing Migrants Project</MigrationsSigle>, publie un minimum
              documenté pour la seule route atlantique. Les méthodes diffèrent : les deux séries ne
              s’additionnent pas et l’une ne remplace pas l’autre.
            </p>
            <MigrationsFigure
              id="fig-bilan-humain-oim"
              method="bilan-humain"
              class="mt-8"
              title="Décès et disparitions sur la route atlantique, selon l’OIM"
              subtitle="Minimum documenté par le Missing Migrants Project, toutes nationalités"
              :periode="
                tollMmpCutoff
                  ? `${tollMmpItems[0]!.label} – ${tollMmpCutoff}`
                  : `${tollMmpItems[0]!.label}–${tollMmpItems.at(-1)!.label}`
              "
              unite="personnes (décès et disparitions réunis)"
              :rows="tollMmpRows(tollMmpShown)"
              csv-name="observatoire-migrations-bilan-humain-oim"
            >
              <MigrationsHistorySpan
                v-model="tollMmpSpan"
                :options="tollMmpSpanOptions"
                label="Période de la série de l’OIM"
              />
              <MigrationsColumnChart
                :items="tollMmpItems"
                :partial-legend="
                  tollMmpCutoff
                    ? `Année en cours : chiffres arrêtés au ${tollMmpCutoff}.`
                    : undefined
                "
                tall
              />
              <template #method>
                <p>
                  Chaque valeur est celle que publie l’OIM pour la période indiquée. L’année en
                  cours s’arrête au {{ tollMmpCutoff }} : elle n’est pas comparée en pourcentage à
                  une année entière.
                </p>
                <p v-if="tollMmpEditions.length > 1">
                  La base du Missing Migrants Project est révisée en continu : une même année peut
                  changer d’une édition à l’autre. Valeurs retenues, par édition :
                  <template v-for="(e, i) in tollMmpEditions" :key="e.id">
                    {{ e.from === e.to ? e.from : `${e.from}–${e.to}` }}, « {{ e.publication }} »{{
                      i < tollMmpEditions.length - 1 ? ' ; ' : '.'
                    }}
                  </template>
                  Aucune année n’est reprise de deux éditions.
                </p>
                <p v-if="tollMmp.history.length">
                  Un cumul antérieur de la même année reste dans le tableau des données, pour
                  mémoire ; il n’est ni tracé, ni soustrait du dernier cumul.
                </p>
              </template>
            </MigrationsFigure>
          </div>
        </MigrationsSection>

        <!-- ══ 02 · Arrivées : de grands graphiques ══ -->
        <MigrationsSection
          id="arrivees"
          numero="02"
          kicker="Arrivées"
          title="Les arrivées aux Canaries"
          :photo="photos['arrivees']"
          lead="Les autorités espagnoles recensent les personnes arrivées par voie maritime aux Canaries, toutes nationalités confondues."
        >
          <!-- Première ligne : les années complètes, sur toute la largeur -->
          <MigrationsFigure
            v-if="arrivals.years.length"
            id="fig-arrivees-annuelles"
            method="evolutions"
            :title="arrivalsAsLine ? arrivalsLongTitle : arrivalsTitle"
            :subtitle="arrivalsSubtitle"
            :periode="arrivalsPeriod"
            unite="personnes"
            :rows="rowsOf(...arrivalsShown)"
            csv-name="observatoire-migrations-arrivees-annuelles"
          >
            <MigrationsHistorySpan
              v-model="arrivalsSpan"
              :options="arrivalsSpanOptions"
              label="Période des arrivées annuelles"
            />
            <MigrationsLineChart
              v-if="arrivalsAsLine"
              :items="arrivalsItems"
              :marks="arrivalsMarks"
              unite="personnes"
              :partial-legend="
                arrivalsCutoff
                  ? `Année en cours : chiffres arrêtés au ${arrivalsCutoff}.`
                  : undefined
              "
            />
            <MigrationsColumnChart
              v-else
              :items="arrivalsItems"
              :partial-legend="
                arrivalsCutoff
                  ? `Année en cours : chiffres arrêtés au ${arrivalsCutoff}.`
                  : undefined
              "
              tall
            />
            <template #method>
              <p v-if="arrivalsEditions > 1">
                Chaque année est relevée dans le bilan de fin d’année que le ministère espagnol de
                l’Intérieur a publié à l’époque : {{ arrivalsEditions }} éditions pour la période
                affichée, citées ligne par ligne dans le tableau des données. Ces bilans sont
                arrêtés au 31 décembre ; le ministère a pu les réviser depuis.
              </p>
              <p v-if="arrivalsAsLine && arrivalsMarks.length">
                Les années annotées sur la courbe sont ses sommets : la valeur la plus haute à deux
                années près, quand elle atteint au moins un cinquième du maximum de la série.
              </p>
              <p v-if="arrivals.latest && arrivals.previous && arrivals.changePct !== null">
                Variation {{ arrivals.previous.year }}–{{ arrivals.latest.year }} :
                <span class="obs-num">
                  ({{ formatNumber(arrivals.latest.value) }} −
                  {{ formatNumber(arrivals.previous.value) }}) ÷
                  {{ formatNumber(arrivals.previous.value) }}
                </span>
                = {{ signedPct(arrivals.changePct) }}, arrondi à l’unité.
              </p>
              <p v-if="arrivalsCutoff">
                L’année en cours s’arrête au {{ arrivalsCutoff }} : elle n’est pas comparée en
                pourcentage à une année entière. La comparaison à période égale figure juste en
                dessous.
              </p>
            </template>
          </MigrationsFigure>
          <p v-else class="obs-empty">Les arrivées annuelles ne sont pas disponibles.</p>

          <!-- Deuxième ligne : la même période, deux années de suite -->
          <div v-if="arrivals.partial && partialPersonsSeries" class="mt-16">
            <h3 class="obs-block-title first-letter:uppercase">
              {{ partialSpan }} : {{ partialPersonsSeries.last.year }} face à
              {{ partialPersonsSeries.prev.year }}
            </h3>
            <div class="mt-6 grid gap-x-14 gap-y-12 md:grid-cols-2">
              <MigrationsFigure
                id="fig-arrivees-a-date"
                method="evolutions"
                title="Personnes arrivées, toutes nationalités"
                icon="people"
                :periode="`${cap(partialSpan)} ${partialPersonsSeries.prev.year} et ${partialPersonsSeries.last.year}`"
                unite="personnes"
                :rows="rowsOf(...arrivals.partial.persons)"
                csv-name="observatoire-migrations-arrivees-janvier-novembre"
              >
                <p v-if="partialPersonsSeries.pct !== null" class="obs-delta">
                  <MigrationsIcon :name="partialPersonsSeries.pct < 0 ? 'down' : 'up'" />
                  <strong class="obs-num">{{ signedPct(partialPersonsSeries.pct) }}</strong>
                  <span>par rapport à {{ partialPersonsSeries.prev.year }}</span>
                </p>
                <MigrationsBarRows :items="yearBars(arrivals.partial.persons)" />
              </MigrationsFigure>

              <MigrationsFigure
                v-if="partialBoatsSeries"
                id="fig-embarcations-a-date"
                method="evolutions"
                title="Embarcations arrivées"
                icon="boat"
                :periode="`${cap(partialSpan)} ${partialBoatsSeries.prev.year} et ${partialBoatsSeries.last.year}`"
                unite="embarcations"
                :rows="rowsOf(...arrivals.partial.boats)"
                csv-name="observatoire-migrations-embarcations-janvier-novembre"
              >
                <p v-if="partialBoatsSeries.pct !== null" class="obs-delta">
                  <MigrationsIcon :name="partialBoatsSeries.pct < 0 ? 'down' : 'up'" />
                  <strong class="obs-num">{{ signedPct(partialBoatsSeries.pct) }}</strong>
                  <span>par rapport à {{ partialBoatsSeries.prev.year }}</span>
                </p>
                <MigrationsBarRows :items="yearBars(arrivals.partial.boats)" />
              </MigrationsFigure>
            </div>
          </div>

          <!-- Troisième ligne : mois par mois, les deux années côte à côte -->
          <div v-if="monthly && monthly.years.length >= 2" class="mt-16">
            <h3 class="obs-block-title">
              Mois par mois : {{ monthlyYears.at(-1) }} face à {{ monthlyYears.at(-2) }}
            </h3>
            <p class="obs-block-who">
              Toutes nationalités confondues : cette série ne se compare pas aux détections de
              ressortissants sénégalais présentées plus bas.
            </p>

            <dl v-if="monthlyFocus" class="obs-synth obs-dark mt-6">
              <div class="obs-synth-cell">
                <dt>{{ cap(monthNames(monthlyFocus.topTwo.months)) }} {{ monthlyFocus.year }}</dt>
                <dd class="obs-num">{{ share1(monthlyFocus.topTwo.pct) }}</dd>
              </div>
              <div class="obs-synth-cell">
                <dt>
                  {{ cap(monthNames(monthlyFocus.peak.months)) }} {{ monthlyFocus.year }} seul
                </dt>
                <dd class="obs-num">{{ share1(monthlyFocus.peak.pct) }}</dd>
              </div>
            </dl>
            <!-- La base du pourcentage est dite une fois, sous les cartes : écrite dans chaque
                 carte, elle en faisait varier la hauteur et décalait les chiffres. -->
            <p v-if="monthlyFocus" class="obs-t3 mt-2 text-[13px]">
              Part des arrivées {{ monthlySpan }}.
            </p>

            <MigrationsFigure
              id="fig-arrivees-mensuelles"
              class="mt-8"
              method="evolutions"
              title="Arrivées aux Canaries mois par mois, toutes nationalités"
              :subtitle="
                monthlyFocus
                  ? `${share1(monthlyFocus.topTwo.pct)} des arrivées recensées ${monthlySpan} se concentrent sur ${monthNames(monthlyFocus.topTwo.months)}`
                  : undefined
              "
              icon="people"
              :periode="monthlyPeriod"
              unite="personnes"
              :rows="monthlyRows"
              csv-name="observatoire-migrations-arrivees-mensuelles"
            >
              <MigrationsMonthlyColumns
                :years="monthly.years"
                :max="monthly.max"
                unit="personnes"
              />
              <template #method>
                <p>
                  Chaque valeur mensuelle est la différence entre deux cumuls officiels de fin de
                  mois successifs, relevés page 7 des bulletins du ministère espagnol de
                  l’Intérieur. Ces chiffres sont provisoires et peuvent inclure des révisions.
                </p>
                <p v-if="monthlyFocus">
                  Parts calculées sur le cumul {{ monthlySpan }} :
                  <span class="obs-num">
                    {{ formatNumber(monthlyFocus.topTwo.value) }} ÷
                    {{ formatNumber(monthlyFocus.total) }}
                  </span>
                  = {{ share1(monthlyFocus.topTwo.pct) }} ;
                  <span class="obs-num">
                    {{ formatNumber(monthlyFocus.peak.value) }} ÷
                    {{ formatNumber(monthlyFocus.total) }}
                  </span>
                  = {{ share1(monthlyFocus.peak.pct) }}.
                </p>
                <p v-if="monthlyMissing.length">
                  {{ cap(monthlyMissing.join(', ')) }} {{ monthlyYears.at(-1) }} : non disponible
                  (aucun bulletin publié), jamais compté comme zéro.
                </p>
              </template>
            </MigrationsFigure>
          </div>

          <!-- Les Sénégalais sur la route des Canaries : détections Frontex -->
          <div v-if="frontexLatest" class="mt-16" aria-labelledby="senegalais-titre">
            <h3 id="senegalais-titre" class="obs-block-title">
              Les Sénégalais sur la route des Canaries
            </h3>
            <p class="obs-block-who">
              <MigrationsSigle s="Frontex" /> recense chaque mois les
              <MigrationsSigle s="Détection">détections</MigrationsSigle> de ressortissants
              sénégalais sur la route maritime ouest-africaine.
            </p>

            <!-- Synthèse : deux années complètes, puis l'évolution -->
            <dl v-if="frontexFull.length === 2" class="obs-synth obs-dark mt-6">
              <div v-for="y in frontexFull" :key="y.year" class="obs-synth-cell">
                <dt>Détections en {{ y.year }}</dt>
                <dd class="obs-num">{{ formatNumber(y.total) }}</dd>
              </div>
              <div v-if="frontexChange !== null" class="obs-synth-cell is-change">
                <dt>Évolution {{ frontexFull[0]!.year }}–{{ frontexFull[1]!.year }}</dt>
                <dd class="obs-num">{{ signedPct1(frontexChange) }}</dd>
              </div>
            </dl>

            <MigrationsFigure
              id="fig-frontex-senegal"
              method="detection"
              class="mt-10"
              title="Détections mensuelles de Sénégalais"
              :subtitle="
                frontexCurrent
                  ? `${frontexCurrentLabel} · ${formatNumber(frontexCurrent.total)} ${frontexUnit}`
                  : undefined
              "
              :periode="`janv. ${frontexShownYears[0]!.year} – ${frontex.lastMonthLabel}`"
              :unite="frontexUnit"
              :rows="frontexRowsOf(frontexShownYears)"
              :csv-name="`observatoire-migrations-frontex-senegal-${frontexView === 'chaleur' && showHistory ? 'historique' : 'mensuel'}`"
              :share-query="{
                serie: frontexView === 'courbe' ? '' : frontexView,
                historique: frontexView === 'chaleur' && showHistory ? '1' : '',
              }"
            >
              <!-- Une lecture à la fois : courbes, carte de chaleur ou tableau -->
              <div class="obs-views mb-5" role="group" aria-label="Vue">
                <button
                  v-for="v in FRONTEX_VIEWS"
                  :key="v.id"
                  type="button"
                  class="obs-chip is-small"
                  :class="{ 'is-on': frontexView === v.id }"
                  :aria-pressed="frontexView === v.id"
                  @click="frontexView = v.id"
                >
                  {{ v.label }}
                </button>
                <button
                  v-if="frontexView === 'chaleur'"
                  type="button"
                  class="obs-link ml-2 text-[13px]"
                  :aria-pressed="showHistory"
                  @click="showHistory = !showHistory"
                >
                  {{ showHistory ? 'Années récentes' : `Depuis ${frontex.years[0]!.year}` }}
                </button>
              </div>

              <MigrationsFrontexChart
                v-if="frontexView === 'courbe'"
                :years="frontexLineYears"
                :unite="frontexUnit"
              />
              <MigrationsFrontexMatrix
                v-else-if="frontexView === 'chaleur'"
                :years="frontexMatrixYears"
                :max="frontex.max"
              />
              <MigrationsFrontexTable v-else :years="frontexLineYears" />

              <template #method>
                <p>
                  Série « nationalité : Sénégal », route ouest-africaine, frontière maritime. « 0 »
                  est une valeur observée ; un mois non publié ou à confirmer est laissé vide.
                </p>
              </template>
            </MigrationsFigure>

            <!-- Année par année : le Sénégal comparé aux autres nationalités, puis aux autres routes -->
            <MigrationsFigure
              v-if="detectionSet && detectionLines.length"
              id="fig-frontex-nationalites"
              method="detection"
              class="mt-16"
              :title="
                detectionMode === 'nationalites'
                  ? 'Détections par nationalité sur la route des Canaries'
                  : 'Détections par route migratoire'
              "
              :subtitle="
                detectionMode === 'nationalites'
                  ? 'Détections de franchissements irréguliers sur la route ouest-africaine. Une détection n’est ni une personne unique, ni un pays de départ'
                  : 'Détections de franchissements irréguliers aux frontières extérieures de l’Union européenne. Une route n’est pas un pays d’embarquement'
              "
              :periode="detectionPeriod"
              :unite="`${detectionSet.unite} de franchissements irréguliers`"
              :rows="detectionTableRows"
              :csv-name="`observatoire-migrations-frontex-${detectionMode}`"
              :share-query="{
                detections: detectionMode === 'routes' ? 'routes' : '',
                nationalites: detectionShareKeys,
              }"
            >
              <div class="obs-export-hide">
                <div class="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div
                    v-if="detectionModes.length > 1"
                    class="flex gap-2"
                    role="group"
                    aria-label="Lecture du graphique"
                  >
                    <button
                      v-for="m in detectionModes"
                      :key="m.id"
                      type="button"
                      class="obs-chip is-small"
                      :class="{ 'is-on': detectionMode === m.id }"
                      :aria-pressed="detectionMode === m.id"
                      @click="detectionMode = m.id"
                    >
                      {{ m.label }}
                    </button>
                  </div>
                  <MigrationsHistorySpan
                    v-model="detectionSpan"
                    :options="detectionSpanOptions"
                    label="Période des détections"
                    class="!mb-0"
                  />
                </div>
                <div
                  class="obs-picks mb-5"
                  role="group"
                  :aria-label="
                    detectionMode === 'nationalites' ? 'Nationalités comparées' : 'Routes comparées'
                  "
                >
                  <!-- Séries tracées : un bouton les retire (la dernière reste) -->
                  <button
                    v-for="{ series: s } in detectionPicked"
                    :key="s.key"
                    type="button"
                    class="obs-chip is-small is-on obs-pick"
                    :disabled="detectionPicked.length < 2"
                    :aria-label="`Retirer ${s.label} du graphique`"
                    @click="toggleDetection(s.key)"
                  >
                    {{ s.label }}
                    <UIcon
                      v-if="detectionPicked.length > 1"
                      name="i-heroicons-x-mark-20-solid"
                      class="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  </button>
                  <!-- « + Comparer » : la liste native du navigateur, sous l'apparence d'un bouton -->
                  <label class="obs-add-series" :class="{ 'is-off': detectionFull }">
                    <span aria-hidden="true">+ Comparer</span>
                    <select
                      :disabled="detectionFull"
                      :aria-label="
                        detectionMode === 'nationalites'
                          ? 'Comparer avec une autre nationalité'
                          : 'Comparer avec une autre route'
                      "
                      @change="addDetection"
                    >
                      <option value="">Choisir…</option>
                      <optgroup v-if="detectionChoices.top.length" label="Les plus détectées">
                        <option v-for="s in detectionChoices.top" :key="s.key" :value="s.key">
                          {{ s.label }}
                        </option>
                      </optgroup>
                      <optgroup
                        v-if="detectionChoices.unknown.length"
                        label="Nationalité non identifiée"
                      >
                        <option v-for="s in detectionChoices.unknown" :key="s.key" :value="s.key">
                          {{ s.label }}
                        </option>
                      </optgroup>
                      <optgroup v-if="detectionChoices.others.length" label="Autres">
                        <option v-for="s in detectionChoices.others" :key="s.key" :value="s.key">
                          {{ s.label }}
                        </option>
                      </optgroup>
                    </select>
                  </label>
                  <span v-if="detectionFull" class="obs-t3 text-xs">
                    {{ DETECTION_MAX }} séries au plus.
                  </span>
                </div>
              </div>

              <MigrationsSeriesChart
                :years="detectionShownYears"
                :series="detectionLines"
                :unite="detectionSet.unite"
                :partial-year="detectionPartial?.year"
                :partial-note="detectionPartial?.span"
              />

              <!-- Deux précautions, en une ligne chacune ; le détail est dans « Méthode » -->
              <p
                v-if="detectionPartial || detectionUnknownYears.length"
                class="obs-t3 obs-fig-note mt-4 text-[13px] leading-relaxed"
              >
                <template v-if="detectionPartial">
                  {{ detectionPartial.year }} : année incomplète ({{ detectionPartial.span }}).
                </template>
                <template v-if="detectionUnknownYears.length">
                  {{ cap(yearsPhrase(detectionUnknownYears)) }} : nationalités en partie non
                  identifiées, valeurs par pays incomplètes.
                </template>
              </p>

              <template #method>
                <p v-if="detectionMode === 'nationalites'">
                  Chaque valeur annuelle est la somme des détections mensuelles du fichier de
                  Frontex pour une nationalité, sur la route ouest-africaine. Une même personne peut
                  être détectée plusieurs fois. La nationalité ne dit pas d’où l’embarcation est
                  partie.
                </p>
                <p v-else>
                  Chaque valeur annuelle est la somme des détections mensuelles d’une route, toutes
                  nationalités confondues. Les routes sont celles que définit Frontex : elles ne
                  désignent ni un pays d’embarquement, ni un pays d’arrivée précis. Le reste du
                  tableau de bord porte sur la seule route ouest-africaine.
                </p>
                <p>
                  Un zéro est la valeur du fichier, pas la preuve d’une absence. Les catégories «
                  nationalité inconnue » et « subsahariens, nationalité non précisée » sont celles
                  de la source : elles sont conservées et peuvent être ajoutées au graphique.
                </p>
                <p v-if="detectionSet.partial">
                  L’année {{ detectionSet.partial.year }} est incomplète ({{
                    monthSpanLong(detectionSet.partial.start, detectionSet.partial.end)
                  }}) : elle n’est pas comparée en pourcentage à une année entière.
                  <template v-if="detectionSet.partial.excluded.length">
                    {{ cap(detectionSet.partial.excluded.map(monthLabel).join(', ')) }} n’est pas
                    retenu : le fichier donne zéro pour toute la route ce mois-là, une valeur que
                    les communiqués de Frontex contredisent, et non une absence de traversées.
                    Aucune valeur par nationalité n’est estimée à sa place.
                  </template>
                </p>
                <p v-if="detectionUnknownAll.length">
                  {{ cap(yearsPhrase(detectionUnknownAll)) }}, au moins un cinquième des détections
                  de la route n’a pas de nationalité identifiée : les valeurs par pays y sont
                  minorées, et un pays à zéro peut y figurer sous une catégorie non précisée.
                </p>
              </template>
            </MigrationsFigure>
          </div>

          <!-- CILMI et Frontex : un seul tableau -->
          <div v-if="senegaleseYears.length" class="mt-16" aria-labelledby="ecarts-titre">
            <h3 id="ecarts-titre" class="obs-block-title">
              Les chiffres publiés par les autorités sénégalaises et européennes
            </h3>
            <MigrationsFigure
              id="fig-ecarts-senegalais"
              method="ecarts"
              class="mt-5 max-w-3xl"
              title="Sénégalais arrivés aux Canaries, selon la source"
              :periode="senegaleseYears.map((y) => y.year).join(' et ')"
              unite="personnes (CILMI) ; détections (Frontex)"
              :rows="senegaleseRows"
              csv-name="observatoire-migrations-ressortissants-senegalais"
            >
              <table class="obs-compare obs-num w-full text-right">
                <caption class="sr-only">
                  Sénégalais arrivés aux Canaries selon le CILMI et selon Frontex, par année
                </caption>
                <thead>
                  <tr>
                    <th scope="col" class="text-left">Source</th>
                    <th v-for="y in senegaleseYears" :key="y.year" scope="col">{{ y.year }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row" class="text-left">
                      <MigrationsSigle s="CILMI" /> / <MigrationsSigle s="CCADM" />
                      <span class="obs-t3 font-normal"> · Personnes</span>
                    </th>
                    <td v-for="y in senegaleseYears" :key="y.year">
                      {{ y.cilmi ? formatNumber(y.cilmi.value) : '—' }}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" class="text-left">
                      Frontex<span class="obs-t3 font-normal"> · Détections</span>
                    </th>
                    <td v-for="y in senegaleseYears" :key="y.year">
                      {{ y.frontexTotal !== null ? formatNumber(y.frontexTotal) : '—' }}
                    </td>
                  </tr>
                </tbody>
              </table>
              <p class="obs-t2 mt-4 text-[15px] leading-relaxed">
                Le CILMI communique un nombre de personnes arrivées aux Canaries. Frontex
                comptabilise les franchissements détectés.
              </p>
              <p class="mt-2 text-[15px]">
                <MigrationsNavLink
                  :path="MIGRATIONS_PATHS.resources"
                  hash="methode-ecarts"
                  class="obs-link"
                >
                  Comprendre les différences méthodologiques <span aria-hidden="true">→</span>
                </MigrationsNavLink>
              </p>
              <template #method>
                <p>
                  Chiffres du CCADM communiqués par le CILMI et rapportés par l’Agence de presse
                  sénégalaise (APS).
                </p>
              </template>
            </MigrationsFigure>
          </div>
        </MigrationsSection>

        <!-- ══ 03 · Qui part du Sénégal ? — ouverture claire : chiffres et littoral ══ -->
        <MigrationsSection
          id="profils"
          numero="03"
          kicker="Départs signalés"
          title="Qui part du Sénégal ?"
        >
          <template v-if="departure">
            <div class="obs-shore" :class="{ 'has-photo': photos['profils'] }">
              <div class="obs-shore-text">
                <!-- Sélecteur local : ne recharge rien, ne déplace pas la page -->
                <div
                  v-if="departures.length > 1"
                  class="obs-shore-periods"
                  role="group"
                  aria-label="Période des départs signalés"
                >
                  <button
                    v-for="d in departures"
                    :key="d.key"
                    type="button"
                    class="obs-chip is-small"
                    :class="{ 'is-on': d.key === periodKeySelected }"
                    :aria-pressed="d.key === periodKeySelected"
                    @click="periodKeySelected = d.key"
                  >
                    {{ shortStatPeriod(d.periode) }}
                  </button>
                </div>
                <dl class="obs-keys is-row mt-7" aria-live="polite">
                  <div v-if="departure.persons !== null">
                    <dd class="obs-keys-num obs-num">{{ formatNumber(departure.persons) }}</dd>
                    <dt class="obs-keys-label"><MigrationsIcon name="people" />personnes</dt>
                  </div>
                  <div v-if="departure.boats !== null">
                    <dd class="obs-keys-num obs-num">{{ formatNumber(departure.boats) }}</dd>
                    <dt class="obs-keys-label">
                      <MigrationsIcon name="boat" />embarcation{{ departure.boats > 1 ? 's' : '' }}
                    </dt>
                  </div>
                  <div v-if="senegaleseShare !== null">
                    <dd class="obs-keys-num obs-num">{{ senegaleseShare }} %</dd>
                    <dt class="obs-keys-label"><MigrationsFlag code="SN" />de Sénégalais</dt>
                  </div>
                </dl>
                <p class="obs-shore-note obs-t3 mt-3 text-[13px] leading-snug">
                  {{ MIGRATIONS_DEPARTURES_NOTE[0] }}<br />{{ MIGRATIONS_DEPARTURES_NOTE[1] }}
                </p>
                <p class="mt-6 text-[15px]">
                  <a href="#carte" class="obs-link" @click="showDepartures">
                    Voir ces départs sur la carte <span aria-hidden="true">→</span>
                  </a>
                </p>
                <p v-if="departureSource" class="obs-t3 mt-5 text-[13px] leading-snug">
                  Source :
                  <a
                    :href="departureSource.url"
                    target="_blank"
                    rel="noopener"
                    class="obs-shore-source"
                  >
                    {{ departureSource.groupe
                    }}<span class="sr-only">
                      — {{ departureSource.publication }} (nouvel onglet)</span
                    >
                  </a>
                  · {{ expandMonths(departure.periode) }}
                </p>
              </div>
              <MigrationsPhoto
                v-if="photos['profils']"
                :photo="photos['profils']"
                ratio="3/2"
                sizes="(min-width: 1024px) 30rem, 100vw"
                class="obs-shore-photo"
                fold
              />
            </div>

            <div class="obs-figrow mt-14 grid gap-x-14 gap-y-14 xl:grid-cols-2">
              <!-- Nationalités -->
              <MigrationsFigure
                v-if="nationalityBars.length"
                id="fig-nationalites"
                method="nationalite"
                title="Nationalité des personnes observées"
                :subtitle="profileFallbackNote(nationalityFrom)"
                :periode="expandMonths(nationalityFrom!.periode)"
                unite="% des personnes observées"
                :rows="nationalityFrom!.nationalities.map((n) => observationToRow(n.obs))"
                :csv-name="`observatoire-migrations-nationalites-${nationalityFrom!.key}`"
                :share-query="{ periode: periodKeySelected }"
              >
                <MigrationsBarRows :items="nationalityBars" :max="100" suffix="%" track />
                <template v-if="nationalityFrom!.key !== departure.key" #method>
                  <p>
                    Le bulletin de {{ expandMonths(departure.periode).toLowerCase() }} ne publie pas
                    de répartition par nationalité. Le graphique montre la dernière répartition
                    publiée, celle de {{ expandMonths(nationalityFrom!.periode).toLowerCase() }} :
                    elle ne décrit pas les départs de la période choisie.
                  </p>
                </template>
              </MigrationsFigure>
              <p v-else class="obs-empty self-start">
                Le bulletin de {{ expandMonths(departure.periode).toLowerCase() }} ne publie pas de
                répartition par nationalité.
              </p>

              <!-- Hommes, femmes, enfants : la période choisie, ou l'évolution -->
              <MigrationsFigure
                v-if="sexAge.length"
                id="fig-hommes-femmes-enfants"
                method="donnees-manquantes"
                title="Hommes, femmes et enfants"
                :subtitle="
                  profileMode === 'repartition' ? profileFallbackNote(sexAgeFrom) : undefined
                "
                :periode="
                  profileMode === 'repartition' || sexAge.length < 2
                    ? expandMonths(sexAgeFrom?.periode ?? departure.periode)
                    : `${expandMonths(sexAge[0]!.periode)} à ${expandMonths(sexAge.at(-1)!.periode).toLowerCase()}`
                "
                unite="% des personnes observées"
                :rows="sexAgeShown.flatMap((p) => p.segments.map((s) => observationToRow(s.obs)))"
                :csv-name="
                  profileMode === 'repartition'
                    ? `observatoire-migrations-hommes-femmes-enfants-${sexAgeFrom?.key ?? departure.key}`
                    : 'observatoire-migrations-hommes-femmes-enfants'
                "
                :share-query="{
                  periode: periodKeySelected,
                  profil: profileMode === 'evolution' ? 'evolution' : '',
                }"
              >
                <div
                  v-if="sexAge.length > 1"
                  class="mb-6 flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Lecture du graphique"
                >
                  <button
                    type="button"
                    class="obs-chip is-small"
                    :aria-pressed="profileMode === 'repartition'"
                    @click="profileMode = 'repartition'"
                  >
                    Répartition
                  </button>
                  <button
                    type="button"
                    class="obs-chip is-small"
                    :aria-pressed="profileMode === 'evolution'"
                    @click="profileMode = 'evolution'"
                  >
                    Évolution
                  </button>
                </div>
                <MigrationsStackedBars
                  v-if="profileMode === 'evolution'"
                  :periods="sexAge.map((p) => ({ ...p, periode: shortStatPeriod(p.periode) }))"
                  :current="shortStatPeriod(sexAgeFrom?.periode ?? departure.periode)"
                />
                <MigrationsShareDonut
                  v-else-if="sexAgeCurrent"
                  :segments="sexAgeCurrent.segments"
                  :total="sexAgeFrom?.persons ?? null"
                  total-label="personnes estimées"
                />
                <p v-else class="obs-empty">
                  Le bulletin de {{ expandMonths(departure.periode).toLowerCase() }} ne publie pas
                  cette répartition.
                </p>
                <template v-if="sexAgeFrom && sexAgeFrom.key !== departure.key" #method>
                  <p>
                    Le bulletin de {{ expandMonths(departure.periode).toLowerCase() }} ne publie pas
                    de répartition par sexe ni par âge. En lecture « Répartition », le graphique
                    montre la dernière répartition publiée, celle de
                    {{ expandMonths(sexAgeFrom.periode).toLowerCase() }}, avec son propre total :
                    elle ne décrit pas les départs de la période choisie. Aucun effectif n’est
                    calculé pour {{ expandMonths(departure.periode).toLowerCase() }}.
                  </p>
                </template>
              </MigrationsFigure>

              <!-- Évolution par période -->
              <MigrationsFigure
                id="fig-departs-signales"
                class="xl:col-span-2"
                method="arrivees-departs"
                title="Départs signalés, par période"
                :subtitle="MIGRATIONS_DEPARTURES_SCOPE"
                :periode="
                  departuresView === 'historique' && departuresHistory
                    ? `${expandMonths(departuresHistory.periods[0]!.periode)} à ${expandMonths(departuresHistory.periods.at(-1)!.periode).toLowerCase()}`
                    : `${expandMonths(departures[0]!.periode)} à ${expandMonths(departures.at(-1)!.periode).toLowerCase()}`
                "
                unite="personnes ; embarcations"
                :rows="
                  departuresView === 'historique' ? historyRows : departures.flatMap((d) => d.rows)
                "
                :csv-name="`observatoire-migrations-departs-signales${departuresView === 'historique' ? '-historique' : ''}`"
                :share-query="{
                  periode: periodKeySelected,
                  departs: departuresView === 'historique' ? 'historique' : '',
                }"
              >
                <div
                  v-if="departuresViews.length"
                  class="obs-export-hide mb-6 flex flex-wrap gap-2"
                  role="group"
                  aria-label="Bulletins affichés"
                >
                  <button
                    v-for="v in departuresViews"
                    :key="v.id"
                    type="button"
                    class="obs-chip is-small"
                    :class="{ 'is-on': departuresView === v.id }"
                    :aria-pressed="departuresView === v.id"
                    @click="departuresView = v.id"
                  >
                    {{ v.label }}
                  </button>
                </div>
                <!-- Téléphone, historique : un indicateur à la fois, les périodes ne sont pas répétées -->
                <div
                  v-if="departuresView === 'historique'"
                  class="obs-export-hide mb-5 flex gap-2 sm:hidden"
                  role="group"
                  aria-label="Indicateur affiché"
                >
                  <button
                    v-for="m in HISTORY_METRICS"
                    :key="m.id"
                    type="button"
                    class="obs-chip is-small"
                    :class="{ 'is-on': historyMetric === m.id }"
                    :aria-pressed="historyMetric === m.id"
                    @click="historyMetric = m.id"
                  >
                    {{ m.label }}
                  </button>
                </div>
                <div class="grid gap-8 sm:grid-cols-2">
                  <div
                    :class="{
                      'max-sm:hidden':
                        departuresView === 'historique' && historyMetric !== 'personnes',
                    }"
                  >
                    <p class="obs-axis-title">Personnes à bord</p>
                    <MigrationsBarRows
                      :items="
                        departuresView === 'historique'
                          ? historyBars('personnes')
                          : departureBars('persons')
                      "
                    />
                  </div>
                  <div
                    :class="{
                      'max-sm:hidden':
                        departuresView === 'historique' && historyMetric !== 'embarcations',
                    }"
                  >
                    <p class="obs-axis-title">Embarcations</p>
                    <MigrationsBarRows
                      :items="
                        departuresView === 'historique'
                          ? historyBars('embarcations')
                          : departureBars('boats')
                      "
                    />
                  </div>
                </div>
                <p
                  v-if="departuresView === 'historique'"
                  class="obs-t3 obs-present-hide mt-5 text-[13px] leading-relaxed"
                >
                  Périodes de deux mois, telles que publiées. Une période sans bulletin n’est ni
                  estimée ni remplacée par un zéro.
                  <template v-if="historyToRecent">
                    Aucun bulletin n’est intégré pour {{ lowerFirst(historyToRecent) }}.
                  </template>
                </p>
                <template v-if="departuresView === 'historique'" #method>
                  <p>
                    Départs signalés par les points focaux de l’OIM sur le littoral sénégalais, par
                    période de deux mois. Ce ne sont ni des passages en haute mer, ni des
                    recrutements, ni des interceptions, ni des arrivées aux Canaries.
                  </p>
                  <p>
                    Ces bulletins plus anciens forment une série à part : ils ne sont pas comparés
                    en pourcentage aux bulletins récents, et ne sont ajoutés ni à la carte ni au
                    cumul des départs.
                  </p>
                  <p v-if="historyUnarchived">
                    Les valeurs de {{ historyUnarchived }} des {{ historySources }} bulletins ont
                    été relues dans les documents en ligne de l’OIM ; la rédaction n’en a pas encore
                    archivé de copie. Le tableau des données le précise ligne par ligne.
                  </p>
                  <p v-else>
                    Chaque valeur a été vérifiée dans le bulletin d’origine de sa période, dont la
                    rédaction conserve une copie. Le tableau des données donne, ligne par ligne, le
                    bulletin et la page.
                  </p>
                </template>
                <template v-else #method>
                  <p>
                    Embarcations dont le départ a été signalé aux points focaux de l’OIM (outil
                    <MigrationsSigle s="DAMT" />). Les départs empêchés ne sont pas comptés.
                  </p>
                  <p v-if="lastBulletin?.pointsFocaux">
                    En {{ expandMonths(lastBulletin.periode).toLowerCase() }},
                    {{ lastBulletin.pointsFocaux }} points focaux communautaires couvraient le
                    littoral<template v-if="lastBulletin.couvertureLibelle">
                      ({{ lowerFirst(lastBulletin.couvertureLibelle) }})</template
                    >. Les informations sont indicatives : elles peuvent ne pas couvrir toutes les
                    zones de départ, ni donner la date exacte de chaque départ.
                  </p>
                  <p
                    v-if="
                      departureTrend &&
                      departureTrend.personsPct !== null &&
                      departureTrend.boatsPct !== null
                    "
                  >
                    Par rapport à la période
                    {{ expandMonths(departureTrend.previous.periode).toLowerCase() }}, les départs
                    signalés en {{ expandMonths(departureTrend.current.periode).toLowerCase() }}
                    dans les zones couvertes par l’OIM passent de
                    <span class="obs-num">{{
                      formatNumber(departureTrend.previous.persons!)
                    }}</span>
                    à
                    <span class="obs-num">{{ formatNumber(departureTrend.current.persons!) }}</span>
                    personnes ({{ signedPct1(departureTrend.personsPct) }}) et de
                    {{ departureTrend.previous.boats }} à
                    {{ departureTrend.current.boats }} embarcations ({{
                      signedPct1(departureTrend.boatsPct)
                    }}). Cette variation ne mesure pas l’évolution de l’ensemble des départs du
                    Sénégal.
                  </p>
                  <p v-if="departures.some((d) => d.totalsFromMap)">
                    Pour
                    {{
                      departures
                        .filter((d) => d.totalsFromMap)
                        .map((d) => expandMonths(d.periode).toLowerCase())
                        .join(', ')
                    }}, le total est la somme des lieux de la carte du bulletin.
                  </p>
                </template>
              </MigrationsFigure>

              <!-- Interceptions des autorités : une autre mesure, à part -->
              <MigrationsFigure
                v-if="opsItems.length"
                id="fig-operations"
                class="xl:col-span-2"
                method="arrivees-departs"
                title="Les interceptions au Sénégal"
                subtitle="Interceptions recensées par les autorités sénégalaises, par année. Une mesure distincte des départs signalés."
                :periode="opsPeriod"
                unite="interceptions ; embarcations"
                :rows="opsRows"
                csv-name="observatoire-migrations-interceptions-senegal"
              >
                <div class="obs-ops">
                  <MigrationsColumnChart
                    :items="opsItems"
                    :partial-legend="
                      opsCutoff ? `Année en cours : chiffres arrêtés au ${opsCutoff}.` : undefined
                    "
                    tall
                  />

                  <!-- Étrangers parmi les personnes interpellées : une phrase, part calculée -->
                  <p v-if="opsOrigin" class="obs-ops-origin">
                    <strong class="obs-num">{{ opsOrigin.foreignShare }} %</strong>
                    <span>
                      des personnes interpellées en {{ opsOrigin.year }} étaient de nationalité
                      étrangère, soit {{ formatNumber(opsOrigin.foreigners) }} personnes sur
                      {{ formatNumber(opsOrigin.total) }}.
                    </span>
                  </p>

                  <div class="obs-ops-side">
                    <!-- Lecture éditoriale : la part est calculée depuis les deux valeurs publiées -->
                    <p v-if="opsFocus" class="obs-ops-note">
                      {{ opsFocus.periode }}, les autorités sénégalaises ont intercepté
                      <strong class="obs-num">{{ formatNumber(opsFocus.value) }} personnes</strong>,
                      soit <strong class="obs-num">{{ opsFocus.share }} %</strong> du total recensé
                      depuis le début de l’année.
                    </p>

                    <!-- Embarcations : une autre unité, donc à part et en petit -->
                    <div
                      v-if="operations.boats.some((b) => b.point)"
                      class="obs-rule mt-6 border-t pt-5"
                    >
                      <p class="obs-axis-title flex items-center gap-1.5">
                        <MigrationsIcon name="boat" />Embarcations arraisonnées
                      </p>
                      <dl class="obs-ops-boats">
                        <div v-for="b in operations.boats" :key="b.year">
                          <dt class="obs-t2 text-sm">
                            {{ b.year }}
                            <span v-if="b.point?.end" class="obs-t3 text-xs">
                              · au {{ cutoffLabel(b.point.end, true) }}
                            </span>
                          </dt>
                          <dd v-if="b.point" class="obs-num obs-t1 text-2xl font-semibold">
                            {{ formatNumber(b.point.value) }}
                          </dd>
                          <dd v-else class="obs-t3 text-sm leading-8">Non disponible</dd>
                        </div>
                      </dl>
                    </div>

                    <p class="obs-t3 mt-5 text-[13px] leading-relaxed">
                      Une hausse des interceptions peut traduire à la fois davantage de tentatives
                      de départ et des contrôles renforcés. Ces chiffres ne s’ajoutent ni aux
                      départs signalés, ni aux arrivées aux Canaries.
                    </p>
                  </div>
                </div>

                <template #method>
                  <p>
                    Chaque source garde son vocabulaire :
                    <template v-for="(w, i) in opsWording" :key="w.groupe">
                      {{ i ? ' ; ' : '' }}{{ w.groupe }}, {{ w.terms }}</template
                    >. Aucune ne précise si une personne interceptée plusieurs fois est comptée
                    plusieurs fois : ces chiffres ne sont pas un nombre de personnes distinctes.
                  </p>
                  <p v-for="c in opsConfirmed" :key="c.year">
                    {{ c.year }} : {{ c.count }} publications ({{ c.groups }}) donnent la même
                    valeur, {{ formatNumber(c.value) }}. Elle n’est comptée qu’une fois.
                  </p>
                  <p v-if="opsOrigin">
                    En {{ opsOrigin.year }}, {{ formatNumber(opsOrigin.foreigners) }} des
                    {{ formatNumber(opsOrigin.total) }} personnes interpellées au Sénégal étaient
                    des étrangers, soit {{ opsOrigin.foreignShare }} % ({{ opsOrigin.source }}). La
                    source ne dit pas la nationalité des {{ formatNumber(opsOrigin.others) }} autres
                    personnes : ce solde est calculé, il n’est pas un nombre de Sénégalais publié.
                    Cette répartition ne vaut ni pour les départs, ni pour les arrivées aux
                    Canaries, ni pour une autre année.
                  </p>
                  <p v-if="opsCutoff">
                    L’année en cours s’arrête au {{ opsCutoff }} : elle n’est pas comparée en
                    pourcentage aux années entières.
                  </p>
                  <p v-if="opsBoatsMissing.length">
                    Embarcations arraisonnées : aucun chiffre publié pour
                    {{ opsBoatsMissing.join(', ') }} dans les sources consultées. Une donnée non
                    disponible n’est pas un zéro.
                  </p>
                  <p>
                    Départs signalés par l’<MigrationsSigle s="OIM" />, interceptions des autorités,
                    embarcations arraisonnées, sauvetages et arrivées aux Canaries ne mesurent pas
                    la même chose. Les additionner ne donnerait pas le nombre de personnes qui ont
                    tenté de partir.
                  </p>
                </template>
              </MigrationsFigure>
            </div>
          </template>
          <p v-else class="obs-empty">Aucun départ signalé n’est disponible.</p>
        </MigrationsSection>

        <!-- ══ 04 · La carte des départs et des événements : séquence bleu nuit ══ -->
        <MigrationsSection
          id="carte"
          numero="04"
          kicker="Carte"
          title="La carte des départs et des événements"
        >
          <div class="obs-dark obs-explorer">
            <MigrationsExplorer
              v-model:view="mapView"
              v-model:period="periodKeySelected"
              v-model:indicator="mapIndicator"
              v-model:selected="mapSelected"
              v-model:cumul="mapCumul"
              :events="events"
              :portraits="portraits.linked"
            />
          </div>
        </MigrationsSection>

        <!-- ══ 05 · Actualités et chronologie ══ -->
        <MigrationsSection
          id="actualites"
          numero="05"
          kicker="Actualités"
          title="Actualités et chronologie"
        >
          <!-- Articles de Vie-Publique.sn étiquetés « migrations » : absents = bloc absent -->
          <ul v-if="leadArticles.length" class="mb-14 grid gap-x-8 gap-y-10 md:grid-cols-3">
            <li v-for="item in leadArticles" :key="item.id">
              <NuxtLink :to="item.to" class="group block">
                <MigrationsPhoto
                  v-if="item.cover"
                  :photo="{ src: item.cover, credit: '', alt: '' }"
                  ratio="3/2"
                  sizes="(min-width: 768px) 30vw, 100vw"
                  bare
                />
                <span class="obs-t3 mt-3 block text-xs font-semibold uppercase tracking-wider">
                  {{ item.kind
                  }}<template v-if="item.date"> · {{ formatDate(item.date) }}</template>
                </span>
                <span
                  class="obs-serif obs-t1 mt-1.5 block text-[22px] leading-snug group-hover:underline"
                >
                  {{ item.title }}
                </span>
                <span v-if="item.excerpt" class="obs-t2 mt-2 block text-[15px] leading-relaxed">
                  {{ item.excerpt }}
                </span>
              </NuxtLink>
            </li>
          </ul>

          <!-- Chronologie illustrée : les cinq événements les plus récents -->
          <template v-if="latestEvents.length">
            <MigrationsTimeline :events="latestEvents" />
            <p class="mt-10">
              <MigrationsNavLink :path="MIGRATIONS_PATHS.events" class="obs-cta is-primary">
                Voir toute la chronologie <span aria-hidden="true">&nbsp;→</span>
              </MigrationsNavLink>
            </p>
          </template>
          <p v-else-if="!leadArticles.length" class="obs-empty">
            Les premiers événements sont en cours de validation par la rédaction.
          </p>
        </MigrationsSection>

        <!-- ══ 06 · Les visages du drame : quatre portraits, l'annuaire a sa page ══ -->
        <MigrationsSection
          id="visages"
          numero="06"
          kicker="Portraits"
          title="Les visages du drame"
          lead="Des familles recherchent un proche parti vers les Canaries et dont elles sont sans nouvelles."
        >
          <!-- Tant qu'aucun portrait n'est publié : le littoral, jamais un visage -->
          <MigrationsPhoto
            v-if="photos['visages'] && !portraits.selection.length"
            :photo="photos['visages']"
            ratio="21/9"
            sizes="(min-width: 1024px) 60rem, 100vw"
            class="mb-8"
            fold
          />
          <template v-if="portraits.selection.length">
            <DevOnly>
              <p v-if="priv" class="obs-t3 mb-5 text-[13px]" role="status">
                Prévisualisation privée · fiches en cours de validation, absentes du site public.
              </p>
            </DevOnly>
            <!-- Noms de personnes privées : jamais repris dans un extrait de résultat de recherche -->
            <MigrationsPortraitGrid :portraits="portraits.selection" />
            <p class="mt-10">
              <MigrationsNavLink :path="MIGRATIONS_PATHS.faces" class="obs-cta is-primary">
                Voir tous les portraits <span aria-hidden="true">&nbsp;→</span>
              </MigrationsNavLink>
            </p>
            <!-- Mention du journaliste partenaire : affichée seulement après son accord -->
            <p
              v-if="portraits.attribution"
              class="obs-t3 mt-8 max-w-2xl text-[13px] leading-relaxed"
            >
              Avec le travail de documentation du journaliste Ayoba Faye, initiative
              #PortésDisparus.
            </p>
          </template>
          <p v-else class="obs-empty">
            Les premiers portraits sont en cours de vérification avec les familles.
          </p>
        </MigrationsSection>
      </div>
    </div>

    <!-- ══ Fin de page : d'où viennent ces données ? (sans numéro, hors sommaire) ══ -->
    <aside class="obs-origin" aria-labelledby="origine-titre">
      <div class="obs-wrap obs-origin-inner">
        <div class="min-w-0">
          <h2 id="origine-titre" class="obs-serif obs-t1 text-[26px] leading-tight sm:text-[30px]">
            D’où viennent ces données ?
          </h2>
          <p class="obs-t2 mt-4 max-w-2xl text-[15px] leading-relaxed sm:text-base">
            Du ministère espagnol de l’Intérieur, du Comité interministériel de lutte contre la
            migration irrégulière (<MigrationsSigle s="CILMI" />, Sénégal), de l’Organisation
            internationale pour les migrations (<MigrationsSigle s="OIM" />), de
            <MigrationsSigle s="Frontex" /> et du collectif Caminando Fronteras.
          </p>
          <p class="obs-t3 mt-3 text-[13px]">Données consolidées le {{ consolidation }}.</p>
        </div>
        <p class="obs-origin-actions">
          <MigrationsNavLink :path="MIGRATIONS_PATHS.resources" class="obs-cta is-primary">
            Consulter les sources et la méthodologie <span aria-hidden="true">&nbsp;→</span>
          </MigrationsNavLink>
          <MigrationsNavLink :path="MIGRATIONS_PATHS.resources" hash="documents" class="obs-link">
            Télécharger les rapports
          </MigrationsNavLink>
        </p>
      </div>
    </aside>

    <!-- Mode présentation : une figure à la fois (la page continue reste intacte) -->
    <MigrationsPresenter />
  </div>
</template>

<!-- Styles de la page, sous la classe de thème posée par le layout. -->
<style>
/* ── Ouverture ── */
/* Trois blocs : texte, carte, chiffres clés. Titre en deux temps (blanc cassé, puis italique
   sable), carte fondue dans le bandeau. Téléphone et tablette : blocs empilés, carte sur
   toute la largeur. À partir de 1 024 px : texte à gauche, carte à droite. */
.theme-migrations .obs-hero-band {
  position: relative;
  display: flex;
  overflow: hidden;
  flex-direction: column;
}

/* Fond et teintes de la carte : sélecteur plus précis que `.obs-dark` (posé sur le même
   élément par le layout), qui redéfinit ces mêmes propriétés. */
.theme-migrations .obs-hero .obs-hero-band {
  background:
    radial-gradient(90% 70% at 82% 42%, rgb(46 160 170 / 0.17), transparent 62%), var(--obs-navy);

  --obs-map-land: #17566a;
  --obs-map-land-2: #124859;
  --obs-map-cited: #22808a;
  --obs-map-border: rgb(126 214 208 / 0.28);
}

.theme-migrations .obs-hero-inner {
  position: relative;
  z-index: 1;
  padding-block: 1.1rem 0;
}

.theme-migrations .obs-hero-kicker {
  font-size: 0.6875rem;
  line-height: 1rem;
  letter-spacing: 0.13em;
}

.theme-migrations .obs-hero-title {
  margin-top: 0.9rem;
  color: #f8f5ea;
  font-size: clamp(1.9rem, 9.5vw, 2.6rem);
  font-weight: 400;
  line-height: 1.04;
  letter-spacing: -0.022em;
}

.theme-migrations .obs-hero-title > span,
.theme-migrations .obs-hero-title > em {
  display: block;
}

.theme-migrations .obs-hero-title > span {
  white-space: nowrap;
}

.theme-migrations .obs-hero-title > em {
  color: var(--obs-sand);
  font-style: italic;
  text-wrap: balance;
}

.theme-migrations .obs-hero-lead {
  max-width: 36rem;
  margin-top: 0.9rem;
  font-size: 1rem;
  line-height: 1.55;
}

/* Téléphone : deux boutons de même largeur, texte centré. */
.theme-migrations .obs-hero-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.6rem;
  margin-top: 1.15rem;
}

.theme-migrations .obs-hero-actions .obs-cta {
  justify-content: center;
  text-align: center;
}

/* Bouton principal sable (la teinte de l'italique et du Sénégal) ; le turquoise reste aux
   filtres et aux sélecteurs. */
.theme-migrations .obs-hero .obs-cta.is-primary {
  border-color: var(--obs-sand);
  background: var(--obs-sand);
  color: var(--obs-navy);
}

/* La carte suit le texte, sur toute la largeur, sans cadre. */
.theme-migrations .obs-hero-map {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 0.25rem;
}

/* Même SVG que la carte détaillée, recadré sur la côte.
   ⚠️ Fondus des bords : UN SEUL calque de masque par élément (le cadre, puis le SVG), jamais
   `mask-composite`. Le préfixage automatique traduit `mask-composite: intersect` en
   `-webkit-mask-composite: source-in, xor` : sur trois calques, les navigateurs qui ne lisent
   que la forme préfixée (Chrome et Edge avant la version 120, anciens Safari) effaçaient
   presque toute la carte (incident du 15/12/2026, en direct). Deux masques simples emboîtés
   donnent le même rendu partout. */
.theme-migrations .obs-hero-mapcrop {
  width: 100%;
  aspect-ratio: 1 / 1.14;
  overflow: hidden;
  mask-image: linear-gradient(to bottom, transparent, #000 5%, #000 97%, transparent);
}

.theme-migrations .obs-hero-mapcrop svg,
.theme-migrations .obs-hero-mapimg {
  width: 122%;
  max-width: none;
  margin: -6% 0 0 -17%;
}

/* Image de secours : mêmes dimensions que la carte, fondus déjà dans l'image. */
.theme-migrations .obs-hero-mapimg {
  display: block;
  height: auto;
  aspect-ratio: 1;
}

.theme-migrations .obs-hero-mapcrop .obs-map-label {
  font-size: 17px;
}

/* Le pays survolé, ou un bouton discret qui dit ce que sont les courbes : en bas à droite de
   la carte, sur les terres sans libellé ni courbe — aucune hauteur ajoutée au bandeau. */
.theme-migrations .obs-hero-legend {
  position: absolute;
  right: 1.25rem;
  bottom: 0.15rem;
  display: flex;
  max-width: 21rem;
  flex-direction: column;
  align-items: flex-end;
  justify-content: flex-end;
  color: var(--obs-ink-3);
  font-size: 0.75rem;
  line-height: 1.45;
  text-align: right;
}

.theme-migrations .obs-hero-info {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.35rem;
  color: var(--obs-ink-2);
}

.theme-migrations .obs-hero-maplink {
  color: var(--obs-ink);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 0.3em;
}

.theme-migrations .obs-hero-info.is-covered {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.theme-migrations .obs-hero-info:hover,
.theme-migrations .obs-hero-info[aria-expanded='true'] {
  color: var(--obs-ink);
}

/* La note s'ouvre au-dessus du bouton, sans rien déplacer. */
.theme-migrations .obs-hero-note {
  position: absolute;
  right: 0;
  bottom: 100%;
  z-index: 2;
  display: none;
  width: 16rem;
  max-width: 17rem;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--obs-rule);
  border-radius: 6px;
  background: var(--obs-surface-2);
  color: var(--obs-ink-2);
  text-align: left;
}

.theme-migrations .obs-hero-legend.is-open .obs-hero-note {
  display: block;
}

@media (hover: hover) {
  .theme-migrations .obs-hero-info:hover + .obs-hero-note {
    display: block;
  }
}

.theme-migrations .obs-hero-figures {
  position: relative;
  z-index: 1;
}

.theme-migrations .obs-demo {
  padding: 0.5rem 1.25rem;
  background: var(--obs-sand);
  color: #102532;
  font-size: 0.8125rem;
  text-align: center;
}

@media (min-width: 640px) {
  .theme-migrations .obs-hero-kicker {
    font-size: 0.75rem;
    letter-spacing: 0.18em;
  }

  .theme-migrations .obs-hero-title {
    margin-top: 1.25rem;
    font-size: clamp(2.75rem, 6.4vw, 3.5rem);
  }

  .theme-migrations .obs-hero-lead {
    margin-top: 1.4rem;
    font-size: 1.125rem;
  }

  .theme-migrations .obs-hero-actions {
    display: flex;
    flex-wrap: wrap;
    margin-top: 1.75rem;
  }

  /* Tablette : carte moins haute, dessinée plus petite et calée à droite, l'océan à gauche. */
  .theme-migrations .obs-hero-mapcrop {
    aspect-ratio: 1 / 0.72;
  }

  /* Fondu vers l'océan, à gauche : masque du SVG (22 % → 42 % du cadre, soit 0 → 25,64 %
     du SVG, qui commence à 22 % et occupe 78 % de la largeur). */
  .theme-migrations .obs-hero-mapcrop svg {
    width: 78%;
    margin: -4% 0 0 22%;
    mask-image: linear-gradient(to right, transparent, #000 25.64%);
  }

  .theme-migrations .obs-hero-mapimg {
    width: 78%;
    margin: -4% 0 0 22%;
  }

  .theme-migrations .obs-hero-mapcrop .obs-map-label {
    font-size: 15px;
  }
}

@media (min-width: 1024px) {
  /* Le bandeau prend la hauteur de l'écran moins les indicateurs : ils restent visibles. */
  .theme-migrations .obs-hero-band {
    --obs-hero-h: clamp(30rem, calc(100vh - 14.75rem), 50rem);
  }

  /* `svh` seulement s'il est compris : dans une variable, une unité inconnue n'est pas
     écartée à la lecture et rendrait la hauteur du bandeau invalide. */
  @supports (height: 100svh) {
    .theme-migrations .obs-hero-band {
      --obs-hero-h: clamp(30rem, calc(100svh - 14.75rem), 50rem);
    }
  }

  /* Le bloc de texte couvre toute la largeur : il laisse passer la souris vers la carte. */
  .theme-migrations .obs-hero-inner {
    display: flex;
    min-height: var(--obs-hero-h);
    align-items: center;
    padding-block: 3rem;
    pointer-events: none;
  }

  /* Environ 40 % pour le texte, 60 % pour la carte. */
  .theme-migrations .obs-hero-text {
    width: 41%;
    pointer-events: auto;
  }

  /* Deux lignes : chaque moitié du titre tient d'un seul tenant. */
  .theme-migrations .obs-hero-title {
    font-size: clamp(2.7rem, 4.1vw, 4.5rem);
  }

  .theme-migrations .obs-hero-title > em {
    white-space: nowrap;
  }

  .theme-migrations .obs-hero-lead {
    max-width: 27rem;
  }

  /* La carte prend toute la hauteur du bandeau. Sur un écran large, elle se rapproche du
     texte au lieu de rester collée au bord droit. */
  .theme-migrations .obs-hero-map {
    position: absolute;
    inset: 0 clamp(0px, calc((100vw - 82rem) / 2), 9rem) auto auto;
    width: 62%;
    height: var(--obs-hero-h);
    margin: 0;
    align-items: flex-end;
  }

  /* Carré de la hauteur du bandeau, en longueurs explicites. ⚠️ Ne pas revenir à
     `width: auto` + `height: 100%` : WebKit (Safari) donne alors une largeur nulle au cadre,
     calé à droite, et la carte sort entièrement du bandeau. */
  .theme-migrations .obs-hero-mapcrop {
    width: var(--obs-hero-h);
    height: var(--obs-hero-h);
    flex: none;
    aspect-ratio: auto;
    overflow: visible;
    /* Fondus gauche et droit en un seul dégradé ; le bas est porté par le SVG. */
    mask-image: linear-gradient(to right, transparent, #000 20%, #000 84%, transparent);
  }

  .theme-migrations .obs-hero-mapcrop svg {
    width: 100%;
    height: 100%;
    margin: 0;
    mask-image: linear-gradient(to top, transparent, #000 5%);
  }

  .theme-migrations .obs-hero-mapimg {
    width: 100%;
    height: 100%;
    margin: 0;
  }

  .theme-migrations .obs-hero-mapcrop .obs-map-label {
    font-size: 14px;
  }

  /* Dans l'océan, à gauche des côtes : la légende ne recouvre aucun pays. */
  .theme-migrations .obs-hero-legend {
    right: auto;
    bottom: 1rem;
    left: 4%;
    max-width: 15rem;
    align-items: flex-start;
    text-align: left;
  }

  .theme-migrations .obs-hero-info {
    color: var(--obs-ink-3);
  }

  .theme-migrations .obs-hero-note {
    right: auto;
    left: 0;
  }
}

/* Petit écran d'ordinateur : colonne de texte un peu plus large et boutons resserrés, pour
   garder les deux boutons côte à côte. */
@media (min-width: 1024px) and (max-width: 1279px) {
  .theme-migrations .obs-hero-text {
    width: 45%;
  }

  .theme-migrations .obs-hero-actions {
    gap: 0.5rem;
  }

  .theme-migrations .obs-hero-actions .obs-cta {
    padding-inline: 0.9rem;
    font-size: 0.875rem;
  }
}

/* Chiffres clés : sélecteur de période, puis trois indicateurs */
.theme-migrations .obs-hero-period {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1.5rem;
  padding-block: 1rem;
  border-top: 1px solid var(--obs-rule);
}

.theme-migrations .obs-hero-stats {
  display: grid;
  padding-bottom: 1.25rem;
  border-top: 1px solid var(--obs-rule);
}

.theme-migrations .obs-hero-stats > li + li {
  border-top: 1px solid var(--obs-rule);
}

/* Chaque indicateur est un lien vers sa section : pas de soulignement permanent,
   un fond discret au survol et au focus. Téléphone : chiffre à gauche, lecture à droite. */
.theme-migrations .obs-hero-stat {
  display: grid;
  grid-template-columns: 6.6rem minmax(0, 1fr);
  gap: 0.9rem;
  align-items: start;
  margin-inline: -0.6rem;
  padding: 0.95rem 0.6rem;
  border-radius: 6px;
  transition: background-color 0.15s;
}

.theme-migrations .obs-hero-stat:hover,
.theme-migrations .obs-hero-stat:focus-visible {
  background: rgb(255 255 255 / 0.06);
}

.theme-migrations .obs-hero-num {
  display: block;
  color: var(--obs-sand);
  font-size: 1.85rem;
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -0.02em;
}

.theme-migrations .obs-hero-label {
  display: block;
  margin-bottom: 0.25rem;
  color: var(--obs-ink);
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.3;
}

.theme-migrations .obs-hero-meta {
  display: block;
  color: var(--obs-ink-3);
  font-size: 0.8125rem;
  line-height: 1.5;
}

/* Période couverte par le chiffre : première ligne sous l'intitulé, plus lisible que le reste
   de la légende — les trois indicateurs ne couvrent pas toujours les mêmes mois. */
.theme-migrations .obs-hero-when {
  display: block;
  margin-bottom: 0.1rem;
  color: var(--obs-ink);
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.45;
}

/* Rappel « données provisoires » près de la date : seulement quand le bouton ne le dit plus. */
.theme-migrations .obs-hero-provisional {
  display: none;
}

@media (max-width: 374px) {
  .theme-migrations .obs-hero-chipnote {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .theme-migrations .obs-hero-provisional {
    display: inline;
  }
}

@media (min-width: 768px) {
  .theme-migrations .obs-hero-stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.5rem;
    padding-block: 0.75rem 1.75rem;
  }

  .theme-migrations .obs-hero-stats > li + li {
    border-top: 0;
  }

  .theme-migrations .obs-hero-stat {
    display: block;
    height: 100%;
    margin-inline: -1rem;
    padding: 1rem;
  }

  .theme-migrations .obs-hero-num {
    margin-bottom: 0.6rem;
    font-size: 2.75rem;
    line-height: 1;
  }
}

/* ── Sections ── */
/* Sous-titres : la hiérarchie typographique et l'espace suffisent, sans filet. */
.theme-migrations .obs-block-who {
  max-width: 44rem;
  margin-top: 0.5rem;
  color: var(--obs-ink-2);
  font-size: 1rem;
  line-height: 1.6;
}

/* Comparateur de séries : les séries tracées, puis « + Comparer ». */
.theme-migrations .obs-picks {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.theme-migrations .obs-pick {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.theme-migrations .obs-pick:disabled {
  cursor: default;
}

/* La liste native recouvre le libellé : un toucher ouvre le sélecteur du système. */
.theme-migrations .obs-add-series {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.85rem;
  border: 1px dashed var(--obs-accent);
  border-radius: 999px;
  color: var(--obs-accent);
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.4;
}

.theme-migrations .obs-add-series select {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
  opacity: 0;
  font-size: 1rem;
}

.theme-migrations .obs-add-series:focus-within {
  outline: 2px solid var(--obs-accent);
  outline-offset: 2px;
}

.theme-migrations .obs-add-series.is-off {
  opacity: 0.45;
}

.theme-migrations .obs-add-series.is-off select {
  cursor: not-allowed;
}

.theme-migrations .obs-axis-title {
  margin-bottom: 0.75rem;
  color: var(--obs-ink-3);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

/* Synthèse Frontex : deux cartes marine (volumes annuels) et une carte sable
   (évolution, en marine). Ordinateur : trois colonnes. Téléphone : les deux années
   côte à côte, puis l'évolution sur toute la largeur. Traitement réservé aux
   synthèses majeures : ne pas le généraliser aux autres blocs. */
/* `.obs-dark` pose un fond marine : ici ce sont les cartes qui le portent. */
.theme-migrations .obs-synth.obs-dark {
  background: transparent;
}

.theme-migrations .obs-synth {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem;
  max-width: 46rem;
}

.theme-migrations .obs-synth-cell {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: 1.15rem 1.15rem 1.25rem;
  border-radius: 6px;
  background: var(--obs-navy);
}

.theme-migrations .obs-synth dt {
  color: var(--obs-ink-2);
  font-size: 0.8125rem;
  line-height: 1.35;
}

/* Le chiffre se cale en bas de la carte : aligné d'une carte à l'autre, même si un
   libellé passe sur deux lignes. */
.theme-migrations .obs-synth dd {
  margin-top: auto;
  padding-top: 0.45rem;
  color: var(--obs-ink);
  font-size: clamp(1.75rem, 8.4vw, 2.6rem);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.theme-migrations .obs-synth-cell.is-change {
  grid-column: 1 / -1;
  background: var(--obs-sand);
}

.theme-migrations .obs-synth .is-change dt,
.theme-migrations .obs-synth .is-change dd {
  color: var(--obs-navy);
}

@media (min-width: 640px) {
  .theme-migrations .obs-synth {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .theme-migrations .obs-synth-cell {
    padding: 1.4rem 1.6rem 1.5rem;
  }

  .theme-migrations .obs-synth-cell.is-change {
    grid-column: auto;
  }
}

/* Choix de la vue d'une figure : tient sur une ligne, même à 320 px. */
.theme-migrations .obs-views {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem 0.5rem;
}

@media (max-width: 400px) {
  .theme-migrations .obs-views {
    gap: 0.375rem;
  }

  .theme-migrations .obs-views .obs-chip {
    padding-inline: 0.6rem;
  }
}

/* Chiffres clés d'un bloc : deux ou trois valeurs, sans cadre. */
.theme-migrations .obs-keys {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem 2.75rem;
}

.theme-migrations .obs-keys-num {
  color: var(--obs-ink);
  font-size: clamp(1.9rem, 6vw, 2.6rem);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.02em;
}

.theme-migrations .obs-keys-label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.4rem;
  color: var(--obs-ink-2);
  font-size: 0.875rem;
  line-height: 1.35;
}

/* Interceptions : lecture éditoriale (filet sable) et embarcations, en ligne compacte. */
.theme-migrations .obs-ops-note {
  border-left: 3px solid var(--obs-sand);
  padding-left: 0.9rem;
  color: var(--obs-ink);
  font-size: 1rem;
  line-height: 1.55;
}

.theme-migrations .obs-ops {
  display: grid;
  gap: 1.75rem;
}

@media (min-width: 1024px) {
  .theme-migrations .obs-ops {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 1.75rem 3.5rem;
    align-items: center;
  }
}

/* Deux colonnes : le graphique et les nationalités à gauche, la lecture à droite. */
@media (min-width: 1024px) {
  .theme-migrations .obs-ops > :first-child {
    grid-column: 1;
  }

  .theme-migrations .obs-ops-origin {
    grid-column: 1;
  }

  .theme-migrations .obs-ops-side {
    grid-column: 2;
    grid-row: 1 / span 2;
  }
}

/* Mode présentation : le bloc tient dans l'écran, sans défilement. Le graphique est le
   seul élément qui cède de la hauteur (jusqu'à 7rem), le texte garde sa taille. */
/* Titre long : sur une ligne en projection, la hauteur gagnée va aux colonnes. */
html.obs-presenting #fig-bilan-humain-zones.is-presented .obs-figure-title {
  font-size: clamp(1.25rem, 2vw, 1.7rem);
}

html.obs-presenting #fig-operations.is-presented {
  padding-block: clamp(0.75rem, 2vh, 2.5rem);
}

html.obs-presenting #fig-operations.is-presented > * {
  flex: none;
}

html.obs-presenting #fig-operations.is-presented > .obs-ops {
  flex: 0 1 auto;
  min-height: 0;
  grid-template-rows: minmax(0, 1fr) auto;
  row-gap: 1rem;
  align-items: stretch;
}

html.obs-presenting #fig-operations.is-presented .obs-ops > :first-child {
  display: flex;
  min-height: 0;
  flex-direction: column;
}

html.obs-presenting #fig-operations.is-presented .obs-ops > :first-child > * {
  flex: none;
}

html.obs-presenting #fig-operations.is-presented .obs-ops > :first-child > ul:first-child {
  flex: 0 1 20rem;
  height: auto;
  min-height: 7rem;
}

html.obs-presenting #fig-operations.is-presented .obs-ops-side {
  align-self: center;
}

html.obs-presenting #fig-operations.is-presented .obs-figure-caption {
  margin-bottom: 0.75rem;
}

html.obs-presenting #fig-operations.is-presented .obs-figure-foot {
  margin-top: 0.75rem;
}

/* Part d'étrangers : le pourcentage en tête, la phrase à côté. Sans cadre ni filet : la
   lecture mise en avant du bloc reste l'observation sur novembre (filet sable). */
.theme-migrations .obs-ops-origin {
  display: flex;
  align-items: baseline;
  gap: 0.85rem;
  color: var(--obs-ink-2);
  font-size: 0.9375rem;
  line-height: 1.5;
}

.theme-migrations .obs-ops-origin strong {
  flex: none;
  color: var(--obs-ink);
  font-size: 1.625rem;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.01em;
}

.theme-migrations .obs-ops-boats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}

/*
 * Périodes du bloc d'ouverture. Depuis le quatrième bulletin (juin – juillet 2026),
 * elles ne tiennent plus sur une ligne dans la colonne : à partir de 1 024 px, deux
 * par ligne, en colonnes alignées (jamais une période isolée sous les autres).
 */
.theme-migrations .obs-shore-periods {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

@media (min-width: 1024px) {
  .theme-migrations .obs-shore-periods {
    display: grid;
    grid-template-columns: repeat(2, max-content);
    justify-content: start;
    gap: 0.35rem;
  }

  .theme-migrations .obs-shore-periods .obs-chip.is-small {
    padding-inline: 0.45rem;
    white-space: nowrap;
  }
}

.theme-migrations .obs-shore-source {
  color: var(--obs-ink);
  font-weight: 500;
  text-decoration: underline;
  text-decoration-color: var(--obs-rule);
  text-underline-offset: 3px;
}

.theme-migrations .obs-shore-source:hover {
  text-decoration-color: currentColor;
}

/* Deux figures côte à côte : leurs pieds (source, actions) s'alignent en bas de ligne. */
@media (min-width: 1280px) {
  .theme-migrations .obs-figrow > .obs-figure {
    display: flex;
    flex-direction: column;
  }

  .theme-migrations .obs-figrow > .obs-figure > :nth-last-child(2) {
    margin-bottom: 1.25rem;
  }

  .theme-migrations .obs-figrow > .obs-figure > .obs-figure-foot {
    margin-top: auto;
  }
}

/* Trois indicateurs sur une ligne : colonnes égales au téléphone, à la suite dès que
   la place existe. */
.theme-migrations .obs-keys.is-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}

.theme-migrations .obs-keys.is-row .obs-keys-num {
  font-size: clamp(1.5rem, 7.4vw, 2.6rem);
  white-space: nowrap;
}

.theme-migrations .obs-keys.is-row .obs-keys-label {
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  font-size: 0.8125rem;
}

@media (min-width: 480px) {
  .theme-migrations .obs-keys.is-row {
    display: flex;
    flex-wrap: nowrap;
    gap: 2.25rem;
  }

  .theme-migrations .obs-keys.is-row .obs-keys-label {
    flex-direction: row;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.875rem;
    white-space: nowrap;
  }
}

/* Légende d'une répartition : pastille, catégorie, pourcentage de la source. */
.theme-migrations .obs-parts {
  display: grid;
  width: 100%;
  max-width: 16rem;
  gap: 0.6rem;
}

.theme-migrations .obs-parts li {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  padding-bottom: 0.55rem;
  border-bottom: 1px solid var(--obs-rule);
}

.theme-migrations .obs-parts li:last-child {
  border-bottom: 0;
}

.theme-migrations .obs-parts-swatch {
  width: 0.7rem;
  height: 0.7rem;
  flex: none;
  border-radius: 2px;
}

.theme-migrations .obs-parts-name {
  color: var(--obs-ink-2);
  font-size: 0.9375rem;
}

.theme-migrations .obs-parts-value {
  margin-left: auto;
  color: var(--obs-ink);
  font-size: 1.375rem;
  font-weight: 600;
  line-height: 1.1;
}

/* Évolution entre deux périodes, au-dessus des barres. */
.theme-migrations .obs-delta .obs-icon {
  align-self: center;
  color: var(--obs-ink-3);
}

.theme-migrations .obs-delta {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  margin-bottom: 1.25rem;
  color: var(--obs-ink-2);
  font-size: 0.875rem;
}

.theme-migrations .obs-delta strong {
  color: var(--obs-ink);
  font-size: 2rem;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.02em;
}

/* Tableau CILMI / Frontex : deux lignes, de grands chiffres. */
.theme-migrations .obs-compare th,
.theme-migrations .obs-compare td {
  padding: 0.8rem 0 0.8rem 1rem;
  border-bottom: 1px solid var(--obs-rule);
}

.theme-migrations .obs-compare :is(th, td):first-child {
  padding-left: 0;
}

.theme-migrations .obs-compare thead th {
  padding-block: 0 0.5rem;
  color: var(--obs-ink-3);
  font-size: 0.8125rem;
  font-weight: 500;
}

.theme-migrations .obs-compare tbody th {
  color: var(--obs-ink);
  font-size: 0.9375rem;
  font-weight: 600;
}

.theme-migrations .obs-compare tbody td {
  color: var(--obs-ink);
  font-size: clamp(1.15rem, 4.5vw, 1.5rem);
  font-weight: 600;
}

/* ── Séquences bleu nuit (bilan humain, carte) ── */
.theme-migrations .obs-sequence,
.theme-migrations .obs-explorer {
  margin-inline: -1.25rem;
}

.theme-migrations .obs-explorer,
.theme-migrations .obs-sequence-text {
  padding: 2.25rem 1.25rem;
}

/* Bilan humain : chiffre et texte posés sur la photographie, sous un voile bleu nuit
   (dégradé simple, jamais de masque). Téléphone : l'image se voit en haut, le texte en bas.
   Ordinateur : le texte à gauche, l'image se découvre vers la droite. */
.theme-migrations .obs-sequence {
  position: relative;
  display: grid;
  overflow: hidden;
}

.theme-migrations .obs-sequence .obs-sequence-photo.obs-photo,
.theme-migrations .obs-sequence-photo .obs-photo-frame {
  position: absolute;
  inset: 0;
}

.theme-migrations .obs-sequence-photo .obs-photo-frame {
  aspect-ratio: auto !important;
}

/* Téléphone : l'image n'occupe que le haut du bloc, cadrée sur son sujet. */
@media (max-width: 1023px) {
  .theme-migrations .obs-sequence.has-photo .obs-sequence-photo.obs-photo {
    bottom: auto;
    height: 15rem;
  }

  .theme-migrations .obs-sequence.has-photo .obs-photo-frame img {
    object-position: 50% 100%;
  }
}

.theme-migrations .obs-sequence.has-photo .obs-sequence-text {
  position: relative;
  z-index: 1;
  padding-top: 11.5rem;
  background: linear-gradient(
    to top,
    rgb(7 29 43 / 1) 0%,
    rgb(7 29 43 / 1) 56%,
    rgb(7 29 43 / 0.82) 66%,
    rgb(7 29 43 / 0) 100%
  );
  pointer-events: none;
}

.theme-migrations .obs-sequence.has-photo .obs-sequence-text a {
  pointer-events: auto;
}

/* Période et statut du bilan, au-dessus du grand chiffre. */
.theme-migrations .obs-sequence-kicker {
  margin-bottom: 0.9rem;
  color: var(--obs-ink);
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1.4;
  text-transform: uppercase;
}

.theme-migrations .obs-sequence-num {
  color: var(--obs-sand);
  font-size: clamp(4rem, 14vw, 7.5rem);
  line-height: 0.95;
}

@media (min-width: 640px) {
  .theme-migrations .obs-sequence,
  .theme-migrations .obs-explorer {
    margin-inline: 0;
    border-radius: 8px;
  }

  .theme-migrations .obs-explorer,
  .theme-migrations .obs-sequence-text {
    padding: 3rem 2.5rem;
  }
}

@media (min-width: 1024px) {
  .theme-migrations .obs-sequence.has-photo {
    min-height: 27rem;
  }

  .theme-migrations .obs-sequence.has-photo .obs-sequence-text {
    align-self: stretch;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 3rem 42% 3rem 3rem;
    background: linear-gradient(
      to right,
      rgb(7 29 43 / 0.96) 0%,
      rgb(7 29 43 / 0.88) 42%,
      rgb(7 29 43 / 0) 78%
    );
  }
}

/* ── Qui part du Sénégal ? : ouverture sur fond sable clair ── */
.theme-migrations .obs-shore {
  display: grid;
  overflow: hidden;
  margin-inline: -1.25rem;
  background: var(--obs-sand-soft);
}

.theme-migrations .obs-shore-text {
  padding: 1.75rem 1.25rem 2rem;
}

.theme-migrations .obs-shore-photo figcaption {
  margin: 0;
  padding: 0.5rem 1.25rem 0.75rem;
}

@media (min-width: 640px) {
  .theme-migrations .obs-shore {
    margin-inline: 0;
    border-radius: 8px;
  }

  .theme-migrations .obs-shore-text {
    padding: 2.5rem;
  }
}

@media (min-width: 1024px) {
  .theme-migrations .obs-shore.has-photo {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  }

  .theme-migrations .obs-shore-text {
    align-self: center;
  }

  .theme-migrations .obs-shore-photo {
    position: relative;
    min-height: 22rem;
  }

  .theme-migrations .obs-shore-photo .obs-photo-frame {
    position: absolute;
    inset: 0;
    aspect-ratio: auto !important;
  }

  .theme-migrations .obs-shore-photo figcaption {
    position: absolute;
    inset: auto 0 0;
    padding: 2rem 1rem 0.6rem;
    background: linear-gradient(transparent, rgb(7 29 43 / 0.78));
    color: #e6edf0;
  }

  .theme-migrations .obs-shore-photo figcaption :is(span, a) {
    color: inherit;
  }
}

/* ── Fin de page : d'où viennent ces données ? ── */
.theme-migrations .obs-origin {
  border-top: 1px solid var(--obs-rule);
  background: var(--obs-surface-2);
}

.theme-migrations .obs-origin-inner {
  display: grid;
  gap: 1.75rem;
  padding-block: 2.75rem;
}

.theme-migrations .obs-origin-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem 1.5rem;
  font-size: 0.9375rem;
}

@media (min-width: 1024px) {
  .theme-migrations .obs-origin-inner {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: 3rem;
    padding-block: 3.5rem;
  }

  .theme-migrations .obs-origin-actions {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
