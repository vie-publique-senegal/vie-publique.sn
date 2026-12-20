<script setup lang="ts">
/**
 * Page d'un événement (module Événements). Contenu : `shared/events.ts`, source unique.
 * Doc : docs/modules/evenements/evenements.md.
 *
 * Mobile d'abord : le premier écran donne le titre, la date, l'heure, le lieu et le
 * bouton d'inscription ; le formulaire Eventbrite vient JUSTE après (ancre `#inscription`).
 * Programme, intervenants et teaser ne s'affichent que s'ils sont renseignés.
 */
import {
  formatVenue,
  getSiteEvent,
  googleCalendarUrl,
  isEventPast,
  type SiteEvent,
} from '#shared/events';

// 1. Route et données
const route = useRoute();
const slug = String(route.params.slug);
const found = getSiteEvent(slug);
if (!found) {
  throw createError({ statusCode: 404, statusMessage: 'Événement introuvable', fatal: true });
}
const siteEvent: SiteEvent = found;
const { siteUrl } = useSiteMetadata();

// 2. Helpers
const absolute = (path: string) => (path.startsWith('http') ? path : `${siteUrl}${path}`);

// 3. Valeurs dérivées
const pageUrl = `${siteUrl}/evenements/${siteEvent.slug}`;
const past = isEventPast(siteEvent);
const registration = siteEvent.registration;
const ticketing = registration.mode === 'external' ? registration.provider : 'internal';
const venueLine = formatVenue(siteEvent);
const googleCalendar = googleCalendarUrl(siteEvent, siteUrl);
const icsUrl = `/api/evenements/${siteEvent.slug}/calendrier`;
const mapsUrl =
  siteEvent.venue.latitude !== undefined && siteEvent.venue.longitude !== undefined
    ? `https://www.google.com/maps/search/?api=1&query=${siteEvent.venue.latitude},${siteEvent.venue.longitude}`
    : null;

const shareText = `${siteEvent.title} — ${siteEvent.dateLabel}`;
const shareLinks = [
  {
    label: 'WhatsApp',
    icon: 'i-simple-icons-whatsapp',
    href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${pageUrl}`)}`,
  },
  {
    label: 'Facebook',
    icon: 'i-simple-icons-facebook',
    href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`,
  },
  {
    label: 'X',
    icon: 'i-simple-icons-x',
    href: `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(pageUrl)}`,
  },
  {
    label: 'LinkedIn',
    icon: 'i-simple-icons-linkedin',
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`,
  },
];

// Analytics (liste fermée, aucune donnée personnelle : composable dédié)
const { trackView, trackRegistrationClick, trackRegistrationComplete } = useEventsAnalytics(
  siteEvent.slug,
);
const registered = ref(false);

const onRegistrationClick = (placement: string) => trackRegistrationClick(placement, ticketing);
const onOrderComplete = () => {
  registered.value = true;
  trackRegistrationComplete(ticketing);
};

onMounted(() => trackView(ticketing));

// Horaires : plage complète si la fin est confirmée, sinon l'heure de début seule
const hours =
  siteEvent.endDate && siteEvent.hoursLabel
    ? siteEvent.hoursLabel
    : `À partir de ${siteEvent.startTimeLabel}`;

