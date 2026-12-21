<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core';
import { isPortraitSheetPath } from '#shared/migrations-privacy';
import { findChatVariant } from '~/config/chat-variants';
import { MIGRATIONS_PATHS } from '~/config/migrations';
import { renderChatMarkdown } from '~/lib/chat/markdown';
import { CLE_MENTION_VOIX, texteMentionVoix } from '~/lib/chat/mention-voix';
import type { ChatAdapter, ChatSource } from '~~/types/chat';

/**
 * Assistant de l'Observatoire : bouton flottant + panneau de conversation « micro d'abord »,
 * ouvrable à tout moment sans quitter la page (le tableau de bord défile derrière).
 *
 * Même ergonomie que l'interface vocale du chat (`Chat/VocalShell.vue`), dans le thème de la
 * section : le MICRO est l'action principale, le clavier reste là en second ; ■ envoie la
 * question dictée ; une question dictée reçoit une réponse LUE, une question tapée non
 * (bouton « Écouter ») ; la ligne d'état ne montre que des étapes réelles ; la langue est
 * explicite (Français | Wolof) et commande la dictée, la réponse et la voix.
 *
 * - N'apparaît que si le serveur dit l'assistant allumé (`GET /api/migrations/assistant`),
 *   demandé APRÈS le montage : rien dans le HTML servi, rien sur un site sans la clé.
 * - Jamais sur une fiche de portrait (la page porte un nom), ni en mode présentation ou
 *   plein écran (masqué par le thème).
 * - Les réponses viennent de `/api/migrations/assistant` : faits calculés, pas de portraits.
 *   Le panneau est masqué à Clarity : une question peut contenir un nom.
 * - Voix : moteur SERVEUR du chat (API RAG : transcription Gemini, voix Gemini du profil
 *   `alt2`), en français comme en wolof — jamais la voix du navigateur. La mention d'usage
 *   du micro est celle du chat, montrée avant le premier enregistrement. Le wolof reste
 *   affiché « à l'essai » : ses réponses ne sont pas relues par la rédaction.
 *   La dictée demande `Permissions-Policy: microphone=(self)` sur `/migrations/**`.
 * - ⚠️ `.obs-assistant-launcher` est lu par le support de conférence (`Deck/Embed.vue`).
 * - Aucune mesure d'audience ici tant que les événements ne sont pas ajoutés à la liste
 *   fermée de `useMigrationsAnalytics()`.
 */

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  sources: ChatSource[];
  spoken?: boolean;
  error?: string;
  pending?: boolean;
}

const route = useRoute();
const variant = findChatVariant('observatoire');

const enabled = ref(false);
const open = ref(false);
const busy = ref(false);
const draft = ref('');
const messages = ref<Message[]>([]);
const field = ref<HTMLInputElement | null>(null);
const scroller = ref<HTMLElement | null>(null);
const launcher = ref<HTMLButtonElement | null>(null);
const micButton = ref<HTMLButtonElement | null>(null);

const visible = computed(() => enabled.value && !isPortraitSheetPath(route.path));

let adapter: ChatAdapter | null = null;
let controller: AbortController | null = null;
let nextId = 1;

// ─── Langue : toujours déclarée ──────────────────────────────────────────────
const LANGS = [
  { code: 'fr-FR', label: 'Français' },
  { code: 'wo-SN', label: 'Wolof' },
] as const;
const lang = ref<string>('fr-FR');
const wolof = computed(() => lang.value.startsWith('wo'));
const starters = computed(() =>
  wolof.value && variant?.starterQuestionsWolof?.length
    ? variant.starterQuestionsWolof
    : (variant?.starterQuestions ?? []),
);

// ─── Voix ────────────────────────────────────────────────────────────────────
/** Profil vocal de l'API RAG : synthèse Gemini (cf. variante `gemini-voix-gemini`). */
const VOICE_PROFILE = variant?.voiceProfile ?? 'alt2';
/** Réponse en cours de lecture (identifiant du message), ou `null`. */
const speakingId = ref<number | null>(null);
const localError = ref<string | null>(null);

