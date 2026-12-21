<script setup lang="ts">
import { formatNumber } from '#shared/format';

/**
 * Barres horizontales en HTML/CSS (rendu serveur). La valeur est écrite au bout
 * de chaque barre. `max` fixe l'échelle (ex. 100 pour des parts en %) : avec
 * `track`, un fond clair montre l'échelle entière.
 */
export interface BarRow {
  label: string;
  /** `null` = valeur non publiée : « n. d. », sans barre — jamais zéro. */
  value: number | null;
  /** `strong` (défaut), `soft` (période de comparaison), `unknown` (non renseigné, gris). */
  tone?: 'strong' | 'soft' | 'unknown';
  note?: string;
  /** Code ISO du pays : petit drapeau devant le libellé (nationalité identifiée seulement). */
  flag?: string | null;
  /**
   * Ligne de séparation au lieu d'une barre : un intervalle sans donnée entre deux périodes
   * (« Mai – août 2021 : aucun bulletin »). Rien n'y est estimé.
   */
  gap?: boolean;
}

interface Props {
  items: BarRow[];
  /** Valeur pleine échelle ; par défaut, la plus grande valeur. */
  max?: number;
  suffix?: string;
  track?: boolean;
}

const props = withDefaults(defineProps<Props>(), { max: undefined, suffix: '', track: false });

const scale = computed(() => props.max ?? Math.max(...props.items.map((i) => i.value ?? 0), 1));
const ratio = (value: number) => Math.min(value / scale.value, 1);
</script>

<template>
  <ul class="space-y-3.5">
    <li v-for="item in items" :key="item.label" :class="{ 'obs-bar-gap': item.gap }">
      <p v-if="item.gap" class="obs-t3 text-xs leading-snug">{{ item.label }}</p>
      <p v-else class="obs-t2 mb-1 flex items-center gap-2 text-sm">
        <MigrationsFlag v-if="item.flag" :code="item.flag" />
        {{ item.label }}
        <span v-if="item.note" class="obs-t3 text-xs"> — {{ item.note }}</span>
      </p>
      <div v-if="!item.gap" class="flex items-center gap-2.5">
        <div class="obs-plot" :class="{ 'has-track': track }">
          <span
            v-if="item.value !== null"
            class="obs-bar"
            :class="`is-${item.tone ?? 'strong'}`"
            :style="{ width: `${ratio(item.value) * 100}%` }"
          />
        </div>
        <span
          v-if="item.value !== null"
          class="obs-num obs-t1 w-[5.5rem] shrink-0 text-sm font-semibold"
        >
          {{ formatNumber(item.value) }}{{ suffix ? ` ${suffix}` : '' }}
        </span>
        <span v-else class="obs-t3 w-[5.5rem] shrink-0 text-sm">
          <abbr title="non disponible : valeur non publiée" class="no-underline">n. d.</abbr>
        </span>
      </div>
    </li>
  </ul>
</template>

<style scoped>
.obs-plot {
  flex: 1;
  min-width: 0;
  height: 14px;
}

.obs-plot.has-track {
  background: var(--obs-surface-2);
  border-radius: 0 3px 3px 0;
}

.obs-bar {
  display: block;
  height: 100%;
  min-width: 2px;
  border-radius: 0 3px 3px 0;
  background: var(--obs-data-1);
}

.obs-bar.is-soft {
  background: var(--obs-data-1-soft);
}

.obs-bar-gap {
  padding: 0.35rem 0;
  border-top: 1px dashed var(--obs-rule);
  border-bottom: 1px dashed var(--obs-rule);
}

.obs-bar.is-unknown {
  background: var(--obs-data-unknown);
}
</style>
