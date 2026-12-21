/**
 * Présentation de la Conférence de Dakar : capture de chaque écran (et de chaque vue d'un
 * écran qui en a plusieurs), PDF de secours, planche, version hors connexion et contrôles.
 *
 *   npm run migrations:presentation            (serveur local démarré sur le port 3000)
 *
 * Les écrans de données sont de VRAIES pages de l'Observatoire dans un cadre : hors
 * connexion elles n'existent pas, d'où ces captures fidèles (PDF et HTML autonome).
 *
 * Variables : BASE_URL, OUT (dossier de sortie, défaut `tmp/conference-dakar-2026`),
 * SIZES=1920x1080,1366x768 (la première sert au PDF, à la planche et aux captures de
 * secours), PORTRAITS=1 (annuaire net : seulement quand la rédaction a confirmé
 * l'autorisation de projection ; par défaut les portraits sont floutés, à l'écran comme
 * dans les fichiers). Les captures de secours vont dans
 * `public/migrations-media/conference/secours/` (versionnées : le site les affiche quand une
 * page réelle ne se charge pas).
 * Sorties (non versionnées) : `presentation-conference-dakar-2026.pdf` (une vue par page),
 * `ecrans-<taille>/NN-<id>[-vue].png`, `planche.png`, `presentation-hors-connexion.html`.
 * Sortie non nulle si un écran rédigé déborde, si un cadre ne s'affiche pas ou si le clavier
 * ne répond pas. Outils de développement : `playwright-core` (Chrome installé), `sharp`.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const PATH = '/migrations/conference-dakar-2026';
const OUT = process.env.OUT || 'tmp/conference-dakar-2026';
const SIZES = (process.env.SIZES || '1920x1080,1366x768')
  .split(',')
  .map((s) => s.split('x').map(Number));

/** PORTRAITS=1 : annuaire net (autorisation de projection confirmée par la rédaction). */
const CLEAR = process.env.PORTRAITS === '1';
/** Captures de secours servies par le site : affichées si une page réelle ne se charge pas. */
const FALLBACK = 'public/migrations-media/conference/secours';

const playwright = await import('playwright-core');
const sharp = (await import('sharp')).default;
await mkdir(OUT, { recursive: true });
await mkdir(FALLBACK, { recursive: true });

const browser = await playwright.chromium.launch({ channel: 'chrome' });
let failures = 0;
const shots = [];

