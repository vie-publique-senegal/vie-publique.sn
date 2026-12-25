<script setup lang="ts">
import type { FundingLogo } from '~/config/funding';

// Bandeau « soutien financier » : logos du bailleur + mention institutionnelle.
// Purement présentationnel — c'est le layout qui décide où il s'affiche. Placé
// AVANT `AppFooter` et visible à toutes les largeurs : le pied de page du site est
// masqué sur téléphone, la mention ne doit pas l'être.
interface Props {
  logos: FundingLogo[];
  notice: string;
  /** Nom accessible du bloc. */
  label?: string;
}

withDefaults(defineProps<Props>(), {
  label: 'Soutien financier',
});
</script>

<template>
  <aside
    :aria-label="label"
    class="mt-10 border-t border-gray-100 px-4 pt-6 dark:border-gray-700 sm:px-6 lg:px-8"
  >
    <div class="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-8">
      <ul class="flex shrink-0 items-center gap-4">
        <li v-for="logo in logos" :key="logo.name">
          <!-- Fond blanc permanent : les logos officiels sont dessinés pour un fond clair
               (invisible en thème clair, lisible en thème sombre, sans les recolorer). -->
          <a
            :href="logo.url"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="`${logo.name} (nouvel onglet)`"
            class="block rounded-md bg-white p-1.5 transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <img
              :src="logo.src"
              :alt="`Logo ${logo.name}`"
              :width="logo.width"
              :height="logo.height"
              loading="lazy"
              decoding="async"
              class="w-auto"
              :class="logo.sizeClass"
            />
          </a>
        </li>
      </ul>

      <p
        class="max-w-3xl text-center text-xs leading-relaxed text-gray-500 dark:text-gray-400 sm:text-left"
      >
        {{ notice }}
      </p>
    </div>
  </aside>
</template>
