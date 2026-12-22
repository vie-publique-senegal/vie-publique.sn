#!/usr/bin/env node
/**
 * Crée l'accès en lecture seule utilisé par le site : politique, rôle et utilisateur à
 * jeton statique (DIRECTUS_SITE_TOKEN). Couvre toutes les collections du périmètre, tables
 * de jonction comprises : sans elles, Directus retire les relations sans signaler d'erreur.
 *
 *   node directus/elections/scripts/creer-acces-site.mjs --execute
 *
 * Ouvre aussi la lecture publique des fichiers, comme en production : le site affiche images
 * et PDF par `/cms/<id>`, qui interroge Directus sans jeton. Ne rien y déposer de confidentiel.
 *
 * Relançable : complète les droits manquants, sans rien retirer.
 */
import { COLLECTIONS } from './lib/perimetre.mjs';
import { connecterCible, lireOptions, lireVariable } from './lib/directus.mjs';

const NOM = 'Site électoral (lecture)';
const EMAIL = 'site-elections@example.com';

const options = lireOptions(['execute', 'hote']);
const api = connecterCible({ ecriture: Boolean(options.execute), hoteConfirme: options.hote });
const jeton = lireVariable('DIRECTUS_SITE_TOKEN');
const premier = async (chemin, champ, valeur) =>
  (await api('GET', `${chemin}?limit=1&filter[${champ}][_eq]=${encodeURIComponent(valeur)}`))[0];

const lisibles = [...COLLECTIONS, 'directus_files'];
let politique = await premier('/policies', 'name', NOM);
const droits = politique
  ? await api('GET', `/permissions?limit=-1&filter[policy][_eq]=${politique.id}`)
  : [];
const manquants = lisibles.filter(
  (c) => !droits.some((d) => d.collection === c && d.action === 'read'),
);
// La politique publique de Directus est celle rattachée ni à un rôle, ni à un utilisateur.
const [accesPublic] = await api('GET', '/access?limit=1&filter[role][_null]=true&filter[user][_null]=true');
const fichiersPublics = await api(
  'GET',
  `/permissions?filter[policy][_eq]=${accesPublic.policy}&filter[collection][_eq]=directus_files&filter[action][_eq]=read`,
);
let role = await premier('/roles', 'name', NOM);
const utilisateur = await premier('/users', 'email', EMAIL);

console.log(`  politique : ${politique ? 'en place' : 'à créer'}`);
console.log(`  rôle : ${role ? 'en place' : 'à créer'}`);
console.log(`  utilisateur : ${utilisateur ? 'en place' : 'à créer'}`);
console.log(`  droits de lecture à ajouter : ${manquants.length}`);
console.log(`  lecture publique des fichiers : ${fichiersPublics.length ? 'en place' : 'à ouvrir'}`);
if (!options.execute) {
  console.log("\nPlan seulement, rien n'a été écrit. Relancer avec --execute pour appliquer.");
  process.exit(0);
}

politique ??= await api('POST', '/policies', {
  name: NOM,
  icon: 'visibility',
  admin_access: false,
  app_access: false,
});
if (manquants.length > 0) {
  await api(
    'POST',
    '/permissions',
    manquants.map((collection) => ({
      policy: politique.id,
      collection,
      action: 'read',
      fields: ['*'],
      permissions: {},
      validation: {},
    })),
  );
}
if (fichiersPublics.length === 0) {
  await api('POST', '/permissions', {
    policy: accesPublic.policy,
    collection: 'directus_files',
    action: 'read',
    fields: ['*'],
    permissions: {},
    validation: {},
  });
}
role ??= await api('POST', '/roles', { name: NOM, policies: [{ policy: politique.id }] });
if (utilisateur) await api('PATCH', `/users/${utilisateur.id}`, { token: jeton, role: role.id });
else {
  await api('POST', '/users', {
    email: EMAIL,
    first_name: 'Site',
    last_name: 'électoral',
    role: role.id,
    status: 'active',
    token: jeton,
  });
}
await api('POST', '/utils/cache/clear?system=true');
console.log('\n✓ Accès en lecture prêt : reporter DIRECTUS_SITE_TOKEN dans NUXT_CMS_API_KEY.');
