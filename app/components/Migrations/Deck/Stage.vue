<script setup lang="ts">
import type { ConferenceSlide } from '~/config/migrations-conference';

/**
 * Scène de projection du support de conférence de l'Observatoire.
 *
 * Chaque écran est dessiné sur une toile FIXE de 1 920 × 1 080 px, puis mise à l'échelle
 * de la fenêtre : le rendu est identique sur un portable 1 366 × 768 et un vidéoprojecteur
 * 1 080p. Deux sortes d'écrans :
 *   - `embed` : une VRAIE page de l'Observatoire dans un cadre (`MigrationsDeckEmbed`),
 *     avec une vue par étape (figure au premier plan, section, page entière) ;
 *   - rédigé : le slot qui porte l'`id` de l'écran (il reçoit `step` et `active`).
 * Sur un téléphone tenu droit, les écrans s'empilent et les cadres deviennent des liens.
 *
 * Clavier et télécommande : → PageSuiv Espace Entrée = suivant ; ← PagePréc Retour arrière
 * = précédent ; Début / Fin ; un numéro puis Entrée = écran précis ; F (ou F5) = plein
 * écran ; S ou Échap = sommaire ; B ou « . » = écran noir ; R = recharger la page montrée
 * (retour à son état d'origine). Les mêmes touches frappées dans un cadre sont rendues à la
 * scène, sauf celles qui servent à la page (Espace, Entrée, Échap, ↑ ↓). Aucune
 * progression automatique.
 */
const props = defineProps<{
  slides: ConferenceSlide[];
  parts: readonly { numero: number; label: string }[];
  /** Nom court affiché en tête de chaque écran. */
  brand: string;
  /** Libellé des intervenants d'un écran (sommaire). */
  speakersOf: (slide: ConferenceSlide) => string;
}>();

const WIDTH = 1920;
const HEIGHT = 1080;
const ALL_STEPS = 99;

const route = useRoute();
/** `?complet=1` : apparitions progressives déjà toutes affichées (captures de contrôle). */
const complete = computed(() => route.query.complet === '1');

const index = ref(0);
const step = ref(0);
const scale = ref(1);
const stacked = ref(false);
const ready = ref(false);
const summary = ref(false);
const black = ref(false);
const controls = ref(false);
const fullscreen = ref(false);
const root = ref<HTMLElement | null>(null);

const total = computed(() => props.slides.length);
const current = computed(() => props.slides[index.value]!);
/** `?portraits=1` : annuaire net et fiches ouvrables — seulement quand la rédaction a confirmé l'autorisation de projection. */
const clearPortraits = computed(() => route.query.portraits === '1');
/** Capture de secours d'une vue (produite par `npm run migrations:presentation`). */
const fallbackOf = (slide: ConferenceSlide, view: number) =>
  slide.embed?.anonymous && clearPortraits.value
    ? undefined // jamais de capture nette de portraits dans les fichiers du site
    : `/migrations-media/conference/secours/${slide.id}${view ? `-${view + 1}` : ''}.jpg`;
const reload = ref(0);
const piled = computed(() => stacked.value);
const viewsOf = (slide: ConferenceSlide) => slide.embed?.views ?? [];
const stepsOf = (slide: ConferenceSlide) =>
  slide.embed ? Math.max(0, viewsOf(slide).length - 1) : (slide.steps ?? 0);
/** Étape d'un écran : la sienne s'il est à l'écran, la dernière s'il est passé. */
const stepAt = (i: number) =>
  i === index.value ? step.value : i < index.value ? stepsOf(props.slides[i]!) : 0;
const viewAt = (i: number) => viewsOf(props.slides[i]!)[stepAt(i)];
/** Un cadre n'est chargé que pour l'écran courant et ses deux voisins. */
const loads = (i: number) => ready.value && !piled.value && Math.abs(i - index.value) <= 1;

function writeHash() {
  if (!import.meta.client || piled.value) return;
  history.replaceState(history.state, '', `#${index.value + 1}`);
}
function go(target: number, atEnd = false) {
  const next = Math.min(total.value - 1, Math.max(0, target));
  index.value = next;
  step.value = atEnd ? stepsOf(props.slides[next]!) : 0;
  summary.value = false;
  black.value = false;
  writeHash();
}
function forward() {
  if (step.value < stepsOf(current.value)) step.value += 1;
  else if (index.value < total.value - 1) go(index.value + 1);
}
function back() {
  if (step.value > 0) step.value -= 1;
  else if (index.value > 0) go(index.value - 1, true);
}
function readHash() {
  const wanted = Number.parseInt(window.location.hash.replace('#', ''), 10);
  if (Number.isFinite(wanted) && wanted >= 1 && wanted <= total.value) {
    index.value = wanted - 1;
    step.value = 0;
  }
}

