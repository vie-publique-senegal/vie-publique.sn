<script setup lang="ts">
/**
 * Liste des événements organisés par Vie Publique (module Événements, `shared/events.ts`).
 * À venir d'abord (du plus proche au plus lointain), puis passés (du plus récent).
 */
import { SITE_EVENTS, isEventPast } from '#shared/events';

const { siteUrl } = useSiteMetadata();

const byStart = (a: { startDate: string }, b: { startDate: string }) =>
  Date.parse(a.startDate) - Date.parse(b.startDate);
const upcoming = SITE_EVENTS.filter((event) => !isEventPast(event)).sort(byStart);
const past = SITE_EVENTS.filter((event) => isEventPast(event)).sort((a, b) => byStart(b, a));

const groups = [
  { id: 'a-venir', title: 'À venir', events: upcoming },
  { id: 'passes', title: 'Événements passés', events: past },
].filter((group) => group.events.length);

const description =
  'Conférences et rencontres organisées par Vie Publique Sénégal : dates, lieux, programme et inscription.';

useSeoMeta({
  title: 'Événements',
  description,
  ogTitle: 'Événements de Vie Publique Sénégal',
  ogDescription: description,
});

useHead({
  link: [{ rel: 'canonical', href: `${siteUrl}/evenements` }],
});
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 pb-12 sm:px-6 lg:px-8">
    <AppBreadcrumb :items="[{ label: 'Événements' }]" />

    <header class="mt-2 max-w-3xl">
      <h1 class="text-3xl font-bold text-gray-900 dark:text-white">Événements</h1>
      <p class="mt-2 text-base text-gray-600 dark:text-gray-300">{{ description }}</p>
    </header>

    <section v-for="group in groups" :key="group.id" class="mt-10" :aria-labelledby="group.id">
      <h2 :id="group.id" class="text-lg font-semibold text-gray-900 dark:text-white">
        {{ group.title }}
      </h2>
      <ul class="mt-4 grid gap-6 sm:grid-cols-2">
        <li
          v-for="event in group.events"
          :key="event.slug"
          class="group relative overflow-hidden rounded-xl bg-white ring-1 ring-gray-200 transition focus-within:ring-2 focus-within:ring-sky-600 hover:ring-gray-300 dark:bg-gray-800 dark:ring-gray-700 dark:hover:ring-gray-600"
        >
          <img
            :src="event.image.src"
            alt=""
            :width="event.image.width"
            :height="event.image.height"
            class="w-full"
            :style="{ aspectRatio: `${event.image.width} / ${event.image.height}` }"
            loading="lazy"
            decoding="async"
          />
          <div class="p-5">
            <p class="text-sm text-gray-600 dark:text-gray-400">
              {{ event.dateLabel }} · {{ event.venue.name }}, {{ event.venue.locality }}
            </p>
            <h3 class="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
              <NuxtLink
                :to="`/evenements/${event.slug}`"
                class="after:absolute after:inset-0 after:content-['']"
              >
                {{ event.title }}
              </NuxtLink>
            </h3>
            <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">{{ event.theme }}</p>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
