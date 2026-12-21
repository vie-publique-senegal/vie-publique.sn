import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import snapshotJson from '../../../app/assets/data/migrations/snapshot.json';
import { formatNumber } from '../../../shared/format';
import { buildMigrationsModel } from '../../../shared/migrations';
import {
  buildMigrationsExplanations,
  type MigrationsExplanation,
} from '../../../shared/migrations-explain';
import type { MigrationsSnapshot } from '../../../types/migrations';

const snapshot = snapshotJson as unknown as MigrationsSnapshot;
const model = buildMigrationsModel(snapshot);
const root = resolve(__dirname, '../../..');
const explanations = buildMigrationsExplanations(model, snapshot);
const textOf = (e: MigrationsExplanation) =>
  [
    e.resume,
    ...e.chiffres,
    ...e.lecture,
    ...e.limites,
    ...e.questions.flatMap((q) => [q.q, q.r]),
    e.oral,
  ].join('\n');
const allText = Object.values(explanations).map(textOf).join('\n');

describe('Fiches de faits des figures — explications calculées', () => {
  it('aucune valeur n’est écrite dans le module : tout vient du modèle', () => {
    const source = readFileSync(resolve(root, 'shared/migrations-explain.ts'), 'utf8')
      // Les commentaires citent des exemples datés ; seul le code est contrôlé.
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    expect(source.match(/\d{2,}/g) ?? []).toEqual([]);
  });

  it('couvre les figures du tableau de bord et du mode présentation', () => {
    const page = readFileSync(resolve(root, 'app/pages/migrations/index.vue'), 'utf8');
    const ids = [...page.matchAll(/^\s+id="(fig-[a-z-]+)"/gm)].map((m) => m[1]!);
    expect(ids.length).toBeGreaterThan(10);
    for (const id of [...ids, 'fig-carte']) expect(explanations[id], id).toBeDefined();
  });

  it('chaque explication a un résumé, des limites et un texte à dire', () => {
    for (const e of Object.values(explanations)) {
      expect(e.resume.length, e.figure).toBeGreaterThan(40);
      expect(e.limites.length, e.figure).toBeGreaterThan(0);
      expect(e.oral.length, e.figure).toBeGreaterThan(40);
      expect(textOf(e), e.figure).not.toMatch(/undefined|null|NaN|\[object/);
    }
  });

  it('reprend les valeurs de référence de l’instantané', () => {
    const { arrivals, toll, tollMmp, operations } = model;
    expect(explanations['fig-arrivees-annuelles']!.resume).toContain(
      formatNumber(arrivals.latest!.value),
    );
    const lastToll = toll.filter((t) => !t.partial && t.atlantic).at(-1)!;
    expect(explanations['fig-bilan-humain']!.resume).toContain(
      formatNumber(lastToll.atlantic!.value),
    );
    expect(explanations['fig-bilan-humain-oim']!.resume).toContain(
      formatNumber(tollMmp.ongoing!.value),
    );
    expect(explanations['fig-operations']!.resume).toContain(
      formatNumber(operations.persons.at(-1)!.value),
    );
  });

  it('les départs signalés suivent la période choisie et gardent la mise en garde', () => {
    const last = model.departures.at(-1)!;
    const e = explanations['fig-departs-signales']!;
    expect(e.resume).toContain(formatNumber(last.persons!));
    expect(e.limites[0]).toMatch(/ne permet pas de conclure que l’ensemble des départs/);
    const first = model.departures[0]!;
    const other = buildMigrationsExplanations(model, snapshot, { departureKey: first.key });
    expect(other['fig-departs-signales']!.resume).toContain(formatNumber(first.persons!));
    // Premier bulletin : pas de bulletin précédent, donc aucune évolution annoncée.
    expect(textOf(other['fig-departs-signales']!)).not.toMatch(/une (baisse|hausse) de/);
  });

  it('une répartition non publiée est dite telle, avec la période dont elle vient', () => {
    const last = model.departures.at(-1)!;
    if (last.nationalities.length) return;
    expect(explanations['fig-nationalites']!.limites[0]).toMatch(/ne publie pas les nationalités/);
  });

  it('la carte suit sa vue', () => {
    const route = buildMigrationsExplanations(model, snapshot, { mapView: 'route' });
    expect(route['fig-carte']!.limites.join(' ')).toMatch(/schématiques/);
    const events = buildMigrationsExplanations(model, snapshot, { mapView: 'evenements' });
    expect(events['fig-carte']!.limites.join(' ')).toMatch(/pas exhaustive/);
  });

  it('respecte les règles de lecture', () => {
    // Jamais de taux entre l'année en cours des interceptions et une année entière.
    expect(textOf(explanations['fig-operations']!)).not.toMatch(/(hausse|baisse) de \d/);
    // Jamais de taux d'évolution sur le bilan humain, jamais de taux de mortalité.
    for (const id of ['fig-bilan-humain', 'fig-bilan-humain-oim'])
      expect(textOf(explanations[id]!)).not.toMatch(/(hausse|baisse) de \d|taux de mortalité/);
    // Le solde des interpellations n'est jamais dit « Sénégalais ».
    expect(textOf(explanations['fig-operations']!)).not.toMatch(/Sénégalais interpellés/);
    // Caminando Fronteras et OIM : jamais additionnés.
    const sum =
      model.tollMmp.years.at(-1)!.value +
      model.toll.filter((t) => !t.partial && t.atlantic).at(-1)!.atlantic!.value;
    expect(allText).not.toContain(formatNumber(sum));
    // Aucune cause affirmée.
    expect(allText).not.toMatch(/à cause de|en raison de|s’explique par/);
  });
});
