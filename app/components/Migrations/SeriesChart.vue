<script setup lang="ts">
import { formatNumber } from '#shared/format';
import { niceScale } from '#shared/migrations-columns';

/**
 * Courbes annuelles de plusieurs séries sur un axe unique partant de zéro (SVG rendu serveur).
 *
 * - Une couleur par SÉRIE, donnée par la page : elle suit la série, jamais son rang. Une
 *   catégorie sans nationalité identifiée est grise et en pointillé (gris = donnée inconnue).
 * - L'année en cours (`partialYear`) est un point évidé relié par un segment en pointillé :
 *   un cumul partiel ne se lit jamais comme une année entière.
 * - Une valeur absente (`null`) interrompt la courbe : jamais de point à zéro à sa place.
 * - Légende toujours présente ; à partir de 640 px, chaque courbe est aussi nommée à son
 *   extrémité. Sur téléphone, la légende seule : pas d'étiquettes qui se chevauchent.
 * - Chaque valeur se lit au survol, au toucher et au clavier (flèches, Échap).
 */
export interface SeriesChartLine {
  key: string;
  label: string;
  color: string;
  /** Catégorie sans nationalité identifiée : tracé gris, en pointillé. */
  unknown?: boolean;
  /** Série mise en avant : trait plus épais. */
  focus?: boolean;
  /** Une valeur par année de `years` ; `null` = non publiée. */
  values: (number | null)[];
}

const props = defineProps<{
  years: number[];
  series: SeriesChartLine[];
  unite: string;
  /** Année en cours, incomplète : point évidé et segment en pointillé. */
  partialYear?: number | null;
  /** Ce que couvre l'année en cours (« janv. – sept. »), redit dans l'infobulle. */
  partialNote?: string;
}>();

const W = 720;
const LAYOUTS = [
  { key: 'large', H: 320, left: 62, right: 150, bottom: 30, line: 2, strong: 3, dot: 4 },
  { key: 'compact', H: 420, left: 86, right: 22, bottom: 40, line: 3.5, strong: 5, dot: 7 },
  // Projection : tracé plus plat, donc plus large et plus lisible à hauteur d'écran égale.
  { key: 'wide', H: 250, left: 58, right: 140, bottom: 28, line: 2, strong: 3, dot: 4 },
] as const;
type Layout = (typeof LAYOUTS)[number];
const TOP = 16;

const scale = computed(() =>
  niceScale(Math.max(...props.series.flatMap((s) => s.values.map((v) => v ?? 0)), 1)),
);
const lastIndex = computed(() => props.years.length - 1);
const isPartial = (index: number) =>
  props.partialYear !== null &&
  props.partialYear !== undefined &&
  props.years[index] === props.partialYear;

/** Pas des années écrites sous l'axe, compté depuis la dernière : jamais plus de 9 (6 sur téléphone). */
const tickStep = (max: number) =>
  [1, 2, 5, 10].find((step) => Math.ceil(props.years.length / step) <= max) ?? 10;