function fit() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  // Téléphone tenu droit : une scène 16:9 y serait minuscule, on empile les écrans.
  stacked.value = w < 900 && h > w;
  scale.value = stacked.value ? w / WIDTH : Math.min(w / WIDTH, h / HEIGHT);
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await (root.value ?? document.documentElement).requestFullscreen();
  } catch {
    // Plein écran refusé (navigateur intégré, iPhone) : la présentation reste utilisable.
  }
}

let digits = '';
let digitsTimer: ReturnType<typeof setTimeout> | undefined;
/** `embedded` : touche frappée dans un cadre. Rend `true` si la scène l'a prise. */
function onKey(event: KeyboardEvent, embedded = false): boolean {
  if (piled.value || event.metaKey || event.ctrlKey || event.altKey) return false;
  const key = event.key;
  if (/^\d$/.test(key)) {
    digits += key;
    clearTimeout(digitsTimer);
    digitsTimer = setTimeout(() => (digits = ''), 1800);
    return true;
  }
  if (key === 'Enter' && digits) {
    go(Number(digits) - 1);
    digits = '';
    return true;
  }
  // Dans un cadre, ces touches servent à la page montrée (boutons, défilement, fermeture).
  if (embedded && [' ', 'Enter', 'Escape', 'ArrowUp', 'ArrowDown', 'Backspace'].includes(key))
    return false;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
    case 'PageDown':
    case ' ':
    case 'Enter':
    case 'n':
      forward();
      return true;
    case 'ArrowLeft':
    case 'ArrowUp':
    case 'PageUp':
    case 'Backspace':
    case 'p':
      back();
      return true;
    case 'Home':
      go(0);
      return true;
    case 'End':
      go(total.value - 1);
      return true;
    case 'f':
    case 'F':
    case 'F5':
      toggleFullscreen();
      return true;
    case 's':
    case 'S':
    case 'g':
      summary.value = !summary.value;
      return true;
    case 'Escape':
      // En plein écran, le navigateur traite Échap lui-même (sortie du plein écran).
      if (summary.value || black.value) {
        summary.value = false;
        black.value = false;
      } else if (!document.fullscreenElement) summary.value = true;
      return true;
    case 'b':
    case 'B':
    case '.':
      black.value = !black.value;
      return true;
    case 'r':
    case 'R':
      reload.value += 1;
      return true;
  }
  return false;
}
const onWindowKey = (event: KeyboardEvent) => {
  if (onKey(event)) event.preventDefault();
};
provide('deckKey', (event: KeyboardEvent) => onKey(event, true));

let controlsTimer: ReturnType<typeof setTimeout> | undefined;
function wake() {
  controls.value = true;
  clearTimeout(controlsTimer);
  controlsTimer = setTimeout(() => (controls.value = false), 2600);
}

// Glissement du doigt (tablette, téléphone tenu couché).
let touchX: number | null = null;
function onTouchStart(event: TouchEvent) {
  touchX = event.touches.length === 1 ? event.touches[0]!.clientX : null;
}
function onTouchEnd(event: TouchEvent) {
  if (touchX === null || piled.value) return;
  const dx = event.changedTouches[0]!.clientX - touchX;
  touchX = null;
  if (Math.abs(dx) < 60) return wake();
  if (dx < 0) forward();
  else back();
}

const onFullscreen = () => (fullscreen.value = !!document.fullscreenElement);

onMounted(() => {
  fit();
  readHash();
  ready.value = true;
  window.addEventListener('resize', fit);
  window.addEventListener('keydown', onWindowKey);
  window.addEventListener('hashchange', readHash);
  document.addEventListener('fullscreenchange', onFullscreen);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', fit);
  window.removeEventListener('keydown', onWindowKey);
  window.removeEventListener('hashchange', readHash);
  document.removeEventListener('fullscreenchange', onFullscreen);
  clearTimeout(controlsTimer);
  clearTimeout(digitsTimer);
});

const partLabel = (numero: number) => props.parts.find((p) => p.numero === numero)?.label ?? '';
</script>

