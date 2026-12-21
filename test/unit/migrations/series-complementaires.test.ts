import { describe, expect, it } from 'vitest';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import libraryJson from '../../../app/assets/data/migrations/bibliotheque.json';
import {
  buildMigrationsModel,
  toCsv,
  validateMigrationsSnapshot,
} from '../../../shared/migrations';
import {
  DETECTION_INDICATOR,
  FRONTEX_NATIONALITY_FR,
  FRONTEX_ROUTE_FR,
  TOLL_ZONE_READING,
  departureHistoryRows,
  detectionRows,
  detectionValue,
  detectionYears,
  gapLabel,
  rankDetectionSeries,
  tollZoneLegend,
  tollZoneRows,
} from '../../../shared/migrations-series';
import type { MigrationsSnapshot } from '../../../types/migrations';

const snapshot = snapshotJson as unknown as MigrationsSnapshot;
const model = buildMigrationsModel(snapshot);
const clone = () => structuredClone(snapshot);
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('Frontex — détections annuelles par nationalité (route ouest-africaine)', () => {
  const set = model.frontexNationalities!;
  const senegal = set.series.find((s) => s.sourceLabel === 'Senegal')!;

  it('garde les 61 catégories, de 2009 à 2025, puis janvier – septembre 2026', () => {
    expect(set.series).toHaveLength(61);
    expect(set.years[0]).toBe(2009);
    expect(set.years.at(-1)).toBe(2025);
    expect(set.partial).toEqual({
      year: 2026,
      start: '2026-01-01',
      end: '2026-09-30',
      excluded: ['2026-10'],
    });
  });

  it('retrouve les valeurs de contrôle du Sénégal', () => {
    expect(detectionValue(set, senegal, 2024)).toBe(12877);
    expect(detectionValue(set, senegal, 2025)).toBe(5346);
    expect(detectionValue(set, senegal, 2026)).toBe(1961);
    expect(senegal.focus).toBe(true);
  });

  it('retrouve, année par année, la série mensuelle sénégalaise déjà publiée', () => {
    for (const fy of model.frontex.years.filter((y) => y.complete)) {
      expect(detectionValue(set, senegal, fy.year)).toBe(fy.total);
    }
    // Année en cours : la somme des mois RETENUS (octobre est à confirmer, donc exclu).
    expect(model.frontex.years.at(-1)!.total).toBe(senegal.partial);
  });

  it('conserve « Unknown » et les nationalités non précisées, en gris et jamais en tête', () => {
    const unknown = set.series.filter((s) => s.unknown);
    expect(unknown.map((s) => s.sourceLabel).sort()).toEqual([
      'Unknown',
      'Unspecified sub-Saharan nationals',
    ]);
    const ranked = rankDetectionSeries(set, [2019, 2020, 2021, 2022]);
    expect(ranked[0]!.focus).toBe(true);
    expect(ranked.slice(-2).every((s) => s.unknown)).toBe(true);
  });

  it('traduit chaque libellé sans perdre celui de la source', () => {
    for (const s of set.series) expect(FRONTEX_NATIONALITY_FR[s.sourceLabel]).toBe(s.label);
    expect(new Set(set.series.map((s) => s.label)).size).toBe(61);
    expect(senegal.repere).toContain('« Senegal »');
  });

  it('n’emploie que « détections » : ni personnes, ni arrivées, ni départs', () => {
    const rows = detectionRows(set, [senegal], detectionYears(set).slice(-5));
    expect(rows).toHaveLength(5);
    expect(
      rows.every((r) => r.indicateur === DETECTION_INDICATOR && r.unite === 'détections'),
    ).toBe(true);
    expect(rows.at(-1)).toMatchObject({ periode: 'Janv.–sept. 2026', valeur: 1961 });
    expect(rows.at(-1)!.statut).toContain('octobre 2026 exclu');
    expect(JSON.stringify(rows)).not.toMatch(/personnes|arrivées|départ/i);
  });

  it('refuse un cumul qui écarte un mois sans décision saisie', () => {
    const broken = clone();
    broken.frontex.statuts = [];
    expect(validateMigrationsSnapshot(broken).join('\n')).toContain(
      '2026-10 exclu du cumul sans décision',
    );
  });

  it('refuse une valeur du Sénégal qui ne retrouve plus la série mensuelle', () => {
    const broken = clone();
    broken.frontexNationalites!.lignes.find((l) => l.libelle === 'Senegal')!.valeurs[15] = 12878;
    const errors = validateMigrationsSnapshot(broken).join('\n');
    expect(errors).toContain('2024 : 12878 ≠ somme mensuelle 12877');
    expect(errors).toContain('≠ somme des nationalités');
  });
});