const lecture = useLectureVocale({ lang, profil: VOICE_PROFILE, memoriser: false, serveur: true });
const dictee = useDicteeVocale({
  lang,
  profil: VOICE_PROFILE,
  serveur: true,
  onTexte: (texte) => {
    if (texte.trim()) void ask(texte, true);
  },
});
const micAvailable = computed(() => dictee.disponible.value);

// Mention d'usage du micro : la même que celle du chat, vue une fois par navigateur.
const consentSeen = useLocalStorage(CLE_MENTION_VOIX, false);
const consentShown = ref(false);
const consentText = computed(() => texteMentionVoix(true, true));

/** Chronomètre d'écoute, et plafond de transcription côté interface. */
const seconds = ref(0);
let ticking: ReturnType<typeof setInterval> | null = null;
let transcribeLimit: ReturnType<typeof setTimeout> | null = null;
const clearTimers = () => {
  if (ticking) clearInterval(ticking);
  if (transcribeLimit) clearTimeout(transcribeLimit);
  ticking = null;
  transcribeLimit = null;
};
watch(dictee.etat, (state) => {
  clearTimers();
  if (state === 'ecoute') {
    seconds.value = 0;
    ticking = setInterval(() => (seconds.value += 1), 1000);
  } else if (state === 'transcription') {
    transcribeLimit = setTimeout(() => {
      dictee.arreter();
      localError.value =
        'La transcription prend trop de temps. Réessayez, ou écrivez votre question.';
    }, 45_000);
  }
});
const chrono = computed(
  () => `${Math.floor(seconds.value / 60)}:${String(seconds.value % 60).padStart(2, '0')}`,
);

/** Une étape RÉELLE à la fois — rien n'est simulé. */
const state = computed<
  'consent' | 'listening' | 'transcribing' | 'searching' | 'writing' | 'reading' | 'idle'
>(() => {
  if (consentShown.value) return 'consent';
  if (dictee.etat.value === 'ecoute') return 'listening';
  if (dictee.etat.value === 'transcription') return 'transcribing';
  if (busy.value) return messages.value.at(-1)?.text ? 'writing' : 'searching';
  if (lecture.enLecture.value) return 'reading';
  return 'idle';
});
const voiceError = computed(
  () => localError.value || dictee.erreur.value || lecture.erreur.value || null,
);

watch(lecture.enLecture, (on) => {
  if (!on && !busy.value) speakingId.value = null;
});

function stopReading() {
  lecture.arreter();
  speakingId.value = null;
}
function startDictation() {
  localError.value = null;
  dictee.effacerErreur();
  // Dans le geste : c'est le seul moment où le navigateur accorde le droit de jouer du son
  // (la réponse à une question dictée sera lue), et on coupe ce qui se lit.
  stopReading();
  lecture.activer();
  dictee.basculer();
}
function onMic() {
  if (busy.value) return;
  if (!consentSeen.value) {
    consentShown.value = true;
    return;
  }
  startDictation();
}
function acceptConsent() {
  consentSeen.value = true;
  consentShown.value = false;
  startDictation();
}
function toggleListen(message: Message) {
  if (speakingId.value === message.id) return stopReading();
  speakingId.value = message.id;
  lecture.lire(message.text);
}
function setLang(code: string) {
  if (lang.value === code) return;
  stopReading();
  dictee.arreter();
  lang.value = code;
}

// ─── Ouverture ───────────────────────────────────────────────────────────────
onMounted(async () => {
  try {
    const status = await $fetch<{ enabled: boolean }>('/api/migrations/assistant');
    enabled.value = status.enabled === true;
  } catch {
    enabled.value = false;
  }
});
onBeforeUnmount(() => {
  controller?.abort();
  clearTimers();
});

const scrollDown = () =>
  nextTick(() => scroller.value?.scrollTo({ top: scroller.value.scrollHeight }));

function show() {
  open.value = true;
  // Le micro d'abord : pas de clavier qui s'ouvre tout seul sur téléphone.
  nextTick(() => (micButton.value ?? field.value)?.focus());
  scrollDown();
}
function hide(refocus = true) {
  open.value = false;
  stopReading();
  dictee.arreter();
  consentShown.value = false;
  if (refocus) nextTick(() => launcher.value?.focus());
}

