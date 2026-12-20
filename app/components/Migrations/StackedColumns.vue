<script setup lang="ts">
import { formatNumber } from '#shared/format';

/**
 * Colonnes empilées à deux segments, partant de zéro, en HTML/CSS : rendu serveur, aucune
 * librairie. Le TOTAL est écrit au-dessus de chaque colonne ; la valeur de chaque segment
 * est écrite sous la colonne, avec sa pastille (un segment de quelques pixels ne peut pas
 * porter son étiquette). Rien ne dépend du survol.
 */
interface StackedItem {
  label: string;
  /** Segment du bas (série principale). */
  main: number;
  /** Segment du haut (le reste du total). */
  other: number;
  /** Période exacte de collecte : infobulle et lecteurs d'écran. */
  hint?: string;
  /** Bilan provisoire : colonne hachurée, jamais confondue avec un bilan annuel. */
  partial?: boolean;
  /** Courte précision sous le libellé (« au 31 mai »). */
  note?: string;
}

const props = defineProps<{
  items: StackedItem[];
  mainLabel: string;
  otherLabel: string;
  /** Libellé du total, pour les lecteurs d'écran (« Total toutes routes »). */
  totalLabel: string;
  /** Légende des colonnes hachurées (« Bilan provisoire… »). */
  partialLegend?: string;
}>();

const total = (item: StackedItem) => item.main + item.other;
const max = computed(() => Math.max(...props.items.map(total), 1));
// 86 % : réserve la place du total au-dessus de la plus haute colonne.
const heightOf = (value: number) => `${(value / max.value) * 86}%`;
</script>

<template>
  <div>
    <ul class="obs-t2 mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-hidden="true">
      <li class="flex items-center gap-1.5"><span class="obs-sc-key is-main" />{{ mainLabel }}</li>
      <li class="flex items-center gap-1.5">
        <span class="obs-sc-key is-other" />{{ otherLabel }}
      </li>
    </ul>

    <ul class="obs-sc-plot flex h-56 items-end gap-3 border-b sm:h-64 lg:h-80">
      <li
        v-for="item in items"
        :key="item.label"
        class="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
        :title="item.hint"
      >
        <span class="obs-num obs-t1 mb-1.5 text-sm font-semibold sm:text-base">
          <span class="sr-only">{{ item.label }} — {{ totalLabel }} : </span>
          {{ formatNumber(total(item)) }}
        </span>
        <span
          class="obs-sc-seg is-other block w-full max-w-[120px]"
          :class="{ 'is-partial': item.partial }"
          :style="{ height: heightOf(item.other) }"
          aria-hidden="true"
        />
        <span
          class="obs-sc-seg is-main block w-full max-w-[120px]"
          :class="{ 'is-partial': item.partial }"
          :style="{ height: heightOf(item.main) }"
          aria-hidden="true"
        />
      </li>
    </ul>

    <ul class="mt-2 flex gap-3">
      <li v-for="item in items" :key="item.label" class="min-w-0 flex-1 text-center">
        <p class="obs-t2 text-sm">
          {{ item.label }}
          <span v-if="item.note" class="obs-t3 block text-xs leading-tight">{{ item.note }}</span>
        </p>
        <p class="obs-sc-val obs-t1 mt-1.5">
          <span class="obs-sc-key is-main" aria-hidden="true" />
          <span class="sr-only">{{ mainLabel }} : </span>
          <span class="obs-num font-semibold">{{ formatNumber(item.main) }}</span>
        </p>
        <p class="obs-sc-val obs-t2">
          <span class="obs-sc-key is-other" aria-hidden="true" />
          <span class="sr-only">{{ otherLabel }} : </span>
          <span class="obs-num">{{ formatNumber(item.other) }}</span>
        </p>
        <span v-if="item.hint" class="sr-only">{{ item.hint }}</span>
      </li>
    </ul>

    <p
      v-if="partialLegend && items.some((i) => i.partial)"
      class="obs-t2 mt-4 flex items-center gap-2 text-[13px] leading-snug"
    >
      <span class="obs-sc-seg is-main is-partial obs-sc-legend" aria-hidden="true" />
      {{ partialLegend }}
    </p>
  </div>
</template>

<style scoped>
.obs-sc-plot {
  border-color: var(--obs-ink-3);
}

.obs-sc-seg {
  min-height: 2px;
}

.obs-sc-seg.is-main,
.obs-sc-key.is-main {
  background: var(--obs-navy);
}

.obs-sc-seg.is-other,
.obs-sc-key.is-other {
  background: var(--obs-data-1-soft);
}

.obs-sc-seg.is-other {
  margin-bottom: 2px;
  border-radius: 3px 3px 0 0;
}

/* Bilan provisoire : mêmes teintes, hachurées. Un seul dégradé, sans masque (voir la
   règle de robustesse de l'affichage de la section). */
.obs-sc-seg.is-main.is-partial {
  background: var(--obs-surface-2)
    repeating-linear-gradient(135deg, var(--obs-navy) 0 2px, transparent 2px 7px);
  box-shadow: inset 0 0 0 1.5px var(--obs-navy);
}

.obs-sc-seg.is-other.is-partial {
  background: var(--obs-surface-2)
    repeating-linear-gradient(135deg, var(--obs-data-1-soft) 0 2px, transparent 2px 7px);
  box-shadow: inset 0 0 0 1.5px var(--obs-data-1-soft);
}

.obs-sc-key {
  display: block;
  flex: none;
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 2px;
}

.obs-sc-val {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  font-size: 0.8125rem;
  line-height: 1.5;
}

.obs-sc-legend {
  width: 18px;
  height: 14px;
  min-height: 0;
  flex: none;
  border-radius: 2px;
}
</style>
