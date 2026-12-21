<script setup lang="ts">
import type { ConferenceSlide } from '~/config/migrations-conference';

/**
 * Scène de projection d'un diaporama de l'Observatoire (support de conférence).
 *
 * Chaque écran est dessiné sur une toile FIXE de 1 920 × 1 080 px, puis mise à l'échelle
 * de la fenêtre : le rendu est identique sur un portable 1 366 × 768, un vidéoprojecteur
 * 1 080p et dans le PDF de secours. Trois modes :
 *   - scène (défaut) : un écran à la fois, sans défilement ;
 *   - pile : tous les écrans l'un sous l'autre, à la largeur de la fenêtre (téléphone tenu
 *     droit : relecture par les intervenants) ;
 *   - impression (`?impression=1`) : un écran par page, sans échelle (PDF de secours).
 *
 * Clavier et télécommande : → ↓ PageSuiv Espace Entrée = suivant ; ← ↑ PagePréc Retour
 * arrière = précédent ; Début / Fin ; un numéro puis Entrée = écran précis ; F (ou F5, la
 * touche « lecture » des télécommandes) = plein écran ; S ou Échap = sommaire ; B ou « . »
 * = écran noir. Aucune progression automatique.
 *
 * Le contenu d'un écran est le slot qui porte son `id` ; il reçoit `step` (apparitions
 * progressives) et `active`. Tous les écrans restent dans le HTML servi.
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
/** Lu au rendu serveur : le PDF de secours n'attend aucun script. */
const printing = computed(() => route.query.impression === '1');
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
const piled = computed(() => printing.value || stacked.value);
const stepsOf = (slide: ConferenceSlide) => slide.steps ?? 0;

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
  stacked.value = !printing.value && w < 900 && h > w;
  scale.value = printing.value ? 1 : stacked.value ? w / WIDTH : Math.min(w / WIDTH, h / HEIGHT);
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
function onKey(event: KeyboardEvent) {
  if (piled.value || event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key;
  if (/^\d$/.test(key)) {
    digits += key;
    clearTimeout(digitsTimer);
    digitsTimer = setTimeout(() => (digits = ''), 1800);
    return;
  }
  const handled = () => event.preventDefault();
  if (key === 'Enter' && digits) {
    go(Number(digits) - 1);
    digits = '';
    return handled();
  }
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
    case 'PageDown':
    case ' ':
    case 'Enter':
    case 'n':
      forward();
      return handled();
    case 'ArrowLeft':
    case 'ArrowUp':
    case 'PageUp':
    case 'Backspace':
    case 'p':
      back();
      return handled();
    case 'Home':
      go(0);
      return handled();
    case 'End':
      go(total.value - 1);
      return handled();
    case 'f':
    case 'F':
    case 'F5':
      toggleFullscreen();
      return handled();
    case 's':
    case 'S':
    case 'g':
      summary.value = !summary.value;
      return handled();
    case 'Escape':
      // En plein écran, le navigateur traite Échap lui-même (sortie du plein écran).
      if (summary.value || black.value) {
        summary.value = false;
        black.value = false;
      } else if (!document.fullscreenElement) summary.value = true;
      return handled();
    case 'b':
    case 'B':
    case '.':
      black.value = !black.value;
      return handled();
  }
}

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
  window.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', readHash);
  document.addEventListener('fullscreenchange', onFullscreen);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', fit);
  window.removeEventListener('keydown', onKey);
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
    :class="{
      'is-ready': ready,
      'is-piled': piled,
      'is-printing': printing,
      'is-controls': controls,
    }"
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
          <header v-if="slide.part" class="deck-top">
            <span class="deck-brand">
              <MigrationsLogo :size="34" />
              {{ brand }}
            </span>
            <ol class="deck-parts" aria-hidden="true">
              <li v-for="p in parts" :key="p.numero" :class="{ 'is-on': p.numero === slide.part }">
                <span>{{ p.numero }}</span>
                {{ p.label }}
              </li>
            </ol>
          </header>
          <div class="deck-body">
            <slot
              :name="slide.id"
              :slide="slide"
              :step="piled || complete ? ALL_STEPS : i === index ? step : i < index ? ALL_STEPS : 0"
              :active="piled || i === index"
            />
          </div>
          <span v-if="slide.part" class="deck-folio" aria-hidden="true">
            {{ i + 1 }}<i>/ {{ total }}</i>
          </span>
          <span
            class="deck-progress"
            aria-hidden="true"
            :style="{ width: `${((i + 1) / total) * 100}%` }"
          />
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
              <span class="t">{{ slide.kicker || slide.title }}</span>
              <span class="p">
                {{ slide.part ? partLabel(slide.part) : 'Ouverture' }} · {{ speakersOf(slide) }}
              </span>
            </button>
          </li>
        </ol>
        <p class="deck-summary-help">
          → suivant · ← précédent · numéro + Entrée : écran précis · F : plein écran · B : écran
          noir · S : sommaire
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
/* Styles non « scoped » : préfixe `deck-` partout. Palette de l'Observatoire (mêmes valeurs
   que `--obs-*` dans app/layouts/migrations.vue, que cette page sans layout ne charge pas). */