describe('Frontex — détections annuelles par route', () => {
  const set = model.frontexRoutes!;

  it('porte les 13 combinaisons route / type de frontière', () => {
    expect(set.series).toHaveLength(13);
    expect(new Set(set.series.map((s) => s.key)).size).toBe(13);
    for (const s of set.series) {
      expect(FRONTEX_ROUTE_FR[s.sourceLabel.split(' · ')[0]!]).toBeTruthy();
    }
  });

  it('met en avant la seule route du tableau de bord, égale à la somme de ses nationalités', () => {
    const focus = set.series.filter((s) => s.focus);
    expect(focus.map((s) => s.sourceLabel)).toEqual(['Western African Route · Sea']);
    const nat = model.frontexNationalities!;
    nat.years.forEach((year, i) => {
      expect(focus[0]!.values[i]).toBe(sum(nat.series.map((s) => s.values[i]!)));
    });
    expect(focus[0]!.partial).toBe(sum(nat.series.map((s) => s.partial!)));
  });

  it('ne nomme jamais une route comme un pays d’embarquement', () => {
    expect(JSON.stringify(set.series.map((s) => s.label))).not.toMatch(/embarquement|départ/i);
  });
});

describe('Bilan humain — zones de départ (Caminando Fronteras)', () => {
  const zones = model.tollZones!;
  const group = (year: number, list = zones.annual) =>
    list.find((y) => y.year === year)!.groups.find((g) => g.family === 'senegal-gambie')!;

  it('retrouve les totaux publiés de la route atlantique', () => {
    expect(zones.annual.map((y) => [y.year, y.total])).toEqual([
      [2023, 6007],
      [2024, 9757],
      [2025, 1906],
    ]);
    for (const y of zones.annual) expect(sum(y.groups.map((g) => g.value))).toBe(y.total);
    // Les mêmes totaux que le graphique principal, jamais une seconde source.
    for (const y of zones.annual) {
      expect(model.toll.find((t) => t.year === y.year && !t.partial)!.atlantic!.value).toBe(
        y.total,
      );
    }
  });

  it('calcule Sénégal–Gambie par somme en 2023 et 2025, et reprend la valeur combinée de 2024', () => {
    expect(group(2023)).toMatchObject({ value: 4194, computed: true, label: 'Sénégal–Gambie' });
    expect(group(2023).parts.map((p) => [p.zone, p.valeur])).toEqual([
      ['Sénégal', 3176],
      ['Gambie', 1018],
    ]);
    expect(group(2025)).toMatchObject({ value: 331, computed: true });
    expect(group(2024)).toMatchObject({ value: 2127, computed: false, label: 'Sénégal + Gambie' });
    // 2024 : une seule valeur publiée, jamais répartie entre les deux pays.
    expect(group(2024).parts).toHaveLength(1);
  });

  it('garde la ventilation d’origine au tableau et au CSV, avec la lecture de chaque ligne', () => {
    const rows = tollZoneRows(zones.annual, snapshot.bilanZonesDepart!);
    const published = rows.filter((r) => r.lecture === TOLL_ZONE_READING.published);
    expect(published).toHaveLength(12);
    expect(published.filter((r) => r.segment === 'Gambie').map((r) => r.valeur)).toEqual([
      1018, 160,
    ]);
    expect(
      rows.filter((r) => r.lecture === TOLL_ZONE_READING.computed).map((r) => r.valeur),
    ).toEqual([4194, 331]);
    expect(sum(published.map((r) => r.valeur!))).toBe(6007 + 9757 + 1906);
    const csv = toCsv(rows, snapshot.sources, snapshot.dateConsolidation);
    expect(csv.split('\r\n')[0]!.startsWith('lecture;')).toBe(true);
    expect(csv).toContain('Sénégal–Gambie (Sénégal + Gambie)');
    expect(csv).not.toMatch(/drive\.google|docs\.google/);
  });

  it('une zone absente d’une édition n’est pas un zéro', () => {
    expect(zones.annual.find((y) => y.year === 2023)!.groups.map((g) => g.family)).not.toContain(
      'guinee',
    );
    expect(JSON.stringify(snapshot.bilanZonesDepart)).not.toContain('"valeur":0');
  });

  it('tient les bilans janvier – mai à part, 2026 sans ventilation', () => {
    expect(zones.janMay.map((y) => [y.year, y.total, y.unallocated])).toEqual([
      [2024, 4808, false],
      [2025, 1482, false],
      [2026, 635, true],
    ]);
    expect(zones.janMay.at(-1)!.groups).toEqual([]);
    expect(zones.janMay.every((y) => y.end?.endsWith('-05-31'))).toBe(true);
    // Les zones publiées ne sont pas les mêmes d'une édition à l'autre : la légende le dit.
    expect(group(2024, zones.janMay).label).toBe('Sénégal');
    expect(group(2025, zones.janMay).label).toBe('Sénégal + Gambie');
    expect(tollZoneLegend(zones.janMay).map((l) => l.label)).toEqual([
      'Sénégal (2024) · Sénégal + Gambie (2025)',
      'Mauritanie',
      'Guelmin–Dakhla (2024) · Agadir–Dakhla (2025)',
    ]);
    expect(tollZoneLegend(zones.annual)[0]!.label).toBe('Sénégal–Gambie');
    const rows = tollZoneRows(zones.janMay, snapshot.bilanZonesDepart!);
    expect(rows.at(-1)).toMatchObject({ valeur: 635, lecture: TOLL_ZONE_READING.unallocated });
    // Aucune ligne n'additionne un bilan janvier – mai à un bilan annuel.
    expect(rows.some((r) => r.valeur === 4808 + 9757)).toBe(false);
  });

  it('ne touche ni au graphique principal ni à la série de l’OIM', () => {
    expect(model.toll).toHaveLength(9);
    expect(model.tollMmp.ongoing?.value).toBe(522);
  });

  it('refuse une somme de zones qui ne retrouve pas le total publié', () => {
    const broken = clone();
    broken.bilanZonesDepart!.annuel.find(
      (r) => r.annee === 2024 && r.zone === 'Mauritanie',
    )!.valeur = 6830;
    expect(validateMigrationsSnapshot(broken).join('\n')).toContain(
      '2024 : somme des zones 9758 ≠ total publié 9757',
    );
  });

  it('refuse un total qui s’écarte du bilan déjà publié', () => {
    const broken = clone();
    for (const r of broken.bilanZonesDepart!.janvierMai)
      if (r.annee === 2026) r.totalAtlantique = 636;
    expect(validateMigrationsSnapshot(broken).join('\n')).toContain(
      '2026 : total 636 ≠ bilan déjà publié 635',
    );
  });
});

