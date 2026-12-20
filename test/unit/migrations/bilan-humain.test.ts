import { describe, expect, it } from 'vitest';
import librarySource from '../../../app/assets/data/migrations/bibliotheque.json';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import {
  buildMigrationsModel,
  buildTollMmp,
  IND,
  TOLL_MMP_READING,
  toCsv,
  tollMmpRows,
  validateMigrationsSnapshot,
} from '../../../shared/migrations';
import type { MigrationsSnapshot } from '../../../types/migrations';

const snapshot = snapshotJson as unknown as MigrationsSnapshot;
const model = buildMigrationsModel(snapshot);
const clone = () => structuredClone(snapshot);

describe('Bilan humain — Caminando Fronteras : route atlantique + autres routes = total', () => {
  const expected = [
    // 2018–2022 : éditions annuelles d'origine (CF18 → CF22), intégrées le 20/12/2026.
    { year: 2018, total: 843, atlantic: 6, others: 837, partial: false },
    { year: 2019, total: 893, atlantic: 365, others: 528, partial: false },
    { year: 2020, total: 2170, atlantic: 1851, others: 319, partial: false },
    { year: 2021, total: 4404, atlantic: 4016, others: 388, partial: false },
    { year: 2022, total: 2390, atlantic: 1784, others: 606, partial: false },
    { year: 2023, total: 6618, atlantic: 6007, others: 611, partial: false },
    { year: 2024, total: 10457, atlantic: 9757, others: 700, partial: false },
    { year: 2025, total: 3090, atlantic: 1906, others: 1184, partial: false },
    { year: 2026, total: 1317, atlantic: 635, others: 682, partial: true },
  ];

  it('porte les neuf bilans 2018–2026, un par édition, le dernier provisoire', () => {
    expect(
      model.toll.map((t) => ({
        year: t.year,
        total: t.total?.value,
        atlantic: t.atlantic?.value,
        others: t.others,
        partial: t.partial,
      })),
    ).toEqual(expected);
  });

  it('calcule « autres routes » par différence, sans jamais dépasser le total', () => {
    for (const t of model.toll) {
      expect(t.atlantic!.value + t.others!).toBe(t.total!.value);
      expect(t.others!).toBeGreaterThanOrEqual(0);
    }
  });

  it('dit les dates d’arrêt : 15 décembre pour 2024 et 2025, 31 mai pour 2026', () => {
    const end = (year: number) => model.toll.find((t) => t.year === year)!.period.end;
    expect(end(2024)).toBe('2024-12-15');
    expect(end(2025)).toBe('2025-12-15');
    expect(end(2026)).toBe('2026-05-31');
  });

  it('refuse une route atlantique sans total, ou supérieure au total', () => {
    const orphan = clone();
    orphan.observations = orphan.observations.filter(
      (o) => !(o.indicateur === IND.toll && o.segment === 'Toutes routes' && o.periode === '2023'),
    );
    expect(validateMigrationsSnapshot(orphan).join('\n')).toMatch(/route atlantique sans total/);

    const above = clone();
    above.observations.find(
      (o) => o.indicateur === IND.toll && o.segment === 'Route atlantique' && o.periode === '2023',
    )!.valeur = 7000;
    expect(validateMigrationsSnapshot(above).join('\n')).toMatch(/route atlantique supérieure/);
  });
});