/** Sur téléphone le panneau couvre l'écran : suivre un lien de figure doit le fermer. */
function onFigureLink() {
  if (window.matchMedia('(max-width: 639px)').matches) hide(false);
}

// ─── Question → réponse ──────────────────────────────────────────────────────
async function ask(question: string, spoken = false) {
  const text = question.trim();
  if (!text || busy.value || !variant?.loadAdapter) return;
  draft.value = '';
  localError.value = null;
  busy.value = true;
  messages.value.push({ id: nextId++, role: 'user', text, sources: [], spoken });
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
      // Rien à lire (erreur, réponse vide) : ne pas laisser l'état sur « lecture ».
      nextTick(() => {
        if (!lecture.enLecture.value && speakingId.value === answer.id) speakingId.value = null;
      });
    }
    controller = null;
    scrollDown();
  }
}

function stopAnswer() {
  controller?.abort();
  stopReading();
}

function reset() {
  controller?.abort();
  stopReading();
  dictee.arreter();
  localError.value = null;
  messages.value = [];
  adapter = null;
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
      <span class="obs-assistant-launcher-mic" aria-hidden="true">
        <UIcon name="i-lucide-mic" class="h-5 w-5" />
      </span>
      <span class="obs-assistant-launcher-text">
        <span class="block font-semibold leading-tight">Posez votre question</span>
        <span class="obs-assistant-launcher-sub">À voix haute ou par écrit</span>
      </span>
    </button>

    <section
      v-show="open"
      id="obs-assistant-panel"
      class="obs-assistant-panel"
      role="dialog"
      aria-label="Assistant de l’Observatoire"
      @keydown.esc="hide()"
    >
      <!-- En-tête : nom, langue, nouveau fil, fermer. -->
      <header class="obs-assistant-head obs-dark">
        <p class="obs-assistant-title">
          Assistant
          <span class="obs-assistant-badge">Démo</span>
        </p>
        <div class="flex shrink-0 items-center gap-1">
          <div class="obs-assistant-langs" role="radiogroup" aria-label="Langue de la conversation">
            <button
              v-for="choice in LANGS"
              :key="choice.code"
              type="button"
              role="radio"
              :aria-checked="lang === choice.code"
              :disabled="state === 'listening' || state === 'transcribing'"
              @click="setLang(choice.code)"
            >
              {{ choice.label }}
            </button>
          </div>
          <button
            v-if="messages.length"
            type="button"
            class="obs-assistant-icon"
            aria-label="Nouvelle conversation"
            title="Nouvelle conversation"
            @click="reset"
          >
            <UIcon name="i-lucide-square-pen" class="h-5 w-5" />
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

      <!-- Conversation -->
      <div ref="scroller" class="obs-assistant-body">
        <p v-if="wolof" class="obs-assistant-trial">
          Wolof à l’essai : les réponses sont générées automatiquement et n’ont pas été relues par
          la rédaction.
        </p>

        <div v-if="!messages.length" class="obs-assistant-welcome">
          <h2>Posez votre question</h2>
          <p class="obs-assistant-lead">
            Sur les chiffres de l’Observatoire : arrivées, bilan humain, départs, interceptions.
          </p>
          <p class="obs-assistant-eg">Par exemple</p>
          <ul class="obs-assistant-starters">
            <li v-for="question in starters" :key="question">
              <button type="button" :disabled="busy" @click="ask(question)">
                <span>{{ question }}</span>
                <UIcon name="i-heroicons-chevron-right" class="h-4 w-4 shrink-0" />
              </button>
            </li>
          </ul>
          <p class="obs-assistant-note">
            L’assistant ne connaît que les données du tableau de bord. Il ne donne aucune
            information sur une personne. Une réponse générée peut contenir une erreur : la figure
            citée fait foi.
          </p>
        </div>

        <template v-for="message in messages" :key="message.id">
          <p v-if="message.role === 'user'" class="obs-assistant-q">
            <UIcon
              v-if="message.spoken"
              name="i-lucide-mic"
              class="mr-1 inline h-3.5 w-3.5 align-[-2px] opacity-70"
              aria-label="Question dictée"
            />{{ message.text }}
          </p>
          <div v-else class="obs-assistant-a">
            <p v-if="message.pending && !message.text" class="obs-assistant-wait">
              <span class="sr-only">Réponse en cours</span>
              <span aria-hidden="true"><i /><i /><i /></span>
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
                :name="speakingId === message.id ? 'i-lucide-square' : 'i-lucide-play'"
                class="h-4 w-4"
              />
              {{ speakingId === message.id ? 'Arrêter' : 'Écouter' }}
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
                    <UIcon name="i-lucide-chart-column" class="h-4 w-4 shrink-0" />
                    <span>{{ source.title }}</span>
                  </MigrationsNavLink>
                </li>
              </ul>
            </div>
          </div>
        </template>
      </div>

      <!-- Dock : état, micro, clavier. -->
      <div class="obs-assistant-dock">
        <div class="obs-assistant-status" role="status" aria-live="polite">
          <p v-if="voiceError && state === 'idle'" class="is-warn">{{ voiceError }}</p>
          <p v-else-if="state === 'listening'" class="is-live">
            <span class="obs-assistant-dot" aria-hidden="true" />
            Écoute… parlez{{ wolof ? ' en wolof' : '' }} · {{ chrono }}
          </p>
          <p v-else-if="state !== 'idle' && state !== 'consent'" class="is-step">
            <UIcon
              :name="state === 'reading' ? 'i-lucide-volume-2' : 'i-lucide-loader-circle'"
              class="h-4 w-4"
              :class="{ 'animate-spin': state !== 'reading' }"
            />
            <template v-if="state === 'transcribing'">Je transcris votre voix…</template>
            <template v-else-if="state === 'searching'">Je cherche dans les chiffres…</template>
            <template v-else-if="state === 'writing'">Je rédige la réponse…</template>
            <template v-else>Je lis la réponse</template>
          </p>
        </div>

        <!-- Mention avant le premier enregistrement. -->
        <div v-if="state === 'consent'" class="obs-assistant-consent">
          <p>{{ consentText }}</p>
          <div>
            <button type="button" class="is-primary" @click="acceptConsent">
              Autoriser et parler
            </button>
            <button type="button" @click="consentShown = false">Annuler</button>
          </div>
        </div>

        <div v-else-if="micAvailable" class="obs-assistant-micro">
          <!-- Écoute : ✕ annule, ■ envoie. -->
          <template v-if="state === 'listening' || state === 'transcribing'">
            <div class="obs-assistant-micro-row">
              <button
                type="button"
                class="obs-assistant-side"
                aria-label="Annuler"
                @click="dictee.arreter()"
              >
                <UIcon name="i-heroicons-x-mark" class="h-6 w-6" />
              </button>
              <button
                type="button"
                class="obs-assistant-big"
                :class="state === 'listening' ? 'is-live' : 'is-wait'"
                :disabled="state === 'transcribing'"
                :aria-label="state === 'listening' ? 'Envoyer' : 'Transcription en cours'"
                @click="dictee.terminer()"
              >
                <UIcon
                  :name="state === 'listening' ? 'i-lucide-square' : 'i-lucide-loader-circle'"
                  class="h-8 w-8"
                  :class="{ 'animate-spin': state === 'transcribing' }"
                />
              </button>
              <span class="obs-assistant-side is-ghost" aria-hidden="true" />
            </div>
            <p class="obs-assistant-hint">
              {{ state === 'listening' ? '■ pour envoyer · ✕ pour annuler' : '✕ pour annuler' }}
            </p>
          </template>

          <template v-else-if="busy">
            <button
              type="button"
              class="obs-assistant-big is-stop"
              aria-label="Arrêter la réponse"
              @click="stopAnswer"
            >
              <UIcon name="i-lucide-square" class="h-7 w-7" />
            </button>
            <p class="obs-assistant-hint">Arrêter la réponse</p>
          </template>

          <template v-else-if="state === 'reading'">
            <button
              type="button"
              class="obs-assistant-big"
              aria-label="Arrêter la lecture"
              @click="stopReading"
            >
              <UIcon name="i-lucide-square" class="h-7 w-7" />
            </button>
            <p class="obs-assistant-hint">Arrêter la lecture</p>
          </template>

          <!-- Repos : le micro, action principale. -->
          <template v-else>
            <button
              ref="micButton"
              type="button"
              class="obs-assistant-big"
              :class="{ 'is-small': messages.length }"
              :aria-label="wolof ? 'Appuyer pour parler en wolof' : 'Appuyer pour parler'"
              @click="onMic"
            >
              <UIcon name="i-lucide-mic" class="h-8 w-8" />
            </button>
            <p v-if="!messages.length" class="obs-assistant-hint is-strong">
              Appuyer pour parler{{ wolof ? ' en wolof' : '' }}
            </p>
          </template>
        </div>

        <p v-else-if="dictee.permissionRefusee.value" class="obs-assistant-hint is-warn">
          Le micro est refusé : réautorisez-le dans votre navigateur, ou écrivez votre question.
        </p>

        <!-- Clavier, en second. -->
        <form
          v-if="state !== 'listening' && state !== 'transcribing' && state !== 'consent'"
          class="obs-assistant-form"
          @submit.prevent="ask(draft)"
        >
          <input
            id="obs-assistant-field"
            ref="field"
            v-model="draft"
            type="text"
            maxlength="600"
            enterkeyhint="send"
            autocomplete="off"
            aria-label="Votre question"
            :placeholder="micAvailable ? 'Ou écrivez votre question' : 'Écrivez votre question'"
          />
          <button type="submit" aria-label="Envoyer la question" :disabled="!draft.trim() || busy">
            <UIcon name="i-lucide-arrow-up" class="h-5 w-5" />
          </button>
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Couleurs : variables `--obs-*` du thème (app/layouts/migrations.vue), jamais de `dark:`. */

/* ─── Bouton flottant ─────────────────────────────────────────────────────── */
.obs-assistant-launcher {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 35;
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.45rem 1.15rem 0.45rem 0.45rem;
  border-radius: 999px;
  background: var(--obs-navy);
  color: #fff;
  font-size: 0.9375rem;
  text-align: left;
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: 0 10px 30px rgba(7, 29, 43, 0.35);
  transition: transform 0.15s ease;
}
.obs-assistant-launcher:hover {
  transform: translateY(-2px);
}
.obs-assistant-launcher-mic {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.6rem;
  height: 2.6rem;
  border-radius: 999px;
  background: var(--obs-turquoise);
  color: var(--obs-navy);
}
.obs-assistant-launcher-sub {
  display: block;
  font-size: 0.75rem;
  color: #c9d8de;
}

/* ─── Panneau ─────────────────────────────────────────────────────────────── */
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
    width: 27rem;
    height: 44rem;
    max-height: calc(100vh - 5.5rem);
    border: 1px solid var(--obs-rule);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 24px 60px rgba(7, 29, 43, 0.32);
  }
}