// Données structurées : un nœud `Event` (WebSite, Organization et fil d'Ariane sont
// déjà émis par @nuxtjs/seo et <AppBreadcrumb>). Fin non confirmée → `endDate` absent.
const eventSchema = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'Event',
  name: siteEvent.title,
  alternateName: siteEvent.theme,
  description: siteEvent.summary,
  url: pageUrl,
  image: [absolute(siteEvent.shareImage.src), absolute(siteEvent.image.src)],
  startDate: siteEvent.startDate,
  ...(siteEvent.endDate && { endDate: siteEvent.endDate }),
  eventStatus: 'https://schema.org/EventScheduled',
  eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
  inLanguage: 'fr',
  isAccessibleForFree: registration.free,
  location: {
    '@type': 'Place',
    name: siteEvent.venue.name,
    address: {
      '@type': 'PostalAddress',
      ...(siteEvent.venue.street && { streetAddress: siteEvent.venue.street }),
      addressLocality: siteEvent.venue.locality,
      ...(siteEvent.venue.region && { addressRegion: siteEvent.venue.region }),
      ...(siteEvent.venue.postalCode && { postalCode: siteEvent.venue.postalCode }),
      addressCountry: siteEvent.venue.country,
    },
    ...(siteEvent.venue.latitude !== undefined && {
      geo: {
        '@type': 'GeoCoordinates',
        latitude: siteEvent.venue.latitude,
        longitude: siteEvent.venue.longitude,
      },
    }),
  },
  organizer: {
    '@type': 'Organization',
    name: siteEvent.organizer.name,
    url: siteEvent.organizer.url,
  },
  ...(registration.mode === 'external' && {
    offers: {
      '@type': 'Offer',
      url: pageUrl,
      ...(registration.free && { price: 0, priceCurrency: 'XOF' }),
      availability: 'https://schema.org/InStock',
    },
  }),
  ...(siteEvent.speakers.length && {
    performer: siteEvent.speakers.map((speaker) => ({ '@type': 'Person', name: speaker.name })),
  }),
}));

// 4. SEO en dernier
useSeoMeta({
  title: siteEvent.title,
  description: siteEvent.summary,
  ogTitle: siteEvent.title,
  ogDescription: siteEvent.summary,
  ogType: 'website',
  ogUrl: pageUrl,
  ogImage: absolute(siteEvent.shareImage.src),
  ogImageType: 'image/jpeg',
  ogImageWidth: siteEvent.shareImage.width,
  ogImageHeight: siteEvent.shareImage.height,
  ogImageAlt: siteEvent.image.alt,
  twitterCard: 'summary_large_image',
  twitterTitle: siteEvent.title,
  twitterDescription: siteEvent.summary,
  twitterImage: absolute(siteEvent.shareImage.src),
});

useHead({
  link: [{ rel: 'canonical', href: pageUrl }],
  script: [
    {
      key: 'ld-event',
      type: 'application/ld+json',
      innerHTML: computed(() => JSON.stringify(eventSchema.value)),
    },
  ],
});
</script>

