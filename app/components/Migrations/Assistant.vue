<script setup lang="ts">
import { isPortraitSheetPath } from '#shared/migrations-privacy';
import { findChatVariant } from '~/config/chat-variants';
import { MIGRATIONS_NAME_SHORT, MIGRATIONS_PATHS } from '~/config/migrations';
import { renderChatMarkdown } from '~/lib/chat/markdown';
import type { ChatAdapter, ChatSource } from '~~/types/chat';

/**
 * Assistant de l'Observatoire : bouton flottant + panneau de conversation, ouvrable à tout
 * moment sans quitter la page (le tableau de bord continue de défiler derrière).
 *
 * - N'apparaît que si le serveur dit l'assistant allumé (`GET /api/migrations/assistant`),
 *   demandé APRÈS le montage : rien dans le HTML servi, rien sur un site sans la clé.
 * - Jamais sur une fiche de portrait (même règle que les outils tiers : la page porte un nom),
 *   ni en mode présentation ou plein écran (masqué par le thème).
 * - Les réponses viennent de `/api/migrations/assistant` : faits calculés, pas de portraits.
 *   Le panneau est masqué à Clarity : une question peut contenir un nom.
 * - Voix : dictée et lecture par le moteur SERVEUR du chat (API RAG : transcription Gemini,
 *   voix Gemini du profil `alt2`), en français comme en wolof — jamais la voix du navigateur,
 *   pour entendre la même chose partout. Une question DICTÉE reçoit une réponse LUE ; une
 *   question tapée reste silencieuse, avec un bouton « Écouter ». Le wolof est proposé comme
 *   ESSAI : les réponses ne sont pas relues par la rédaction, et c'est écrit dans le panneau.
 *   La dictée demande `Permissions-Policy: microphone=(self)` sur `/migrations/**`
 *   (nuxt.config.ts) : sans elle le micro marche en dev et reste mort en production.
 * - Aucune mesure d'audience ici tant que les événements ne sont pas ajoutés à la liste
 *   fermée de `useMigrationsAnalytics()`.
 */

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  sources: ChatSource[];
  error?: string;
  pending?: boolean;
}

const route = useRoute();
const variant = findChatVariant('observatoire');
const starters = variant?.starterQuestions ?? [];

const enabled = ref(false);
const open = ref(false);
const busy = ref(false);
const draft = ref('');
const messages = ref<Message[]>([]);
const field = ref<HTMLTextAreaElement | null>(null);
const scroller = ref<HTMLElement | null>(null);
const launcher = ref<HTMLButtonElement | null>(null);

const visible = computed(() => enabled.value && !isPortraitSheetPath(route.path));

// ─── Voix ────────────────────────────────────────────────────────────────────
/** Profil vocal de l'API RAG : synthèse Gemini (cf. variante `gemini-voix-gemini`). */
const VOICE_PROFILE = 'alt2';
const LANGS = [
  { code: 'fr-FR', label: 'Français' },
  { code: 'wo-SN', label: 'Wolof' },
] as const;
const lang = ref<string>('fr-FR');
const wolof = computed(() => lang.value.startsWith('wo'));
/** Réponse en cours de lecture (identifiant du message), ou `null`. */
const speakingId = ref<number | null>(null);

const lecture = useLectureVocale({ lang, profil: VOICE_PROFILE, memoriser: false, serveur: true });
const dictee = useDicteeVocale({
  lang,
  profil: VOICE_PROFILE,
  serveur: true,
  onTexte: (texte) => ask(texte, true),
});
watch(lecture.enLecture, (on) => {
  if (!on && !busy.value) speakingId.value = null;
});

function toggleMic() {
  // Dans le clic : c'est le seul moment où le navigateur accorde le droit de jouer du son,
  // et la réponse à une question dictée sera lue.
  if (!dictee.enEcoute.value) {
    lecture.arreter();
    speakingId.value = null;
    lecture.activer();
  }
  dictee.basculer();
}
function toggleListen(message: Message) {
  if (speakingId.value === message.id) {
    lecture.arreter();
    speakingId.value = null;
    return;
  }
  speakingId.value = message.id;
  lecture.lire(message.text);
}
function setLang(code: string) {
  if (lang.value === code) return;
  lecture.arreter();
  dictee.arreter();
  speakingId.value = null;
  lang.value = code;
}

