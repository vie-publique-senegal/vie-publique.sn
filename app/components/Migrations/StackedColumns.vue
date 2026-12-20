<script setup lang="ts">
import { formatNumber } from '#shared/format';
import { columnLayout, readoutOf, type LabelVisibility } from '#shared/migrations-columns';

/**
 * Colonnes empilées à deux segments, partant de zéro, en HTML/CSS : rendu serveur, aucune
 * librairie. Le TOTAL est écrit au-dessus de chaque colonne ; la valeur de chaque segment
 * est écrite sous la colonne, avec sa pastille (un segment de quelques pixels ne peut pas
 * porter son étiquette). Rien ne dépend du survol.
 *
 * Au-delà de 6 colonnes (séries historiques), les valeurs des segments ne sont plus écrites
 * sous chaque colonne et seuls les totaux repères restent au-dessus (`columnLayout`) : chaque
 * valeur reste dans l'infobulle, le texte des lecteurs d'écran et le tableau des données.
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

const layout = computed(() => columnLayout(props.items.map(total)));
/** Rangée compacte : le total le plus élevé et le dernier, dits sous le graphique. */
const readout = computed(() => {
  const r = readoutOf(props.items.map(total));
  if (!r) return null;
  const at = (i: number) => {
    const item = props.items[i]!;
    return {
      value: formatNumber(total(item)),
      when: item.note ? `${item.label}, ${item.note}` : item.label,
    };
  };
  return { max: r.max === r.last ? null : at(r.max), last: at(r.last) };
});
const dense = computed(() => layout.value.density !== 'normal');

// ─── Lecture d'une valeur non écrite : survol, toucher, clavier (rangées denses) ───
const active = ref<number | null>(null);
// Le survol est réservé à la souris : au toucher, c'est l'appui qui choisit la colonne.
const onEnter = (event: PointerEvent, index: number) => {
  if (dense.value && event.pointerType === 'mouse') active.value = index;
};
const onLeave = (event: PointerEvent) => {
  if (event.pointerType === 'mouse') active.value = null;
};
/** Axe gradué : là où des valeurs ne sont pas écrites (téléphone, ou partout au-delà de 14 colonnes). */
const axisEverywhere = computed(() => layout.value.values.includes('none'));
const axisClass = computed(() => (axisEverywhere.value ? '' : 'sm:hidden'));
const axisPad = computed(() =>
  !dense.value ? '' : axisEverywhere.value ? 'pl-10' : 'max-sm:pl-10',
);
/** L'invite n'a de sens que là où des valeurs ne sont pas écrites. */
const promptClass = computed(() => (layout.value.values.includes('none') ? '' : 'sm:hidden'));
const gapClass = computed(() =>
  layout.value.density === 'normal'
    ? 'gap-3'
    : layout.value.density === 'dense'
      ? 'gap-1.5 sm:gap-2'
      : 'gap-px sm:gap-1',
);
const valueClass = (v: LabelVisibility) =>
  v === 'none' ? 'hidden' : v === 'wide' ? 'max-sm:hidden' : '';
const tickClass = (v: LabelVisibility) =>
  v === 'none' ? 'invisible' : v === 'wide' ? 'max-sm:invisible' : '';
/**
 * Étiquette d'une colonne de bord, plus large que sa colonne : alignée vers l'intérieur, elle
 * ne déborde pas du cadre. Rangée dense : sur téléphone seulement ; compacte : partout.
 */
const edgeClass = (index: number) => {
  const last = props.items.length - 1;
  if (layout.value.density === 'normal' || (index !== 0 && index !== last)) return '';
  // Classes écrites en entier : Tailwind ne voit pas une classe construite par morceaux.
  if (layout.value.density === 'dense')
    return index === 0 ? 'max-sm:self-start' : 'max-sm:self-end';
  return index === 0 ? 'self-start' : 'self-end';
};
const tooltip = (item: StackedItem) =>
  dense.value
    ? `${item.label} : ${formatNumber(total(item))} (${props.mainLabel} : ${formatNumber(item.main)} · ${props.otherLabel} : ${formatNumber(item.other)})${item.hint ? ` · ${item.hint}` : ''}`
    : item.hint;
</script>