.deck {
  --navy: #071d2b;
  --petrol: #103747;
  --turquoise: #52d6c1;
  --sand: #ebc77d;
  --sand-soft: #faf5e9;
  --teal: #0b6b60;
  --data: #00897b;
  --ochre: #c2761c;
  --unknown: #a7b1b7;
  --serif: 'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif;
  /* Variables lues par le symbole de l'Observatoire (MigrationsLogo). */
  --obs-accent: var(--accent);
  --obs-sand: var(--sand);
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #03111a;
  color: #fff;
  opacity: 0;
}
.deck.is-ready,
.deck.is-printing {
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
    opacity 0.45s ease,
    visibility 0s linear 0.45s;
}
.deck-frame.is-current {
  opacity: 1;
  visibility: visible;
  transition:
    opacity 0.45s ease,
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
  position: relative;
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background: var(--surface);
  color: var(--ink);
  font-size: 30px;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
}
.deck-slide.is-sand {
  --surface: var(--sand-soft);
  --surface-2: #f2e9d3;
  --rule: #e6dcc3;
}
.deck-slide.is-dark {
  --ink: #fff;
  --ink-2: #c9d8de;
  --ink-3: #9fb4bd;
  --rule: rgba(255, 255, 255, 0.18);
  --surface: var(--navy);
  --surface-2: var(--petrol);
  --accent: var(--turquoise);
  --data: var(--turquoise);
}
.deck-top {
  position: absolute;
  top: 44px;
  left: 96px;
  right: 96px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 21px;
  color: var(--ink-3);
  z-index: 2;
}
.deck-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--ink-2);
}
.deck-parts {
  display: flex;
  gap: 34px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.deck-parts li {
  display: flex;
  align-items: center;
  gap: 10px;
  opacity: 0.55;
}
.deck-parts li span {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
  font-size: 16px;
  font-weight: 700;
}
.deck-parts li.is-on {
  opacity: 1;
  color: var(--ink);
  font-weight: 700;
}
.deck-parts li.is-on span {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--surface);
}
.deck-body {
  position: absolute;
  inset: 0;
}
.deck-folio {
  position: absolute;
  right: 96px;
  bottom: 38px;
  font-size: 22px;
  font-weight: 700;
  color: var(--ink-2);
  z-index: 2;
}
.deck-folio i {
  margin-left: 6px;
  font-style: normal;
  font-weight: 400;
  color: var(--ink-3);
}
.deck-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 6px;
  background: var(--accent);
  opacity: 0.85;
  z-index: 2;
}

/* ── Éléments de composition communs aux écrans ── */
.deck-pad {
  position: absolute;
  inset: 128px 96px 96px;
}
.deck-kicker {
  margin: 0 0 14px;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--accent);
}
.deck-title {
  margin: 0;
  font-family: var(--serif);
  font-size: 62px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.01em;
  text-wrap: balance;
}
.deck-source {
  position: absolute;
  left: 96px;
  right: 260px;
  bottom: 36px;
  margin: 0;
  font-size: 20px;
  line-height: 1.3;
  color: var(--ink-3);
  z-index: 2;
}
.deck-source b {
  font-weight: 600;
  color: var(--ink-2);
}
.deck-big {
  font-family: var(--serif);
  font-weight: 600;
  line-height: 0.95;
  letter-spacing: -0.02em;
}
.deck-step {
  transition:
    opacity 0.5s ease,
    transform 0.5s ease;
}
.deck-step.is-off {
  opacity: 0;
  transform: translateY(14px);
}
.deck-slide svg text {
  font-family: inherit;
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

/* ── Pile (téléphone tenu droit) et impression (PDF de secours) ── */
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
.deck.is-printing .deck-frame {
  margin: 0;
  transform: none;
  break-after: page;
  break-inside: avoid;
}
.deck.is-printing .deck-step {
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
@media print {
  .deck-controls,
  .deck-summary,
  .deck-black {
    display: none !important;
  }
  .deck-slide {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
}
</style>