let adapter: ChatAdapter | null = null;
let controller: AbortController | null = null;
let nextId = 1;

onMounted(async () => {
  try {
    const status = await $fetch<{ enabled: boolean }>('/api/migrations/assistant');
    enabled.value = status.enabled === true;
  } catch {
    enabled.value = false;
  }
});
onBeforeUnmount(() => controller?.abort());

const scrollDown = () =>
  nextTick(() => scroller.value?.scrollTo({ top: scroller.value.scrollHeight }));

function show() {
  open.value = true;
  nextTick(() => field.value?.focus());
  scrollDown();
}
function hide(refocus = true) {
  open.value = false;
  lecture.arreter();
  dictee.arreter();
  speakingId.value = null;
  if (refocus) nextTick(() => launcher.value?.focus());
}

/** Sur téléphone le panneau couvre l'écran : suivre un lien de figure doit le fermer. */
function onFigureLink() {
  if (window.matchMedia('(max-width: 639px)').matches) hide(false);
}

async function ask(question: string, spoken = false) {
  const text = question.trim();
  if (!text || busy.value || !variant?.loadAdapter) return;
  draft.value = '';
  busy.value = true;
  messages.value.push({ id: nextId++, role: 'user', text, sources: [] });
  messages.value.push({ id: nextId++, role: 'assistant', text: '', sources: [], pending: true });
  const answer = messages.value.at(-1)!;
  scrollDown();
  // Question dictée → réponse lue au fil du flux. Question tapée → silence.
  lecture.arreter();
  speakingId.value = spoken && lecture.disponible.value ? answer.id : null;

  controller = new AbortController();
  let finished = false;
  try {
    adapter ??= (await variant.loadAdapter())({});
    for await (const event of adapter.send(text, {
      signal: controller.signal,
      lang: lang.value,
    })) {
      if (event.type === 'token') {
        answer.text += event.text;
        if (speakingId.value === answer.id) lecture.pousser(event.text);
        scrollDown();
      } else if (event.type === 'sources') {
        answer.sources = event.sources;
      } else if (event.type === 'error') {
        answer.error = event.message;
        finished = true;
      } else if (event.type === 'done') {
        finished = true;
      }
    }
    if (!finished && !controller.signal.aborted) {
      answer.error = 'La réponse s’est interrompue. Reposez la question.';
    }
  } catch {
    if (!controller.signal.aborted) {
      answer.error = 'L’assistant n’a pas pu répondre. Réessayez dans un instant.';
    }
  } finally {
    answer.pending = false;
    busy.value = false;
    if (speakingId.value === answer.id) {
      lecture.terminer();
      // Rien à lire (erreur, réponse vide) : ne pas laisser le bouton sur « Arrêter ».
      nextTick(() => {
        if (!lecture.enLecture.value && speakingId.value === answer.id) speakingId.value = null;
      });
    }
    controller = null;
    scrollDown();
    nextTick(() => field.value?.focus());
  }
}

function onEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing) return;
  event.preventDefault();
  ask(draft.value);
}

function reset() {
  controller?.abort();
  lecture.arreter();
  speakingId.value = null;
  messages.value = [];
  adapter = null;
  nextTick(() => field.value?.focus());
}
</script>