for (const [index, [width, height]] of SIZES.entries()) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${BASE}${PATH}?complet=1${CLEAR ? '&portraits=1' : ''}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('.deck.is-ready');
  // Les commandes qui suivent la souris n'ont pas leur place sur une capture.
  await page.addStyleTag({ content: '.deck-controls{display:none!important}' });
  const slides = await page.$$eval('.deck-slide', (nodes) => nodes.map((n) => n.dataset.slide));
  const dir = join(OUT, `ecrans-${width}x${height}`);
  await mkdir(dir, { recursive: true });

  for (const [i, id] of slides.entries()) {
    await page.evaluate((n) => (window.location.hash = `#${n}`), i + 1);
    await page.waitForSelector(`#ecran-${i + 1}.is-current`);
    const views = Math.max(1, await page.locator(`#ecran-${i + 1} .deck-views button`).count());
    const embedded = (await page.locator(`#ecran-${i + 1} .deck-embed`).count()) > 0;
    for (let view = 0; view < views; view += 1) {
      if (view) await page.locator(`#ecran-${i + 1} .deck-views button`).nth(view).click();
      // Cadres : la page réelle doit être chargée et mise dans l'état voulu.
      let framed = true;
      if (embedded) {
        framed = await page
          .waitForFunction(
            (n) =>
              [...document.querySelectorAll(`#ecran-${n} .deck-embed`)].every((e) =>
                e.classList.contains('is-ready'),
              ),
            i + 1,
            { timeout: 60000 },
          )
          .then(() => true, () => false);
        await page.waitForTimeout(view ? 1500 : 3500);
      }
      await page.waitForFunction(
        (n) =>
          [...document.querySelectorAll(`#ecran-${n} img`)].every((img) => img.complete && img.naturalWidth > 0),
        i + 1,
        { timeout: 120000 },
      );
      await page.waitForTimeout(200);
      const name = `${String(i + 1).padStart(2, '0')}-${id}${view ? `-${view + 1}` : ''}`;
      const file = join(dir, `${name}.png`);
      await page.screenshot({ path: file });
      if (index === 0) shots.push({ file, id, name });
      // Capture de secours de la page montrée (jamais de portraits nets dans les fichiers du site).
      if (index === 0 && embedded && framed && !(CLEAR && id === 'visages')) {
        const main = page.locator(`#ecran-${i + 1} .deck-body > .deck-embed`);
        if (await main.count()) {
          const png = await main.screenshot();
          await sharp(png)
            .jpeg({ quality: 82 })
            .toFile(join(FALLBACK, `${id}${view ? `-${view + 1}` : ''}.jpg`));
        }
      }

      // Débordements des écrans rédigés : aucun texte ne sort de la toile. (Le contenu d'un
      // cadre est une page du site : elle a ses propres contrôles.)
      const overflow = await page.evaluate((n) => {
        const slide = document.querySelector(`#ecran-${n} .deck-slide`);
        const box = slide.getBoundingClientRect();
        const out = [];
        for (const el of slide.querySelectorAll('p, h1, h2, h3, li, dt, dd, th, td, b, span, figcaption')) {
          if (!el.textContent.trim() || el.closest('.deck-step.is-off, .sr-only')) continue;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) {
            out.push(`${el.tagName.toLowerCase()} « ${el.textContent.trim().slice(0, 40)} »`);
          }
        }
        return out;
      }, i + 1);
      const bad = overflow.length || !framed;
      if (bad) failures += 1;
      console.log(
        `${bad ? '✖' : '✔'} ${width}×${height} ${name}${embedded ? ' (page réelle)' : ''}${framed ? '' : ' — cadre non affiché'}${overflow.length ? ` — hors cadre : ${overflow.join(' ; ')}` : ''}`,
      );
    }
  }
  const scroll = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth > window.innerWidth,
    y: document.documentElement.scrollHeight > window.innerHeight,
  }));
  if (scroll.x || scroll.y) failures += 1;
  console.log(`${scroll.x || scroll.y ? '✖' : '✔'} ${width}×${height} aucun défilement`);
  if (errors.length) {
    failures += 1;
    console.log(`✖ erreurs JavaScript : ${errors.join(' | ')}`);
  }

  if (index === 0) {
    // Navigation au clavier, comme une télécommande de présentation.
    await page.evaluate(() => (window.location.hash = '#1'));
    await page.waitForSelector('#ecran-1.is-current');
    await page.keyboard.press('PageDown');
    const second = await page.$('#ecran-2.is-current');
    await page.keyboard.press('End');
    const last = await page.$(`#ecran-${slides.length}.is-current`);
    await page.keyboard.press('Home');
    const first = await page.$('#ecran-1.is-current');
    await page.keyboard.type('5');
    await page.keyboard.press('Enter');
    const fifth = await page.$('#ecran-5.is-current');
    // Une touche frappée DANS la page montrée change quand même d'écran.
    await page.keyboard.type('3');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#ecran-3.is-current .deck-embed.is-ready', { timeout: 60000 });
    const inner = await (await page.$('#ecran-3 iframe')).contentFrame();
    await inner.evaluate(() => {
      window.focus();
      document.querySelector('button')?.focus();
    });
    await page.keyboard.press('PageDown');
    const fromFrame = await page
      .waitForSelector('#ecran-4.is-current', { timeout: 3000 })
      .catch(() => null);
    const ok = second && last && first && fifth && fromFrame;
    if (!ok) failures += 1;
    console.log(
      `${ok ? '✔' : '✖'} clavier : PageSuiv, Fin, Début, « 5 + Entrée », PageSuiv depuis une page montrée`,
    );
  }
  await context.close();
}

const { writeFile } = await import('node:fs/promises');

// Fichiers qui circulent (PDF, HTML autonome) : l'annuaire y est celui de la projection,
// donc flouté tant que PORTRAITS=1 n'est pas demandé.
const published = shots.map(({ file }) => file);
const images = await Promise.all(
  published.map(async (file) => {
    const jpeg = await sharp(file).jpeg({ quality: 88 }).toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
  }),
);

