<script setup lang="ts">
/**
 * Cadre qui montre une VRAIE page de l'Observatoire dans le support de conférence : le
 * tableau de bord, la carte, l'annuaire, la bibliothèque. Rien n'est redessiné ni copié :
 * c'est la page publique, avec ses données, ses filtres et ses interactions.
 *
 * - `figure` : la figure est portée au premier plan avec les classes du mode présentation
 *   du tableau de bord (`obs-presenting` sur `<html>`, `is-presented` sur la figure), sans
 *   sa barre de commande. Aucun code du tableau de bord n'est modifié pour cela.
 * - `anchor` : la page défile jusqu'à cette ancre (une section entière, avec sa photo).
 * - `fullMap` : la carte s'ouvre dans son propre mode plein écran, celui du bouton « Plein
 *   écran » du tableau de bord (carte au centre, périodes et vues accessibles).
 * - ni l'un ni l'autre : la page telle quelle.
 *
 * Même origine obligatoire (`/migrations/**` autorise `frame-ancestors 'self'`, voir
 * `nuxt.config.ts`). Les touches de navigation frappées DANS le cadre sont rendues à la
 * scène : passer à l'écran suivant ne dépend jamais de ce qu'on a cliqué dans la page.
 */
const props = defineProps<{
  /** Adresse sur le site (chemin), par exemple `/migrations?vue=departs`. */
  src: string;
  title: string;
  figure?: string;
  anchor?: string;
  /** Ouvre la carte dans SON mode plein écran (bouton « Plein écran » de la section 04). */
  fullMap?: boolean;
  /** Le cadre n'est chargé que pour l'écran courant et ses voisins. */
  load: boolean;
  /** Miniature : la page est montrée, pas manipulée. */
  inert?: boolean;
  /** Ouvre le panneau de l'assistant une fois la page prête. */
  assistant?: boolean;
  /** Portraits floutés, fiches non ouvrables (autorisation de projection non confirmée). */
  anonymous?: boolean;
  /**
   * Agrandissement : de la page montrée (vue `anchor`), ou de la figure présentée (vue
   * `figure`, à la place du cran choisi par le mode présentation du site).
   */
  zoom?: number;
  /**
   * Capture fidèle de cette vue : affichée pendant le chargement, et gardée si la page ne
   * s'affiche pas (réseau, en-tête de sécurité). Un écran ne reste jamais blanc.
   */
  fallback?: string;
  /** Change de valeur pour recharger la page (retour à l'état d'origine). */
  reload?: number;
}>();

const deckKey = inject<((event: KeyboardEvent) => boolean) | null>('deckKey', null);

const frame = ref<HTMLIFrameElement | null>(null);
const ready = ref(false);
const failed = ref(false);
const nonce = ref(0);

const EMBED_CSS = `
html.obs-presenting .is-presented{inset:0 !important}
.obs-demo,.obs-presenter,.obs-header,#nuxt-devtools-container,nuxt-devtools-frame,[id^="vue-inspector"],[data-sonner-toaster]{display:none !important}
html.deck-no-assistant .obs-assistant{display:none !important}
html.deck-anon a[href*="/migrations/visages/"]{pointer-events:none !important}
html.deck-anon a[href*="/migrations/visages/"] img{filter:blur(22px) !important;clip-path:inset(0)}
html.deck-anon a[href*="/migrations/visages/"] :is(.obs-serif,.obs-t2){filter:blur(7px) !important}
html.deck-anon input[type="search"],html.deck-anon .obs-input:not(select){visibility:hidden}
html.deck-section aside:has(> .obs-sommaire){display:none !important}
html.deck-section .obs-wrap:has(> aside > .obs-sommaire){display:block !important}
html.deck-zoomed.obs-presenting .is-presented{zoom:var(--deck-figure-zoom) !important;--obs-present-zoom:var(--deck-figure-zoom) !important;padding-inline:1.5rem !important}
html.obs-fullscreen .obs-explorer-shell.is-full{zoom:1.2}
html.obs-fullscreen .obs-explorer-shell.is-full :is(.obs-figure-actions,.obs-map-note.obs-t3){display:none !important}
html.deck-inert{scrollbar-width:none}
html.deck-inert::-webkit-scrollbar{display:none}
`;

let timer: ReturnType<typeof setInterval> | undefined;
let failTimer: ReturnType<typeof setTimeout> | undefined;
let anchored = '';
let anchorUntil = 0;
const ANCHOR_SETTLE_MS = 6000;
let assistantOpened = false;

function frameDocument(): Document | null {
  try {
    return frame.value?.contentDocument ?? null;
  } catch {
    return null;
  }
}

function onFrameKey(event: KeyboardEvent) {
  if (!deckKey || props.inert) return;
  const target = event.target as HTMLElement | null;
  const typing = !!target?.closest?.('input, textarea, select, [contenteditable="true"]');
  // Télécommande (PagePréc / PageSuiv) : toujours. Le reste, sauf pendant une saisie.
  if (typing && event.key !== 'PageDown' && event.key !== 'PageUp') return;
  if (deckKey(event)) {
    event.preventDefault();
    event.stopPropagation();
  }
}

