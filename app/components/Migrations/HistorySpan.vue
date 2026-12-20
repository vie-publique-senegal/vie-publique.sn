<script setup lang="ts">
import type { HistorySpan, HistorySpanId } from '#shared/migrations-columns';

/**
 * Sélecteur de période d'une série longue : 5 dernières années · 10 dernières années ·
 * Tout l'historique. Seules les fenêtres utiles sont reçues (`historySpanOptions`) ; rien
 * n'est rendu quand il n'y en a pas. Local à la figure : ne recharge rien, ne déplace pas
 * la page. Absent de l'image exportée (la période affichée figure dans sa signature).
 * Sur téléphone, libellés courts (« 5 ans · 10 ans · Historique ») sur une seule ligne ; le
 * libellé complet reste le nom accessible du bouton.
 */
defineProps<{
  options: HistorySpan[];
  /** Ce que la période concerne, pour les lecteurs d'écran (« Période des arrivées »). */
  label: string;
}>();

const model = defineModel<HistorySpanId>({ required: true });
</script>

<template>
  <div
    v-if="options.length"
    class="obs-export-hide mb-5 flex flex-nowrap gap-2 sm:flex-wrap"
    role="group"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.id"
      type="button"
      class="obs-chip is-small"
      :class="{ 'is-on': model === option.id }"
      :aria-pressed="model === option.id"
      :aria-label="option.label"
      @click="model = option.id"
    >
      <span class="sm:hidden">{{ option.short }}</span>
      <span class="max-sm:hidden">{{ option.label }}</span>
    </button>
  </div>
</template>
