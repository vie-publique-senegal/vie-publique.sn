/**
 * Présentation de la Conférence de Dakar : PDF de secours, capture de chaque écran, planche
 * récapitulative et contrôle des débordements.
 *
 *   npm run migrations:presentation            (serveur local démarré sur le port 3000)
 *
 * Variables : BASE_URL, OUT (dossier de sortie, défaut `tmp/conference-dakar-2026`),
 * SIZES=1920x1080,1366x768,… (la première sert au PDF et à la planche).
 * Sorties (non versionnées) : `presentation-conference-dakar-2026.pdf` (un écran par page),
 * `ecrans-<taille>/NN-<id>.png`, `planche.png`, `presentation-hors-connexion.html` (écrans en
 * images, aucune dépendance au réseau). Sortie non nulle si un écran déborde.
 * Outils de développement : `playwright-core` (Chrome installé), `sharp`.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const PATH = '/migrations/conference-dakar-2026';
const OUT = process.env.OUT || 'tmp/conference-dakar-2026';
const SIZES = (process.env.SIZES || '1920x1080,1366x768,1280x720')
  .split(',')
  .map((s) => s.split('x').map(Number));

const playwright = await import('playwright-core');
const sharp = (await import('sharp')).default;
await mkdir(OUT, { recursive: true });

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
  await page.goto(`${BASE}${PATH}?complet=1`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.deck.is-ready');
  const slides = await page.$$eval('.deck-slide', (nodes) => nodes.map((n) => n.dataset.slide));
  const dir = join(OUT, `ecrans-${width}x${height}`);
  await mkdir(dir, { recursive: true });

  for (const [i, id] of slides.entries()) {
    await page.evaluate((n) => (window.location.hash = `#${n}`), i + 1);
    await page.waitForSelector(`#ecran-${i + 1}.is-current`);
    await page.waitForFunction(
      (n) =>
        [...document.querySelectorAll(`#ecran-${n} img`)].every((img) => img.complete && img.naturalWidth > 0),
      i + 1,
    );
    await page.waitForTimeout(150);
    const file = join(dir, `${String(i + 1).padStart(2, '0')}-${id}.png`);
    await page.screenshot({ path: file });
    if (index === 0) shots.push(file);

    // Débordements : aucun texte ne doit sortir de la toile ni être coupé par son cadre.
    const overflow = await page.evaluate((n) => {
      const slide = document.querySelector(`#ecran-${n} .deck-slide`);
      const box = slide.getBoundingClientRect();
      const out = [];
      for (const el of slide.querySelectorAll('p, h1, h2, li, text, b, i, span, figcaption')) {
        if (!el.textContent.trim() || el.closest('.deck-step.is-off')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) {
          out.push(`${el.tagName.toLowerCase()} « ${el.textContent.trim().slice(0, 40)} »`);
        }
      }
      return out;
    }, i + 1);
    if (overflow.length) failures += 1;
    console.log(
      `${overflow.length ? '✖' : '✔'} ${width}×${height} écran ${i + 1} (${id})${overflow.length ? ` — hors cadre : ${overflow.join(' ; ')}` : ''}`,
    );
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
    const ok = second && last && first && fifth;
    if (!ok) failures += 1;
    console.log(`${ok ? '✔' : '✖'} clavier : PageSuiv, Fin, Début, « 5 + Entrée »`);
  }
  await context.close();
}

// PDF de secours : un écran par page, 16:9.
{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.goto(`${BASE}${PATH}?impression=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => [...document.images].every((img) => img.complete && img.naturalWidth > 0));
  const file = join(OUT, 'presentation-conference-dakar-2026.pdf');
  await page.pdf({ path: file, width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
  console.log(`✔ PDF : ${file}`);
  await context.close();
}

// Planche récapitulative.
{
  const cols = 4;
  const w = 640;
  const h = 360;
  const gap = 16;
  const rows = Math.ceil(shots.length / cols);
  const composite = await Promise.all(
    shots.map(async (file, i) => ({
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
  const { readFile, writeFile } = await import('node:fs/promises');
  const images = await Promise.all(
    shots.map(async (file) => `data:image/png;base64,${(await readFile(file)).toString('base64')}`),
  );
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

await browser.close();
process.exit(failures ? 1 : 0);
