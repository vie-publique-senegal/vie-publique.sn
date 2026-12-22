#!/usr/bin/env node
/**
 * Pose le schéma électoral (`schema/`) sur l'instance désignée par DIRECTUS_URL.
 *
 *   node directus/elections/scripts/importer-schema.mjs              plan, rien n'est écrit
 *   node directus/elections/scripts/importer-schema.mjs --execute    applique
 *
 * Création seule : ce qui existe déjà est laissé en place, jamais modifié ni supprimé.
 * Relancer la commande est donc sans danger.
 */
import { DOSSIERS_FICHIERS } from './lib/perimetre.mjs';
import { arreter, connecterCible, lireOptions, lireSchema } from './lib/directus.mjs';

const options = lireOptions(['execute', 'hote']);
const api = connecterCible({ ecriture: Boolean(options.execute), hoteConfirme: options.hote });
const { dossiers, collections } = lireSchema();

const [collectionsCible, champsCible, relationsCible, dossiersFichiersCible] = await Promise.all([
  api('GET', '/collections').then((l) => new Set(l.map((c) => c.collection))),
  api('GET', '/fields').then((l) => new Set(l.map((f) => `${f.collection}.${f.field}`))),
  api('GET', '/relations').then((l) => new Set(l.map((r) => `${r.collection}.${r.field}`))),
  api('GET', '/folders?limit=-1&fields=id').then((l) => new Set(l.map((d) => d.id))),
]);

/** Une collection rangée sous une autre (`meta.group`) doit être créée après elle. */
function ordonnerParGroupe(liste) {
  const parNom = new Map(liste.map((c) => [c.collection, c]));
  const ordre = new Set();
  const poser = (collection) => {
    const parent = parNom.get(collection.meta?.group);
    if (parent && !ordre.has(parent)) poser(parent);
    ordre.add(collection);
  };
  liste.forEach(poser);
  return [...ordre];
}

const plan = {
  dossiersFichiers: DOSSIERS_FICHIERS.filter((d) => !dossiersFichiersCible.has(d.id)),
  collections: ordonnerParGroupe([...dossiers, ...collections]).filter(
    (c) => !collectionsCible.has(c.collection),
  ),
  champs: collections
    .filter((c) => collectionsCible.has(c.collection))
    .flatMap((c) => c.fields.map((champ) => ({ collection: c.collection, champ })))
    .filter(({ collection, champ }) => !champsCible.has(`${collection}.${champ.field}`)),
  relations: collections
    .flatMap((c) => c.relations)
    .filter((r) => !relationsCible.has(`${r.collection}.${r.field}`)),
};

for (const d of plan.dossiersFichiers) console.log(`  + dossier de fichiers ${d.name}`);
for (const c of plan.collections) console.log(`  + collection ${c.collection}`);
for (const { collection, champ } of plan.champs)
  console.log(`  + champ ${collection}.${champ.field}`);
console.log(`  + ${plan.relations.length} relation(s)`);

if (!options.execute) {
  console.log("\nPlan seulement, rien n'a été écrit. Relancer avec --execute pour appliquer.");
  process.exit(0);
}

for (const dossier of plan.dossiersFichiers) await api('POST', '/folders', dossier);
for (const { collection, meta, schema, fields } of plan.collections) {
  await api('POST', '/collections', { collection, meta, schema, ...(fields ? { fields } : {}) });
}
for (const { collection, champ } of plan.champs) await api('POST', `/fields/${collection}`, champ);

const refus = [];
for (const relation of plan.relations) {
  try {
    await api('POST', '/relations', relation);
  } catch (erreur) {
    refus.push(`${relation.collection}.${relation.field} : ${erreur.message}`);
  }
}
// Sans cette purge, Directus peut répondre 403 sur les collections neuves.
await api('POST', '/utils/cache/clear?system=true');

if (refus.length > 0) arreter(`${refus.length} relation(s) refusée(s) :\n  ${refus.join('\n  ')}`);
console.log(
  `\n✓ ${plan.collections.length} collections, ${plan.champs.length} champs ajoutés, ` +
    `${plan.relations.length} relations`,
);
