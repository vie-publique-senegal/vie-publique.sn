#!/usr/bin/env node
/**
 * Charge le jeu de démonstration (`demo/`) sur l'instance désignée par DIRECTUS_URL.
 *
 *   node directus/elections/scripts/importer-demo.mjs              plan, rien n'est écrit
 *   node directus/elections/scripts/importer-demo.mjs --execute    applique
 *
 * Relançable : les lignes déjà posées (reconnues à leur identifiant) sont laissées en place.
 * Refuse de mélanger la démonstration à de vraies élections.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DOSSIER_DEMO, arreter, connecterCible, lireJson, lireOptions } from './lib/directus.mjs';

const options = lireOptions(['execute', 'hote']);
const api = connecterCible({ ecriture: Boolean(options.execute), hoteConfirme: options.hote });
const demo = lireJson(DOSSIER_DEMO, 'donnees.json');
const fichiers = lireJson(DOSSIER_DEMO, 'fichiers.json');

const idsDemo = new Set(demo.elections.map((e) => e.id));
const etrangeres = (await api('GET', '/items/elections?fields=id,name&limit=-1')).filter(
  (e) => !idsDemo.has(e.id),
);
if (etrangeres.length > 0) {
  arreter(
    `L'instance contient déjà de vraies élections (« ${etrangeres[0].name} ») : import refusé.`,
  );
}

const plan = [];
for (const [collection, lignes] of Object.entries(demo)) {
  const presents = await api('GET', `/items/${collection}?fields=id&limit=-1`);
  const ids = new Set(presents.map((l) => l.id));
  const aCreer = lignes.filter((l) => !ids.has(l.id));
  plan.push({ collection, aCreer });
  console.log(`  + ${collection} : ${aCreer.length} à créer sur ${lignes.length}`);
}
const fichiersPresents = new Set((await api('GET', '/files?fields=id&limit=-1')).map((f) => f.id));
const fichiersACreer = fichiers.filter((f) => !fichiersPresents.has(f.id));
console.log(`  + fichiers : ${fichiersACreer.length} à créer sur ${fichiers.length}`);

if (!options.execute) {
  console.log("\nPlan seulement, rien n'a été écrit. Relancer avec --execute pour appliquer.");
  process.exit(0);
}

for (const { id, fichier, title } of fichiersACreer) {
  const formulaire = new FormData();
  formulaire.append('id', id);
  formulaire.append('title', title);
  const contenu = readFileSync(path.join(DOSSIER_DEMO, 'fichiers', fichier));
  const type = fichier.endsWith('.pdf') ? 'application/pdf' : 'image/png';
  formulaire.append('file', new Blob([contenu], { type }), fichier);
  await api('POST', '/files', formulaire);
}

for (const { collection, aCreer } of plan) {
  if (aCreer.length === 0) continue;
  // La tête de liste est un candidat, créé après sa coalition : rattachée en fin d'import.
  const lignes =
    collection === 'election_coalition'
      ? aCreer.map((ligne) => ({ ...ligne, head_of_list: null }))
      : aCreer;
  await api('POST', `/items/${collection}`, lignes);
}

const coalitions = await api('GET', '/items/election_coalition?fields=id,head_of_list&limit=-1');
const sansTete = new Set(coalitions.filter((c) => c.head_of_list === null).map((c) => c.id));
for (const { id, head_of_list } of demo.election_coalition.filter((c) => sansTete.has(c.id))) {
  await api('PATCH', `/items/election_coalition/${id}`, { head_of_list });
}
await api('POST', '/utils/cache/clear');

console.log(`\n✓ ${plan.reduce((n, p) => n + p.aCreer.length, 0)} lignes créées`);