const plots = computed(() =>
  LAYOUTS.map((layout: Layout) => {
    const plotW = W - layout.left - layout.right;
    const plotH = layout.H - TOP - layout.bottom;
    const n = props.years.length;
    const x = (i: number) => layout.left + (n === 1 ? plotW / 2 : (i * plotW) / (n - 1));
    const y = (value: number) => TOP + plotH - (value / scale.value.top) * plotH;
    const step = tickStep(layout.key === 'compact' ? 6 : 9);

    const lines = props.series.map((s) => {
      const points = s.values.map((value, i) =>
        value === null ? null : { i, value, x: x(i), y: y(value) },
      );
      // Segments continus : une valeur absente coupe la courbe ; l'année en cours est à part.
      const solid: string[] = [];
      let run: string[] = [];
      let dashed = '';
      points.forEach((p, i) => {
        if (!p) {
          if (run.length > 1) solid.push(run.join(''));
          run = [];
          return;
        }
        if (isPartial(i)) {
          const previous = points[i - 1];
          if (previous)
            dashed = `M${previous.x.toFixed(1)},${previous.y.toFixed(1)}L${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          return;
        }
        run.push(`${run.length ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      });
      if (run.length > 1) solid.push(run.join(''));
      const drawn = points.filter((p): p is NonNullable<typeof p> => p !== null);
      return { ...s, points: drawn, solid, dashed, last: drawn.at(-1) ?? null };
    });

    // Noms au bout des courbes (grand format) : écartés quand deux séries finissent au même niveau.
    const ends = lines
      .filter((l) => l.last)
      .map((l) => ({
        key: l.key,
        label: l.label.length > 21 ? `${l.label.slice(0, 20).trimEnd()}…` : l.label,
        focus: Boolean(l.focus),
        x: l.last!.x + 12,
        y: l.last!.y + 4,
      }))
      .sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) {
      if (ends[i]!.y - ends[i - 1]!.y < 16) ends[i]!.y = ends[i - 1]!.y + 16;
    }
    // Si le bas déborde, tout le groupe remonte : aucun nom ne sort du cadre.
    const overflow = (ends.at(-1)?.y ?? 0) - (TOP + plotH + 4);
    if (overflow > 0) for (const e of ends) e.y -= overflow;

    return { layout, plotW, plotH, x, y, lines, ends, step };
  }),
);

// ─── Infobulle ───
const active = ref<number | null>(null);
const readout = computed(() =>
  active.value === null
    ? []
    : props.series
        .map((s) => ({ ...s, value: s.values[active.value!] ?? null }))
        .sort((a, b) => (b.value ?? -1) - (a.value ?? -1)),
);
const yearLabel = (index: number) =>
  isPartial(index) && props.partialNote
    ? `${props.years[index]} (${props.partialNote})`
    : String(props.years[index]);
const sentence = (index: number) =>
  `${yearLabel(index)} : ` +
  props.series
    .map((s) => {
      const value = s.values[index];
      return `${s.label}, ${value === null || value === undefined ? 'non publié' : `${formatNumber(value)} ${props.unite}`}`;
    })
    .join(' ; ');

const onEnter = (event: PointerEvent, index: number) => {
  if (event.pointerType === 'mouse') active.value = index;
};
const onLeave = (event: PointerEvent) => {
  if (event.pointerType === 'mouse') active.value = null;
};
const tipLeft = (layout: number) =>
  active.value === null ? '0%' : `${(plots.value[layout]!.x(active.value) / W) * 100}%`;
const move = (event: KeyboardEvent, delta: number) => {
  const next = Math.min(lastIndex.value, Math.max(0, (active.value ?? 0) + delta));
  const svg = (event.currentTarget as SVGElement).ownerSVGElement;
  svg?.querySelectorAll<SVGRectElement>('.obs-sr-hit')[next]?.focus();
};
/** Zone sensible d'une année : une demi-graduation de part et d'autre, sans sortir du dessin. */
const hitBox = (plot: (typeof plots.value)[number], index: number) => {
  const half = plot.plotW / Math.max(props.years.length - 1, 1) / 2;
  const from = Math.max(0, plot.x(index) - half);
  return { x: from, width: Math.min(W, plot.x(index) + half) - from };
};
const dashOf = (s: SeriesChartLine, index: number) =>
  s.unknown ? (index % 2 ? '7 4' : '2 5') : undefined;
</script>

<template>
  <div class="obs-sr-chart">
    <!-- Légende : l'identité d'une série ne repose jamais sur la couleur seule -->
    <ul class="obs-t2 mb-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
      <li v-for="(s, i) in series" :key="s.key" class="flex items-center gap-1.5">
        <svg width="22" height="10" aria-hidden="true" class="shrink-0">
          <line
            x1="1"
            x2="21"
            y1="5"
            y2="5"
            :stroke="s.color"
            :stroke-width="s.focus ? 4 : 3"
            stroke-linecap="round"
            :stroke-dasharray="dashOf(s, i)"
          />
        </svg>
        <span :class="{ 'obs-t1 font-semibold': s.focus }">{{ s.label }}</span>
      </li>
      <li v-if="partialYear" class="obs-t3 flex items-center gap-1.5">
        <svg width="22" height="10" aria-hidden="true" class="shrink-0">
          <line x1="1" x2="14" y1="5" y2="5" class="obs-sr-partial-key" />
          <circle cx="17" cy="5" r="3.2" class="obs-sr-partial-dot" />
        </svg>
        {{ partialYear }} : année en cours{{ partialNote ? `, ${partialNote}` : '' }}
      </li>
    </ul>

    <div class="obs-sr-wrap relative" @pointerleave="onLeave">
      <svg
        v-for="plot in plots"
        :key="plot.layout.key"
        :viewBox="`0 0 ${W} ${plot.layout.H}`"
        class="obs-sr h-auto w-full"
        :class="`is-${plot.layout.key}`"
        role="group"
        :aria-label="`Courbes annuelles, ${years[0]} à ${years.at(-1)} : ${series.map((s) => s.label).join(', ')}. Les valeurs sont aussi dans le tableau des données.`"
      >
        <g aria-hidden="true">
          <g v-for="tick in scale.ticks" :key="tick">
            <line
              :x1="plot.layout.left"
              :x2="W - plot.layout.right"
              :y1="plot.y(tick)"
              :y2="plot.y(tick)"
              class="obs-sr-grid"
              :class="{ 'is-base': tick === 0 }"
            />
            <text
              :x="plot.layout.left - 10"
              :y="plot.y(tick) + (plot.layout.key === 'compact' ? 7 : 4)"
              text-anchor="end"
              class="obs-sr-tick"
            >
              {{ formatNumber(tick) }}
            </text>
          </g>
          <template v-for="(year, i) in years" :key="year">
            <text
              v-if="(years.length - 1 - i) % plot.step === 0"
              :x="plot.x(i)"
              :y="plot.layout.H - 8"
              :text-anchor="
                i === years.length - 1 && plot.layout.key === 'compact' ? 'end' : 'middle'
              "
              class="obs-sr-tick"
            >
              {{ year }}
            </text>
          </template>
        </g>

        <line
          v-if="active !== null"
          :x1="plot.x(active)"
          :x2="plot.x(active)"
          :y1="TOP"
          :y2="TOP + plot.plotH"
          class="obs-sr-cursor"
          aria-hidden="true"
        />

        <g v-for="(l, li) in plot.lines" :key="l.key" aria-hidden="true">
          <path
            v-for="(d, di) in l.solid"
            :key="di"
            :d="d"
            class="obs-sr-line"
            :style="{
              stroke: l.color,
              strokeWidth: l.focus ? plot.layout.strong : plot.layout.line,
              strokeDasharray: dashOf(l, li),
            }"
          />
          <path
            v-if="l.dashed"
            :d="l.dashed"
            class="obs-sr-line"
            :style="{
              stroke: l.color,
              strokeWidth: plot.layout.line,
              strokeDasharray: plot.layout.key === 'compact' ? '3 9' : '2 6',
            }"
          />
          <template v-for="p in l.points" :key="p.i">
            <circle
              v-if="isPartial(p.i) || active === p.i || l.points.length === 1 || p.i === l.last?.i"
              :cx="p.x"
              :cy="p.y"
              :r="plot.layout.dot + (active === p.i ? 1 : 0)"
              class="obs-sr-dot"
              :style="
                isPartial(p.i)
                  ? { fill: 'var(--obs-surface)', stroke: l.color, strokeWidth: 2 }
                  : { fill: l.color }
              "
            />
          </template>
        </g>

        <!-- Nom au bout de chaque courbe : grand format et projection -->
        <template v-if="plot.layout.key !== 'compact'">
          <text
            v-for="e in plot.ends"
            :key="e.key"
            :x="e.x"
            :y="e.y"
            class="obs-sr-end"
            :class="{ 'is-strong': e.focus }"
            aria-hidden="true"
          >
            {{ e.label }}
          </text>
        </template>

        <rect
          v-for="(year, i) in years"
          :key="year"
          :x="hitBox(plot, i).x"
          :y="TOP"
          :width="hitBox(plot, i).width"
          :height="plot.plotH + plot.layout.bottom"
          class="obs-sr-hit"
          tabindex="0"
          role="img"
          :aria-label="sentence(i)"
          @pointerenter="onEnter($event, i)"
          @click="active = i"
          @focus="active = i"
          @blur="active = null"
          @keydown.right.prevent="move($event, 1)"
          @keydown.left.prevent="move($event, -1)"
          @keydown.esc="active = null"
        />
      </svg>

      <div
        v-if="active !== null"
        class="obs-sr-tip"
        :class="active > lastIndex / 2 ? 'is-left' : 'is-right'"
        :style="{
          '--tip-large': tipLeft(0),
          '--tip-compact': tipLeft(1),
          '--tip-wide': tipLeft(2),
        }"
        aria-hidden="true"
      >
        <p class="obs-t1 font-semibold">{{ yearLabel(active) }}</p>
        <ul class="mt-1 space-y-0.5">
          <li v-for="row in readout" :key="row.key" class="flex items-center gap-1.5">
            <span class="block h-2 w-2 shrink-0 rounded-full" :style="{ background: row.color }" />
            <span class="obs-t2">{{ row.label }}</span>
            <span class="obs-num obs-t1 ml-auto pl-3 font-semibold">
              {{ row.value === null ? 'non publié' : formatNumber(row.value) }}
            </span>
          </li>
        </ul>
        <p class="obs-t3 mt-1">{{ unite }}</p>
      </div>
    </div>
    <p class="obs-chart-hint obs-t3 obs-export-hide mt-2 text-xs sm:hidden">
      Touchez une année pour lire les valeurs.
    </p>
  </div>