describe('Bilan humain — OIM / Missing Migrants Project : série indépendante', () => {
  const mmp = buildTollMmp(snapshot.observations);

  it('porte les années entières 2014–2025, sans trou ni doublon, et le dernier cumul 2026', () => {
    expect(mmp.years.map((y) => [y.year, y.value])).toEqual([
      [2014, 29],
      [2015, 82],
      [2016, 169],
      [2017, 1],
      [2018, 43],
      [2019, 202],
      [2020, 877],
      [2021, 1173],
      [2022, 543],
      [2023, 956],
      [2024, 1239],
      [2025, 1214],
    ]);
    expect(mmp.ongoing).toMatchObject({ year: 2026, value: 522, end: '2026-09-30' });
    expect(mmp.ongoing!.obs.idSource).toBe('OIM-MMP-Q3');
  });

  it('date chaque valeur par son édition : 2014–2020 (édition 2024), 2021–2025 (édition 2026)', () => {
    const editionOf = (year: number) => mmp.years.find((y) => y.year === year)!.obs.idSource;
    for (const y of mmp.years)
      expect(editionOf(y.year)).toBe(y.year <= 2020 ? 'OIM-MMP-HIST24' : 'OIM-WA');
    // Une seule valeur par année : aucune année n'est reprise de deux éditions.
    expect(new Set(mmp.years.map((y) => y.year)).size).toBe(mmp.years.length);
  });

  it('conserve le cumul du 30 juin (168) dans l’historique, sans le tracer ni le soustraire', () => {
    expect(mmp.history.map((h) => [h.value, h.obs.periode, h.obs.idSource])).toEqual([
      [168, '1er janv.–30 juin 2026', 'OIM-WA'],
    ]);
    const rows = tollMmpRows(mmp);
    expect(rows).toHaveLength(14);
    expect(rows.filter((r) => r.lecture === TOLL_MMP_READING.retained)).toHaveLength(13);
    expect(rows.at(-1)).toMatchObject({ valeur: 168, lecture: TOLL_MMP_READING.earlier });
    const csv = toCsv(rows, snapshot.sources, snapshot.dateConsolidation).split('\r\n');
    expect(csv[0]!.startsWith('lecture;')).toBe(true);
    expect(csv).toHaveLength(15);
  });

  it('n’est jamais mêlée à Caminando Fronteras', () => {
    const cfSources = new Set(
      model.toll.flatMap((t) => [t.total, t.atlantic]).map((v) => v!.obs.idSource),
    );
    const mmpSources = new Set(tollMmpRows(mmp).map((r) => r.idSource));
    expect([...mmpSources].sort()).toEqual(['OIM-MMP-HIST24', 'OIM-MMP-Q3', 'OIM-WA']);
    expect([...cfSources].some((id) => mmpSources.has(id))).toBe(false);
    // Aucun bilan Caminando Fronteras ne reprend une valeur OIM, et inversement.
    expect(model.toll.every((t) => t.atlantic!.obs.indicateur === IND.toll)).toBe(true);
    expect(tollMmpRows(mmp).every((r) => r.indicateur === IND.tollMmp)).toBe(true);
    // Les chiffres clés de l'ouverture gardent Caminando Fronteras (pas de substitution).
    for (const h of model.headlines) {
      if (h.toll) expect(h.toll.idSource.startsWith('CF')).toBe(true);
    }
  });

  it('refuse deux valeurs pour une année, ou un cumul antérieur plus élevé que le dernier', () => {
    const twice = clone();
    const y2025 = twice.observations.find(
      (o) => o.indicateur === IND.tollMmp && o.periode === '2025',
    )!;
    twice.observations.push({ ...y2025, valeur: 1300 });
    expect(validateMigrationsSnapshot(twice).join('\n')).toMatch(
      /deux valeurs pour une même année/,
    );

    const shrinking = clone();
    shrinking.observations.find(
      (o) => o.indicateur === IND.tollMmp && o.periode === '1er janv.–30 juin 2026',
    )!.valeur = 600;
    expect(validateMigrationsSnapshot(shrinking).join('\n')).toMatch(/cumul antérieur dépasse/);
  });

  it('a ses deux références au catalogue, rattachées à l’OIM', () => {
    const docs = (librarySource as { documents: { id: string; groupe: string; url: string }[] })
      .documents;
    for (const id of ['OIM-WA', 'OIM-MMP-Q3']) {
      const doc = docs.find((d) => d.id === id)!;
      expect(doc.groupe).toBe('OIM');
      expect(doc.url).toMatch(/^https:\/\/dtm\.iom\.int\//);
    }
  });
});