<template>
  <div v-if="visible" class="obs-assistant" data-clarity-mask="true">
    <button
      v-show="!open"
      ref="launcher"
      type="button"
      class="obs-assistant-launcher"
      aria-haspopup="dialog"
      :aria-expanded="open"
      aria-controls="obs-assistant-panel"
      @click="show"
    >
      <UIcon name="i-heroicons-chat-bubble-left-right" class="h-5 w-5" />
      <span>Poser une question</span>
    </button>

    <section
      v-show="open"
      id="obs-assistant-panel"
      class="obs-assistant-panel"
      role="dialog"
      aria-label="Assistant de l’Observatoire"
      @keydown.esc="hide()"
    >
      <header class="obs-assistant-head obs-dark">
        <div class="min-w-0">
          <p class="text-[15px] font-semibold leading-tight">
            Assistant {{ MIGRATIONS_NAME_SHORT }}
          </p>
          <p class="obs-assistant-sub">
            Démonstration · répond à partir des chiffres du tableau de bord
          </p>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <button
            v-if="messages.length"
            type="button"
            class="obs-assistant-icon"
            aria-label="Nouvelle conversation"
            title="Nouvelle conversation"
            @click="reset"
          >
            <UIcon name="i-heroicons-arrow-path" class="h-5 w-5" />
          </button>
          <button
            type="button"
            class="obs-assistant-icon"
            aria-label="Fermer l’assistant"
            title="Fermer"
            @click="hide()"
          >
            <UIcon name="i-heroicons-x-mark" class="h-5 w-5" />
          </button>
        </div>
      </header>

      <div ref="scroller" class="obs-assistant-body" aria-live="polite">
        <div v-if="!messages.length" class="obs-assistant-welcome">
          <p>
            Posez une question sur les chiffres de l’Observatoire : arrivées aux Canaries, bilan
            humain, départs signalés, interceptions.
          </p>
          <p class="obs-assistant-note">
            L’assistant ne connaît que les données du tableau de bord. Il ne donne aucune
            information sur une personne et ne documente pas les causes. Une réponse générée peut
            contenir une erreur : la figure citée fait foi.
          </p>
          <p v-if="dictee.supporte.value" class="obs-assistant-note">
            Vous pouvez dicter votre question : votre voix est alors envoyée à notre serveur pour
            être transcrite, et la réponse est lue à voix haute.
          </p>
          <ul class="obs-assistant-starters">
            <li v-for="question in starters" :key="question">
              <button type="button" @click="ask(question)">{{ question }}</button>
            </li>
          </ul>
        </div>

        <p v-if="wolof" class="obs-assistant-trial">
          Wolof à l’essai : les réponses sont générées automatiquement et n’ont pas été relues par
          la rédaction.
        </p>

        <template v-for="message in messages" :key="message.id">
          <p v-if="message.role === 'user'" class="obs-assistant-q">{{ message.text }}</p>
          <div v-else class="obs-assistant-a">
            <p v-if="message.pending && !message.text" class="obs-assistant-wait">
              <span class="sr-only">Réponse en cours</span>
              <span aria-hidden="true">● ● ●</span>
            </p>
            <!-- eslint-disable-next-line vue/no-v-html : HTML assaini par DOMPurify (renderChatMarkdown) -->
            <div
              v-if="message.text"
              class="obs-assistant-text"
              v-html="renderChatMarkdown(message.text)"
            />
            <p v-if="message.error" class="obs-assistant-error" role="alert">{{ message.error }}</p>
            <button
              v-if="lecture.disponible.value && message.text && !message.pending"
              type="button"
              class="obs-assistant-listen"
              :aria-pressed="speakingId === message.id"
              @click="toggleListen(message)"
            >
              <UIcon
                :name="
                  speakingId === message.id ? 'i-heroicons-stop-circle' : 'i-heroicons-speaker-wave'
                "
                class="h-4 w-4"
              />
              {{ speakingId === message.id ? 'Arrêter la lecture' : 'Écouter' }}
            </button>
            <div v-if="message.sources.length" class="obs-assistant-figs">
              <p>À voir dans le tableau de bord</p>
              <ul>
                <li v-for="source in message.sources" :key="source.externalId">
                  <MigrationsNavLink
                    :path="MIGRATIONS_PATHS.dashboard"
                    :hash="source.externalId"
                    @click="onFigureLink"
                  >
                    {{ source.title }} <span aria-hidden="true">→</span>
                  </MigrationsNavLink>
                </li>
              </ul>
            </div>
          </div>
        </template>
      </div>

      <div class="obs-assistant-voice">
        <div
          class="obs-assistant-langs"
          role="group"
          aria-label="Langue des réponses et de la voix"
        >
          <button
            v-for="choice in LANGS"
            :key="choice.code"
            type="button"
            :aria-pressed="lang === choice.code"
            @click="setLang(choice.code)"
          >
            {{ choice.label }}
          </button>
        </div>
        <p v-if="dictee.etat.value === 'ecoute'" class="obs-assistant-status" role="status">
          Je vous écoute… touchez le micro pour terminer.
        </p>
        <p
          v-else-if="dictee.etat.value === 'transcription'"
          class="obs-assistant-status"
          role="status"
        >
          Transcription en cours…
        </p>
        <p
          v-else-if="dictee.erreur.value || lecture.erreur.value"
          class="obs-assistant-status"
          role="alert"
        >
          {{ dictee.erreur.value || lecture.erreur.value }}
        </p>
      </div>

      <form class="obs-assistant-form" @submit.prevent="ask(draft)">
        <label for="obs-assistant-field" class="sr-only">Votre question</label>
        <textarea
          id="obs-assistant-field"
          ref="field"
          v-model="draft"
          rows="1"
          maxlength="600"
          placeholder="Votre question sur les chiffres…"
          enterkeyhint="send"
          @keydown.enter="onEnter"
        />
        <button
          v-if="dictee.disponible.value"
          type="button"
          class="obs-assistant-mic"
          :class="{ 'is-on': dictee.enEcoute.value }"
          :aria-pressed="dictee.enEcoute.value"
          :aria-label="dictee.enEcoute.value ? 'Terminer la dictée' : 'Dicter la question'"
          :disabled="busy || dictee.etat.value === 'transcription'"
          @click="toggleMic"
        >
          <UIcon
            :name="dictee.enEcoute.value ? 'i-heroicons-stop' : 'i-heroicons-microphone'"
            class="h-5 w-5"
          />
        </button>
        <button
          v-if="busy"
          type="button"
          class="obs-assistant-send"
          aria-label="Arrêter la réponse"
          @click="controller?.abort()"
        >
          <UIcon name="i-heroicons-stop" class="h-5 w-5" />
        </button>
        <button
          v-else
          type="submit"
          class="obs-assistant-send"
          aria-label="Envoyer la question"
          :disabled="!draft.trim()"
        >
          <UIcon name="i-heroicons-arrow-up" class="h-5 w-5" />
        </button>
      </form>
    </section>
  </div>