<template>
  <div
    ref="root"
    class="deck"
    :class="{ 'is-ready': ready, 'is-piled': piled, 'is-controls': controls }"
    :style="{ '--deck-scale': scale }"
    @mousemove="wake"
    @touchstart.passive="onTouchStart"
    @touchend.passive="onTouchEnd"
  >
    <div class="deck-viewport">
      <section
        v-for="(slide, i) in slides"
        :id="`ecran-${i + 1}`"
        :key="slide.id"
        class="deck-frame"
        :class="{ 'is-current': i === index, 'is-past': i < index }"
        :aria-hidden="!piled && i !== index ? 'true' : undefined"
        :aria-label="`Écran ${i + 1} sur ${total} : ${slide.title}`"
      >
        <div class="deck-slide" :class="`is-${slide.tone}`" :data-slide="slide.id">
          <!-- Bandeau : celui de l'Observatoire (bleu nuit), le même sur tous les écrans -->
          <header v-if="slide.part" class="deck-top">
            <span class="deck-brand">
              <MigrationsLogo :size="30" />
              {{ brand }}
            </span>
            <span class="deck-top-title">{{ slide.title }}</span>
            <span v-if="viewsOf(slide).length > 1" class="deck-views">
              <button
                v-for="(view, v) in viewsOf(slide)"
                :key="view.label"
                type="button"
                :class="{ 'is-on': v === stepAt(i) }"
                :tabindex="i === index ? undefined : -1"
                @click="step = v"
              >
                {{ view.label }}
              </button>
            </span>
            <ol class="deck-parts" aria-hidden="true">
              <li v-for="p in parts" :key="p.numero" :class="{ 'is-on': p.numero === slide.part }">
                <span>{{ p.numero }}</span>
                <em>{{ p.label }}</em>
              </li>
            </ol>
            <span class="deck-folio" aria-hidden="true"
              >{{ i + 1 }}<i>/ {{ total }}</i></span
            >
          </header>
          <div class="deck-body">
            <template v-if="slide.embed">
              <!-- Téléphone tenu droit : pas de cadre, un lien vers la page réelle -->
              <p v-if="piled" class="deck-embed-link">
                <b>{{ slide.title }}</b>
                <a :href="slide.embed.src">Ouvrir cette page de l’Observatoire</a>
              </p>
              <MigrationsDeckEmbed
                v-else
                :src="slide.embed.src"
                :title="slide.title"
                :figure="viewAt(i)?.figure"
                :anchor="viewAt(i)?.anchor"
                :full-map="viewAt(i)?.fullMap"
                :zoom="viewAt(i)?.zoom"
                :anonymous="slide.embed.anonymous && !clearPortraits"
                :fallback="fallbackOf(slide, stepAt(i))"
                :load="loads(i)"
                :reload="i === index ? reload : 0"
              />
            </template>
            <slot
              v-else
              :name="slide.id"
              :slide="slide"
              :step="piled || complete ? ALL_STEPS : stepAt(i)"
              :active="piled || i === index"
              :near="loads(i)"
            />
          </div>
          <!-- Note de lecture d'un écran de données : une ligne, sous la page montrée -->
          <footer v-if="$slots[`note-${slide.id}`]" class="deck-note">
            <slot :name="`note-${slide.id}`" :view="viewAt(i)" />
          </footer>
        </div>
      </section>
    </div>

    <!-- Écran noir (touche B) : l'attention revient à l'intervenant -->
    <div v-if="black && !piled" class="deck-black" @click="black = false" />

    <!-- Sommaire : accès direct à un écran -->
    <div v-if="summary && !piled" class="deck-summary" role="dialog" aria-label="Sommaire">
      <div class="deck-summary-box">
        <p class="deck-summary-title">Sommaire</p>
        <ol>
          <li v-for="(slide, i) in slides" :key="slide.id">
            <button type="button" :class="{ 'is-on': i === index }" @click="go(i)">
              <span class="n">{{ i + 1 }}</span>
              <span class="t">{{ slide.title }}</span>
              <span class="p">
                {{ slide.part ? partLabel(slide.part) : 'Ouverture' }} · {{ speakersOf(slide) }}
              </span>
            </button>
          </li>
        </ol>
        <p class="deck-summary-help">
          → suivant · ← précédent · numéro + Entrée : écran précis · F : plein écran · B : écran
          noir · R : recharger la page montrée · S : sommaire
        </p>
      </div>
    </div>

    <!-- Commandes discrètes : visibles au mouvement de la souris seulement -->
    <nav v-if="!piled" class="deck-controls" aria-label="Navigation dans la présentation">
      <button type="button" title="Revenir au début (touche Début)" @click="go(0)">⏮</button>
      <button type="button" title="Écran précédent (←)" :disabled="index === 0" @click="back">
        ‹
      </button>
      <button type="button" class="count" title="Sommaire (S)" @click="summary = !summary">
        {{ index + 1 }} / {{ total }}
      </button>
      <button
        type="button"
        title="Écran suivant (→)"
        :disabled="index === total - 1 && step >= stepsOf(current)"
        @click="forward"
      >
        ›
      </button>
      <button
        v-if="current.embed"
        type="button"
        title="Recharger la page montrée (R)"
        @click="reload += 1"
      >
        ↺
      </button>
      <button
        type="button"
        :title="fullscreen ? 'Quitter le plein écran (Échap)' : 'Plein écran (F)'"
        @click="toggleFullscreen"
      >
        {{ fullscreen ? '⤡' : '⤢' }}
      </button>
    </nav>
  </div>