<template>
  <div>
    <!-- Ouverture : identité de l'affiche (bleu nuit, jaune) -->
    <section class="ev-hero text-white">
      <div class="relative z-10 mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 lg:px-8 lg:pb-12">
        <div class="ev-breadcrumb">
          <AppBreadcrumb
            :items="[{ label: 'Événements', to: '/evenements' }, { label: siteEvent.title }]"
          />
        </div>

        <div
          class="mt-2 lg:mt-4"
          :class="
            siteEvent.backdrop
              ? 'lg:max-w-[31rem]'
              : 'grid items-center gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10'
          "
        >
          <div>
            <p class="text-sm font-semibold uppercase tracking-wider text-[#F4C430]">
              {{ siteEvent.kind }}
            </p>
            <h1 class="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-[2.6rem]">
              {{ siteEvent.title }}
            </h1>
            <p class="mt-3 text-lg text-white/85 sm:text-xl">{{ siteEvent.theme }}</p>

            <dl class="mt-6 grid gap-3 text-base sm:grid-cols-3 lg:grid-cols-1">
              <div class="ev-fact">
                <dt>Date</dt>
                <dd>{{ siteEvent.dateLabel }}</dd>
              </div>
              <div class="ev-fact">
                <dt>Horaires</dt>
                <dd>
                  {{ hours }}
                  <span
                    v-if="!siteEvent.endDate && siteEvent.endNote"
                    class="block text-sm font-normal text-white/70"
                  >
                    {{ siteEvent.endNote }}
                  </span>
                </dd>
              </div>
              <div class="ev-fact">
                <dt>Lieu</dt>
                <dd>{{ siteEvent.venue.name }}, {{ siteEvent.venue.locality }}</dd>
              </div>
            </dl>

            <div v-if="!past" class="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#inscription"
                class="ev-cta inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold"
                @click="onRegistrationClick('hero')"
              >
                {{ registration.free ? 'S’inscrire gratuitement' : 'S’inscrire' }}
                <UIcon name="i-heroicons-arrow-down" class="size-5" aria-hidden="true" />
              </a>
              <a
                href="#agenda"
                class="inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-sm font-medium text-white ring-1 ring-inset ring-white/40 transition hover:bg-white/10"
              >
                <UIcon name="i-heroicons-calendar-days" class="size-5" aria-hidden="true" />
                Ajouter à l’agenda
              </a>
            </div>
            <p v-else class="mt-7 rounded-lg bg-white/10 px-4 py-3 text-sm">
              Cet événement a eu lieu le {{ siteEvent.dateLabel.toLowerCase() }}.
            </p>
          </div>

          <!-- Sans photographie de fond : l'affiche officielle, à droite -->
          <div v-if="!siteEvent.backdrop">
            <img
              :src="siteEvent.image.src"
              :alt="siteEvent.image.alt"
              :width="siteEvent.image.width"
              :height="siteEvent.image.height"
              class="w-full rounded-xl shadow-lg ring-1 ring-white/10"
              :style="{ aspectRatio: `${siteEvent.image.width} / ${siteEvent.image.height}` }"
              loading="eager"
              fetchpriority="high"
              decoding="async"
            />
          </div>
        </div>
      </div>

      <!-- Photographie de fond, sans texte : à droite sur ordinateur, sous le texte sur mobile.
           Décorative (les informations sont dans le texte) : texte alternatif vide. -->
      <div v-if="siteEvent.backdrop" class="ev-backdrop" aria-hidden="true">
        <img
          :src="`${siteEvent.backdrop.base}-960.webp`"
          :srcset="`${siteEvent.backdrop.base}-960.webp 960w, ${siteEvent.backdrop.base}-1920.webp 1920w`"
          sizes="(min-width: 1024px) 62vw, 100vw"
          alt=""
          :width="siteEvent.backdrop.width"
          :height="siteEvent.backdrop.height"
          loading="eager"
          fetchpriority="high"
          decoding="async"
        />
      </div>
    </section>

    <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <div class="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-12">
        <!-- Inscription : juste après l'ouverture sur mobile, à droite sur ordinateur -->
        <section
          v-if="!past"
          id="inscription"
          class="scroll-mt-20 lg:order-2"
          aria-labelledby="inscription-title"
        >
          <div
            class="rounded-xl bg-white p-4 ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700 sm:p-6"
          >
            <h2 id="inscription-title" class="text-xl font-semibold text-gray-900 dark:text-white">
              Inscription
            </h2>
            <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
              <template v-if="registration.free">Gratuite. </template>
              <template v-if="registration.mode === 'external'">
                Votre billet est délivré par Eventbrite, notre billetterie.
              </template>
            </p>

            <div
              v-if="registered"
              class="mt-4 flex items-start gap-3 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-100"
              role="status"
            >
              <UIcon
                name="i-heroicons-check-circle"
                class="mt-0.5 size-5 shrink-0"
                aria-hidden="true"
              />
              <p>Inscription confirmée. Eventbrite vous envoie votre billet par e-mail.</p>
            </div>

            <div class="mt-4">
              <EventsEventbriteCheckout
                v-if="registration.mode === 'external'"
                :event-id="registration.eventId"
                :fallback-url="registration.url"
                :height="registration.widgetHeight"
                :locale="registration.locale"
                @complete="onOrderComplete"
                @fallback-click="onRegistrationClick('fallback')"
              />
              <!-- Mode `internal` : prévu, non développé (aucune inscription Vie Publique) -->
            </div>
          </div>
        </section>

        <div class="space-y-10 lg:order-1">
          <!-- Présentation -->
          <section aria-labelledby="presentation-title" class="max-w-3xl">
            <h2
              id="presentation-title"
              class="text-2xl font-semibold text-gray-900 dark:text-white"
            >
              Présentation
            </h2>
            <div class="mt-4 space-y-4 text-base leading-relaxed text-gray-700 dark:text-gray-300">
              <p v-for="(paragraph, index) in siteEvent.presentation" :key="index">
                {{ paragraph }}
              </p>
            </div>
          </section>

          <!-- Programme : frise horaire verticale (contenus validés seulement) -->
          <section
            v-if="siteEvent.programme.length"
            aria-labelledby="programme-title"
            class="max-w-3xl"
          >
            <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <h2 id="programme-title" class="text-2xl font-semibold text-gray-900 dark:text-white">
                Programme
              </h2>
              <a
                v-if="siteEvent.programmeDownload"
                :href="siteEvent.programmeDownload.src"
                :download="siteEvent.programmeDownload.src.split('/').pop()"
                class="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-gray-600 underline-offset-2 hover:text-gray-900 hover:underline dark:text-gray-300 dark:hover:text-white"
              >
                <UIcon name="i-heroicons-arrow-down-tray" class="size-4" aria-hidden="true" />
                {{ siteEvent.programmeDownload.label }}
                <span class="sr-only">(image JPEG)</span>
              </a>
            </div>
            <ol class="ev-timeline mt-5">
              <li
                v-for="(item, index) in siteEvent.programme"
                :key="index"
                class="ev-step before:bg-gray-200 dark:before:bg-gray-700"
              >
                <span class="ev-dot ring-[3px] ring-white dark:ring-gray-900" aria-hidden="true" />
                <p class="ev-time text-[#0C2146] dark:text-[#F4C430]">
                  <time v-if="item.time">{{ item.time }}</time>
                </p>
                <div class="min-w-0">
                  <p class="font-semibold text-gray-900 dark:text-white">
                    <a
                      v-if="item.panelId"
                      :href="`#${item.panelId}`"
                      class="underline decoration-[#F4C430] decoration-2 underline-offset-4 hover:decoration-[#0C2146] dark:hover:decoration-white"
                      >{{ item.title }}</a
                    >
                    <template v-else>{{ item.title }}</template>
                  </p>
                  <p
                    v-if="item.description"
                    class="mt-0.5 text-sm text-gray-600 dark:text-gray-400"
                  >
                    {{ item.description }}
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <!-- Intervenants (validés seulement) -->
          <section
            v-if="siteEvent.speakers.length"
            aria-labelledby="intervenants-title"
            class="max-w-3xl"
          >
            <h2
              id="intervenants-title"
              class="text-2xl font-semibold text-gray-900 dark:text-white"
            >
              Intervenants
            </h2>
            <ul class="mt-4 grid gap-3 sm:grid-cols-2">
              <li
                v-for="speaker in siteEvent.speakers"
                :key="speaker.name"
                class="border-t border-gray-100 pt-3 dark:border-gray-700"
              >
                <p class="font-medium text-gray-900 dark:text-white">{{ speaker.name }}</p>
                <p v-if="speaker.role" class="text-sm text-gray-600 dark:text-gray-400">
                  {{ speaker.role }}
                </p>
              </li>
            </ul>
          </section>

          <!-- Teaser documentaire (validé seulement) -->
          <section v-if="siteEvent.teaser" aria-labelledby="teaser-title" class="max-w-3xl">
            <h2 id="teaser-title" class="text-2xl font-semibold text-gray-900 dark:text-white">
              Teaser documentaire
            </h2>
            <div class="mt-4 aspect-video overflow-hidden rounded-xl bg-gray-900">
              <iframe
                :src="`https://www.youtube-nocookie.com/embed/${siteEvent.teaser.youtubeId}`"
                :title="siteEvent.teaser.title"
                class="h-full w-full"
                loading="lazy"
                allow="encrypted-media; picture-in-picture"
                allowfullscreen
              />
            </div>
          </section>
        </div>
      </div>

      <!-- Les panels : visuels officiels entiers (ratio d'origine, aucun recadrage) -->
      <section
        v-if="siteEvent.panels.length"
        aria-labelledby="panels-title"
        class="border-t border-gray-100 py-8 dark:border-gray-700 lg:py-10"
      >
        <h2 id="panels-title" class="text-2xl font-semibold text-gray-900 dark:text-white">
          Les panels
        </h2>
        <!-- Deux par ligne sur ordinateur (le texte des visuels reste lisible) ; un visuel
             seul sur sa ligne est centré, à la même taille que les autres -->
        <ul class="ev-panels mt-5 grid gap-5 sm:grid-cols-2 lg:gap-6">
          <li
            v-for="panel in siteEvent.panels"
            :id="panel.id"
            :key="panel.id"
            class="scroll-mt-24 overflow-hidden rounded-xl bg-[#0C2146] ring-1 ring-gray-200 dark:ring-gray-700"
          >
            <img
              :src="`${panel.base}-800.webp`"
              :srcset="`${panel.base}-800.webp 800w, ${panel.base}-1400.webp 1400w`"
              sizes="(min-width: 1152px) 540px, (min-width: 640px) 50vw, 100vw"
              :alt="panel.alt"
              :width="panel.width"
              :height="panel.height"
              class="block h-auto w-full"
              :style="{ aspectRatio: `${panel.width} / ${panel.height}` }"
              loading="lazy"
              decoding="async"
            />
          </li>
        </ul>
      </section>

      <div class="space-y-10 border-t border-gray-100 py-8 dark:border-gray-700 lg:py-10">
        <!-- Infos pratiques -->
        <section aria-labelledby="pratique-title" class="max-w-3xl">
          <h2 id="pratique-title" class="text-2xl font-semibold text-gray-900 dark:text-white">
            Informations pratiques
          </h2>
          <dl class="mt-4 divide-y divide-gray-100 text-sm dark:divide-gray-700">
            <div class="grid grid-cols-[7rem_1fr] gap-4 py-3">
              <dt class="text-gray-500 dark:text-gray-400">Date</dt>
              <dd class="text-gray-900 dark:text-white">{{ siteEvent.dateLabel }}</dd>
            </div>
            <div class="grid grid-cols-[7rem_1fr] gap-4 py-3">
              <dt class="text-gray-500 dark:text-gray-400">Horaires</dt>
              <dd class="text-gray-900 dark:text-white">
                {{ hours }}
                <span
                  v-if="!siteEvent.endDate && siteEvent.endNote"
                  class="text-gray-500 dark:text-gray-400"
                >
                  · {{ siteEvent.endNote.toLowerCase() }}
                </span>
              </dd>
            </div>
            <div class="grid grid-cols-[7rem_1fr] gap-4 py-3">
              <dt class="text-gray-500 dark:text-gray-400">Lieu</dt>
              <dd class="text-gray-900 dark:text-white">
                {{ venueLine }}
                <a
                  v-if="mapsUrl"
                  :href="mapsUrl"
                  target="_blank"
                  rel="noopener"
                  class="mt-1 block text-sm font-medium text-sky-700 underline underline-offset-2 dark:text-sky-400"
                >
                  Voir sur la carte<span class="sr-only"> (nouvel onglet)</span>
                </a>
              </dd>
            </div>
            <div class="grid grid-cols-[7rem_1fr] gap-4 py-3">
              <dt class="text-gray-500 dark:text-gray-400">Entrée</dt>
              <dd class="text-gray-900 dark:text-white">
                {{ registration.free ? 'Gratuite, sur inscription' : 'Sur inscription' }}
              </dd>
            </div>
            <div class="grid grid-cols-[7rem_1fr] gap-4 py-3">
              <dt class="text-gray-500 dark:text-gray-400">Organisateur</dt>
              <dd class="text-gray-900 dark:text-white">{{ siteEvent.organizer.name }}</dd>
            </div>
          </dl>

          <div v-if="!past" id="agenda" class="mt-4 flex scroll-mt-24 flex-wrap gap-3 text-sm">
            <a
              :href="googleCalendar"
              target="_blank"
              rel="noopener"
              class="inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:text-white dark:ring-gray-600 dark:hover:bg-gray-700"
            >
              <UIcon name="i-heroicons-calendar-days" class="size-5" aria-hidden="true" />
              Google Agenda<span class="sr-only"> (nouvel onglet)</span>
            </a>
            <a
              :href="icsUrl"
              :download="`${siteEvent.slug}.ics`"
              class="inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:text-white dark:ring-gray-600 dark:hover:bg-gray-700"
            >
              <UIcon name="i-heroicons-arrow-down-tray" class="size-5" aria-hidden="true" />
              Apple Calendrier, Outlook (.ics)
            </a>
          </div>
        </section>

        <!-- Lien vers la page du site liée (Observatoire) -->
        <section
          v-if="siteEvent.related"
          class="max-w-3xl border-t border-gray-100 pt-8 dark:border-gray-700"
          aria-label="Pour aller plus loin"
        >
          <p class="text-sm text-gray-600 dark:text-gray-400">
            {{ siteEvent.related.description }}
          </p>
          <NuxtLink
            :to="siteEvent.related.to"
            class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0C2146] px-5 text-base font-semibold text-white transition hover:bg-[#13306A] dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <UIcon name="i-heroicons-chart-bar" class="size-5" aria-hidden="true" />
            {{ siteEvent.related.label }}
          </NuxtLink>
        </section>

        <!-- Partage -->
        <section
          class="max-w-3xl border-t border-gray-100 pt-8 dark:border-gray-700"
          aria-labelledby="partage-title"
        >
          <h2 id="partage-title" class="text-base font-semibold text-gray-900 dark:text-white">
            Faire connaître la conférence
          </h2>
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <SocialShare :title="siteEvent.title" :url="pageUrl" compact />
            <a
              v-for="link in shareLinks"
              :key="link.label"
              :href="link.href"
              target="_blank"
              rel="noopener"
              class="inline-flex size-11 items-center justify-center rounded-full text-gray-700 ring-1 ring-inset ring-gray-300 transition hover:bg-gray-50 dark:text-gray-200 dark:ring-gray-600 dark:hover:bg-gray-700"
              :aria-label="`Partager sur ${link.label} (nouvel onglet)`"
            >
              <UIcon :name="link.icon" class="size-5" aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Frise horaire : une ligne verticale, un repère jaune par créneau */
.ev-timeline {
  position: relative;
}

.ev-step {
  position: relative;
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0 0 1.25rem 1.5rem;
}

.ev-step::before {
  content: '';
  position: absolute;
  left: 0.3125rem;
  top: 0.5rem;
  bottom: -0.5rem;
  width: 2px;
}

.ev-step:last-child::before {
  display: none;
}

.ev-dot {
  position: absolute;
  left: 0;
  top: 0.3125rem;
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 999px;
  background: #f4c430;
}

.ev-time {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.ev-hero {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #0c2146;
}

/* Photographie de fond : bandeau sous le texte (mobile), moitié droite (ordinateur).
   Le dégradé la fond dans le bleu nuit, comme sur l'affiche officielle. */
.ev-backdrop {
  position: relative;
  height: 13rem;
}

.ev-backdrop img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 70% 55%;
}

.ev-backdrop::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    #0c2146 0%,
    rgb(12 33 70 / 0.45) 40%,
    rgb(12 33 70 / 0.2) 100%
  );
}