</template>

<style scoped>
/* Couleurs : variables `--obs-*` du thème (app/layouts/migrations.vue), jamais de `dark:`. */
.obs-assistant-launcher {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 35;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.1rem;
  border-radius: 999px;
  background: var(--obs-navy);
  color: #fff;
  font-size: 0.9375rem;
  font-weight: 600;
  box-shadow: 0 6px 20px rgba(7, 29, 43, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.18);
}
.obs-assistant-launcher:hover {
  background: var(--obs-petrol);
}
.obs-assistant-launcher:focus-visible,
.obs-assistant-icon:focus-visible,
.obs-assistant-send:focus-visible,
.obs-assistant-starters button:focus-visible {
  outline: 2px solid var(--obs-sand);
  outline-offset: 2px;
}

.obs-assistant-panel {
  position: fixed;
  inset: 0;
  z-index: 45;
  display: flex;
  flex-direction: column;
  background: var(--obs-surface);
  color: var(--obs-ink);
}
@media (min-width: 640px) {
  .obs-assistant-panel {
    inset: auto 1rem 1rem auto;
    width: 26rem;
    height: 40rem;
    max-height: calc(100vh - 5.5rem);
    border: 1px solid var(--obs-rule);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 18px 50px rgba(7, 29, 43, 0.3);
  }
}

.obs-assistant-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 0.75rem 0.75rem 1rem;
  background: var(--obs-navy);
  color: #fff;
}
.obs-assistant-sub {
  margin-top: 0.15rem;
  font-size: 0.75rem;
  color: var(--obs-ink-2);
}
.obs-assistant-icon {
  display: inline-flex;
  padding: 0.5rem;
  border-radius: 8px;
  color: #fff;
}
.obs-assistant-icon:hover {
  background: rgba(255, 255, 255, 0.12);
}

.obs-assistant-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  font-size: 0.9375rem;
  line-height: 1.55;
}
.obs-assistant-welcome {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  color: var(--obs-ink);
}
.obs-assistant-note {
  font-size: 0.8125rem;
  color: var(--obs-ink-3);
}
.obs-assistant-starters {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.obs-assistant-starters button {
  width: 100%;
  text-align: left;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--obs-rule);
  border-radius: 10px;
  background: var(--obs-surface-2);
  color: var(--obs-ink);
  font-size: 0.875rem;
}
.obs-assistant-starters button:hover {
  border-color: var(--obs-accent);
}