.obs-assistant-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.6rem 0.6rem 0.6rem 1rem;
  background: var(--obs-navy);
  color: #fff;
}
.obs-assistant-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  font-size: 1rem;
  font-weight: 600;
}
.obs-assistant-badge {
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}
.obs-assistant-langs {
  display: inline-flex;
  padding: 2px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
}
.obs-assistant-langs button {
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  font-size: 0.8125rem;
  color: #c9d8de;
}
.obs-assistant-langs button[aria-checked='true'] {
  background: #fff;
  color: var(--obs-navy);
  font-weight: 600;
}
.obs-assistant-icon {
  display: inline-flex;
  padding: 0.5rem;
  border-radius: 999px;
  color: #fff;
}
.obs-assistant-icon:hover {
  background: rgba(255, 255, 255, 0.12);
}

/* ─── Conversation ────────────────────────────────────────────────────────── */
.obs-assistant-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  background: var(--obs-surface-2);
  font-size: 0.9375rem;
  line-height: 1.55;
}
.obs-assistant-trial {
  padding: 0.5rem 0.75rem;
  border-radius: 12px;
  background: var(--obs-sand-soft);
  color: var(--obs-ink);
  font-size: 0.8125rem;
}
.obs-assistant-welcome {
  display: flex;
  flex-direction: column;
  padding-top: 0.5rem;
}
.obs-assistant-welcome h2 {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  color: var(--obs-ink);
}
.obs-assistant-lead {
  margin-top: 0.4rem;
  text-align: center;
  color: var(--obs-ink-2);
}
.obs-assistant-eg {
  margin: 1.25rem 0 0.4rem 0.25rem;
  font-size: 0.8125rem;
  color: var(--obs-ink-3);
}
.obs-assistant-starters {
  overflow: hidden;
  border: 1px solid var(--obs-rule);
  border-radius: 16px;
  background: var(--obs-surface);
}
.obs-assistant-starters li + li {
  border-top: 1px solid var(--obs-rule);
}
.obs-assistant-starters button {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.8rem 1rem;
  text-align: left;
  font-size: 0.875rem;
  color: var(--obs-ink);
}
.obs-assistant-starters button:hover {
  background: var(--obs-surface-2);
}
.obs-assistant-starters button .iconify {
  color: var(--obs-ink-3);
}
.obs-assistant-note {
  margin-top: 1rem;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--obs-ink-3);
}