@media (min-width: 640px) {
  .ev-backdrop {
    height: 18rem;
  }
}

@media (min-width: 1024px) {
  .ev-backdrop {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 64%;
    height: auto;
  }

  .ev-backdrop::after {
    background: linear-gradient(
      90deg,
      #0c2146 0%,
      rgb(12 33 70 / 0.94) 28%,
      rgb(12 33 70 / 0.6) 50%,
      rgb(12 33 70 / 0.2) 80%,
      rgb(12 33 70 / 0.15) 100%
    );
  }
}

/* Le titre peut déborder sur la partie claire de la photographie */
.ev-hero h1 {
  text-shadow: 0 1px 14px rgb(12 33 70 / 0.7);
}

/* Panels : un dernier visuel seul sur sa ligne est centré, à la taille d'une colonne */
@media (min-width: 640px) {
  .ev-panels > li:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    justify-self: center;
    width: calc(50% - 0.625rem);
  }
}

/* Fil d'Ariane lisible sur fond bleu nuit */
.ev-breadcrumb :deep(a),
.ev-breadcrumb :deep(span),
.ev-breadcrumb :deep(svg) {
  color: rgb(255 255 255 / 0.75);
}

.ev-fact {
  border-left: 3px solid #f4c430;
  padding-left: 0.75rem;
}

.ev-fact dt {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #f4c430;
}

.ev-fact dd {
  margin-top: 0.125rem;
  font-weight: 700;
}

.ev-cta {
  background-color: #ffd400;
  color: #111827;
}

.ev-cta:hover {
  background-color: #facc15;
}

.ev-cta:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
</style>