describe('Départs signalés — historique 2020–2023 (OIM)', () => {
  const history = model.departuresHistory!;
  const inRange = (from: string, to: string) =>
    history.periods.filter((p) => p.debut >= from && p.fin <= to);

  it('retrouve les totaux de contrôle de 2022 et de janvier – août 2023', () => {
    const y2022 = inRange('2022-01-01', '2022-12-31');
    expect(y2022).toHaveLength(6);
    expect(sum(y2022.map((p) => p.personnes!))).toBe(2622);
    expect(sum(y2022.map((p) => p.embarcations!))).toBe(38);
    const y2023 = inRange('2023-01-01', '2023-08-31');
    expect(sum(y2023.map((p) => p.personnes!))).toBe(6446);
    expect(sum(y2023.map((p) => p.embarcations!))).toBe(69);
  });

  it('porte des périodes de deux mois, sans doublon, mai – juin 2023 une seule fois', () => {
    expect(history.periods).toHaveLength(15);
    expect(history.periods.filter((p) => p.periode === 'Mai–juin 2023')).toHaveLength(1);
    for (const p of history.periods) {
      const months =
        (Number(p.fin.slice(0, 4)) - Number(p.debut.slice(0, 4))) * 12 +
        Number(p.fin.slice(5, 7)) -
        Number(p.debut.slice(5, 7)) +
        1;
      expect(months).toBe(2);
    }
  });

  it('nomme les intervalles sans bulletin, sans rien y estimer', () => {
    expect(history.gaps.map((g) => gapLabel(g.start, g.end))).toEqual(['Mai – août 2021']);
    expect(history.gaps[0]!.months).toBe(4);
    expect(history.periods.some((p) => p.debut.startsWith('2021-05'))).toBe(false);
  });

  it('reprend novembre – décembre 2020 dans son bulletin d’origine : personnes et embarcations', () => {
    const first = history.periods[0]!;
    expect(first).toMatchObject({
      periode: 'Nov.–déc. 2020',
      personnes: 1725,
      embarcations: 23,
      idSource: 'OIM-ND20',
    });
    expect(
      departureHistoryRows(history).filter((r) => r.periode === 'Nov.–déc. 2020'),
    ).toHaveLength(2);
  });

  it('chaque période renvoie à son propre bulletin : quinze périodes, quinze références', () => {
    expect(new Set(history.periods.map((p) => p.idSource)).size).toBe(15);
    expect(history.periods.find((p) => p.periode === 'Mars–avr. 2021')!.idSource).toBe('OIM-MA21');
    expect(history.periods.find((p) => p.periode === 'Nov.–déc. 2021')!.idSource).toBe('OIM-ND21');
  });

  it('une valeur non publiée reste absente : jamais zéro', () => {
    const partial = clone();
    partial.departsHistoriqueOIM!.lignes[0]!.personnes = null;
    const rows = departureHistoryRows(buildMigrationsModel(partial).departuresHistory!);
    expect(rows.filter((r) => r.periode === 'Nov.–déc. 2020')).toHaveLength(1);
    expect(rows.some((r) => r.valeur === 0)).toBe(false);
  });

  it('ne se verse jamais dans les bulletins récents (carte, profils, cumul)', () => {
    expect(model.departures.map((d) => d.periode)).toEqual([
      'Déc. 2025–janv. 2026',
      'Févr.–mars 2026',
      'Avril–mai 2026',
      'Juin–juillet 2026',
    ]);
    expect(model.placesCumul.persons).toBe(2821);
  });

  it('dit l’état de vérification ligne par ligne, sans publier l’adresse de l’archive', () => {
    const rows = departureHistoryRows(history);
    expect(rows).toHaveLength(30);
    expect(rows.every((r) => r.statut === 'Vérifié dans le document d’origine')).toBe(true);
    expect(JSON.stringify(snapshot.departsHistoriqueOIM)).not.toMatch(/drive\.google|note/);
    expect(toCsv(rows, snapshot.sources, snapshot.dateConsolidation)).not.toMatch(
      /drive\.google|docs\.google/,
    );
  });

  it('une copie non archivée garde sa réserve dans le tableau', () => {
    const unarchived = clone();
    unarchived.departsHistoriqueOIM!.lignes[1]!.archive = false;
    const rows = departureHistoryRows(buildMigrationsModel(unarchived).departuresHistory!);
    expect(rows.filter((r) => r.statut.includes('copie non archivée'))).toHaveLength(2);
  });

  it('refuse une période reprise deux fois ou déjà portée par un bulletin récent', () => {
    const twice = clone();
    twice.departsHistoriqueOIM!.lignes.push({ ...twice.departsHistoriqueOIM!.lignes[13]! });
    expect(validateMigrationsSnapshot(twice).join('\n')).toContain('période en double');
    const recent = clone();
    recent.departsHistoriqueOIM!.lignes.push({
      ...recent.departsHistoriqueOIM!.lignes[14]!,
      debut: '2026-04-01',
      fin: '2026-05-31',
      periode: 'Avr.–mai 2026',
    });
    expect(validateMigrationsSnapshot(recent).join('\n')).toContain(
      'déjà présente dans les départs signalés',
    );
  });
});