.obs-assistant-q {
  align-self: flex-end;
  max-width: 88%;
  padding: 0.6rem 0.95rem;
  border-radius: 18px 18px 4px 18px;
  background: var(--obs-navy);
  color: #fff;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.obs-assistant-a {
  align-self: flex-start;
  max-width: 100%;
  padding: 0.8rem 1rem;
  border: 1px solid var(--obs-rule);
  border-radius: 18px 18px 18px 4px;
  background: var(--obs-surface);
  color: var(--obs-ink);
  overflow-wrap: anywhere;
}
.obs-assistant-wait span {
  display: inline-flex;
  gap: 0.3rem;
}
.obs-assistant-wait i {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background: var(--obs-ink-3);
  animation: obs-assistant-bounce 1.2s infinite ease-in-out;
}
.obs-assistant-wait i:nth-child(2) {
  animation-delay: 0.15s;
}
.obs-assistant-wait i:nth-child(3) {
  animation-delay: 0.3s;
}
@keyframes obs-assistant-bounce {
  0%,
  80%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-3px);
  }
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
.obs-assistant-listen {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2.5rem;
  margin-top: 0.7rem;
  padding: 0 1rem;
  border-radius: 999px;
  background: var(--obs-map-cited);
  color: var(--obs-accent);
  font-size: 0.875rem;
  font-weight: 600;
}
.obs-assistant-listen[aria-pressed='true'] {
  background: var(--obs-accent);
  color: var(--obs-on-accent);
}
.obs-assistant-figs {
  margin-top: 0.8rem;
  padding-top: 0.7rem;
  border-top: 1px solid var(--obs-rule);
}
.obs-assistant-figs p {
  margin-bottom: 0.4rem;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--obs-ink-3);
}
.obs-assistant-figs ul {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.obs-assistant-figs a {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--obs-rule);
  border-radius: 12px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--obs-ink);
}
.obs-assistant-figs a:hover {
  border-color: var(--obs-accent);
  color: var(--obs-accent);
}

