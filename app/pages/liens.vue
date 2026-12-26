<script setup lang="ts">
import { formatFollowers } from '#shared/social-networks';
import type { VpLinkSection, VpLinksResponse } from '~~/types/vp-link';

// Page « tous nos liens » : remplace le Linktree. Cible du QR code imprimé sur les
// t-shirts et supports de com → vitrine courte des sites et services VP, pas un plan
// du site. Contenu piloté par /api/liens (JSON, puis Directus `vp_links`).
// Toujours en clair : le thème par défaut du site est sombre, la page n'a pas de bouton
// pour en changer, et un QR code se scanne souvent en plein jour.
definePageMeta({ layout: 'vitrine', colorMode: 'light' });

const { siteUrl } = useSiteMetadata();
const { trackLinkClick } = useAnalytics();

const { data } = await useFetch<VpLinksResponse>('/api/liens', { key: 'vp-links' });

const bySection = (section: VpLinkSection) =>
  (data.value?.data ?? []).filter((link) => link.section === section);

// « Nos sites et services » : le site, l'application (badges des stores), puis le reste
const featured = computed(() => bySection('featured'));
const apps = computed(() => bySection('app'));
const products = computed(() => bySection('products'));

// « Suivez-nous » : newsletter en pleine largeur, puis la grille des réseaux
const newsletter = computed(() => bySection('newsletter'));
const socials = computed(() => bySection('social'));

const about = computed(() => bySection('about'));

const title = 'Tous nos liens';
const description =
  "Les sites et services de Vie Publique Sénégal : vie-publique.sn, l'application mobile Android et iPhone, archives.sn, les pétitions de kaddu.org, le tableau de bord du drame migratoire, la newsletter et nos réseaux sociaux.";

useSeoMeta({
  title,
  ogTitle: title,
  description,
  ogDescription: description,
  ogUrl: `${siteUrl}/liens`,
  twitterCard: 'summary_large_image',
  twitterTitle: title,
  twitterDescription: description,
});
</script>

<template>
  <div class="mx-auto max-w-md px-4 pb-10 pt-6">
    <header class="text-center">
      <!-- Pas de logo : il est déjà en tête du layout `vitrine` -->
      <h1 class="text-xl font-bold text-gray-900 dark:text-white">Vie Publique Sénégal</h1>
      <p class="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
        L'information publique du Sénégal, en accès libre.
      </p>
    </header>

    <section
      v-if="featured.length || apps.length || products.length"
      class="mt-8"
      aria-labelledby="liens-services"
    >
      <h2 id="liens-services" class="links-title">Nos sites et services</h2>
      <ul class="links-card bg-white dark:bg-gray-800">
        <li v-for="link in featured" :key="link.id">
          <LinksRow :link="link" />
        </li>

        <li v-if="apps.length" class="px-4 py-3.5">
          <p class="flex items-center gap-3 font-medium text-gray-900 dark:text-white">
            <UIcon
              name="i-heroicons-device-phone-mobile"
              class="h-5 w-5 flex-shrink-0 text-sky-600 dark:text-sky-400"
            />
            Application mobile
          </p>
          <div class="mt-3 grid grid-cols-2 gap-3">
            <a
              v-for="app in apps"
              :key="app.id"
              :href="app.url"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-center"
              @click="trackLinkClick(app.id, app.section)"
            >
              <img v-if="app.image" :src="app.image" :alt="app.title" class="h-11 w-auto" />
              <span
                v-else
                class="w-full rounded-lg bg-gray-900 px-3 py-3 text-center text-sm font-medium text-white dark:bg-gray-700"
              >
                {{ app.title }}
              </span>
            </a>
          </div>
        </li>

        <li v-for="link in products" :key="link.id">
          <LinksRow :link="link" />
        </li>
      </ul>
    </section>

    <section v-if="newsletter.length || socials.length" class="mt-8" aria-labelledby="liens-suivre">
      <h2 id="liens-suivre" class="links-title">Suivez-nous</h2>
      <div class="links-card bg-white dark:bg-gray-800">
        <LinksRow v-for="link in newsletter" :key="link.id" :link="link" />

        <!-- Quatre par rangée ; la dernière, incomplète, est centrée -->
        <ul v-if="socials.length" class="flex flex-wrap justify-center p-2">
          <li v-for="social in socials" :key="social.id" class="w-1/4">
            <a
              :href="social.url"
              target="_blank"
              rel="noopener noreferrer"
              class="flex flex-col items-center rounded-lg px-1 py-3 text-center transition-colors hover:bg-gray-50 dark:hover:bg-gray-700"
              @click="trackLinkClick(social.id, social.section)"
            >
              <UIcon
                :name="social.icon || 'i-heroicons-link'"
                class="h-6 w-6 text-sky-600 dark:text-sky-400"
              />
              <span class="mt-2 text-xs font-medium text-gray-900 dark:text-white">
                {{ social.title }}
              </span>
              <span v-if="social.followers" class="text-xs text-gray-600 dark:text-gray-300">
                {{ formatFollowers(social.followers) }}<span class="sr-only"> abonnés</span>
              </span>
            </a>
          </li>
        </ul>
      </div>
    </section>

    <section v-if="about.length" class="mt-8" aria-labelledby="liens-association">
      <h2 id="liens-association" class="links-title">L'association</h2>
      <ul class="links-card bg-white dark:bg-gray-800">
        <li v-for="link in about" :key="link.id">
          <LinksRow :link="link" />
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.links-title {
  @apply mb-2 px-1 text-sm font-semibold text-gray-900 dark:text-white;
}

/* Le fond reste en classes dans le template : `@apply` ignorerait la palette sombre de app.css */
.links-card {
  @apply divide-y divide-gray-100 overflow-hidden rounded-xl ring-1 ring-gray-200 dark:divide-gray-700 dark:ring-gray-700;
}
</style>
