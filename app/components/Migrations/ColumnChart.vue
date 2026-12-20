<script setup lang="ts">
import { formatNumber } from '#shared/format';
import { columnLayout, readoutOf, type LabelVisibility } from '#shared/migrations-columns';

/**
 * Colonnes verticales à une série, partant de zéro, en HTML/CSS : rendu serveur,
 * aucune librairie. Jusqu'à 6 colonnes, chacune porte sa valeur (lisible sans survol).
 * Au-delà (séries historiques), les valeurs repères restent écrites et les années sont
 * graduées (`columnLayout`) ; chaque valeur reste dans l'infobulle, le texte des
 * lecteurs d'écran et le tableau des données.
 */
interface ColumnItem {
  label: string;
  value: number;
  /** Précision donnée en infobulle et aux lecteurs d'écran (période exacte de collecte…). */
  hint?: string;
  /** Période incomplète (année en cours) : colonne hachurée, jamais confondue avec une année entière. */
  partial?: boolean;
  /** Courte précision sous le libellé (« au 24 nov. »). */
  note?: string;
}

const props = defineProps<{
  items: ColumnItem[];
  /** Graphique principal d'une section : plus haut sur grand écran. */
  tall?: boolean;
  /** Couleur de la série : turquoise des données (défaut) ou bleu marine. */
  tone?: 'data' | 'navy';
  /** Légende des colonnes hachurées, affichée sous le graphique (« Année en cours… »). */
  partialLegend?: string;
}>();

const max = computed(() => Math.max(...props.items.map((i) => i.value), 1));

// 84 % : réserve la place de l'étiquette au-dessus de la plus haute colonne.
const heightOf = (value: number) => `${(value / max.value) * 84}%`;

