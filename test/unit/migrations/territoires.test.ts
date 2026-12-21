import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import mapJson from '../../../app/assets/data/migrations/map.json';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import territoriesJson from '../../../app/assets/data/migrations/territoires.json';
import {
  buildTerritories,
  departureZones,
  isDepartureZone,
  territoryReliability,
  type TerritoriesSource,
} from '../../../shared/migrations-territories';
import type { MigrationsTerritories } from '../../../types/migrations';

const root = join(__dirname, '../../..');
const read = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const source = read('scripts/migrations/source/territoires.json') as TerritoriesSource;
const registry = read('scripts/migrations/source/lieux.json');
const territories = territoriesJson as unknown as MigrationsTerritories;
const catalogue = (snapshotJson as unknown as { sources: never[] }).sources;

const observation = {
  nature: 'depart',
  date: '2026-11-12',
  dateLibelle: '12 novembre 2026',
  texte: 'Une pirogue est partie de la localité.',
  limites: null,
  source: {
    type: 'agence',
    organisme: 'Agence',
    titre: 'Dépêche',
    url: 'https://exemple.sn/depeche',
    publieLe: '2026-11-12',
  },
};
const one = (patch: Record<string, unknown>, cle = 'saint-louis') =>
  buildTerritories(
    {
      controleLe: '2026-12-20',
      territoires: [{ cle, observations: [{ ...observation, ...patch }] }],
    } as unknown as TerritoriesSource,
    registry,
    catalogue,
  );

describe('zones documentées hors des cartes chiffrées de l’OIM', () => {
  it('le fichier public est celui que produit la source', () => {
    const built = buildTerritories(source, registry, catalogue);
    expect(built.errors).toEqual([]);
    expect(built.data).toEqual(territories);
  });

  it('aucune observation ne porte de valeur additionnable', () => {
    for (const territory of territories.territoires)
      for (const o of territory.observations) {
        expect(Object.keys(o).sort()).toEqual(
          ['date', 'dateLibelle', 'limites', 'nature', 'source', 'texte'].sort(),
        );
        expect(Object.values(o).some((v) => typeof v === 'number')).toBe(false);
      }
  });

  it('chaque localité est placée sur la carte, au centre référencé de la localité', () => {
    const placed = new Set(
      Object.keys((mapJson as unknown as { senegal: { places: object } }).senegal.places),
    );
    for (const territory of territories.territoires) {
      expect(placed.has(territory.cle), territory.nom).toBe(true);
      expect(['elevee', 'moyenne']).toContain(territory.confiance);
    }
  });

  it('ne publie ni coordonnée, ni lien interne, ni adresse électronique', () => {
    const text = JSON.stringify(territories);
    expect(text).not.toMatch(/"lat"|"lon"|google\.com|@[a-z0-9-]+\.[a-z]{2,}/i);
    for (const territory of territories.territoires)
      for (const o of territory.observations) expect(o.source.url).toMatch(/^https:\/\//);
  });

  it('un secours, un naufrage ou une résidence ne font pas une zone de départ', () => {
    for (const nature of ['secours', 'naufrage', 'residence', 'terrain']) {
      const { data, errors } = one({ nature });
      expect(errors).toEqual([]);
      expect(isDepartureZone(data.territoires[0]!)).toBe(false);
      expect(departureZones(data)).toEqual([]);
      expect(territoryReliability(data.territoires[0]!)).toBe(
        'Aucune source ne situe ici un départ',
      );
    }
    expect(isDepartureZone(one({}).data.territoires[0]!)).toBe(true);
  });

  it('Saint-Louis : le secours des 310 personnes reste un secours', () => {
    const saintLouis = territories.territoires.find((t) => t.nom === 'Saint-Louis')!;
    const rescue = saintLouis.observations.find((o) => o.texte.includes('310'))!;
    expect(rescue.nature).toBe('secours');
    expect(rescue.limites).toMatch(/lieu de départ/);
    expect(saintLouis.observations.some((o) => o.source.type === 'organisation')).toBe(true);
  });

  it('une zone seulement citée par la presse est dite telle', () => {
    const ngor = territories.territoires.find((t) => t.nom === 'Ngor')!;
    expect(territoryReliability(ngor)).toBe('Citée comme zone de départ par la presse, à recouper');
  });

  it('refuse une localité non placée, une nature inconnue, un lien interne', () => {
    expect(one({}, 'Wandié').errors.join(' ')).toMatch(/Wandié/);
    expect(one({}, 'inconnue').errors.length).toBeGreaterThan(0);
    expect(one({ nature: 'rumeur' }).errors.length).toBeGreaterThan(0);
    expect(one({ date: 'novembre' }).errors.length).toBeGreaterThan(0);
    expect(one({ texte: '' }).errors.length).toBeGreaterThan(0);
    expect(
      one({ source: { ...observation.source, url: 'https://drive.google.com/file/d/x' } }).errors
        .length,
    ).toBeGreaterThan(0);
    expect(
      one({ source: { ...observation.source, url: 'http://exemple.sn' } }).errors.length,
    ).toBeGreaterThan(0);
  });

  it('les cumuls de l’OIM ne changent pas : 2 821 personnes, 20 embarcations', () => {
    const { periodes } = read('scripts/migrations/source/annexe-v2.json').cartesOIM as {
      periodes: [string, string, [string, number, number][]][];
    };
    const rows = periodes.flatMap((p) => p[2]);
    expect(periodes.length).toBe(4);
    expect(rows.reduce((sum, r) => sum + r[2], 0)).toBe(2821);
    expect(rows.reduce((sum, r) => sum + r[1], 0)).toBe(20);
    const quantified = new Set(rows.map((r) => r[0]));
    for (const name of ['Saint-Louis', 'Kayar', 'Mbour', 'Yoff', 'Kafountine'])
      expect(quantified.has(name)).toBe(false);
  });
});