describe('Catalogue — références du 21/12/2026', () => {
  const docs = libraryJson.documents as {
    id: string;
    categorie: string;
    indicateurs: string[];
    recupere: boolean;
  }[];
  const doc = (id: string) => docs.find((d) => d.id === id)!;

  it('ajoute les bilans janvier – mai et les bulletins historiques de l’OIM', () => {
    for (const id of ['CF24-JM', 'CF25-JM', 'OIM-ND20', 'OIM-MA21', 'OIM-ND21', 'OIM-MJ23']) {
      expect(doc(id).indicateurs.length).toBeGreaterThan(0);
    }
    expect(docs.filter((d) => /^OIM-[A-Z]{2}2\d$/.test(d.id))).toHaveLength(15);
    expect(docs.filter((d) => /^OIM-[A-Z]{2}2\d$/.test(d.id)).every((d) => d.recupere)).toBe(true);
  });

  it('FRONTEX-CP11 contrôle le fichier détaillé sans l’alimenter', () => {
    expect(doc('FRONTEX-CP11')).toMatchObject({ categorie: 'Communiqué', indicateurs: [] });
    const flag = snapshot.frontex.statuts.find((f) => f.mois === '2026-10')!;
    expect(flag.statut).toBe('a_confirmer');
    expect(flag.references).toContain('FRONTEX-CP11');
    expect(model.frontexNationalities!.partial!.end).toBe('2026-09-30');
  });

  it('ES-NAT24 est une référence de méthode : aucune donnée, aucun graphique', () => {
    expect(doc('ES-NAT24')).toMatchObject({
      categorie: 'Référence méthodologique',
      indicateurs: [],
    });
    expect(JSON.stringify(snapshot).split('ES-NAT24').length - 1).toBe(1);
  });

  it('Jappandal, partenaire du projet, n’est pas une source statistique', () => {
    expect(JSON.stringify(snapshot)).not.toMatch(/jappandal/i);
    expect(JSON.stringify(libraryJson)).not.toMatch(/jappandal/i);
  });

  it('l’instantané reste valide', () => {
    expect(validateMigrationsSnapshot(snapshot)).toEqual([]);
  });
});
