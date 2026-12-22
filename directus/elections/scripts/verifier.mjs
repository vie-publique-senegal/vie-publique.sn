#!/usr/bin/env node
/**
 * Contrôle une installation, sans rien écrire :
 *   1. le schéma en place est identique à `schema/` (propriété par propriété) ;
 *   2. les données de démonstration sont toutes là ;
 *   3. le jeton du site lit chaque collection, et ne peut pas écrire.
 *
 *   node directus/elections/scripts/verifier.mjs     code 1 au moindre écart
 */
import { comparerSchemas } from './lib/comparer.mjs';
import { COLLECTIONS, DOSSIERS } from './lib/perimetre.mjs';
import {
  DOSSIER_DEMO,
  connecterCible,
  creerClient,
  lireJson,
  lireOptions,
  lireSchema,
  lireSchemaDistant,
  lireVariable,
} from './lib/directus.mjs';

lireOptions([]);
const admin = connecterCible({ ecriture: false });
const signaler = (message) => {
  console.error(`✗ ${message}`);
  process.exitCode = 1;
};

console.log('\n1. Schéma');
comparerSchemas(
  lireSchema(),
  await lireSchemaDistant(admin, [...DOSSIERS, ...COLLECTIONS]),
  'dépôt',
  'instance',
);

console.log('\n2. Données de démonstration');
const demo = lireJson(DOSSIER_DEMO, 'donnees.json');
let total = 0;
for (const [collection, lignes] of Object.entries(demo)) {
  const presents = await admin('GET', `/items/${collection}?fields=id&limit=-1`);
  const ids = new Set(presents.map((l) => l.id));
  const absents = lignes.filter((l) => !ids.has(l.id)).length;
  total += lignes.length - absents;
  if (absents > 0) signaler(`${collection} : ${absents} ligne(s) absente(s) sur ${lignes.length}`);
}
console.log(`  ${total} lignes de démonstration présentes`);

console.log('\n3. Accès du site');
const url = lireVariable('DIRECTUS_URL');
const jeton = lireVariable('DIRECTUS_SITE_TOKEN');
const site = creerClient(url, jeton, { lectureSeule: true });
let lisibles = 0;
for (const collection of COLLECTIONS) {
  try {
    await site('GET', `/items/${collection}?limit=1`);
    lisibles += 1;
  } catch (erreur) {
    signaler(`${collection} illisible : ${erreur.message}`);
  }
}
console.log(`  ${lisibles}/${COLLECTIONS.length} collections lisibles`);
const droits = await admin(
  'GET',
  '/permissions?limit=-1&fields=action&filter[policy][name][_eq]=Site%20%C3%A9lectoral%20(lecture)',
);
if (droits.some((d) => d.action !== 'read')) signaler("le jeton du site a des droits d'écriture");

console.log(process.exitCode ? '\n✗ Installation à corriger' : '\n✓ Installation conforme');