</template>

<style>
/* Styles non « scoped » : préfixe `deck-` partout. Couleurs et polices = celles de
   l'Observatoire (`--obs-*` dans app/layouts/migrations.vue, que cette page sans layout ne
   charge pas) : fond blanc, encre, bleu nuit là où le tableau de bord est sombre. */
.deck {
  --navy: #071d2b;
  --petrol: #103747;
  --turquoise: #52d6c1;
  --sand: #ebc77d;
  --sand-soft: #faf5e9;
  --teal: #0b6b60;
  --data: #00897b;
  --unknown: #a7b1b7;
  /* Variables lues par le symbole de l'Observatoire (MigrationsLogo). */
  --obs-accent: var(--turquoise);
  --obs-sand: var(--sand);
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #03111a;
  color: #fff;
  opacity: 0;
}
.deck.is-ready {
  opacity: 1;
}
.deck-viewport {
  position: absolute;
  inset: 0;
}
.deck-frame {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 1920px;
  height: 1080px;
  margin: -540px 0 0 -960px;
  transform: scale(var(--deck-scale));
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.3s ease,
    visibility 0s linear 0.3s;
}
.deck-frame.is-current {
  opacity: 1;
  visibility: visible;
  transition:
    opacity 0.3s ease,
    visibility 0s;
}

/* ── Un écran ── */
.deck-slide {
  --ink: #102532;
  --ink-2: #41535e;
  --ink-3: #5f717b;
  --rule: #dde5e8;
  --surface: #fff;
  --surface-2: #f3f7f8;
  --accent: var(--teal);
  display: flex;
  flex-direction: column;
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background: var(--surface);
  color: var(--ink);
  font-size: 30px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}
.deck-slide.is-dark {
  --ink: #fff;
  --ink-2: #c9d8de;
  --ink-3: #9fb4bd;
  --rule: rgba(255, 255, 255, 0.16);
  --surface: var(--navy);
  --surface-2: var(--petrol);
  --accent: var(--turquoise);
  --data: var(--turquoise);
}
/* Bandeau : l'en-tête de l'Observatoire, bleu nuit sur tous les écrans. */
.deck-top {
  flex: none;
  display: flex;
  align-items: center;
  gap: 28px;
  height: 68px;
  padding: 0 40px;
  background: var(--navy);
  border-bottom: 1px solid rgba(255, 255, 255, 0.16);
  color: #c9d8de;
  font-size: 19px;
  white-space: nowrap;
}
.deck-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #fff;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.deck-top-title {
  padding-left: 28px;
  border-left: 1px solid rgba(255, 255, 255, 0.22);
  color: #fff;
  font-size: 21px;
  font-weight: 600;
}
.deck-views {
  display: flex;
  gap: 8px;
}
.deck-views button {
  padding: 5px 16px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 999px;
  background: none;
  color: #c9d8de;
  font: inherit;
  font-size: 17px;
  cursor: pointer;
}
.deck-views button.is-on {
  border-color: var(--turquoise);
  background: var(--turquoise);
  color: var(--navy);
  font-weight: 600;
}
.deck-parts {
  display: flex;
  gap: 14px;
  margin: 0 0 0 auto;
  padding: 0;
  list-style: none;
  font-size: 17px;
}
.deck-parts li {
  display: flex;
  align-items: center;
  gap: 8px;
  opacity: 0.55;
}
.deck-parts li span {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 700;
}
.deck-parts li em {
  font-style: normal;
}
/* Seule la partie en cours est écrite : le bandeau reste sur une ligne. */
.deck-parts li:not(.is-on) em {
  display: none;
}
.deck-parts li.is-on {
  opacity: 1;
  color: #fff;
  font-weight: 600;
}
.deck-parts li.is-on span {
  background: var(--turquoise);
  border-color: var(--turquoise);
  color: var(--navy);
}
.deck-folio {
  min-width: 70px;
  text-align: right;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
}
.deck-folio i {
  margin-left: 5px;
  font-style: normal;
  font-weight: 400;
  color: #9fb4bd;
}
.deck-body {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
}
.deck-note {
  flex: none;
  display: flex;
  align-items: center;
  min-height: 62px;
  padding: 10px 40px;
  border-top: 1px solid var(--rule);
  background: var(--surface-2);
  color: var(--ink-2);
  font-size: 23px;
  line-height: 1.3;
}
.deck-note b {
  color: var(--ink);
  font-weight: 600;
}
.deck-embed-link {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  gap: 24px;
  margin: 0;
  text-align: center;
  font-size: 54px;
}
.deck-embed-link a {
  color: var(--accent);
  text-decoration: underline;
}

