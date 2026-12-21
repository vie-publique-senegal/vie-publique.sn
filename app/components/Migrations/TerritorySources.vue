<script setup lang="ts">
import { TERRITORY_NATURES, TERRITORY_SOURCE_TYPES } from '#shared/migrations-territories';
import type { MigrationsTerritoryObservation } from '~~/types/migrations';

/**
 * Ce que disent les autres sources d'une localité : une ligne par observation, avec sa
 * date, sa nature (départ rapporté, secours, résidence… jamais confondus), sa source et
 * ses limites. Les chiffres cités restent du texte : ils ne s'ajoutent à aucun total.
 */
const props = withDefaults(
  defineProps<{ observations: MigrationsTerritoryObservation[]; first?: number }>(),
  { first: 3 },
);

const head = computed(() => props.observations.slice(0, props.first));
const rest = computed(() => props.observations.slice(props.first));
</script>

<template>
  <div class="obs-territory">
    <ul>
      <li v-for="(o, i) in head" :key="i">
        <p class="obs-t3 text-xs font-semibold uppercase tracking-wider">
          {{ o.dateLibelle }} · {{ TERRITORY_NATURES[o.nature] }}
        </p>
        <p class="obs-t1 mt-0.5 text-sm leading-snug">{{ o.texte }}</p>
        <p class="obs-t2 mt-0.5 text-xs leading-snug">
          {{ TERRITORY_SOURCE_TYPES[o.source.type] }} :
          <a :href="o.source.url" target="_blank" rel="noopener" class="obs-link">
            {{ o.source.organisme }}, {{ o.source.titre
            }}<span class="sr-only"> (nouvel onglet)</span> </a
          ><template v-if="o.limites"> · {{ o.limites }}</template>
        </p>
      </li>
    </ul>
    <details v-if="rest.length" class="mt-2">
      <summary class="obs-accent cursor-pointer text-sm font-medium">
        {{ rest.length }} autre{{ rest.length > 1 ? 's' : '' }} source{{
          rest.length > 1 ? 's' : ''
        }}
      </summary>
      <ul class="mt-2">
        <li v-for="(o, i) in rest" :key="i">
          <p class="obs-t3 text-xs font-semibold uppercase tracking-wider">
            {{ o.dateLibelle }} · {{ TERRITORY_NATURES[o.nature] }}
          </p>
          <p class="obs-t1 mt-0.5 text-sm leading-snug">{{ o.texte }}</p>
          <p class="obs-t2 mt-0.5 text-xs leading-snug">
            {{ TERRITORY_SOURCE_TYPES[o.source.type] }} :
            <a :href="o.source.url" target="_blank" rel="noopener" class="obs-link">
              {{ o.source.organisme }}, {{ o.source.titre
              }}<span class="sr-only"> (nouvel onglet)</span> </a
            ><template v-if="o.limites"> · {{ o.limites }}</template>
          </p>
        </li>
      </ul>
    </details>
  </div>
</template>

<style scoped>
.obs-territory li + li {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--obs-rule);
}
</style>