// PDF de secours : une vue par page, 16:9.
{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  await page.setContent(
    `<style>@page{size:1920px 1080px;margin:0}body{margin:0}img{display:block;width:1920px;height:1080px;break-after:page}</style>${images.map((src) => `<img src="${src}">`).join('')}`,
    { waitUntil: 'load' },
  );
  const file = join(OUT, 'presentation-conference-dakar-2026.pdf');
  await page.pdf({ path: file, width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
  console.log(`✔ PDF : ${file}`);
  await context.close();
}

// Planche récapitulative.
{
  const cols = 5;
  const w = 576;
  const h = 324;
  const gap = 16;
  const rows = Math.ceil(shots.length / cols);
  const composite = await Promise.all(
    shots.map(async ({ file }, i) => ({
      input: await sharp(file).resize(w, h).toBuffer(),
      left: gap + (i % cols) * (w + gap),
      top: gap + Math.floor(i / cols) * (h + gap),
    })),
  );
  const file = join(OUT, 'planche.png');
  await sharp({
    create: {
      width: gap + cols * (w + gap),
      height: gap + rows * (h + gap),
      channels: 3,
      background: '#03111a',
    },
  })
    .composite(composite)
    .png()
    .toFile(file);
  console.log(`✔ Planche : ${file}`);
}

// Version HTML autonome (hors connexion) : les écrans en images, navigation au clavier.
{
  const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Observatoire des migrations — Conférence de Dakar (hors connexion)</title>
<style>html,body{margin:0;height:100%;background:#03111a;overflow:hidden}img{position:fixed;inset:0;width:100%;height:100%;object-fit:contain;display:none}img.on{display:block}
p{position:fixed;right:12px;bottom:8px;margin:0;font:12px sans-serif;color:#9fb4bd;opacity:.6}</style>
${images.map((src, i) => `<img alt="Écran ${i + 1}" src="${src}"${i ? '' : ' class="on"'}>`).join('')}
<p>← → · F : plein écran · numéro + Entrée</p>
<script>var s=[].slice.call(document.images),i=0,d='';function go(n){i=Math.max(0,Math.min(s.length-1,n));s.forEach(function(e,k){e.className=k===i?'on':''});location.hash=i+1}
go((parseInt(location.hash.slice(1),10)||1)-1);
addEventListener('keydown',function(e){var k=e.key;if(/^\\d$/.test(k)){d+=k;return}
if(k==='Enter'&&d){go(+d-1);d='';return}
if(['ArrowRight','ArrowDown','PageDown',' ','Enter'].indexOf(k)>=0)go(i+1);
else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].indexOf(k)>=0)go(i-1);
else if(k==='Home')go(0);else if(k==='End')go(s.length-1);
else if(k==='f'||k==='F'||k==='F5'){e.preventDefault();document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}});
addEventListener('click',function(e){go(i+(e.clientX<innerWidth/3?-1:1))});</script></html>`;
  const file = join(OUT, 'presentation-hors-connexion.html');
  await writeFile(file, html);
  console.log(`✔ HTML autonome : ${file}`);
}

// Panne simulée : les pages du site refusées dans les cadres → la capture de secours
// s'affiche, l'écran n'est jamais blanc et le clavier répond toujours.
{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.route('**/*', (route) => {
    const request = route.request();
    return request.isNavigationRequest() && request.frame().parentFrame() ? route.abort() : route.continue();
  });
  await page.goto(`${BASE}${PATH}#3`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('#ecran-3.is-current');
  const shown = await page
    .waitForFunction(
      () => {
        const img = document.querySelector('#ecran-3 .deck-embed-fallback');
        return img && img.complete && img.naturalWidth > 0;
      },
      null,
      { timeout: 30000 },
    )
    .then(() => true, () => false);
  const badge = await page.waitForSelector('#ecran-3 .deck-embed-wait.is-badge', { timeout: 20000 }).catch(() => null);
  await page.keyboard.press('PageDown');
  const moved = await page.waitForSelector('#ecran-4.is-current', { timeout: 3000 }).catch(() => null);
  await page.screenshot({ path: join(OUT, 'panne-simulee.png') });
  const ok = shown && badge && moved;
  if (!ok) failures += 1;
  console.log(`${ok ? '✔' : '✖'} panne simulée : capture de secours affichée, mention visible, clavier actif`);
  await context.close();
}

// Version hors connexion, ouverte SANS réseau : toutes les images présentes, clavier actif.
{
  const { resolve } = await import('node:path');
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, offline: true });
  const page = await context.newPage();
  await page.goto(`file://${resolve(OUT, 'presentation-hors-connexion.html')}`);
  const count = await page.evaluate(() => document.images.length);
  const loaded = await page.evaluate(() => [...document.images].every((img) => img.complete && img.naturalWidth > 0));
  await page.keyboard.press('End');
  const end = await page.evaluate(() => location.hash);
  await page.keyboard.type('12');
  await page.keyboard.press('Enter');
  const twelve = await page.evaluate(() => location.hash);
  const ok = loaded && count === shots.length && end === `#${count}` && twelve === '#12';
  if (!ok) failures += 1;
  console.log(`${ok ? '✔' : '✖'} hors connexion, réseau coupé : ${count} images chargées, Fin et « 12 + Entrée »`);
  await context.close();
}

await browser.close();
process.exit(failures ? 1 : 0);