/* ─── Dock : état, micro, clavier ─────────────────────────────────────────── */
.obs-assistant-dock {
  padding: 0.6rem 1rem 0.9rem;
  border-top: 1px solid var(--obs-rule);
  background: var(--obs-surface);
}
.obs-assistant-status {
  display: flex;
  min-height: 1.9rem;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 0.875rem;
}
.obs-assistant-status p {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.obs-assistant-status .is-warn {
  color: #9a5b10;
}
.obs-assistant-status .is-live {
  font-weight: 600;
  color: #b3372b;
}
.obs-assistant-status .is-step {
  padding: 0.2rem 0.8rem;
  border-radius: 999px;
  background: var(--obs-surface-2);
  color: var(--obs-ink-2);
}
.obs-assistant-dot {
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 999px;
  background: #d2463a;
  animation: obs-assistant-pulse 1.2s infinite ease-in-out;
}
@keyframes obs-assistant-pulse {
  50% {
    opacity: 0.35;
    transform: scale(0.8);
  }
}

.obs-assistant-consent {
  margin-top: 0.4rem;
  padding: 0.8rem 1rem;
  border: 1px solid var(--obs-rule);
  border-radius: 16px;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--obs-ink-2);
}
.obs-assistant-consent div {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.7rem;
}
.obs-assistant-consent button {
  padding: 0.5rem 1rem;
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--obs-ink-2);
}
.obs-assistant-consent button.is-primary {
  background: var(--obs-accent);
  color: var(--obs-on-accent);
}

