<script setup lang="ts">
/**
 * Billetterie Eventbrite intégrée (widget officiel « checkout »), générique.
 *
 * Eventbrite reste le RÉFÉRENTIEL des participants, des billets et du contrôle des
 * entrées : ce composant n'enregistre rien, il affiche le formulaire d'Eventbrite.
 *
 * - Compatible SSR : le serveur rend le cadre réservé (hauteur fixe, aucun décalage de
 *   mise en page), l'état de chargement et le lien de secours. Le script n'est chargé
 *   que côté client, à l'approche du cadre, et UNE seule fois par page
 *   (promesse partagée au niveau du module, réutilisée à chaque montage).
 * - Le lien de secours vers la page Eventbrite est TOUJOURS présent (sans JavaScript,
 *   navigateur intégré Facebook / Instagram qui bloque le cadre, script refusé…).
 * - Erreur : script injoignable ou cadre absent après `READY_TIMEOUT_MS` → message
 *   lisible, bouton « Réessayer » et lien de secours mis en avant.
 * - `complete` est émis par le rappel `onOrderComplete` d'Eventbrite. Son argument
 *   (numéro de commande) n'est ni conservé ni transmis.
 *
 * ⚠️ CSP de production (`nuxt.config.ts`) : `www.eventbrite.com` doit rester autorisé
 * en `script-src` et `frame-src`. En développement la CSP est désactivée : un widget
 * qui marche en local ne prouve rien pour la production (`npm run build && npm run preview`).
 */
interface Props {
  eventId: string;
  /** Page publique de l'événement sur Eventbrite */
  fallbackUrl: string;
  /** Hauteur du cadre, en pixels */
  height?: number;
  /** Libellé du formulaire pour les lecteurs d'écran */
  label?: string;
  /** Langue du formulaire (« fr_FR ») ; absente = langue réglée sur l'événement chez Eventbrite */
  locale?: string;
}

const props = withDefaults(defineProps<Props>(), {
  height: 620,
  label: 'Formulaire d’inscription Eventbrite',
  locale: undefined,
});

const emit = defineEmits<{
  complete: [];
  'fallback-click': [];
  status: [status: CheckoutStatus];
}>();

type CheckoutStatus = 'idle' | 'loading' | 'ready' | 'error';

const READY_TIMEOUT_MS = 15_000;

const containerId = computed(() => `eventbrite-widget-container-${props.eventId}`);
const status = ref<CheckoutStatus>('idle');
const root = ref<HTMLElement | null>(null);
const container = ref<HTMLElement | null>(null);

watch(status, (value) => emit('status', value));

let observer: MutationObserver | undefined;
let visibility: IntersectionObserver | undefined;
let readyTimer: ReturnType<typeof setTimeout> | undefined;
let completed = false;

function cleanup() {
  observer?.disconnect();
  observer = undefined;
  clearTimeout(readyTimer);
}

/**
 * Le script d'Eventbrite n'a pas d'option de langue : le cadre suit la langue réglée sur
 * l'événement. Le paramètre `locale` de l'adresse du cadre la force (vérifié le 20/12/2026).
 */
function localize(iframe: HTMLIFrameElement) {
  if (!props.locale || !iframe.src || iframe.src.includes('locale=')) return;
  iframe.src = `${iframe.src}&locale=${encodeURIComponent(props.locale)}`;
}

function onIframe(iframe: HTMLIFrameElement) {
  cleanup();
  localize(iframe);
  iframe.title = props.label;
  status.value = 'ready';
}

async function mount() {
  if (status.value === 'loading' || status.value === 'ready') return;
  status.value = 'loading';
  completed = false;
  const el = container.value;
  if (!el) return;
  el.innerHTML = '';

  try {
    const widgets = await loadEventbriteWidgets();

    // Le widget insère un <iframe> dans le conteneur : c'est le signal « prêt ».
    observer = new MutationObserver(() => {
      const iframe = el.querySelector('iframe');
      if (iframe) onIframe(iframe);
    });
    observer.observe(el, { childList: true, subtree: true });
    readyTimer = setTimeout(() => {
      if (status.value !== 'ready') {
        cleanup();
        status.value = 'error';
      }
    }, READY_TIMEOUT_MS);

    widgets.createWidget({
      widgetType: 'checkout',
      eventId: props.eventId,
      iframeContainerId: containerId.value,
      iframeContainerHeight: props.height,
      onOrderComplete: () => {
        if (completed) return;
        completed = true;
        emit('complete');
      },
    });

    const iframe = el.querySelector('iframe');
    if (iframe) onIframe(iframe);
  } catch {
    cleanup();
    status.value = 'error';
  }
}

function retry() {
  status.value = 'idle';
  mount();
}

