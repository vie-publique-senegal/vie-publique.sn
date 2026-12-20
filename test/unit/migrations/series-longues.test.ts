import { describe, expect, it } from 'vitest';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import {
  buildMigrationsModel,
  IND,
  periodYear,
  validateMigrationsSnapshot,
} from '../../../shared/migrations';
import {
  columnLayout,
  compactHistorySpan,
  defaultHistorySpan,
  densityOf,
  filterHistorySpan,
  historySpanOptions,
  keyColumns,
  niceScale,
  notablePeaks,
  readoutOf,
  usesLine,
} from '../../../shared/migrations-columns';
import { parseStatPeriod } from '../../../shared/migrations-periods';
import type { MigrationsSnapshot } from '../../../types/migrations';

/**
 * Séries historiques à venir (arrivées 1994–2026, Caminando Fronteras 2018–2026,
 * OIM / MMP 2014–2026) : AUCUNE ancienne valeur n'est intégrée ici. Les séries longues
 * sont fabriquées pour le test, à partir des observations réelles, puis jetées.
 */
const snapshot = snapshotJson as unknown as MigrationsSnapshot;
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const ids = (spans: { id: string }[]) => spans.map((s) => s.id);

describe('Séries longues — fenêtre de période', () => {
  it('ne propose aucun sélecteur tant que la série tient en 5 ans', () => {
    expect(historySpanOptions(range(2023, 2026))).toEqual([]);
    expect(historySpanOptions(range(2022, 2026))).toEqual([]);
  });

  it('propose seulement les fenêtres qui retirent au moins une année', () => {
    expect(ids(historySpanOptions(range(2021, 2026)))).toEqual(['5', 'tout']);
    expect(ids(historySpanOptions(range(2018, 2026)))).toEqual(['5', 'tout']);
    expect(ids(historySpanOptions(range(2014, 2026)))).toEqual(['5', '10', 'tout']);
    expect(ids(historySpanOptions(range(1994, 2026)))).toEqual(['5', '10', 'tout']);
  });

  it('ouvre sur 10 ans quand la série les dépasse, sinon sur tout l’historique', () => {
    expect(defaultHistorySpan(range(1994, 2026))).toBe('10');
    expect(defaultHistorySpan(range(2014, 2026))).toBe('10');
    expect(defaultHistorySpan(range(2018, 2026))).toBe('tout');
    expect(defaultHistorySpan(range(2023, 2026))).toBe('tout');
  });

  it('compte les années depuis la dernière, année en cours comprise', () => {
    const years = range(1994, 2026);
    expect(filterHistorySpan(years, (y) => y, '5')).toEqual(range(2022, 2026));
    expect(filterHistorySpan(years, (y) => y, '10')).toEqual(range(2017, 2026));
    expect(filterHistorySpan(years, (y) => y, 'tout')).toEqual(years);
  });

  it('compte en années civiles : une année sans donnée n’allonge pas la fenêtre', () => {
    const withGap = [2015, 2016, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
    expect(filterHistorySpan(withGap, (y) => y, '10')).toEqual(withGap.slice(2));
  });
});

describe('Séries longues — lisibilité des colonnes', () => {
  it('garde l’affichage actuel jusqu’à 6 colonnes : toutes les valeurs, toutes les années', () => {
    const layout = columnLayout([39910, 46843, 17000, 12000, 9000, 8000]);
    expect(layout.density).toBe('normal');
    expect(layout.values.every((v) => v === 'all')).toBe(true);
    expect(layout.ticks.every((v) => v === 'all')).toBe(true);
  });

  it('passe en rangée dense puis compacte quand la série s’allonge', () => {
    expect(densityOf(6)).toBe('normal');
    expect(densityOf(10)).toBe('dense');
    expect(densityOf(13)).toBe('compact');
    expect(densityOf(33)).toBe('compact');
  });

  it('écrit toujours la dernière année et la gradue depuis elle, à pas réguliers', () => {
    for (const [from, narrowStep, wideStep] of [
      [1994, 5, 5], // 33 ans
      [2014, 2, 2], // 13 ans
      [2017, 2, 1], // 10 ans
      [2018, 2, 1], // 9 ans
    ] as const) {
      const years = range(from, 2026);
      const layout = columnLayout(years.map(() => 1000));
      const narrow = years.filter((_, i) => layout.ticks[i] === 'all');
      const wide = years.filter((_, i) => layout.ticks[i] !== 'none');
      expect(narrow.at(-1)).toBe(2026);
      expect(narrow.every((y) => (2026 - y) % narrowStep === 0)).toBe(true);
      expect(wide.length).toBe(Math.ceil(years.length / wideStep));
      expect(narrow.length).toBeLessThanOrEqual(8);
      expect(wide.length).toBeLessThanOrEqual(12);
    }
  });

  it('ne laisse jamais deux valeurs repères se toucher, sur téléphone comme sur grand écran', () => {
    const cases = [
      range(1994, 2026).map((y) => (y === 2006 ? 31678 : y === 2024 ? 46843 : 1000)),
      [5, 9, 3, 2, 8, 7, 6, 4, 1, 2, 3, 10, 9],
      [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1, 1, 1],
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
    ];
    for (const values of cases) {
      const n = values.length;
      const keys = keyColumns(values);
      expect(keys.get(n - 1)).toBe('all');
      const narrow = [...keys].filter(([, v]) => v === 'all').map(([k]) => k);
      const wide = [...keys.keys()];
      const gaps = (list: number[]) =>
        list.sort((a, b) => a - b).flatMap((k, i) => (i ? [k - list[i - 1]!] : []));
      for (const g of gaps(narrow)) expect(g).toBeGreaterThanOrEqual(Math.max(2, Math.ceil(n / 5)));
      for (const g of gaps(wide)) expect(g).toBeGreaterThanOrEqual(Math.max(2, Math.ceil(n / 9)));
    }
  });

  it('rangée dense (7–12) : repères partout, toutes les valeurs à partir de 640 px', () => {
    const values = [421, 1307, 2687, 23023, 22316, 15682, 39910, 46843, 17788, 29081];
    const layout = columnLayout(values);
    expect(layout.density).toBe('dense');
    expect(layout.values.at(-1)).toBe('all');
    expect(layout.values[7]).toBe('all'); // pic, deux colonnes avant la dernière : la place suffit
    expect(layout.values[0]).toBe('all');
    expect(layout.values.filter((v) => v === 'none')).toEqual([]);
  });

  it('rangée compacte (> 12) : aucune valeur sur les colonnes, une ligne de repères', () => {
    const values = range(1994, 2026).map((y) => (y === 2024 ? 46843 : y === 2026 ? 29081 : 1000));
    expect(columnLayout(values).values.every((v) => v === 'none')).toBe(true);
    // Jusqu'à 14 colonnes (OIM 2014–2026 : 13), les valeurs restent écrites à partir de 640 px.
    expect(columnLayout(values.slice(-13)).values.every((v) => v === 'wide')).toBe(true);
    expect(columnLayout(values.slice(-15)).values.every((v) => v === 'none')).toBe(true);
    expect(readoutOf(values)).toEqual({ max: 2024 - 1994, last: 2026 - 1994 });
    expect(readoutOf(values.slice(-10))).toBeNull();
  });
});

describe('Séries longues — courbe de l’historique complet des arrivées', () => {
  const model = buildMigrationsModel(snapshotJson as unknown as MigrationsSnapshot);
  const ongoing = model.arrivals.partial!.persons.at(-1)!;
  const series = [...model.arrivals.years, ongoing];
  const values = series.map((v) => v.value);
  const isPartial = (i: number) => i === series.length - 1;

  it('trace une courbe pour l’historique complet, des colonnes pour 5 et 10 ans', () => {
    expect(series).toHaveLength(33);
    expect(usesLine(series.length)).toBe(true);
    expect(usesLine(filterHistorySpan(series, (v) => v.year, '10').length)).toBe(false);
    expect(usesLine(filterHistorySpan(series, (v) => v.year, '5').length)).toBe(false);
    expect(defaultHistorySpan(series.map((v) => v.year))).toBe('10');
  });

  it('ouvre sur la fenêtre la plus courte sur téléphone, 10 ans ailleurs', () => {
    const years = series.map((v) => v.year);
    expect(compactHistorySpan(years)).toBe('5');
    expect(defaultHistorySpan(years)).toBe('10');
    // Série trop courte pour un sélecteur : une seule lecture, partout.
    expect(compactHistorySpan([2024, 2025, 2026])).toBe(defaultHistorySpan([2024, 2025, 2026]));
  });

  it('donne à chaque fenêtre un libellé court pour le téléphone', () => {
    expect(historySpanOptions(series.map((v) => v.year)).map((o) => o.short)).toEqual([
      '5 ans',
      '10 ans',
      'Historique',
    ]);
  });

  it('annote les sommets de la série : 2002, 2006, 2020 et 2024', () => {
    expect(notablePeaks(values, isPartial).map((i) => series[i]!.year)).toEqual([
      2002, 2006, 2020, 2024,
    ]);
  });

  it('ne retient jamais l’année en cours comme sommet, et ne la laisse en masquer aucun', () => {
    // Un cumul provisoire plus haut que tout le reste ne devient pas un sommet…
    const inflated = [...values.slice(0, -1), 99999];
    const peaks = notablePeaks(inflated, isPartial);
    expect(peaks).not.toContain(series.length - 1);
    // … et 2024 reste annoté.
    expect(peaks.map((i) => series[i]!.year)).toContain(2024);
  });

  it('ignore les petits sommets et les séries vides', () => {
    expect(notablePeaks([1, 5, 1, 1, 1, 100, 1])).toEqual([5]);
    expect(notablePeaks([])).toEqual([]);
    expect(notablePeaks([0, 0, 0])).toEqual([]);
    // Deux années égales côte à côte : un seul repère.
    expect(notablePeaks([1, 50, 50, 1])).toEqual([1]);
  });

  it('gradue l’axe en valeurs rondes à partir de zéro', () => {
    expect(niceScale(46843)).toEqual({ top: 50000, ticks: [0, 10000, 20000, 30000, 40000, 50000] });
    expect(niceScale(1239).ticks[0]).toBe(0);
    expect(niceScale(0).top).toBeGreaterThan(0);
  });
});

describe('Séries longues — années antérieures à 2000', () => {
  it('lit les années 1994–1999 dans tous les formats de période', () => {
    expect(periodYear('1994 · année complète')).toBe(1994);
    expect(parseStatPeriod('1999 · année complète').end).toBe('1999-12-31');
    expect(parseStatPeriod('1998').referenceYear).toBe(1998);
    expect(parseStatPeriod('1er janv.–31 mai 1999').end).toBe('1999-05-31');
  });

  it('place une arrivée de 1994 au début de la série annuelle, sans erreur de contrôle', () => {
    const s = structuredClone(snapshot);
    const model = buildMigrationsModel(s);
    const template = s.observations.find(
      (o) => o.indicateur === IND.arrivals && o.periode.endsWith('· année complète'),
    )!;
    // Valeur FICTIVE, propre au test : l'historique réel viendra du classeur.
    s.observations.push({ ...template, periode: '1994 · année complète', valeur: 1 });
    const extended = buildMigrationsModel(s);
    expect(extended.arrivals.years[0]!.year).toBe(1994);
    expect(extended.arrivals.years.length).toBe(model.arrivals.years.length + 1);
    expect(extended.arrivals.latest!.year).toBe(model.arrivals.latest!.year);
    expect(validateMigrationsSnapshot(s)).toEqual(validateMigrationsSnapshot(snapshot));
  });

  it('accepte une année OIM / MMP de 2014, sans toucher au dernier cumul', () => {
    const s = structuredClone(snapshot);
    const model = buildMigrationsModel(s);
    const template = s.observations.find(
      (o) => o.indicateur === IND.tollMmp && /^\d{4}$/.test(o.periode),
    )!;
    s.observations.push({ ...template, periode: '2014', valeur: 1 });
    const extended = buildMigrationsModel(s).tollMmp;
    expect(extended.years[0]!.year).toBe(2014);
    expect(extended.ongoing).toEqual(model.tollMmp.ongoing);
  });
});