<template>
  <div class="obs-chart">
    <ul class="obs-t2 mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-hidden="true">
      <li class="flex items-center gap-1.5"><span class="obs-sc-key is-main" />{{ mainLabel }}</li>
      <li class="flex items-center gap-1.5">
        <span class="obs-sc-key is-other" />{{ otherLabel }}
      </li>
    </ul>

    <div class="obs-chart-plot relative" :class="axisPad">
      <MigrationsColumnAxis v-if="dense" :max="max" :fill="86" :class="axisClass" />
      <ul
        class="obs-sc-plot relative flex h-56 items-end border-b sm:h-64 lg:h-80"
        :class="[gapClass, { 'has-active': active !== null }]"
        @pointerleave="onLeave"
      >
        <li
          v-for="(item, index) in items"
          :key="item.label"
          class="obs-sc-cell flex h-full min-w-0 flex-1 flex-col items-center justify-end"
          :class="{ 'is-active': active === index, 'cursor-pointer': dense }"
          :tabindex="dense ? 0 : undefined"
          :title="tooltip(item)"
          @pointerenter="onEnter($event, index)"
          @click="dense && (active = index)"
          @focus="dense && (active = index)"
        >
          <span
            class="obs-col-value obs-num obs-t1 mb-1.5 whitespace-nowrap text-sm font-semibold"
            :class="[
              dense ? '' : 'sm:text-base',
              valueClass(layout.values[index]!),
              edgeClass(index),
            ]"
            :aria-hidden="layout.values[index] !== 'all' || undefined"
          >
            <span class="sr-only">{{ item.label }} — {{ totalLabel }} : </span>
            {{ formatNumber(total(item)) }}
          </span>
          <!-- Rangée dense : tout reste dit aux lecteurs d'écran -->
          <span v-if="dense" class="sr-only">
            <template v-if="layout.values[index] !== 'all'">
              {{ item.label }} — {{ totalLabel }} : {{ formatNumber(total(item)) }}.
            </template>
            {{ mainLabel }} : {{ formatNumber(item.main) }}. {{ otherLabel }} :
            {{ formatNumber(item.other) }}.
            <template v-if="item.hint">{{ item.hint }}</template>
          </span>
          <span
            class="obs-sc-seg is-other block w-full max-w-[120px]"
            :class="{ 'is-partial': item.partial, 'is-zero': !item.other }"
            :style="{ height: heightOf(item.other) }"
            aria-hidden="true"
          />
          <span
            class="obs-sc-seg is-main block w-full max-w-[120px]"
            :class="{ 'is-partial': item.partial, 'is-zero': !item.main }"
            :style="{ height: heightOf(item.main) }"
            aria-hidden="true"
          />
        </li>
      </ul>
    </div>

    <!-- Rangée dense : années graduées ; valeurs des deux routes à partir de 640 px
         (rangée dense) ou nulle part (rangée compacte) — toujours dites aux lecteurs d'écran -->
    <ul v-if="dense" class="mt-2 flex" :class="[gapClass, axisPad]" aria-hidden="true">
      <li
        v-for="(item, index) in items"
        :key="item.label"
        class="obs-t2 flex min-w-0 flex-1 flex-col items-center text-xs"
      >
        <span
          class="whitespace-nowrap"
          :class="[tickClass(layout.ticks[index]!), edgeClass(index)]"
        >
          {{ item.label }}
        </span>
        <!-- Conteneur à part : `.obs-sc-val` (display: flex) l'emporterait sur `max-sm:hidden` -->
        <span v-if="layout.density === 'dense'" class="mt-1.5 max-sm:hidden">
          <span class="obs-sc-val obs-t1">
            <span class="obs-sc-key is-main" />
            <span class="obs-num font-semibold">{{ formatNumber(item.main) }}</span>
          </span>
          <span class="obs-sc-val">
            <span class="obs-sc-key is-other" />
            <span class="obs-num">{{ formatNumber(item.other) }}</span>
          </span>
        </span>
      </li>
    </ul>
    <ul v-else class="mt-2 flex gap-3">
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

    <!-- Rangée dense : la colonne choisie est dite ici (toucher, survol, clavier) -->
    <p
      v-if="dense"
      class="obs-chart-readout obs-t2 mt-3 min-h-5 text-[13px] leading-snug"
      aria-live="polite"
    >
      <template v-if="active !== null && items[active]">
        <strong class="obs-t1">{{ items[active]!.label }}</strong> :
        <strong class="obs-num obs-t1">{{ formatNumber(total(items[active]!)) }}</strong>
        ({{ mainLabel }} : {{ formatNumber(items[active]!.main) }} · {{ otherLabel }} :
        {{ formatNumber(items[active]!.other) }})
        <template v-if="items[active]!.hint"> · {{ items[active]!.hint }}</template>
      </template>
      <span v-else class="obs-t3 obs-export-hide obs-chart-hint" :class="promptClass">
        Touchez ou survolez une colonne pour lire ses valeurs.
      </span>
    </p>
    <p v-if="readout" class="obs-t2 mt-2 text-[13px] leading-snug">
      <template v-if="readout.max">
        Total le plus élevé :
        <strong class="obs-num obs-t1">{{ readout.max.value }}</strong> ({{ readout.max.when }})
        <span class="obs-t3" aria-hidden="true"> · </span>
      </template>
      Dernier total : <strong class="obs-num obs-t1">{{ readout.last.value }}</strong> ({{
        readout.last.when
      }})
    </p>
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
/* Valeur écrite : un fond de la couleur de la page, pour qu'un trait de l'axe gradué ne la
   barre jamais (la rangée passe au-dessus de l'axe). */
.obs-col-value {
  padding-inline: 2px;
  background: var(--obs-surface);
  line-height: 1.15;
}

.obs-sc-plot {
  border-color: var(--obs-ink-3);
}

.obs-sc-seg {
  /* Hauteur strictement proportionnelle ; une valeur non nulle garde un filet d'un pixel. */
  min-height: 1px;
}

.obs-sc-seg.is-zero {
  min-height: 0;
}

.has-active .obs-sc-cell:not(.is-active) .obs-sc-seg {
  opacity: 0.45;
}

.obs-sc-cell:focus-visible {
  outline: 2px solid var(--obs-accent);
  outline-offset: 2px;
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