/** Remet la page dans l'état voulu. Rejoué régulièrement : l'hydratation peut retirer une classe. */
function apply() {
  const doc = frameDocument();
  if (!doc?.body || doc.readyState === 'loading') return;
  const win = frame.value!.contentWindow as (Window & { __deckKeys?: boolean }) | null;
  if (!win) return;
  if (!doc.getElementById('deck-embed-style')) {
    const style = doc.createElement('style');
    style.id = 'deck-embed-style';
    style.textContent = EMBED_CSS;
    doc.head.appendChild(style);
  }
  if (!win.__deckKeys) {
    win.__deckKeys = true;
    win.addEventListener('keydown', onFrameKey, true);
  }
  const html = doc.documentElement;
  html.classList.toggle('deck-no-assistant', !props.assistant);
  html.classList.toggle('deck-inert', !!props.inert);
  html.classList.toggle('deck-anon', !!props.anonymous);
  // Vue d'une section : le sommaire latéral du site n'a rien à faire à l'écran.
  html.classList.toggle('deck-section', !!props.anchor && !props.figure);
  doc.body.style.zoom = props.zoom && !props.figure ? String(props.zoom) : '';
  // Figure : agrandie d'un cran de plus que le mode présentation du site, quand elle tient.
  html.classList.toggle('deck-zoomed', !!props.zoom && !!props.figure);
  html.style.setProperty(
    '--deck-figure-zoom',
    props.zoom && props.figure ? String(props.zoom) : '',
  );

  const target = props.figure ? doc.getElementById(props.figure) : null;
  doc.querySelectorAll('.is-presented').forEach((el) => {
    if (el !== target) el.classList.remove('is-presented');
  });
  if (props.figure) {
    if (!target) return; // page pas encore rendue (ou autre page ouverte dans le cadre)
    html.classList.add('obs-presenting');
    target.classList.add('is-presented');
    anchored = '';
  } else {
    html.classList.remove('obs-presenting');
    if (props.anchor) {
      const el = doc.getElementById(props.anchor);
      if (!el) return;
      if (anchored !== props.anchor) {
        anchored = props.anchor;
        anchorUntil = Date.now() + ANCHOR_SETTLE_MS;
      }
      // Calée au bord haut du cadre, sans la marge prévue pour l'en-tête du site (masqué
      // ici) : sinon le bloc précédent dépasse — au-dessus du bilan humain, c'est le bandeau
      // des visages, avec des prénoms que le support ne projette pas. Rejouée quelques
      // secondes : images et hydratation déplacent la page (et la ramènent en haut) au
      // chargement ; ensuite la page reste où l'intervenant la laisse.
      if (Date.now() < anchorUntil && Math.abs(el.getBoundingClientRect().top) > 1) {
        el.scrollIntoView({ block: 'start' });
        win.scrollBy(0, el.getBoundingClientRect().top);
      }
    }
  }
  if (props.fullMap && !html.classList.contains('obs-fullscreen')) {
    // Rejoué tant que la page n'a pas répondu : avant l'hydratation, le clic est sans effet.
    doc
      .querySelector<HTMLButtonElement>('.obs-explorer-bar button[aria-label="Plein écran"]')
      ?.click();
    return;
  }
  if (props.assistant && !assistantOpened) {
    const launcher = doc.querySelector<HTMLButtonElement>('.obs-assistant-launcher');
    if (!launcher) return;
    launcher.click();
    assistantOpened = true;
  }
  ready.value = true;
  failed.value = false;
  clearTimeout(failTimer);
}

function onLoad() {
  anchored = '';
  assistantOpened = false;
  apply();
}

function start() {
  stop();
  ready.value = false;
  failed.value = false;
  timer = setInterval(apply, 350);
  // Cadre refusé (en-tête de sécurité, réseau) : on le dit, avec un lien vers la page.
  failTimer = setTimeout(() => (failed.value = !ready.value), 12000);
}
function stop() {
  clearInterval(timer);
  clearTimeout(failTimer);
}

watch(
  () => props.load,
  (load) => (load ? start() : stop()),
);
watch(() => [props.figure, props.anchor], apply, { flush: 'post' });
watch(
  () => props.reload,
  () => {
    if (!props.load) return;
    nonce.value += 1;
    start();
  },
);
onMounted(() => props.load && start());
onBeforeUnmount(stop);
</script>

<template>
  <div class="deck-embed" :class="{ 'is-ready': ready, 'is-inert': inert }">
    <img v-if="fallback && !ready" class="deck-embed-fallback" :src="fallback" alt="" />
    <iframe
      v-if="load"
      ref="frame"
      :key="nonce"
      :src="src"
      :title="title"
      :tabindex="inert ? -1 : undefined"
      :aria-hidden="inert ? 'true' : undefined"
      @load="onLoad"
    />
    <template v-if="!inert">
      <p v-if="load && failed" class="deck-embed-wait" :class="{ 'is-badge': fallback }">
        <template v-if="fallback">Capture · la page en direct ne répond pas.</template>
        <template v-else>Cette page ne s’affiche pas dans la présentation.</template>
        <a :href="src" target="_blank" rel="noopener">L’ouvrir dans un nouvel onglet</a>
      </p>
      <p v-else-if="!ready && !fallback" class="deck-embed-wait">Chargement de l’Observatoire…</p>
    </template>
  </div>
</template>

<style>
.deck-embed {
  position: absolute;
  inset: 0;
  background: var(--surface);
}
.deck-embed iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  opacity: 0;
  transition: opacity 0.25s ease;
}
.deck-embed-fallback {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}
.deck-embed iframe {
  position: relative;
}
.deck-embed-wait.is-badge {
  inset: auto 24px 20px auto;
  display: flex;
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(7, 29, 43, 0.9);
  color: #fff;
  font-size: 19px;
}
.deck-embed-wait.is-badge a {
  color: #52d6c1;
}
.deck-embed.is-ready iframe {
  opacity: 1;
}
.deck-embed.is-inert iframe {
  pointer-events: none;
}
.deck-embed-wait {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  gap: 12px;
  margin: 0;
  font-size: 26px;
  text-align: center;
  color: var(--ink-3);
}
.deck-embed-wait a {
  color: var(--accent);
  text-decoration: underline;
}
</style>
