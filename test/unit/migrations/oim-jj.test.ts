/**
 * Bulletin OIM-JJ (DTM / DAMT Sénégal, juin – juillet 2026, publié le 7 décembre 2026) :
 * quatrième période des départs signalés, ventilation par lieu et compléments
 * publiés (événements, incidents, passages en haute mer, recrutements). Ces tests
 * figent ce qui ne doit JAMAIS arriver : double compte, seuil « plus de » perdu,
 * profil démographique inventé, agrégat lu comme un nombre de départs.
 */
import { describe, expect, it } from 'vitest';
import libraryJson from '../../../app/assets/data/migrations/bibliotheque.json';
import mapJson from '../../../app/assets/data/migrations/map.json';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import {
  buildMigrationsModel,
  departureChange,
  latestPublishedProfile,
  placeRows,
  placesCoverage,
  toCsv,
  validateMigrationsSnapshot,
  validateOimComplements,
} from '../../../shared/migrations';
import { parseStatPeriod, shortStatPeriod } from '../../../shared/migrations-periods';
import type { MigrationsLibrary, MigrationsSnapshot } from '../../../types/migrations';

const snapshot = snapshotJson as MigrationsSnapshot;
const library = libraryJson as unknown as MigrationsLibrary;
const model = buildMigrationsModel(snapshot);
const clone = (): MigrationsSnapshot => JSON.parse(JSON.stringify(snapshot));
const PERIODE = 'Juin–juillet 2026';
const PDF =
  'https://dtm.iom.int/sites/g/files/tmzbdl1461/files/reports/DTM%20Senegal_DAMT%20Jun-Jul%202026%20%28FR%29.pdf';
const jj = () => snapshot.complementsOIM.find((c) => c.idSource === 'OIM-JJ')!;

describe('OIM-JJ : source', () => {
  it('existe une seule fois, avec le PDF officiel comme lien public', () => {
    const sources = snapshot.sources.filter((s) => s.id === 'OIM-JJ');
    expect(sources).toHaveLength(1);
    expect(sources[0]!.url.split('#')[0]).toBe(PDF);
    expect(sources[0]!.typePublication).toBe('bulletin');
    expect(model.sources.some((s) => s.id === 'OIM-JJ')).toBe(true);
  });

  it('entre au catalogue avec sa date de publication attestée et la citation de l’éditeur', () => {
    const doc = library.documents.find((d) => d.id === 'OIM-JJ')!;
    expect(doc.publieLe).toBe('7 décembre 2026');
    expect(doc.citation).toBe(
      'Organisation internationale pour les migrations (OIM), Décembre 2026. DTM Outil de surveillance des zones de départ. OIM, Sénégal.',
    );
    expect(doc.limites).toMatch(/indicatives/);
    expect(library.organismes.find((o) => o.id === 'oim')!.documents).toContain('OIM-JJ');
  });
});

