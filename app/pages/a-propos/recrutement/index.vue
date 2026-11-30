<script setup lang="ts">
import { contractTypeLabel, jobStateLabel } from '~/config/jobs.config';

const seoTitle = 'Recrutement | Rejoindre Vie Publique Sénégal';
const seoDescription =
  "Postes, missions et stages ouverts à l'association Vie-publique.sn : contribuez à la transparence de l'information publique au Sénégal.";
const seoImgPath = 'https://www.vie-publique.sn/images/share-linkedin.png';
const seoPageUrl = 'https://www.vie-publique.sn/a-propos/recrutement';

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogImage: seoImgPath,
  ogUrl: seoPageUrl,
  twitterTitle: seoTitle,
  twitterDescription: seoDescription,
  twitterImage: seoImgPath,
  twitterCard: 'summary_large_image',
});

// Offres servies par Directus (`vp_jobs`). Les groupes sont constitués côté
// serveur, qui filtre aussi les brouillons.
const { openJobs, expiredJobs, total, loading, error, refresh } = useVpJobs();
</script>

<template>
  <!-- Fond dark : `dark:bg-gray-900` est redéfini à #15202B dans app.css
       (palette « Dim » du site) — pas la valeur Tailwind presque noire. -->
  <div class="min-h-screen bg-gray-50 pb-20 dark:bg-gray-900">
    <!-- Fil d'ariane AU-DESSUS de l'en-tête sticky (convention des pages de
         listing du site : actualites, dossiers, documents). -->
    <div class="container mx-auto px-4 pt-2">
      <AppBreadcrumb
        :items="[{ label: 'À propos', to: '/a-propos/qui-sommes-nous' }, { label: 'Recrutement' }]"
      />
    </div>

    <!-- En-tête sticky compact -->
    <header
      class="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95"
    >
      <div class="container mx-auto px-4 py-3">
        <div class="flex items-center justify-between gap-4">
          <h1 class="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">Recrutement</h1>
          <span v-if="!loading" class="shrink-0 text-xs text-gray-500 dark:text-gray-400">
            {{ openJobs.length }} poste{{ openJobs.length > 1 ? 's' : '' }} ouvert{{
              openJobs.length > 1 ? 's' : ''
            }}
          </span>
        </div>
        <p class="mt-0.5 hidden max-w-2xl text-sm text-gray-500 dark:text-gray-400 sm:block">
          Rejoignez l'équipe de Vie-Publique.sn : postes, missions et stages au service de la
          transparence de l'information publique.
        </p>
      </div>
    </header>

    <main class="container mx-auto px-4 py-4 md:py-6">
      <!-- Chargement -->
      <div v-if="loading" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <USkeleton v-for="i in 2" :key="i" class="h-44 w-full rounded-2xl" />
      </div>

      <!-- Erreur : message métier, jamais l'erreur brute -->
      <AppErrorState
        v-else-if="error"
        :error="error"
        title="Offres momentanément indisponibles"
        message="Impossible de charger les offres de recrutement pour le moment."
        retryable
        @retry="refresh"
      />

      <template v-else>
        <!-- Postes ouverts -->
        <section v-if="openJobs.length > 0">
          <h2
            class="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400"
          >
            Postes ouverts
          </h2>
          <div class="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <NuxtLink
              v-for="job in openJobs"
              :key="job.id"
              :to="`/a-propos/recrutement/${job.slug}`"
              class="group flex h-full flex-col rounded-2xl bg-white p-5 ring-1 ring-gray-100 transition-all active:scale-[0.99] dark:bg-gray-800 dark:ring-gray-700 md:hover:shadow-md md:hover:ring-gray-300"
            >
              <p
                v-if="job.category"
                class="text-xs font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400"
              >
                {{ job.category }}
              </p>
              <h3
                class="mt-1 text-base font-semibold leading-snug text-gray-900 dark:text-white sm:text-lg"
              >
                {{ job.title }}
              </h3>
              <p class="mt-1.5 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                {{ job.description }}
              </p>

              <!-- Conditions : chaque élément est conditionnel (champs nullables
                   en base — les montants ne sont pas toujours publics). -->
              <dl
                class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400"
              >
                <div v-if="job.location" class="inline-flex items-center gap-1.5">
                  <dt class="sr-only">Lieu</dt>
                  <UIcon name="i-heroicons-map-pin" class="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  <dd>{{ job.location }}</dd>
                </div>
                <div v-if="job.contract_type" class="inline-flex items-center gap-1.5">
                  <dt class="sr-only">Contrat</dt>
                  <UIcon
                    name="i-heroicons-document-text"
                    class="h-3.5 w-3.5 shrink-0 text-gray-400"
                  />
                  <dd>{{ contractTypeLabel[job.contract_type] }}</dd>
                </div>
                <div v-if="job.salary" class="inline-flex items-center gap-1.5">
                  <dt class="sr-only">Rémunération</dt>
                  <UIcon name="i-heroicons-banknotes" class="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  <dd>{{ job.salary }}</dd>
                </div>
              </dl>

              <div
                class="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 text-xs dark:border-gray-700"
              >
                <span v-if="job.deadline" class="text-gray-500 dark:text-gray-400">
                  Candidatures jusqu'au {{ $dateformat(job.deadline) }}
                </span>
                <span v-else class="text-gray-400 dark:text-gray-500">Sans date limite</span>
                <span
                  class="inline-flex items-center gap-1 font-medium text-sky-600 dark:text-sky-400"
                >
                  Voir le poste
                  <UIcon
                    name="i-heroicons-arrow-right"
                    class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </div>
            </NuxtLink>
          </div>
        </section>

        <!-- Postes pourvus ou expirés : restent publiés (URLs indexées), en retrait -->
        <section v-if="expiredJobs.length > 0" :class="openJobs.length > 0 ? 'mt-10' : ''">
          <h2
            class="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400"
          >
            Postes pourvus ou expirés
          </h2>
          <ul
            class="mt-3 divide-y divide-gray-100 rounded-2xl bg-white ring-1 ring-gray-100 dark:divide-gray-700 dark:bg-gray-800 dark:ring-gray-700"
          >
            <li v-for="job in expiredJobs" :key="job.id">
              <NuxtLink
                :to="`/a-propos/recrutement/${job.slug}`"
                class="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50"
              >
                <div class="min-w-0 flex-1">
                  <h3 class="truncate text-sm font-medium text-gray-700 dark:text-gray-200">
                    {{ job.title }}
                  </h3>
                  <p v-if="job.deadline" class="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
                    Clôturé le {{ $dateformat(job.deadline) }}
                  </p>
                </div>
                <span
                  class="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-gray-700 dark:text-gray-400"
                >
                  {{ jobStateLabel[job.job_status] ?? 'Clôturé' }}
                </span>
              </NuxtLink>
            </li>
          </ul>
        </section>

        <!-- Aucune offre du tout -->
        <div v-if="total === 0" class="mx-auto max-w-md py-16 text-center">
          <div
            class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
          >
            <UIcon name="i-heroicons-briefcase" class="h-8 w-8 text-gray-400" />
          </div>
          <h2 class="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
            Aucun poste ouvert actuellement
          </h2>
          <p class="text-sm text-gray-600 dark:text-gray-400">
            Revenez bientôt : nos prochaines opportunités seront publiées ici.
          </p>
        </div>

        <!-- Aucun poste ouvert mais des archives : on invite quand même au contact -->
        <div
          v-else-if="openJobs.length === 0"
          class="mt-8 rounded-2xl bg-white p-6 text-center ring-1 ring-gray-100 dark:bg-gray-800 dark:ring-gray-700"
        >
          <p class="text-sm text-gray-600 dark:text-gray-400">
            Aucun poste n'est ouvert pour le moment. Vous pouvez tout de même nous présenter votre
            profil — nous conservons les candidatures spontanées.
          </p>
          <UButton
            to="/a-propos/travailler-avec-nous"
            color="primary"
            variant="soft"
            size="sm"
            class="mt-4"
          >
            Nous proposer une contribution
          </UButton>
        </div>
      </template>

      <div class="mt-10 border-t border-gray-100 pt-6 text-center dark:border-gray-700">
        <NuxtLink
          to="/a-propos/qui-sommes-nous"
          class="text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
        >
          En savoir plus sur l'association
        </NuxtLink>
      </div>
    </main>
  </div>
</template>
