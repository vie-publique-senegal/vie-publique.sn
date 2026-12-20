/**
 * Observatoire des migrations — séries longues dans les graphiques en colonnes.
 *
 * Module PUR (aucune donnée, aucun composant) : il décide (1) quelle fenêtre d'années
 * montrer — 5 dernières années, 10 dernières années ou tout l'historique — et (2) comment
 * une rangée de colonnes reste lisible quand elle s'allonge (arrivées 1994–2026,
 * Caminando Fronteras 2018–2026, OIM / MMP 2014–2026).
 *
 * Règles :
 * - la fenêtre se compte en ANNÉES CIVILES à partir de la dernière année de la série,
 *   année en cours (hachurée) comprise : « 5 dernières années » = 2022–2026 ;
 * - une fenêtre n'est proposée que si elle retire au moins une année : tant qu'une série
 *   tient en 5 ans, aucun sélecteur n'apparaît ;
 * - aucune valeur n'est recalculée, regroupée ni lissée : la fenêtre ne fait que choisir
 *   les colonnes affichées (et, avec elles, les lignes du tableau et du CSV) ;
 * - sur une rangée dense, une valeur non écrite au-dessus de sa colonne reste dans
 *   l'infobulle, le texte des lecteurs d'écran et le tableau des données.
 */

export type HistorySpanId = '5' | '10' | 'tout';

export interface HistorySpan {
  id: HistorySpanId;
  label: string;
  /** Libellé court, pour le téléphone (« 5 ans ») : le sélecteur tient sur une ligne. */
  short: string;
  /** Nombre d'années civiles retenues ; `null` = tout l'historique. */
  years: number | null;
}

export const HISTORY_SPANS: readonly HistorySpan[] = [
  { id: '5', label: '5 dernières années', short: '5 ans', years: 5 },
  { id: '10', label: '10 dernières années', short: '10 ans', years: 10 },
  { id: 'tout', label: 'Tout l’historique', short: 'Historique', years: null },
];

/** Étendue en années civiles d'une série (première à dernière année, trous compris). */
const spanOf = (years: number[]) =>
  years.length ? Math.max(...years) - Math.min(...years) + 1 : 0;

/**
 * Fenêtres proposées pour une série : seulement celles qui retirent au moins une année,
 * plus « Tout l'historique ». Liste vide = pas de sélecteur (une seule lecture possible).
 */
export function historySpanOptions(years: number[]): HistorySpan[] {
  const extent = spanOf(years);
  const options = HISTORY_SPANS.filter((s) => s.years === null || extent > s.years);
  return options.length > 1 ? options : [];
}

/**
 * Fenêtre affichée à l'ouverture : 10 dernières années si la série les dépasse, sinon
 * tout l'historique. Une série de 33 colonnes reste ainsi lisible sur téléphone ; le
 * lecteur ouvre l'historique complet d'un geste.
 */
export function defaultHistorySpan(years: number[]): HistorySpanId {
  return historySpanOptions(years).some((s) => s.id === '10') ? '10' : 'tout';
}

/**
 * Fenêtre affichée à l'ouverture **sur téléphone** : la plus courte proposée (5 ans quand la
 * série les dépasse). Appliquée après le montage seulement : le serveur ne connaît pas la
 * largeur de l'écran et rend toujours `defaultHistorySpan`.
 */
export function compactHistorySpan(years: number[]): HistorySpanId {
  return historySpanOptions(years)[0]?.id ?? defaultHistorySpan(years);
}

/** Années conservées par une fenêtre, comptées depuis la dernière année de la série. */
export function inHistorySpan(year: number, lastYear: number, span: HistorySpanId): boolean {
  const def = HISTORY_SPANS.find((s) => s.id === span);
  return !def || def.years === null || year > lastYear - def.years;
}

/** Éléments d'une série conservés par une fenêtre (l'ordre est préservé). */
export function filterHistorySpan<T>(
  items: T[],
  yearOf: (item: T) => number,
  span: HistorySpanId,
): T[] {
  if (!items.length) return items;
  const last = Math.max(...items.map(yearOf));
  return items.filter((item) => inHistorySpan(yearOf(item), last, span));
}