.obs-assistant-q {
  align-self: flex-end;
  max-width: 88%;
  padding: 0.55rem 0.85rem;
  border-radius: 14px 14px 4px 14px;
  background: var(--obs-navy);
  color: #fff;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.obs-assistant-a {
  align-self: flex-start;
  max-width: 100%;
  padding: 0.7rem 0.9rem;
  border-radius: 14px 14px 14px 4px;
  background: var(--obs-surface-2);
  color: var(--obs-ink);
  overflow-wrap: anywhere;
}
.obs-assistant-wait {
  color: var(--obs-ink-3);
  letter-spacing: 0.2em;
  font-size: 0.6rem;
}
.obs-assistant-text :deep(p + p),
.obs-assistant-text :deep(ul),
.obs-assistant-text :deep(ol) {
  margin-top: 0.5rem;
}
.obs-assistant-text :deep(ul) {
  list-style: disc;
  padding-left: 1.15rem;
}
.obs-assistant-text :deep(ol) {
  list-style: decimal;
  padding-left: 1.15rem;
}
.obs-assistant-text :deep(li + li) {
  margin-top: 0.25rem;
}
.obs-assistant-text :deep(a) {
  color: var(--obs-accent);
}
.obs-assistant-error {
  margin-top: 0.4rem;
  font-size: 0.875rem;
  color: #a4372c;
}
.obs-assistant-figs {
  margin-top: 0.7rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--obs-rule);
  font-size: 0.8125rem;
}
.obs-assistant-figs p {
  color: var(--obs-ink-3);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  font-size: 0.6875rem;
  font-weight: 600;
}
.obs-assistant-figs a {
  display: inline-block;
  padding: 0.3rem 0;
  color: var(--obs-accent);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.obs-assistant-trial {
  padding: 0.5rem 0.75rem;
  border-radius: 10px;
  background: var(--obs-sand-soft);
  color: var(--obs-ink);
  font-size: 0.8125rem;
}
.obs-assistant-listen {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.6rem;
  padding: 0.3rem 0.6rem;
  border: 1px solid var(--obs-rule);
  border-radius: 999px;
  background: var(--obs-surface);
  color: var(--obs-ink-2);
  font-size: 0.8125rem;
  font-weight: 600;
}
.obs-assistant-listen[aria-pressed='true'] {
  border-color: var(--obs-accent);
  color: var(--obs-accent);
}
.obs-assistant-voice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  padding: 0.5rem 0.75rem 0;
  border-top: 1px solid var(--obs-rule);
  background: var(--obs-surface);
}
.obs-assistant-langs {
  display: inline-flex;
  border: 1px solid var(--obs-rule);
  border-radius: 999px;
  overflow: hidden;
}
.obs-assistant-langs button {
  padding: 0.25rem 0.7rem;
  font-size: 0.8125rem;
  color: var(--obs-ink-2);
}
.obs-assistant-langs button[aria-pressed='true'] {
  background: var(--obs-navy);
  color: #fff;
  font-weight: 600;
}
.obs-assistant-status {
  flex: 1;
  min-width: 10rem;
  font-size: 0.8125rem;
  color: var(--obs-ink-2);
}
.obs-assistant-mic {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--obs-rule);
  border-radius: 10px;
  background: var(--obs-surface);
  color: var(--obs-ink);
}
.obs-assistant-mic.is-on {
  border-color: transparent;
  background: #a4372c;
  color: #fff;
}
.obs-assistant-mic:disabled {
  opacity: 0.45;
}
.obs-assistant-mic:focus-visible,
.obs-assistant-listen:focus-visible,
.obs-assistant-langs button:focus-visible {
  outline: 2px solid var(--obs-accent);
  outline-offset: 2px;
}

.obs-assistant-form {
  display: flex;
  align-items: flex-end;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem 0.75rem;
  background: var(--obs-surface);
}
.obs-assistant-form textarea {
  flex: 1;
  min-height: 2.75rem;
  max-height: 7rem;
  resize: none;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--obs-rule);
  border-radius: 10px;
  background: var(--obs-surface);
  color: var(--obs-ink);
  /* 16 px : en dessous, iOS zoome dans la page à la prise de focus. */
  font-size: 1rem;
  line-height: 1.4;
}
.obs-assistant-form textarea:focus {
  outline: 2px solid var(--obs-accent);
  outline-offset: 0;
  border-color: transparent;
}
.obs-assistant-send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 10px;
  background: var(--obs-accent);
  color: var(--obs-on-accent);
}
.obs-assistant-send:disabled {
  opacity: 0.45;
}

/* Présentation et plein écran : la scène est à la figure, pas à l'assistant. */
:global(html.obs-presenting .obs-assistant),
:global(html.obs-fullscreen .obs-assistant) {
  display: none;
}

@media print {
  .obs-assistant {
    display: none;
  }
}
</style>
