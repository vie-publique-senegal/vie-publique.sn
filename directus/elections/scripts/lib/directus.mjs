/**
 * Socle commun des scripts : configuration, garde-fou sur la cible, appels à l'API.
 * Aucune dépendance : Node.js 22 suffit.
 *
 * Configuration lue dans l'environnement, puis dans `directus/elections/.env`.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DOSSIER_SCHEMA = path.join(RACINE, 'schema');
export const DOSSIER_DEMO = path.join(RACINE, 'demo');
/** Dossiers d'affichage de Directus : regroupés dans un fichier, car « Documents » et
 * « documents » se confondraient sur un disque insensible à la casse (Windows, macOS). */
export const FICHIER_DOSSIERS = '_dossiers.json';

const HOTES_LOCAUX = new Set(['localhost', '127.0.0.1', '[::1]']);

export function arreter(message) {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

function chargerEnv() {
  let contenu;
  try {
    contenu = readFileSync(path.join(RACINE, '.env'), 'utf8');
  } catch (erreur) {
    if (erreur.code === 'ENOENT') return;
    throw erreur;
  }
  for (const ligne of contenu.split(/\r?\n/)) {
    const trouve = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(ligne);
    if (!trouve) continue;
    process.env[trouve[1]] ??= trouve[2].replace(/^(["'])(.*)\1$/, '$2');
  }
}

export function lireVariable(nom) {
  chargerEnv();
  const valeur = process.env[nom];
  if (!valeur) arreter(`Variable ${nom} absente : copier .env.example en .env.`);
  return valeur;
}

/** Lit les options `--nom` ou `--nom=valeur`, et refuse toute option inconnue. */
export function lireOptions(connues) {
  const options = {};
  for (const argument of process.argv.slice(2)) {
    const [nom, ...reste] = argument.replace(/^--/, '').split('=');
    if (!argument.startsWith('--') || !connues.includes(nom)) {
      arreter(
        `Option inconnue : ${argument}. Options : ${connues.map((o) => `--${o}`).join(', ')}`,
      );
    }
    options[nom] = reste.length > 0 ? reste.join('=') : true;
  }
  return options;
}

/** Client minimal. En `lectureSeule`, toute méthode autre que GET est refusée. */
export function creerClient(url, jeton, { lectureSeule = false } = {}) {
  const base = url.replace(/\/+$/, '');
  return async function api(methode, chemin, corps) {
    if (lectureSeule && methode !== 'GET')
      throw new Error(`Écriture refusée : ${methode} ${chemin}`);
    const formulaire = corps instanceof FormData;
    const reponse = await fetch(`${base}${chemin}`, {
      method: methode,
      headers: {
        Authorization: `Bearer ${jeton}`,
        ...(corps && !formulaire ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(corps ? { body: formulaire ? corps : JSON.stringify(corps) } : {}),
    });
    const texte = await reponse.text();
    if (!reponse.ok) {
      const erreur = new Error(`${methode} ${chemin} → ${reponse.status} ${texte}`);
      erreur.statut = reponse.status;
      throw erreur;
    }
    return texte ? JSON.parse(texte).data : null;
  };
}

/**
 * Connexion à la cible des imports, avec le jeton d'administration.
 * Écrire ailleurs que sur la machine locale exige `--hote=<nom d'hôte>` : la cible est
 * alors nommée explicitement, jamais devinée depuis un `.env` oublié.
 */
export function connecterCible({ ecriture, hoteConfirme }) {
  const url = lireVariable('DIRECTUS_URL');
  const { hostname } = new URL(url);
  console.log(`Cible : ${url}`);
  if (ecriture && !HOTES_LOCAUX.has(hostname) && hoteConfirme !== hostname) {
    arreter(`Cible distante : ajouter --hote=${hostname} pour confirmer l'écriture.`);
  }
  return creerClient(url, lireVariable('DIRECTUS_ADMIN_TOKEN'), { lectureSeule: !ecriture });
}

export function lireJson(dossier, fichier) {
  return JSON.parse(readFileSync(path.join(dossier, fichier), 'utf8'));
}

/** Schéma versionné : les dossiers d'affichage d'abord, puis les collections. */
export function lireSchema() {
  const collections = readdirSync(DOSSIER_SCHEMA)
    .filter((f) => f.endsWith('.json') && f !== FICHIER_DOSSIERS)
    .sort()
    .map((f) => lireJson(DOSSIER_SCHEMA, f));
  return { dossiers: lireJson(DOSSIER_SCHEMA, FICHIER_DOSSIERS), collections };
}

// ---------------------------------------------------------------------------
// Forme versionnée : sans ce qui est propre à une base (ids internes, contraintes SQL)
// ---------------------------------------------------------------------------

const sans = (objet, ...cles) =>
  Object.fromEntries(Object.entries(objet).filter(([cle]) => !cles.includes(cle)));

export function nettoyerCollection({ collection, meta, schema }) {
  return { collection, meta, schema: schema ? { name: schema.name } : null };
}

export function nettoyerChamp({ field, type, meta, schema }) {
  return {
    field,
    type,
    meta: sans(meta ?? {}, 'id'),
    // Les clés étrangères sont posées par les relations, jamais par les champs.
    schema: schema
      ? sans(schema, 'foreign_key_table', 'foreign_key_column', 'foreign_key_schema')
      : null,
  };
}

export function nettoyerRelation({ collection, field, related_collection, meta, schema }) {
  return {
    collection,
    field,
    related_collection,
    // Une relation peut n'exister qu'en base, sans métadonnées Directus : garder `null`.
    meta: meta ? sans(meta, 'id') : null,
    schema: schema ? { on_update: schema.on_update, on_delete: schema.on_delete } : null,
  };
}

/** Lit sur une instance les collections nommées, sous la même forme que les fichiers versionnés. */
export async function lireSchemaDistant(api, noms) {
  const [collections, champs, relations] = await Promise.all([
    api('GET', '/collections'),
    api('GET', '/fields'),
    api('GET', '/relations'),
  ]);
  const retenues = collections.filter((c) => noms.includes(c.collection));
  return {
    dossiers: retenues.filter((c) => !c.schema).map(nettoyerCollection),
    collections: retenues
      .filter((c) => c.schema)
      .map((c) => ({
        ...nettoyerCollection(c),
        fields: champs
          .filter((f) => f.collection === c.collection)
          .sort((a, b) => (a.meta?.sort ?? 0) - (b.meta?.sort ?? 0) || (a.field < b.field ? -1 : 1))
          .map(nettoyerChamp),
        relations: relations
          .filter((r) => r.collection === c.collection)
          .sort((a, b) => (a.field < b.field ? -1 : 1))
          .map(nettoyerRelation),
      })),
  };
}