// ─── Densité d'une rangée de colonnes ───────────────────────────────────────

/**
 * - `normal`  (≤ 6 colonnes) : toutes les valeurs et toutes les années, partout ;
 * - `dense`   (7–12) : toutes à partir de 640 px ; sur téléphone, les valeurs repères
 *   seulement, et une année sur deux au-delà de 8 colonnes ;
 * - `compact` (> 12) : aucune valeur sur les colonnes d'un téléphone — une étiquette
 *   couvrirait plusieurs colonnes voisines et pourrait être attribuée à la mauvaise année ;
 *   la valeur la plus élevée et la dernière sont dites dans une ligne sous le graphique
 *   (`readoutOf`). Jusqu'à 14 colonnes, chaque valeur reste écrite à partir de 640 px
 *   (une colonne y fait au moins 40 px) ; au-delà, nulle part.
 *   Graduation des années par pas de 2, 5 ou 10 ans, comptée depuis la dernière année.
 */
export type ColumnDensity = 'normal' | 'dense' | 'compact';

/** Où une étiquette s'affiche : partout, à partir de 640 px seulement, ou nulle part. */
export type LabelVisibility = 'all' | 'wide' | 'none';

export interface ColumnLayout {
  density: ColumnDensity;
  /** Valeur écrite au-dessus de chaque colonne. */
  values: LabelVisibility[];
  /** Libellé (année) écrit sous chaque colonne. */
  ticks: LabelVisibility[];
}

/** Au plus 8 années sur téléphone (~32 px par année, ~350 px de tracé), 12 à partir de 640 px. */
const MAX_TICKS_NARROW = 8;
const MAX_TICKS_WIDE = 12;
const TICK_STEPS = [1, 2, 5, 10];

const tickStep = (n: number, maxTicks: number) =>
  TICK_STEPS.find((step) => Math.ceil(n / step) <= maxTicks) ?? TICK_STEPS.at(-1)!;

export function densityOf(n: number): ColumnDensity {
  if (n <= 6) return 'normal';
  if (n <= 12) return 'dense';
  return 'compact';
}

/**
 * Écart minimal, en colonnes, entre deux valeurs repères écrites : une étiquette (« 46 843 »)
 * est bien plus large qu'une colonne quand la rangée est longue. Sur téléphone (~350 px de
 * tracé, ~70 px pour deux demi-étiquettes et la marge), il faut ⌈n / 5⌉ colonnes ; à partir
 * de 640 px, ⌈n / 9⌉. Toujours au moins une colonne libre entre deux repères.
 */
/** Rangée compacte : nombre de colonnes jusqu'auquel les valeurs restent écrites dès 640 px. */
const COMPACT_VALUES_MAX = 14;

const minGap = (n: number, narrow: boolean) => Math.max(2, Math.ceil(n / (narrow ? 5 : 9)));

/**
 * Valeurs repères d'une rangée dense : la dernière colonne (la plus récente) toujours ;
 * la plus haute, puis la première, seulement si leur étiquette ne touche pas celle d'un
 * repère déjà retenu — partout, ou à partir de 640 px seulement (`wide`).
 */
export function keyColumns(values: number[]): Map<number, LabelVisibility> {
  const n = values.length;
  const keys = new Map<number, LabelVisibility>();
  if (!n) return keys;
  keys.set(n - 1, 'all');
  const max = values.reduce((best, v, i) => (v > values[best]! ? i : best), 0);
  for (const candidate of [max, 0]) {
    if (keys.has(candidate)) continue;
    const clearOf = (narrow: boolean) =>
      [...keys].every(
        ([k, vis]) => (narrow && vis === 'wide') || Math.abs(k - candidate) >= minGap(n, narrow),
      );
    if (clearOf(true)) keys.set(candidate, 'all');
    else if (clearOf(false)) keys.set(candidate, 'wide');
  }
  return keys;
}

