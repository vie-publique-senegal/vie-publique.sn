import { describe, expect, it } from 'vitest';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import {
  buildMigrationsModel,
  buildMonthlyArrivals,
  monthlyArrivalRows,
  toCsv,
  validateMigrationsSnapshot,
} from '../../../shared/migrations';
import type { MigrationsSnapshot } from '../../../types/migrations';

const snapshot = snapshotJson as unknown as MigrationsSnapshot;
const clone = () => structuredClone(snapshot);
const sum = (values: (number | null)[]) => values.reduce<number>((a, b) => a + (b ?? 0), 0);

describe('Arrivées mensuelles aux Canaries (différences de cumuls officiels)', () => {
  const monthly = buildMonthlyArrivals(snapshot)!;
  const y2025 = monthly.years.find((y) => y.year === 2025)!;
  const y2026 = monthly.years.find((y) => y.year === 2026)!;

  it('retrouve les totaux officiels : 17 788 en 2025, 29 081 de janvier à novembre 2026', () => {
    expect(y2025.months).toEqual([
      4752, 2386, 2286, 1138, 421, 338, 254, 551, 722, 1251, 2708, 981,
    ]);
    expect(sum(y2025.months)).toBe(17788);
    expect(y2025.total).toBe(17788);
    expect(y2026.months.slice(0, 11)).toEqual([
      959, 315, 366, 636, 908, 524, 967, 488, 1970, 6194, 15754,
    ]);
    expect(sum(y2026.months)).toBe(29081);
    expect(y2026.total).toBe(29081);
    expect(sum(y2025.months.slice(0, 11))).toBe(16807);
  });

  it('retrouve les chiffres déjà publiés par le tableau de bord, sans les modifier', () => {
    const { arrivals } = buildMigrationsModel(snapshot);
    expect(arrivals.years.find((y) => y.year === 2025)!.value).toBe(y2025.total);
    expect(arrivals.partial!.persons.map((p) => p.value)).toEqual([16807, 29081]);
  });

  it('décembre 2026 est indisponible : ni zéro, ni ligne de tableau', () => {
    expect(y2026.months[11]).toBeNull();
    expect(y2026.published).toBe(11);
    const rows = monthlyArrivalRows(snapshot);
    expect(rows).toHaveLength(23);
    expect(rows.some((r) => r.periode === 'Décembre 2026')).toBe(false);
    expect(rows.every((r) => r.valeur !== null && r.valeur > 0)).toBe(true);
  });

  it('calcule les parts au lieu de les saisir : 75,5 % et 54,2 %', () => {
    const focus = monthly.concentration!;
    expect(focus.year).toBe(2026);
    expect(focus.total).toBe(29081);
    expect(focus.topTwo.months).toEqual([9, 10]);
    expect(focus.topTwo.value).toBe(6194 + 15754);
    expect(focus.topTwo.pct.toFixed(1)).toBe('75.5');
    expect(focus.peak.months).toEqual([10]);
    expect(focus.peak.pct.toFixed(1)).toBe('54.2');
    expect(JSON.stringify(snapshot.arriveesMensuelles)).not.toMatch(/75[.,]5|54[.,]2/);
  });

  it('garde le lien du bulletin de chaque mois dans le CSV', () => {
    const rows = monthlyArrivalRows(snapshot);
    const csv = toCsv(rows, snapshot.sources, snapshot.dateConsolidation).split('\r\n');
    expect(csv).toHaveLength(24);
    const october = csv.find((line) => line.includes('Octobre 2026'))!;
    expect(october).toContain(';6194;');
    expect(october).toContain('al_31-10-2026.pdf#page=7');
    expect(rows.every((r) => /^https:\/\/www\.interior\.gob\.es\//.test(r.url ?? ''))).toBe(true);
  });

  it('reste une série à part : ni Frontex, ni HCR', () => {
    const ids = new Set(snapshot.arriveesMensuelles!.cumuls.map((c) => c.idSource));
    expect([...ids].sort()).toEqual(['ES25', 'ES26']);
    expect(ids.has(snapshot.frontex.idSource)).toBe(false);
  });

  it('refuse un cumul qui décroît, un trou dans la série ou un écart avec le bilan publié', () => {
    expect(validateMigrationsSnapshot(snapshot)).toEqual([]);

    const decreasing = clone();
    decreasing.arriveesMensuelles!.cumuls.find((c) => c.annee === 2026 && c.mois === 10)!.cumul =
      7000;
    expect(validateMigrationsSnapshot(decreasing).join('\n')).toMatch(
      /le cumul décroît au mois 10/,
    );

    const gap = clone();
    gap.arriveesMensuelles!.cumuls = gap.arriveesMensuelles!.cumuls.filter(
      (c) => !(c.annee === 2026 && c.mois === 6),
    );
    expect(validateMigrationsSnapshot(gap).join('\n')).toMatch(/cumul manquant au mois 6/);

    const mismatch = clone();
    mismatch.arriveesMensuelles!.cumuls.find((c) => c.annee === 2026 && c.mois === 11)!.cumul =
      29082;
    expect(validateMigrationsSnapshot(mismatch).join('\n')).toMatch(/29082 au mois 11 ≠ 29081/);

    const annual = clone();
    annual.arriveesMensuelles!.cumuls.find((c) => c.annee === 2025 && c.mois === 12)!.cumul = 17790;
    expect(validateMigrationsSnapshot(annual).join('\n')).toMatch(/17790 au mois 12 ≠ 17788/);
  });

  it('un mois sans cumul précédent ne produit aucune valeur (jamais de différence inventée)', () => {
    const gap = clone();
    gap.arriveesMensuelles!.cumuls = gap.arriveesMensuelles!.cumuls.filter(
      (c) => !(c.annee === 2026 && c.mois === 6),
    );
    const year = buildMonthlyArrivals(gap)!.years.find((y) => y.year === 2026)!;
    expect(year.months[5]).toBeNull();
    expect(year.months[6]).toBeNull();
    expect(year.published).toBe(5);
  });
});
