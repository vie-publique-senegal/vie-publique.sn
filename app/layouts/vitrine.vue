<script setup lang="ts">
import { SOURCE_CODE_LABEL, SOURCE_CODE_URL } from '~/config/source-code';

// Page autonome ouverte depuis l'extérieur (QR code, bio des réseaux) : le logo pour
// situer, le contenu, un pied de page réduit. Ni menu, ni navigation mobile, ni promo
// de l'application : ils feraient concurrence aux liens de la page.
// Ces pages se lisent surtout sur téléphone : contrairement à `AppFooter`, le pied de
// page y reste visible.
const currentYear = new Date().getFullYear();

const footerLinks: { label: string; to: string; external?: boolean }[] = [
  { label: 'Accueil du site', to: '/' },
  { label: 'Règles de confidentialité', to: '/a-propos/confidentialite' },
  // Exigé par l'AGPL-3.0 (art. 13) : voir app/config/source-code.ts
  { label: SOURCE_CODE_LABEL, to: SOURCE_CODE_URL, external: true },
];
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <header class="flex justify-center px-4 pt-10">
      <NuxtLink to="/" aria-label="Vie Publique Sénégal, accueil du site">
        <!-- Logo vertical de la charte : marine en clair, blanc en sombre -->
        <img
          src="~/assets/logos/vie-publique-logo-vertical-marine.png"
          alt=""
          width="480"
          height="236"
          class="h-auto w-36 dark:hidden"
        />
        <img
          src="~/assets/logos/vie-publique-logo-vertical-blanc.png"
          alt=""
          width="480"
          height="236"
          class="hidden h-auto w-36 dark:block"
        />
      </NuxtLink>
    </header>

    <main class="flex-1">
      <slot />
    </main>

    <footer class="px-4 pb-8 text-center text-xs text-gray-600 dark:text-gray-300">
      <ul class="flex flex-wrap items-center justify-center gap-x-5">
        <li v-for="link in footerLinks" :key="link.to">
          <NuxtLink
            :to="link.to"
            :external="link.external"
            class="inline-block py-2 hover:text-gray-900 hover:underline dark:hover:text-white"
          >
            {{ link.label }}
          </NuxtLink>
        </li>
      </ul>
      <p class="mt-1">&copy; {{ currentYear }} Vie Publique Sénégal</p>
    </footer>
  </div>
</template>