onMounted(() => {
  if (!root.value) return;
  if (!('IntersectionObserver' in window)) {
    mount();
    return;
  }
  // Chargé à l'approche du cadre : ne pèse pas sur l'ouverture de la page, mais prêt
  // avant que le visiteur n'y arrive (le bouton du premier écran y mène directement).
  visibility = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        visibility?.disconnect();
        mount();
      }
    },
    { rootMargin: '800px 0px' },
  );
  visibility.observe(root.value);
});

onBeforeUnmount(() => {
  visibility?.disconnect();
  cleanup();
});
</script>

<script lang="ts">
/** Chargement unique du script Eventbrite, partagé par toutes les instances. */
let widgetsPromise: Promise<{ createWidget: (options: Record<string, unknown>) => void }> | null =
  null;

function loadEventbriteWidgets() {
  type Api = { createWidget: (options: Record<string, unknown>) => void };
  const w = window as unknown as { EBWidgets?: Api };
  if (w.EBWidgets) return Promise.resolve(w.EBWidgets);
  if (widgetsPromise) return widgetsPromise;

  const src = 'https://www.eventbrite.com/static/widgets/eb_widgets.js';
  widgetsPromise = new Promise<Api>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    const script = existing ?? document.createElement('script');
    const timer = setTimeout(() => reject(new Error('eventbrite: script timeout')), 15_000);
    const settle = () => {
      clearTimeout(timer);
      if (w.EBWidgets) resolve(w.EBWidgets);
      else reject(new Error('eventbrite: EBWidgets missing'));
    };
    script.addEventListener('load', settle, { once: true });
    script.addEventListener(
      'error',
      () => {
        clearTimeout(timer);
        script.remove();
        reject(new Error('eventbrite: script error'));
      },
      { once: true },
    );
    if (!existing) {
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
  });
  // Échec : la promesse est oubliée pour qu'un « Réessayer » recharge vraiment le script.
  widgetsPromise.catch(() => {
    widgetsPromise = null;
  });
  return widgetsPromise;
}
</script>

<template>
  <div ref="root" class="eb-checkout" :aria-busy="status === 'loading' || status === 'idle'">
    <div class="relative" :style="{ minHeight: status === 'error' ? undefined : `${height}px` }">
      <!-- Cadre du widget : rempli par Eventbrite côté client -->
      <div
        :id="containerId"
        ref="container"
        role="region"
        :aria-label="label"
        :class="{ hidden: status === 'error' }"
      />

      <!-- Chargement -->
      <div
        v-if="status === 'idle' || status === 'loading'"
        class="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-gray-600 dark:text-gray-300"
        role="status"
      >
        <UIcon
          name="i-heroicons-arrow-path"
          class="size-6 animate-spin text-gray-400"
          aria-hidden="true"
        />
        <span>Chargement du formulaire d’inscription…</span>
      </div>

      <!-- Erreur -->
      <div
        v-else-if="status === 'error'"
        class="flex flex-col items-center gap-4 px-4 py-10 text-center"
        role="alert"
      >
        <p class="max-w-md text-sm text-gray-700 dark:text-gray-200">
          Le formulaire d’inscription n’a pas pu s’afficher ici. Vous pouvez vous inscrire
          directement sur Eventbrite, c’est le même formulaire.
        </p>
        <div class="flex flex-wrap items-center justify-center gap-3">
          <a
            :href="fallbackUrl"
            target="_blank"
            rel="noopener"
            class="eb-fallback-primary inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-base font-semibold"
            @click="emit('fallback-click')"
          >
            S’inscrire sur Eventbrite
            <UIcon name="i-heroicons-arrow-top-right-on-square" class="size-5" aria-hidden="true" />
            <span class="sr-only">(nouvel onglet)</span>
          </a>
          <button
            type="button"
            class="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:text-gray-200 dark:ring-gray-600 dark:hover:bg-gray-700"
            @click="retry"
          >
            <UIcon name="i-heroicons-arrow-path" class="size-4" aria-hidden="true" />
            Réessayer
          </button>
        </div>
      </div>
    </div>

    <!-- Lien de secours, toujours présent (hors état d'erreur, où il est déjà en avant) -->
    <p v-if="status !== 'error'" class="mt-3 text-center text-sm text-gray-600 dark:text-gray-400">
      Le formulaire ne s’affiche pas ?
      <a
        :href="fallbackUrl"
        target="_blank"
        rel="noopener"
        class="font-medium text-gray-900 underline underline-offset-2 dark:text-white"
        @click="emit('fallback-click')"
      >
        S’inscrire sur Eventbrite<span class="sr-only"> (nouvel onglet)</span>
      </a>
    </p>
  </div>
</template>

<style scoped>
.eb-checkout :deep(iframe) {
  display: block;
  width: 100%;
  border: 0;
}

.eb-fallback-primary {
  background-color: #ffd400;
  color: #111827;
}

.eb-fallback-primary:hover {
  background-color: #facc15;
}
</style>