const layout = computed(() => columnLayout(props.items.map((i) => i.value)));
/** Rangée compacte : la valeur la plus élevée et la dernière, dites sous le graphique. */
const readout = computed(() => {
  const r = readoutOf(props.items.map((i) => i.value));
  if (!r) return null;
  const at = (i: number) => {
    const item = props.items[i]!;
    return {
      value: formatNumber(item.value),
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
/** `wide` : masqué sous 640 px. La place de l'année est gardée (`invisible`) : alignement. */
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
</script>

<template>
  <div class="obs-chart">
    <div class="obs-chart-plot relative" :class="axisPad">
      <MigrationsColumnAxis v-if="dense" :max="max" :fill="84" :class="axisClass" />
      <ul
        class="obs-baseline relative flex h-52 items-end border-b sm:h-60"
        :class="[
          { 'lg:h-80': tall },
          layout.density === 'normal'
            ? 'gap-3'
            : layout.density === 'dense'
              ? 'gap-1.5 sm:gap-2'
              : 'gap-px sm:gap-1',
          { 'has-active': active !== null },
        ]"
        @pointerleave="onLeave"
      >
        <li
          v-for="(item, index) in items"
          :key="item.label"
          class="obs-col-cell flex h-full min-w-0 flex-1 flex-col items-center justify-end"
          :class="{ 'is-active': active === index, 'cursor-pointer': dense }"
          :tabindex="dense ? 0 : undefined"
          :title="
            dense
              ? `${item.label} : ${formatNumber(item.value)}${item.hint ? ` · ${item.hint}` : ''}`
              : item.hint
          "
          @pointerenter="onEnter($event, index)"
          @click="dense && (active = index)"
          @focus="dense && (active = index)"
        >
          <span
            class="obs-col-value obs-num obs-t1 mb-1.5 whitespace-nowrap text-sm font-semibold"
            :class="[valueClass(layout.values[index]!), edgeClass(index)]"
            :aria-hidden="layout.values[index] !== 'all' || undefined"
          >
            {{ formatNumber(item.value) }}
          </span>
          <span
            class="obs-col block w-full"
            :class="[
              tall ? 'max-w-[120px]' : 'max-w-[72px]',
              { 'is-navy': tone === 'navy', 'is-partial': item.partial, 'is-zero': !item.value },
            ]"
            :style="{ height: heightOf(item.value) }"
          />
          <!-- Valeur toujours dite aux lecteurs d'écran, même quand elle n'est pas écrite -->
          <span v-if="layout.values[index] !== 'all'" class="sr-only">
            {{ item.label }} : {{ formatNumber(item.value) }}
          </span>
          <span v-if="item.hint" class="sr-only">{{ item.label }} — {{ item.hint }}</span>
        </li>
      </ul>
    </div>
    <ul
      class="mt-2 flex"
      :class="[
        axisPad,
        layout.density === 'normal'
          ? 'gap-3'
          : layout.density === 'dense'
            ? 'gap-1.5 sm:gap-2'
            : 'gap-px sm:gap-1',
      ]"
      aria-hidden="true"
    >
      <li
        v-for="(item, index) in items"
        :key="item.label"
        class="obs-t2 flex min-w-0 flex-1 flex-col items-center text-center"
        :class="dense ? 'text-xs' : 'text-sm'"
      >
        <span
          class="whitespace-nowrap"
          :class="[tickClass(layout.ticks[index]!), edgeClass(index)]"
        >
          {{ item.label }}
        </span>
        <!-- Rangée dense : la date d'arrêt est dite par la légende des colonnes hachurées -->
        <span v-if="item.note && !dense" class="obs-t3 block text-xs leading-tight">
          {{ item.note }}
        </span>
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
        <strong class="obs-num obs-t1">{{ formatNumber(items[active]!.value) }}</strong>
        <template v-if="items[active]!.hint"> · {{ items[active]!.hint }}</template>
      </template>
      <span v-else class="obs-t3 obs-export-hide obs-chart-hint" :class="promptClass">
        Touchez ou survolez une colonne pour lire sa valeur.
      </span>
    </p>
    <p v-if="readout" class="obs-t2 mt-2 text-[13px] leading-snug">
      <template v-if="readout.max">
        Valeur la plus élevée :
        <strong class="obs-num obs-t1">{{ readout.max.value }}</strong> ({{ readout.max.when }})
        <span class="obs-t3" aria-hidden="true"> · </span>
      </template>
      Dernière valeur : <strong class="obs-num obs-t1">{{ readout.last.value }}</strong> ({{
        readout.last.when
      }})
    </p>
    <p
      v-if="partialLegend && items.some((i) => i.partial)"
      class="obs-t2 mt-4 flex items-center gap-2 text-[13px] leading-snug"
    >
      <span
        class="obs-col is-partial obs-col-key"
        :class="{ 'is-navy': tone === 'navy' }"
        aria-hidden="true"
      />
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

.obs-baseline {
  border-color: var(--obs-ink-3);
}

.obs-col {
  background: var(--obs-data-1);
  border-radius: 3px 3px 0 0;
  /* Hauteur strictement proportionnelle ; une valeur non nulle garde un filet d'un pixel. */
  min-height: 1px;
}

.obs-col.is-zero {
  min-height: 0;
}

.has-active .obs-col-cell:not(.is-active) .obs-col {
  opacity: 0.45;
}

.obs-col-cell:focus-visible {
  outline: 2px solid var(--obs-accent);
  outline-offset: 2px;
}

.obs-col.is-navy {
  background: var(--obs-navy);
}

/* Année incomplète : même teinte, hachurée. Un seul dégradé, sans masque (voir la
   règle de robustesse de l'affichage de la section). */
.obs-col.is-partial {
  background: var(--obs-data-1-soft)
    repeating-linear-gradient(135deg, var(--obs-data-1) 0 2px, transparent 2px 7px);
  box-shadow: inset 0 0 0 1.5px var(--obs-data-1);
}

.obs-col.is-navy.is-partial {
  background: var(--obs-surface-2)
    repeating-linear-gradient(135deg, var(--obs-navy) 0 2px, transparent 2px 7px);
  box-shadow: inset 0 0 0 1.5px var(--obs-navy);
}

.obs-col-key {
  width: 18px;
  height: 14px;
  min-height: 0;
  flex: none;
  border-radius: 2px;
}
</style>