/* ── Éléments de composition des écrans rédigés (titres du tableau de bord : sans serif) ── */
.deck-pad {
  position: absolute;
  inset: 64px 120px 56px;
}
.deck-title {
  margin: 0;
  font-size: 58px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.025em;
  text-wrap: balance;
}
/* Serif éditorial de l'Observatoire (`.obs-serif`) : titres d'ouverture seulement. */
.deck-serif {
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif;
  font-weight: 500;
  letter-spacing: -0.012em;
}
.deck-source {
  margin: 0;
  font-size: 21px;
  line-height: 1.35;
  color: var(--ink-3);
}
.deck-source b {
  font-weight: 600;
  color: var(--ink-2);
}
.deck-step {
  transition: opacity 0.4s ease;
}
.deck-step.is-off {
  opacity: 0;
}

/* ── Écran noir, sommaire, commandes ── */
.deck-black {
  position: absolute;
  inset: 0;
  background: #000;
  z-index: 20;
}
.deck-summary {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(3, 17, 26, 0.94);
  z-index: 30;
  overflow: auto;
}
.deck-summary-box {
  width: min(92vw, 880px);
  padding: 24px 0;
}
.deck-summary-title {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--turquoise);
}
.deck-summary ol {
  margin: 0;
  padding: 0;
  list-style: none;
}
.deck-summary button {
  display: grid;
  grid-template-columns: 2.2rem 1fr auto;
  align-items: baseline;
  gap: 0.75rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 0;
  border-radius: 8px;
  background: none;
  color: #fff;
  font: inherit;
  font-size: 1rem;
  text-align: left;
  cursor: pointer;
}
.deck-summary button:hover,
.deck-summary button.is-on {
  background: rgba(255, 255, 255, 0.1);
}
.deck-summary .n {
  font-weight: 700;
  color: var(--sand);
}
.deck-summary .p {
  font-size: 0.8rem;
  color: #9fb4bd;
}
.deck-summary-help {
  margin: 16px 12px 0;
  font-size: 0.8rem;
  color: #9fb4bd;
}
.deck-controls {
  position: absolute;
  left: 50%;
  bottom: 18px;
  display: flex;
  gap: 4px;
  padding: 5px;
  border-radius: 999px;
  background: rgba(3, 17, 26, 0.82);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16);
  transform: translateX(-50%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
  z-index: 25;
}
.deck.is-controls .deck-controls,
.deck-controls:focus-within {
  opacity: 1;
  pointer-events: auto;
}
.deck-controls button {
  min-width: 40px;
  height: 40px;
  padding: 0 10px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: #fff;
  font: inherit;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}
.deck-controls button.count {
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.deck-controls button:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.14);
}
.deck-controls button:disabled {
  opacity: 0.35;
  cursor: default;
}

/* ── Pile (téléphone tenu droit) ── */
.deck.is-piled {
  position: static;
  overflow: visible;
  overflow-x: clip;
  background: #03111a;
}
.deck.is-piled .deck-viewport {
  position: static;
}
.deck.is-piled .deck-frame {
  position: relative;
  top: auto;
  left: auto;
  margin: 0 0 calc(1080px * (var(--deck-scale) - 1) + 6px);
  transform-origin: 0 0;
  opacity: 1;
  visibility: visible;
  transition: none;
}

/* La présentation occupe tout l'écran : rien du site ne doit passer par-dessus. */
html.obs-deck,
html.obs-deck body {
  background: #03111a;
}
html.obs-deck [data-sonner-toaster],
html.obs-deck #nuxt-devtools-container,
html.obs-deck nuxt-devtools-frame,
html.obs-deck [id^='vue-inspector'] {
  display: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .deck-frame,
  .deck-step {
    transition: none !important;
  }
}
</style>