export function columnLayout(values: number[]): ColumnLayout {
  const n = values.length;
  const density = densityOf(n);
  if (density === 'normal') {
    return { density, values: values.map(() => 'all'), ticks: values.map(() => 'all') };
  }
  const keys = keyColumns(values);
  const narrow = tickStep(n, MAX_TICKS_NARROW);
  // Le pas du grand écran DIVISE celui du téléphone : les années du téléphone restent écrites,
  // les autres s'intercalent régulièrement (jamais « 2020, 2021, 2022 » puis un saut).
  const wide =
    TICK_STEPS.find((step) => narrow % step === 0 && Math.ceil(n / step) <= MAX_TICKS_WIDE) ??
    narrow;
  // Graduation comptée depuis la DERNIÈRE colonne : l'année la plus récente est toujours écrite.
  const ticks = values.map((_, i): LabelVisibility => {
    const fromEnd = n - 1 - i;
    if (fromEnd % narrow === 0) return 'all';
    return fromEnd % wide === 0 ? 'wide' : 'none';
  });
  // Rangée dense : toutes les valeurs à partir de 640 px, les repères sur téléphone.
  // Rangée compacte : aucune sur téléphone (voir `readoutOf`), toutes à partir de 640 px tant
  // que la rangée ne dépasse pas 14 colonnes.
  const shown = values.map((_, i): LabelVisibility => {
    if (density === 'compact') return n <= COMPACT_VALUES_MAX ? 'wide' : 'none';
    return keys.get(i) ?? 'wide';
  });
  return { density, values: shown, ticks };
}

/**
 * Ligne de repères d'une rangée compacte : la colonne la plus haute et la dernière, par
 * leur index (`null` hors rangée compacte). À valeurs égales, la plus récente l'emporte.
 */
export function readoutOf(values: number[]): { max: number; last: number } | null {
  if (densityOf(values.length) !== 'compact') return null;
  const max = values.reduce((best, v, i) => (v >= values[best]! ? i : best), 0);
  return { max, last: values.length - 1 };
}

// ─── Courbe d'une série longue ──────────────────────────────────────────────

/** Une série passe en courbe quand ses colonnes seraient compactes (plus de 12 points). */
export const usesLine = (n: number) => densityOf(n) === 'compact';

/**
 * Années marquantes d'une série longue, par leur index : les sommets locaux — la valeur la
 * plus haute à deux années près de part et d'autre — qui atteignent au moins un cinquième du
 * maximum de la série. Règle mécanique, sans jugement éditorial : elle ne retient que ce que
 * les chiffres montrent. Un point `partial` (année en cours) n'est jamais un sommet et n'en
 * masque aucun : une année incomplète ne se compare pas à une année entière.
 */
export function notablePeaks(
  values: number[],
  partial: (index: number) => boolean = () => false,
): number[] {
  const full = values.map((v, i) => (partial(i) ? null : v));
  const max = Math.max(...full.filter((v): v is number => v !== null), 0);
  if (max <= 0) return [];
  return full.flatMap((v, i) => {
    if (v === null || v < max / 5) return [];
    const around = full.slice(Math.max(0, i - 2), i + 3).filter((n): n is number => n !== null);
    const first = full.indexOf(v, Math.max(0, i - 2));
    // À valeurs égales dans la fenêtre, la première année l'emporte (un seul repère).
    return v >= Math.max(...around) && first === i ? [i] : [];
  });
}

/** Graduations rondes d'un axe partant de zéro : pas de 1, 2 ou 5 × 10ⁿ, trois à cinq intervalles. */
export function niceScale(max: number): { top: number; ticks: number[] } {
  const safe = Math.max(max, 1);
  const magnitude = 10 ** Math.floor(Math.log10(safe));
  const step =
    [0.2, 0.5, 1, 2, 5].map((k) => k * magnitude).find((v) => safe / v <= 5) ?? magnitude;
  const count = Math.max(1, Math.ceil(safe / step));
  return { top: count * step, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
}
