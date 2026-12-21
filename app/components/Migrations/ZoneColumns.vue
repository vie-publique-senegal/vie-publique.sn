<script setup lang="ts">
import { formatNumber } from '#shared/format';

/**
 * Colonnes empilées par zone, partant de zéro, en HTML/CSS (rendu serveur, aucune librairie).
 *
 * - Le TOTAL publié est écrit au-dessus de chaque colonne ; la valeur de chaque zone est
 *   écrite sous la colonne, avec sa pastille (un segment de quelques pixels ne peut pas porter
 *   son étiquette). Rien ne dépend du survol.
 * - Une couleur par regroupement de zones, la même d'une année à l'autre ; la zone mise en
 *   avant est posée sur l'axe, donc comparable d'une colonne à l'autre.
 * - Une zone absente d'une édition n'a ni segment ni ligne : ce n'est pas un zéro.
 * - `unallocated` : l'édition ne publie aucune répartition. La colonne est grise et hachurée
 *   (gris = donnée inconnue) et son total n'est imputé à aucune zone.
 * - Hauteurs strictement proportionnelles ; une valeur non nulle garde un filet d'un pixel.
 */
export interface ZoneColumn {
  label: string;
  /** Courte précision sous le libellé (« au 15 déc. »). */
  note?: string;
  total: number;
  segments: { family: string; label: string; value: number; computed?: boolean }[];
  unallocated?: boolean;
  /** Période exacte de collecte : infobulle et lecteurs d'écran. */
  hint?: string;
}

const props = defineProps<{
  items: ZoneColumn[];
  legend: { family: string; label: string }[];
  /** Légende de la colonne sans répartition. */
  unallocatedLabel?: string;
  totalLabel: string;
}>();

/** Couleur d'un regroupement : fixe, jamais recyclée d'une vue à l'autre. */
const FAMILY_COLORS: Record<string, string> = {
  'senegal-gambie': 'var(--obs-data-1)',
  mauritanie: 'var(--obs-data-3)',
  'maroc-sahara': 'var(--obs-data-2)',
  guinee: 'var(--obs-data-4)',
};
const colorOf = (family: string) => FAMILY_COLORS[family] ?? 'var(--obs-data-unknown)';

const max = computed(() => Math.max(...props.items.map((i) => i.total), 1));
// 86 % : réserve la place du total au-dessus de la plus haute colonne.
const heightOf = (value: number) => `${(value / max.value) * 86}%`;
const shareOf = (value: number, total: number) => `${(value / total) * 100}%`;
</script>

<template>
  <div class="obs-zc">
    <ul class="obs-t2 mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-hidden="true">
      <li v-for="l in legend" :key="l.family" class="flex items-center gap-1.5">
        <span class="obs-zc-key" :style="{ background: colorOf(l.family) }" />{{ l.label }}
      </li>
      <li v-if="unallocatedLabel" class="flex items-center gap-1.5">
        <span class="obs-zc-key is-unallocated" />{{ unallocatedLabel }}
      </li>
    </ul>

    <ul class="obs-zc-plot flex h-56 items-end gap-3 border-b sm:h-64 sm:gap-6 lg:h-80">
      <li
        v-for="item in items"
        :key="item.label"
        class="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
        :title="item.hint"
      >
        <span class="obs-num obs-t1 mb-1.5 whitespace-nowrap text-sm font-semibold sm:text-base">
          <span class="sr-only">{{ item.label }} — {{ totalLabel }} : </span>
          {{ formatNumber(item.total) }}
        </span>
        <span
          class="obs-zc-col flex w-full max-w-[7.5rem] flex-col-reverse"
          :class="{ 'is-unallocated': item.unallocated }"
          :style="{ height: heightOf(item.total) }"
          aria-hidden="true"
        >
          <span
            v-for="s in item.segments"
            :key="s.family"
            class="obs-zc-seg"
            :style="{ height: shareOf(s.value, item.total), background: colorOf(s.family) }"
          />
        </span>
      </li>
    </ul>

    <!-- Sous chaque colonne : l'année, puis chaque zone publiée avec sa valeur -->
    <ul class="flex gap-3 sm:gap-6">
      <li v-for="item in items" :key="item.label" class="min-w-0 flex-1 pt-2 text-center">
        <p class="obs-t1 text-sm font-semibold">{{ item.label }}</p>
        <p v-if="item.note" class="obs-t3 text-xs">{{ item.note }}</p>
        <dl v-if="item.segments.length" class="obs-zc-values mx-auto mt-2 inline-grid text-left">
          <div
            v-for="s in item.segments"
            :key="s.family"
            class="flex items-baseline gap-1.5"
            :title="s.label"
          >
            <dt class="flex items-baseline">
              <span
                class="obs-zc-key self-center"
                :style="{ background: colorOf(s.family) }"
                aria-hidden="true"
              />
              <span class="sr-only">{{ s.label }}</span>
            </dt>
            <dd class="obs-num obs-t2 whitespace-nowrap text-[13px]">
              {{ formatNumber(s.value)
              }}<span v-if="s.computed" class="obs-t3" aria-hidden="true">*</span
              ><span v-if="s.computed" class="sr-only"> (valeur calculée)</span>
            </dd>
          </div>
        </dl>
        <p v-else-if="item.unallocated" class="obs-t3 mt-2 text-xs leading-snug">
          Répartition<br />non publiée
        </p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.obs-zc-plot {
  border-color: var(--obs-ink-3);
}

.obs-zc-col {
  /* Filet de la couleur du fond entre deux segments : ils restent distincts sans contour. */
  gap: 2px;
  border-radius: 3px 3px 0 0;
  overflow: hidden;
  min-height: 1px;
}

.obs-zc-seg {
  display: block;
  min-height: 1px;
}

/* Un seul dégradé, sans masque : voir « Robustesse de l'affichage ». */
.obs-zc-col.is-unallocated,
.obs-zc-key.is-unallocated {
  background: repeating-linear-gradient(
    135deg,
    var(--obs-data-unknown) 0 4px,
    var(--obs-surface-2) 4px 8px
  );
}

.obs-zc-key {
  display: inline-block;
  width: 0.7rem;
  height: 0.7rem;
  flex-shrink: 0;
  border-radius: 2px;
}

.obs-zc-values {
  row-gap: 0.15rem;
}
</style>