describe('OIM-JJ : départs signalés', () => {
  it('ajoute une quatrième période consécutive, sans dupliquer les trois premières', () => {
    const series = model.departures.map((d) => ({
      idSource: d.idSource,
      start: parseStatPeriod(d.periode).start,
      end: parseStatPeriod(d.periode).end,
      boats: d.boats,
      persons: d.persons,
    }));
    expect(series).toEqual([
      { idSource: 'OIM-DJ', start: '2025-12-01', end: '2026-01-31', boats: 5, persons: 712 },
      { idSource: 'OIM-FM', start: '2026-02-01', end: '2026-03-31', boats: 2, persons: 336 },
      { idSource: 'OIM-AM', start: '2026-04-01', end: '2026-05-31', boats: 8, persons: 1295 },
      { idSource: 'OIM-JJ', start: '2026-06-01', end: '2026-07-31', boats: 5, persons: 478 },
    ]);
    // Une seule observation par indicateur et par bulletin.
    const keys = snapshot.observations
      .filter((o) => o.vue === 'Carte' && o.valeur !== null)
      .map((o) => `${o.indicateur}|${o.periode}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('affiche la période en forme courte, sans libellé inventé', () => {
    expect(shortStatPeriod(PERIODE)).toBe('Juin – juil. 2026');
  });

  it('calcule l’évolution entre avril – mai et juin – juillet : −63,1 % et −37,5 %', () => {
    const change = departureChange(model.departures)!;
    expect(change.previous.periode).toBe('Avril–mai 2026');
    expect(change.current.periode).toBe(PERIODE);
    expect(change.personsPct!.toFixed(1)).toBe('-63.1');
    expect(change.boatsPct!.toFixed(1)).toBe('-37.5');
  });

  it('ne compare jamais deux bulletins qui ne se suivent pas', () => {
    const gap = model.departures.filter((d) => d.key !== 'avril-mai-2026');
    expect(departureChange(gap)).toBeNull();
    expect(departureChange(model.departures, 'dec-2025-janv-2026')).toBeNull();
  });
});

describe('OIM-JJ : lieux de départ', () => {
  const period = snapshot.cartesOIM.periodes.find((p) => p.idSource === 'OIM-JJ')!;

  it('garde les trois libellés de la carte du bulletin', () => {
    expect(period.periode).toBe(PERIODE);
    expect(period.lieux.map((l) => [l.lieu, l.pirogues, l.personnes])).toEqual([
      ['Dakar', 2, 173],
      ['Wandié', 1, 150],
      ['Ziguinchor', 2, 155],
    ]);
  });

  it('retrouve le total : 2 + 1 + 2 = 5 embarcations, 173 + 150 + 155 = 478 personnes', () => {
    expect(period.lieux.reduce((a, l) => a + l.pirogues, 0)).toBe(5);
    expect(period.lieux.reduce((a, l) => a + l.personnes, 0)).toBe(478);
  });

  it('ventile le total sans s’y ajouter (aucun double compte dans la période ni le cumul)', () => {
    const departure = model.departures.find((d) => d.idSource === 'OIM-JJ')!;
    expect(departure.persons).toBe(478);
    expect(departure.totalsFromMap).toBe(false);
    // Les lignes du total ne contiennent pas les lieux, et inversement.
    expect(departure.rows.map((r) => r.valeur)).toEqual([478, 5]);
    expect(model.placesCumul.persons).toBe(712 + 336 + 1295 + 478);
    expect(model.placesCumul.boats).toBe(5 + 2 + 8 + 5);
    // Dakar, cité par deux bulletins, est cumulé sous un seul nom.
    const dakar = model.placesCumul.places.find((p) => p.nom === 'Dakar')!;
    expect(dakar.parPeriode.map((h) => h.personnes)).toEqual([90, 173]);
    expect(dakar.personnes).toBe(263);
  });

  it('place Ziguinchor sur une référence, laisse Wandié hors de la carte mais dans le total', () => {
    const zig = period.lieux.find((l) => l.lieu === 'Ziguinchor')!;
    expect(zig).toMatchObject({ placement: 'place', confiance: 'elevee', region: 'Ziguinchor' });
    expect(zig.references.length).toBeGreaterThanOrEqual(2);
    expect(Object.keys(mapJson.senegal.places)).toContain('Ziguinchor');

    const wandie = period.lieux.find((l) => l.lieu === 'Wandié')!;
    expect(wandie).toMatchObject({ placement: 'suspendu', confiance: 'faible', region: 'Fatick' });
    expect(wandie.references).toEqual([]);
    expect(Object.keys(mapJson.senegal.places)).not.toContain('Wandié');

    const coverage = placesCoverage(period.lieux, 'personnes');
    expect(coverage).toEqual({ total: 478, confirme: 328, probable: 0, nonPlace: 150 });
  });

  it('exporte chaque lieu avec la graphie du bulletin et son niveau de localisation', () => {
    const csv = toCsv(placeRows(period, snapshot.cartesOIM.repere), snapshot.sources, '2026-12-18');
    expect(csv).toMatch(/Wandié;Juin–juillet 2026;150;personnes/);
    expect(csv).toMatch(/non placée sur la carte/);
  });
});

describe('OIM-JJ : compléments du bulletin', () => {
  it('garde cinq catégories d’événements qui totalisent 27', () => {
    const { total, categories } = jj().evenements;
    expect(total).toBe(27);
    expect(categories.map((c) => [c.cle, c.nombre])).toEqual([
      ['incident', 13],
      ['recrutement', 6],
      ['depart', 5],
      ['passageHauteMer', 2],
      ['construction', 1],
    ]);
    expect(categories.reduce((a, c) => a + c.nombre, 0)).toBe(total);
  });

  it('range les interceptions dans les incidents : 967 + 616 = 1 583', () => {
    const i = jj().incidents!;
    expect(i).toEqual({
      evenements: 13,
      personnes: 1583,
      interceptions: 8,
      personnesInterceptees: 967,
      personnesTraverseeEchouee: 616,
    });
    expect(i.personnesInterceptees + i.personnesTraverseeEchouee).toBe(i.personnes);
  });

  it('sépare départs et passages en haute mer : 478 + 353 = 831, qui n’est pas un nombre de départs', () => {
    const b = jj();
    const departure = model.departures.find((d) => d.idSource === 'OIM-JJ')!;
    expect(b.passagesHauteMer).toEqual({ embarcations: 2, personnes: 353 });
    expect(departure.persons! + b.passagesHauteMer!.personnes).toBe(b.departsEtPassages!.personnes);
    expect(b.departsEtPassages!.personnes).toBe(831);
    // Ni 353 ni 831 n'entrent dans la série des départs, dans les lieux ou dans une observation.
    expect(model.departures.some((d) => d.persons === 831 || d.persons === 353)).toBe(false);
    expect(snapshot.observations.some((o) => o.valeur === 831 || o.valeur === 353)).toBe(false);
  });

  it('conserve les seuils « plus de » tels que publiés', () => {
    expect(jj().recrutement).toEqual({
      evenements: 6,
      personnes: { operateur: '>', valeur: 1220 },
    });
    expect(jj().preparatifsDepart).toEqual({ personnes: { operateur: '>', valeur: 2187 } });
  });

  it('garde les arrivées citées comme contexte, hors des séries espagnoles', () => {
    const a = jj().arriveesCanaries!;
    expect(a.valeurs).toEqual([
      { periode: 'Juin–juillet 2025', valeur: 592 },
      { periode: 'Juin–juillet 2026', valeur: 1491 },
    ]);
    expect(a.variationPublieePct).toBe(152);
    expect(Math.round(((1491 - 592) / 592) * 100)).toBe(152);
    expect(snapshot.observations.some((o) => [592, 1491].includes(o.valeur ?? -1))).toBe(false);
    expect(model.arrivals.partial!.persons.map((p) => p.value)).toEqual([16807, 29081]);
  });

  it('n’ajoute aucun chiffre aux interceptions des autorités sénégalaises', () => {
    const values = model.operations.persons.map((p) => p.value);
    expect(values).not.toContain(967);
    expect(values).toEqual([5192, 6662, 16287]);
  });

  it('note la méthode : 11 points focaux, couverture partielle', () => {
    expect(jj()).toMatchObject({
      pointsFocaux: 11,
      couverture: 'partielle',
      couvertureLibelle: 'De Saint-Louis à Ziguinchor',
    });
  });
});

describe('OIM-JJ : profils démographiques', () => {
  it('n’invente ni nationalité, ni sexe, ni âge pour juin – juillet', () => {
    expect(jj().profils).toEqual({ nationalite: false, sexe: false, age: false });
    const departure = model.departures.find((d) => d.idSource === 'OIM-JJ')!;
    expect(departure.nationalities).toEqual([]);
    expect(departure.sexAge).toEqual([]);
    expect(snapshot.observations.filter((o) => o.periode === PERIODE && o.unite === '%')).toEqual(
      [],
    );
    expect(model.sexAge.map((p) => p.periode)).not.toContain(PERIODE);
  });

  it('montre la dernière répartition réellement publiée, avec sa propre période', () => {
    const nat = latestPublishedProfile(model.departures, 'juin-juillet-2026', 'nationalities')!;
    const hfe = latestPublishedProfile(model.departures, 'juin-juillet-2026', 'sexAge')!;
    expect(nat.periode).toBe('Avril–mai 2026');
    expect(hfe.periode).toBe('Avril–mai 2026');
    // Le total de l'anneau est celui de la période de la répartition, pas 478.
    expect(hfe.persons).toBe(1295);
    // Un bulletin plus ancien sans nationalités ne prend jamais celles d'un bulletin suivant.
    expect(latestPublishedProfile(model.departures, 'dec-2025-janv-2026', 'nationalities')).toBe(
      null,
    );
  });
});

describe('Profils de décembre 2025 – janvier 2026 (OIM-DJ) : deux graphiques indépendants', () => {
  const dj = () => model.departures.find((d) => d.key === 'dec-2025-janv-2026')!;
  it('publie hommes / femmes / enfants (p. 1) : 84 / 14 / 2', () => {
    const shares = Object.fromEntries(dj().sexAge.map((s) => [s.label, s.value]));
    expect(shares).toEqual({ Hommes: 84, Femmes: 14, Enfants: 2 });
    const rows = snapshot.observations.filter(
      (o) => o.idSource === 'OIM-DJ' && o.indicateur === 'Sexe / âge selon catégories OIM',
    );
    expect(rows.map((o) => o.repere)).toEqual(['p. 1', 'p. 1', 'p. 1']);
  });
  it('ne publie aucune nationalité, sans que cela retire sa répartition par sexe / âge', () => {
    expect(dj().nationalities).toEqual([]);
    // Graphique « Hommes, femmes et enfants » : la période choisie elle-même.
    expect(latestPublishedProfile(model.departures, dj().key, 'sexAge')?.key).toBe(dj().key);
    // Graphique « Nationalités » : rien (jamais emprunté à un bulletin suivant).
    expect(latestPublishedProfile(model.departures, dj().key, 'nationalities')).toBe(null);
    // L'évolution des profils garde la période de décembre – janvier.
    expect(model.sexAge.map((p) => p.periode)).toContain(dj().periode);
  });
  it('chaque bulletin garde ses propres répartitions, choisies séparément', () => {
    const from = (key: string, pick: 'nationalities' | 'sexAge') =>
      latestPublishedProfile(model.departures, key, pick)?.key ?? null;
    expect(
      model.departures.map((d) => [d.key, from(d.key, 'nationalities'), from(d.key, 'sexAge')]),
    ).toEqual([
      ['dec-2025-janv-2026', null, 'dec-2025-janv-2026'],
      ['fevr-mars-2026', 'fevr-mars-2026', 'fevr-mars-2026'],
      ['avril-mai-2026', 'avril-mai-2026', 'avril-mai-2026'],
      ['juin-juillet-2026', 'avril-mai-2026', 'avril-mai-2026'],
    ]);
  });
});

describe('OIM-JJ : contrôles à l’import', () => {
  it('l’instantané publié passe la validation', () => {
    expect(validateMigrationsSnapshot(snapshot)).toEqual([]);
  });

  it('refuse des catégories qui ne totalisent pas 27', () => {
    const bad = clone();
    bad.complementsOIM[0]!.evenements.categories[0]!.nombre = 14;
    expect(validateOimComplements(bad).join(' ')).toMatch(/somme des catégories/);
  });

  it('refuse des sous-ensembles d’incidents qui dépassent le total', () => {
    const bad = clone();
    bad.complementsOIM[0]!.incidents!.personnesInterceptees = 1000;
    expect(validateOimComplements(bad).join(' ')).toMatch(/sous-ensembles des incidents/);
  });

  it('refuse un agrégat départs + haute mer qui ne retrouve pas 831', () => {
    const bad = clone();
    bad.complementsOIM[0]!.departsEtPassages!.personnes = 832;
    expect(validateOimComplements(bad).join(' ')).toMatch(/haute mer ≠ 832/);
  });

  it('refuse un profil inventé pour un bulletin qui n’en publie pas', () => {
    const bad = clone();
    const model = bad.observations.find((o) => o.indicateur === 'Sexe / âge selon catégories OIM')!;
    bad.observations.push({ ...model, periode: PERIODE, idSource: 'OIM-JJ' });
    expect(validateOimComplements(bad).join(' ')).toMatch(/sexe \/ âge incohérents/);
  });

  it('refuse un qualificatif inconnu et un bulletin en double', () => {
    const bad = clone();
    bad.complementsOIM[0]!.recrutement!.personnes.operateur = '≈' as '>';
    bad.complementsOIM.push(bad.complementsOIM[0]!);
    const errors = validateOimComplements(bad).join(' ');
    expect(errors).toMatch(/qualificatif « ≈ »/);
    expect(errors).toMatch(/bulletin en double/);
  });
});
