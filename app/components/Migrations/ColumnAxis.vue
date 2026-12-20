<script setup lang="ts">
import { formatNumber } from '#shared/format';
import { niceScale } from '#shared/migrations-columns';

/**
 * Axe vertical gradué d'une rangée de colonnes, posé derrière elles : des filets fins et
 * leur valeur ronde dans une marge à gauche. Il n'apparaît que là où les valeurs ne sont
 * pas toutes écrites au-dessus des colonnes — pour estimer une hauteur, pas pour la lire :
 * la valeur exacte reste au toucher, au survol et dans le tableau.
 *
 * Le parent réserve la marge (`pl-10`) sur la rangée et sur la ligne des années.
 */
const props = defineProps<{
  /** Valeur de la plus haute colonne. */
  max: number;
  /** Part de la hauteur qu'occupe la plus haute colonne, en % (84 ou 86). */
  fill: number;
}>();

/** Graduations rondes sous le sommet du tracé ; zéro est la ligne de base du graphique. */
const ticks = computed(() =>
  niceScale(props.max)
    .ticks.filter((tick) => tick > 0 && (tick / props.max) * props.fill <= 97)
    .map((tick) => ({ tick, bottom: `${(tick / props.max) * props.fill}%` })),
);
</script>

<template>
  <div class="obs-axis" aria-hidden="true">
    <div v-for="t in ticks" :key="t.tick" class="obs-axis-tick" :style="{ bottom: t.bottom }">
      <span class="obs-axis-label obs-num">{{ formatNumber(t.tick) }}</span>
    </div>
    <span class="obs-axis-label obs-axis-zero obs-num">0</span>
  </div>
</template>

<style scoped>
.obs-axis {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.obs-axis-tick {
  position: absolute;
  right: 0;
  left: 2.5rem;
  border-top: 1px solid var(--obs-rule);
}

.obs-axis-label {
  position: absolute;
  top: 0;
  right: 100%;
  width: 2.5rem;
  padding-right: 0.375rem;
  transform: translateY(-50%);
  color: var(--obs-ink-3);
  font-size: 10.5px;
  line-height: 1;
  text-align: right;
  white-space: nowrap;
}

.obs-axis-zero {
  top: auto;
  right: auto;
  bottom: 0;
  left: 0;
  transform: translateY(50%);
}
</style>
