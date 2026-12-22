import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Row = Record<string, unknown> & { id: number };
interface Relation {
  collection: string;
  field: string;
  related_collection: string;
}

const root = 'directus/elections';
const readJson = (path: string) => JSON.parse(readFileSync(`${root}/${path}`, 'utf8'));
const demo = readJson('demo/donnees.json') as Record<string, Row[]>;
const schemas = readdirSync(`${root}/schema`)
  .filter((file) => file !== '_dossiers.json')
  .map((file) => readJson(`schema/${file}`)) as {
  collection: string;
  fields: { field: string }[];
  relations: Relation[];
}[];

const rows = (collection: string) => demo[collection] ?? [];
const sum = (list: Row[], field: string) =>
  list.reduce((total, row) => total + Number(row[field] ?? 0), 0);

describe('jeu de démonstration électoral', () => {
  it('ne contient que des champs du schéma publié', () => {
    for (const [collection, list] of Object.entries(demo)) {
      const fields = schemas.find((s) => s.collection === collection)?.fields.map((f) => f.field);
      expect(fields, collection).toBeDefined();
      for (const row of list) expect(fields).toEqual(expect.arrayContaining(Object.keys(row)));
    }
  });

  it('ne désigne que des lignes présentes dans la démonstration', () => {
    for (const { collection, field, related_collection } of schemas.flatMap((s) => s.relations)) {
      if (related_collection.startsWith('directus_')) continue;
      const ids = new Set(rows(related_collection).map((row) => row.id));
      for (const row of rows(collection)) {
        if (row[field] == null) continue;
        expect(ids.has(row[field] as number), `${collection}.${field} ${row.id}`).toBe(true);
      }
    }
  });

  it('fournit tous les fichiers désignés par les données', () => {
    const files = readJson('demo/fichiers.json') as { id: string; fichier: string }[];
    for (const { fichier } of files) {
      expect(existsSync(`${root}/demo/fichiers/${fichier}`), fichier).toBe(true);
    }
    const ids = new Set(files.map((file) => file.id));
    for (const { collection, field, related_collection } of schemas.flatMap((s) => s.relations)) {
      if (related_collection !== 'directus_files') continue;
      for (const row of rows(collection)) {
        if (row[field] != null) expect(ids.has(row[field] as string)).toBe(true);
      }
    }
  });

  it('a des slugs uniques par collection', () => {
    for (const [collection, list] of Object.entries(demo)) {
      const slugs = list.map((row) => row.slug).filter(Boolean);
      expect(new Set(slugs).size, collection).toBe(slugs.length);
    }
  });

  it('a des résultats qui somment, de la circonscription au total du scrutin', () => {
    for (const election of rows('elections')) {
      const results = rows('election_constituency_results').filter(
        (r) => r.election === election.id,
      );
      expect(sum(results, 'voters')).toBe(election.registered_voters);
      expect(sum(results, 'valid_votes')).toBe(election.valid_votes);
      expect(sum(rows('election_polling_stations'), 'voters')).toBe(election.registered_voters);

      for (const result of results) {
        const ranking = rows('election_constituency_coalition_results').filter(
          (r) => r.result === result.id,
        );
        const [round1, round2] = [1, 2].map((n) => ranking.filter((r) => r.round === n));
        expect(sum(round1 ?? [], 'votes')).toBe(result.valid_votes);
        expect(sum(round2 ?? [], 'votes')).toBe(result.round_2_valid_votes ?? 0);
      }

      const lists = rows('election_electoral_lists').filter((l) => l.election === election.id);
      const coalitionIds = new Set(lists.map((l) => l.coalition));
      const coalitions = rows('election_coalition').filter((c) => coalitionIds.has(c.id));
      expect(sum(coalitions, 'voix')).toBe(election.valid_votes);
    }
  });

  it('a autant de personnes élues que de sièges aux législatives', () => {
    const seats =
      sum(rows('election_coalition'), 'sieges') +
      sum(rows('election_coalition'), 'sieges_departement');
    expect(seats).toBe(13);
    expect(rows('election_candidates').filter((c) => c.is_elected)).toHaveLength(seats);
  });
});
