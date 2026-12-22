#!/usr/bin/env node
/**
 * Régénère `schema/` depuis une instance de référence (chez Vie Publique : la production).
 * Lecture seule : n'envoie que des requêtes GET. Réservé aux mainteneurs du projet.
 *
 *   SOURCE_URL=https://… SOURCE_TOKEN=… node directus/elections/scripts/exporter-schema.mjs
 *   … --verifier   compare sans rien écrire ; code 1 au moindre écart
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  DOSSIER_SCHEMA,
  FICHIER_DOSSIERS,
  creerClient,
  lireOptions,
  lireSchema,
  lireSchemaDistant,
  lireVariable,
} from './lib/directus.mjs';
import { comparerSchemas } from './lib/comparer.mjs';
import { COLLECTIONS, DOSSIERS } from './lib/perimetre.mjs';

const options = lireOptions(['verifier']);
const url = lireVariable('SOURCE_URL');
const api = creerClient(url, lireVariable('SOURCE_TOKEN'), { lectureSeule: true });
console.log(`Source : ${url} (lecture seule)`);

const noms = [...DOSSIERS, ...COLLECTIONS];
const schema = await lireSchemaDistant(api, noms);
const lues = [...schema.dossiers, ...schema.collections].map((c) => c.collection);
const absentes = noms.filter((nom) => !lues.includes(nom));
if (absentes.length > 0) {
  console.error(`✗ Collections introuvables sur la source : ${absentes.join(', ')}`);
  process.exit(1);
}

if (options.verifier) {
  comparerSchemas(lireSchema(), schema, 'dépôt', 'source');
} else {
  const ecrire = (fichier, contenu) =>
    writeFileSync(path.join(DOSSIER_SCHEMA, fichier), `${JSON.stringify(contenu, null, 2)}\n`);
  ecrire(FICHIER_DOSSIERS, schema.dossiers);
  for (const collection of schema.collections) ecrire(`${collection.collection}.json`, collection);
  const total = (cle) => schema.collections.reduce((n, c) => n + c[cle].length, 0);
  console.log(
    `✓ ${schema.collections.length} collections, ${total('fields')} champs, ${total('relations')} relations`,
  );
  console.log('Mise en forme : npx prettier --write directus/elections/schema');
}
