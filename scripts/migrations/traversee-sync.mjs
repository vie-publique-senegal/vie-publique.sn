/**
 * La Traversée : copie le récit immersif (dépôt voisin `migration-la-traversee`, dossier
 * `dist/`) dans `public/migrations-media/traversee/`, d'où la page `/migrations/traversee`
 * le montre dans un cadre. Le dépôt voisin reste la source : ne rien retoucher dans la copie.
 *
 *   npm run migrations:traversee                 dépôt voisin `../migration-la-traversee`
 *   npm run migrations:traversee -- <dossier>    autre emplacement du dépôt
 *
 * Doc : docs/modules/migrations/la-traversee.md (« Intégration à l'essai »).
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = resolve(process.argv[2] ?? join(root, '..', 'migration-la-traversee'));
const from = join(repo, 'dist');
const to = join(root, 'public', 'migrations-media', 'traversee');

if (!existsSync(join(from, 'index.html'))) {
  console.error(`Récit introuvable : ${from}/index.html`);
  process.exit(1);
}

rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
cpSync(from, to, { recursive: true, filter: (src) => !/(^|\/)\.[^/]+$/.test(src) });

let files = 0;
let bytes = 0;
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else {
      files += 1;
      bytes += stat.size;
    }
  }
};
walk(to);
console.log(
  `La Traversée : ${files} fichiers, ${(bytes / 1e6).toFixed(1)} Mo → public/migrations-media/traversee/`,
);