</template>

<style scoped>
.obs-sr {
  display: none;
  touch-action: pan-y;
  overflow: visible;
}

.obs-sr.is-compact {
  display: block;
}

@media (min-width: 640px) {
  .obs-sr.is-compact {
    display: none;
  }

  .obs-sr.is-large {
    display: block;
  }
}

.obs-sr-grid {
  stroke: var(--obs-rule);
  stroke-width: 1;
}

.obs-sr-grid.is-base {
  stroke: var(--obs-ink-3);
}

.obs-sr-tick {
  fill: var(--obs-ink-3);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

/* Tracé compact : affiché à mi-échelle, d'où des caractères deux fois plus grands. */
.is-compact .obs-sr-tick {
  font-size: 22px;
}

.obs-sr-line {
  fill: none;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.obs-sr-dot {
  stroke: var(--obs-surface);
  stroke-width: 2;
}

.obs-sr-end {
  paint-order: stroke;
  stroke: var(--obs-surface);
  stroke-width: 5px;
  stroke-linejoin: round;
  fill: var(--obs-ink-2);
  font-size: 13px;
  font-weight: 500;
}

.obs-sr-end.is-strong {
  fill: var(--obs-ink);
  font-weight: 700;
}

.obs-sr-cursor {
  stroke: var(--obs-ink-3);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.obs-sr-hit {
  fill: transparent;
  cursor: crosshair;
}

.obs-sr-hit:focus-visible {
  outline: none;
  stroke: var(--obs-accent);
  stroke-width: 2;
}

.obs-sr-partial-key {
  stroke: var(--obs-ink-3);
  stroke-width: 2;
  stroke-dasharray: 2 4;
  stroke-linecap: round;
}

.obs-sr-partial-dot {
  fill: var(--obs-surface);
  stroke: var(--obs-ink-3);
  stroke-width: 1.6;
}

.obs-sr-tip {
  position: absolute;
  top: 0;
  left: var(--tip-compact);
  z-index: 5;
  min-width: 11rem;
  max-width: 17rem;
  padding: 0.5rem 0.65rem;
  border: 1px solid var(--obs-rule);
  border-radius: 4px;
  background: var(--obs-surface);
  box-shadow: 0 4px 14px rgba(16, 37, 50, 0.12);
  font-size: 12.5px;
  line-height: 1.35;
  pointer-events: none;
}

.obs-sr-tip.is-right {
  transform: translateX(10px);
}

.obs-sr-tip.is-left {
  transform: translateX(calc(-100% - 10px));
}

@media (min-width: 640px) {
  .obs-sr-tip {
    left: var(--tip-large);
  }
}
</style>
