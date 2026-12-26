<script setup lang="ts">
import type { VpLink } from '~~/types/vp-link';

// Ligne cliquable de la page `/liens` : icône, titre, description, flèche.
interface Props {
  link: VpLink;
}
const props = defineProps<Props>();

const router = useRouter();
const { trackLinkClick } = useAnalytics();

const isAbsolute = computed(() => /^https?:\/\//.test(props.link.url));

// Un chemin interne qui n'est pas une page Vue (`/docs/…` = route Nitro) doit
// être chargé en navigation classique, sinon vue-router cherche une page absente.
const linkAttrs = computed(() =>
  isAbsolute.value
    ? { external: true, target: '_blank', rel: 'noopener noreferrer' }
    : { external: router.resolve(props.link.url).matched.length === 0 },
);
</script>

<template>
  <!-- Sans préchargement : l'accueil et l'Observatoire sont lourds, et la page se lit en 4G -->
  <NuxtLink
    :to="link.url"
    v-bind="linkAttrs"
    :prefetch="false"
    class="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-gray-700"
    @click="trackLinkClick(link.id, link.section)"
  >
    <UIcon
      :name="link.icon || 'i-heroicons-link'"
      class="h-5 w-5 flex-shrink-0 text-sky-600 dark:text-sky-400"
    />
    <span class="min-w-0 flex-1">
      <span class="block font-medium text-gray-900 dark:text-white">{{ link.title }}</span>
      <span v-if="link.description" class="block text-sm text-gray-600 dark:text-gray-300">
        {{ link.description }}
      </span>
    </span>
    <UIcon
      :name="isAbsolute ? 'i-heroicons-arrow-up-right' : 'i-heroicons-chevron-right'"
      class="h-4 w-4 flex-shrink-0 text-gray-400"
    />
  </NuxtLink>
</template>
