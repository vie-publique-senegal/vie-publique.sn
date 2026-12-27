<script setup lang="ts">
import { ASSOCIATION_NAME, ASSOCIATION_URL } from '~/config/association';
import { MAIN_FOOTER_SOCIAL_LINKS } from '~/config/social-links';
import { SOURCE_CODE_LABEL, SOURCE_CODE_URL } from '~/config/source-code';

const currentYear = new Date().getFullYear();

const linksSocial = MAIN_FOOTER_SOCIAL_LINKS;
const links: { label: string; to: string; external?: boolean; prefetch?: boolean }[] = [
  {
    // Lien permanent vers l'Observatoire des migrations irrégulières (maillage interne :
    // la section n'était liée depuis aucune page indexable). Sans préchargement : son
    // tableau de bord est lourd et ne doit pas être téléchargé depuis chaque page du site.
    // Libellé court demandé pour ce pied de page (16/12/2026) ; dans la section elle-même, le
    // nom complet vient toujours de `MIGRATIONS_NAME`.
    label: 'Observatoire des migrations',
    to: '/migrations',
    prefetch: false,
  },
  {
    label: 'À Propos',
    to: '/a-propos/qui-sommes-nous',
  },
  {
    label: 'Contact',
    to: '/contact',
  },
  {
    label: 'Newsletter',
    to: '/newsletter',
  },
  {
    label: 'Règles de confidentialité',
    to: '/a-propos/confidentialite',
  },
  {
    label: 'Recrutement',
    to: '/a-propos/recrutement',
  },
  {
    label: 'Flux RSS',
    to: '/rss.xml',
    // Route Nitro (pas une page Vue) : sans `external`, vue-router tente de la
    // résoudre à chaque rendu SSR → warn "No match found" en boucle dans les logs
    external: true,
  },
  {
    // Exigé par l'AGPL-3.0 (art. 13) : voir app/config/source-code.ts
    label: SOURCE_CODE_LABEL,
    to: SOURCE_CODE_URL,
    external: true,
  },
];
</script>

<template>
  <div class="mt-5 h-px w-full bg-gray-200 dark:bg-gray-800"></div>

  <!-- Sur téléphone, le pied de page se réduit à la mention de l'éditeur : ses liens sont
       dans la page `/menu` -->
  <footer class="relative mx-auto py-6 sm:px-6 md:py-8 lg:px-8 lg:py-4">
    <!-- Social Links Row -->
    <div class="hidden items-center justify-center gap-6 pb-4 md:flex">
      <ULink
        v-for="social in linksSocial"
        :key="social.label"
        :to="social.to"
        class="text-gray-500 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-300"
        target="_blank"
        aria-label="social.label"
      >
        <UIcon :name="social.icon" class="h-8 w-8" />
      </ULink>
    </div>

    <!-- Footer Links Row -->
    <div class="hidden items-center justify-center gap-4 md:flex lg:gap-6">
      <!-- Sept liens : la rangée passe à la ligne entre deux liens, jamais au milieu d'un libellé -->
      <ul
        class="flex flex-col items-center gap-4 md:flex-row md:flex-wrap md:justify-center md:gap-y-2 lg:gap-x-6"
      >
        <li v-for="link in links" :key="link.label">
          <ULink
            :to="link.to"
            :external="link.external"
            :prefetch="link.prefetch"
            class="whitespace-nowrap text-sm text-gray-500 underline hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-300"
          >
            {{ link.label }}
          </ULink>
        </li>
      </ul>
    </div>
    <p class="px-4 text-center text-sm text-gray-500 dark:text-gray-400 md:pt-4">
      Édité par l'association
      <a :href="ASSOCIATION_URL" class="underline hover:text-gray-600 dark:hover:text-gray-300">{{
        ASSOCIATION_NAME
      }}</a>
    </p>
    <div
      class="hidden flex-col items-center pb-4 pt-2 text-sm text-gray-500 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-300 md:flex"
    >
      <div class="flex items-center gap-2">
        <AppVersion />
        <span>&copy; {{ currentYear }}</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
@media (min-width: 768px) {
  footer {
    border-top: 2px solid #fff;
    border-image: linear-gradient(45deg, green 33%, #ff0 67%, red) 5;
  }
}
</style>