.obs-assistant-micro {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 0.35rem;
}
.obs-assistant-micro-row {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}
.obs-assistant-big {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 5rem;
  height: 5rem;
  border-radius: 999px;
  background: var(--obs-accent);
  color: var(--obs-on-accent);
  box-shadow:
    0 0 0 8px var(--obs-map-cited),
    0 10px 24px rgba(11, 107, 96, 0.3);
  margin: 8px;
  transition:
    transform 0.12s ease,
    background 0.15s ease;
}
.obs-assistant-big:hover {
  background: var(--obs-map-islands);
}
.obs-assistant-big:active {
  transform: scale(0.95);
}
.obs-assistant-big.is-small {
  width: 4rem;
  height: 4rem;
}
.obs-assistant-big.is-live {
  background: #d2463a;
  box-shadow:
    0 0 0 8px #fbe3e0,
    0 10px 24px rgba(210, 70, 58, 0.3);
  animation: obs-assistant-ring 1.6s infinite ease-out;
}
@keyframes obs-assistant-ring {
  0% {
    box-shadow:
      0 0 0 4px #fbe3e0,
      0 10px 24px rgba(210, 70, 58, 0.3);
  }
  70% {
    box-shadow:
      0 0 0 14px rgba(251, 227, 224, 0.35),
      0 10px 24px rgba(210, 70, 58, 0.3);
  }
  100% {
    box-shadow:
      0 0 0 4px #fbe3e0,
      0 10px 24px rgba(210, 70, 58, 0.3);
  }
}
.obs-assistant-big.is-wait {
  background: var(--obs-data-unknown);
  box-shadow: 0 0 0 8px var(--obs-surface-2);
  cursor: wait;
}
.obs-assistant-big.is-stop {
  background: var(--obs-navy);
  box-shadow: 0 0 0 8px var(--obs-surface-2);
}
.obs-assistant-side {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 999px;
  background: var(--obs-surface-2);
  color: var(--obs-ink-2);
}
.obs-assistant-side.is-ghost {
  background: transparent;
}
.obs-assistant-hint {
  margin-top: 0.35rem;
  text-align: center;
  font-size: 0.75rem;
  color: var(--obs-ink-3);
}
.obs-assistant-hint.is-strong {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--obs-accent);
}
.obs-assistant-hint.is-warn {
  font-size: 0.8125rem;
  color: #9a5b10;
}

.obs-assistant-form {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.8rem;
}
.obs-assistant-form input {
  flex: 1;
  min-width: 0;
  padding: 0.65rem 1.1rem;
  border: 1px solid var(--obs-rule);
  border-radius: 999px;
  background: var(--obs-surface);
  color: var(--obs-ink);
  /* 16 px : en dessous, iOS zoome dans la page à la prise de focus. */
  font-size: 1rem;
}
.obs-assistant-form input:focus {
  outline: 2px solid var(--obs-accent);
  outline-offset: 0;
  border-color: transparent;
}
.obs-assistant-form button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  flex-shrink: 0;
  border-radius: 999px;
  background: var(--obs-accent);
  color: var(--obs-on-accent);
}
.obs-assistant-form button:disabled {
  opacity: 0.3;
}

.obs-assistant-launcher:focus-visible,
.obs-assistant-icon:focus-visible,
.obs-assistant-langs button:focus-visible {
  outline: 2px solid var(--obs-sand);
  outline-offset: 2px;
}
.obs-assistant-big:focus-visible,
.obs-assistant-side:focus-visible,
.obs-assistant-listen:focus-visible,
.obs-assistant-starters button:focus-visible,
.obs-assistant-figs a:focus-visible,
.obs-assistant-form button:focus-visible,
.obs-assistant-consent button:focus-visible {
  outline: 2px solid var(--obs-ink);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .obs-assistant-big.is-live,
  .obs-assistant-dot,
  .obs-assistant-wait i {
    animation: none;
  }
  .obs-assistant-launcher,
  .obs-assistant-big {
    transition: none;
  }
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
