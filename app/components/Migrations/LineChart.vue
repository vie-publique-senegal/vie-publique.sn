<script setup lang="ts">
import { formatNumber } from '#shared/format';
import { niceScale } from '#shared/migrations-columns';

/**
 * Courbe d'une série annuelle longue (arrivées 1994–2026), en SVG rendu côté serveur.
 *
 * - Axe partant de zéro, graduations rondes ; une valeur par année, reliée à la suivante.
 * - Année en cours (`partial`) : point évidé et segment en pointillé — jamais confondue
 *   avec une année entière.
 * - Repères (`marks`) : année et valeur écrites près du point, seulement si l'étiquette ne
 *   touche ni la courbe, ni une autre étiquette, ni le bord. Sinon elle n'est pas écrite :
 *   aucun point n'est déplacé. La valeur la plus élevée et la dernière sont redites dessous.
 * - Chaque valeur se lit au survol, au toucher (appui ou glissement horizontal) et au
 *   clavier (flèches, Début, Fin) ; toutes sont aussi dans le tableau des données.
 */
interface LineItem {
  label: string;
  value: number;
  /** Précision dite dans l'infobulle (« du 1er janvier au 30 novembre 2026, année incomplète »). */
  hint?: string;
  partial?: boolean;
  /** Courte précision (« au 30 nov. »). */
  note?: string;
}

const props = defineProps<{
  items: LineItem[];
  unite: string;
  /** Index des années marquantes à annoter. */
  marks?: number[];
  /** Légende du point évidé (« Année en cours… »). */
  partialLegend?: string;
}>();

/**
 * Trois mises en page du même tracé, choisies en CSS (aucun saut à l'hydratation) :
 * `large` à partir de 640 px ; `compact` en dessous, plus haute et aux traits plus épais,
 * car le dessin y est réduit de moitié ; `wide` en mode présentation.
 */
const LAYOUTS = [
  {
    key: 'large',
    W: 720,
    H: 330,
    left: 62,
    right: 78,
    top: 30,
    bottom: 30,
    font: 12.5,
    line: 2.5,
    dot: 3.5,
  },
  {
    key: 'compact',
    W: 720,
    H: 440,
    left: 98,
    right: 24,
    top: 44,
    bottom: 46,
    font: 21,
    line: 4.5,
    dot: 6.5,
  },
  // Mode présentation : tracé plus large que haut, pour un écran 16:9.
  {
    key: 'wide',
    W: 960,
    H: 300,
    left: 62,
    right: 78,
    top: 28,
    bottom: 30,
    font: 13,
    line: 2.5,
    dot: 3.5,
  },
] as const;
type Layout = (typeof LAYOUTS)[number];

const scale = computed(() => niceScale(Math.max(...props.items.map((i) => i.value), 1)));
const last = computed(() => props.items.length - 1);
const maxIndex = computed(() =>
  props.items.reduce((best, item, i) => (item.value >= props.items[best]!.value ? i : best), 0),
);

/** Pas des années écrites sous l'axe : années rondes, au plus `maxTicks` repères. */
const yearTicks = (maxTicks: number) => {
  const years = props.items.map((i) => Number(i.label));
  if (years.some((y) => !Number.isFinite(y))) return [];
  const extent = years.at(-1)! - years[0]! + 1;
  const step = [1, 2, 5, 10, 20].find((s) => Math.ceil(extent / s) <= maxTicks) ?? 20;
  return years.flatMap((y, i) => (y % step === 0 ? [i] : []));
};

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

const plots = computed(() =>
  LAYOUTS.map((layout: Layout) => {
    const n = props.items.length;
    const W = layout.W;
    const plotW = W - layout.left - layout.right;
    const plotH = layout.H - layout.top - layout.bottom;
    const x = (i: number) => layout.left + (n > 1 ? (i * plotW) / (n - 1) : plotW / 2);
    const y = (value: number) => layout.top + plotH - (value / scale.value.top) * plotH;
    const points = props.items.map((item, i) => ({ i, x: x(i), y: y(item.value), item }));
    const firstPartial = points.findIndex((p) => p.item.partial);
    const solid = firstPartial < 0 ? points : points.slice(0, firstPartial);
    const dashed = firstPartial < 1 ? [] : points.slice(firstPartial - 1);
    const path = (list: typeof points) =>
      list.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');
    const base = layout.top + plotH;
    const area = solid.length
      ? `${path(solid)}L${solid.at(-1)!.x.toFixed(1)},${base}L${solid[0]!.x.toFixed(1)},${base}Z`
      : '';

    /** Hauteur de la courbe en un x donné (interpolation entre deux années). */
    const lineY = (px: number) => {
      const t = Math.min(n - 1, Math.max(0, ((px - layout.left) / plotW) * (n - 1)));
      const a = points[Math.floor(t)]!;
      const b = points[Math.ceil(t)]!;
      return a.y + (b.y - a.y) * (t - Math.floor(t));
    };

    // Étiquettes : au-dessus du point, centrées, sinon vers la gauche, sinon vers la droite.
    const charW = layout.font * 0.6;
    const height = layout.font * 1.25;
    const placed: (Box & { i: number; x: number; y: number; anchor: string })[] = [];
    const tryPlace = (i: number) => {
      const p = points[i]!;
      const text = `${p.item.label} ${formatNumber(p.item.value)}`;
      const width = text.length * charW;
      const y1 = p.y - layout.dot - layout.font * 0.5;
      const pad = layout.dot + 2;
      for (const [anchor, x0] of [
        ['middle', p.x - width / 2],
        ['end', p.x + pad - width],
        ['start', p.x - pad],
      ] as const) {
        const box = { x0, x1: x0 + width, y0: y1 - height, y1 };
        if (box.x0 < 2 || box.x1 > W - 2 || box.y0 < 2) continue;
        if (placed.some((other) => overlaps(box, other))) continue;
        // La courbe doit passer sous l'étiquette sur toute sa largeur.
        const steps = Math.ceil(width / 6) + 2;
        const clear = Array.from(
          { length: steps + 1 },
          (_, k) => box.x0 - 5 + (k * (width + 10)) / steps,
        ).every((px) => lineY(px) > box.y1 + 3);
        if (!clear) continue;
        placed.push({
          ...box,
          i,
          anchor,
          x: anchor === 'middle' ? p.x : anchor === 'end' ? box.x1 : box.x0,
          y: y1 - layout.font * 0.25,
        });
        return;
      }
    };
    // La valeur la plus haute d'abord : c'est elle qui garde sa place en cas de conflit.
    const marks = [...new Set(props.marks ?? [])]
      .filter((i) => i >= 0 && i < n)
      .sort((a, b) => props.items[b]!.value - props.items[a]!.value);
    marks.forEach(tryPlace);

    // Dernier point : nommé à droite de la courbe quand la marge le permet, sinon au-dessus.
    const end = points[n - 1];
    const endRight = end && layout.right >= 60 ? { x: end.x + layout.dot + 7, y: end.y } : null;
    if (end && !endRight && !placed.some((l) => l.i === n - 1)) tryPlace(n - 1);

    return {
      layout,
      plotW,
      plotH,
      x,
      y,
      points,
      solid: path(solid),
      dashed: path(dashed),
      area,
      labels: placed,
      endRight,
      ticks: yearTicks(layout.key === 'compact' ? 4 : 8),
    };
  }),
);

// ─── Lecture d'une valeur : survol, toucher, clavier ───
const active = ref<number | null>(null);
const root = ref<HTMLElement | null>(null);

const nearest = (event: PointerEvent) => {
  const svg = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
  const layout = LAYOUTS.find((l) =>
    (event.currentTarget as SVGSVGElement).classList.contains(`is-${l.key}`),
  )!;
  const px = ((event.clientX - svg.left) / svg.width) * layout.W;
  const n = props.items.length;
  const t = ((px - layout.left) / (layout.W - layout.left - layout.right)) * (n - 1);
  return Math.min(n - 1, Math.max(0, Math.round(t)));
};
const onMove = (event: PointerEvent) => {
  active.value = nearest(event);
};
// Au toucher, l'infobulle reste après l'appui ; à la souris, elle suit le pointeur.
const onLeave = (event: PointerEvent) => {
  if (event.pointerType === 'mouse') active.value = null;
};
const step = (delta: number) => {
  const from = active.value ?? (delta > 0 ? -1 : props.items.length);
  active.value = Math.min(last.value, Math.max(0, from + delta));
};

const current = computed(() => (active.value === null ? null : props.items[active.value]!));
const tipLeft = (index: number) =>
  active.value === null
    ? '0%'
    : `${(plots.value[index]!.x(active.value) / LAYOUTS[index]!.W) * 100}%`;
const when = (item: LineItem) => (item.note ? `${item.label}, ${item.note}` : item.label);
const summary = computed(() => {
  const first = props.items[0];
  const end = props.items[last.value];
  return first && end
    ? `Courbe de ${first.label} à ${end.label}, ${props.items.length} valeurs. Flèches gauche et droite pour lire chaque année ; les valeurs sont aussi dans le tableau des données.`
    : '';
});
</script>

<template>
  <div>
    <div
      ref="root"
      class="obs-ln-wrap relative"
      tabindex="0"
      role="group"
      :aria-label="summary"
      @keydown.right.prevent="step(1)"
      @keydown.left.prevent="step(-1)"
      @keydown.home.prevent="active = 0"
      @keydown.end.prevent="active = last"
      @keydown.esc="active = null"
      @blur="active = null"
    >
      <svg
        v-for="plot in plots"
        :key="plot.layout.key"
        :viewBox="`0 0 ${plot.layout.W} ${plot.layout.H}`"
        class="obs-ln h-auto w-full"
        :class="`is-${plot.layout.key}`"
        aria-hidden="true"
        @pointermove="onMove"
        @pointerdown="onMove"
        @pointerleave="onLeave"
      >
        <!-- Graduations discrètes, en chiffres entiers -->
        <g v-for="tick in scale.ticks" :key="tick">
          <line
            :x1="plot.layout.left"
            :x2="plot.layout.W - plot.layout.right"
            :y1="plot.y(tick)"
            :y2="plot.y(tick)"
            class="obs-ln-grid"
            :class="{ 'is-base': tick === 0 }"
          />
          <text
            :x="plot.layout.left - 10"
            :y="plot.y(tick) + plot.layout.font * 0.34"
            text-anchor="end"
            class="obs-ln-tick"
          >
            {{ formatNumber(tick) }}
          </text>
        </g>
        <text
          v-for="i in plot.ticks"
          :key="`t${i}`"
          :x="plot.x(i)"
          :y="plot.layout.H - plot.layout.bottom + plot.layout.font * 1.6"
          text-anchor="middle"
          class="obs-ln-tick"
        >
          {{ items[i]!.label }}
        </text>

        <path v-if="plot.area" :d="plot.area" class="obs-ln-area" />
        <path :d="plot.solid" class="obs-ln-line" :style="{ strokeWidth: plot.layout.line }" />
        <path
          v-if="plot.dashed"
          :d="plot.dashed"
          class="obs-ln-line is-partial"
          :style="{
            strokeWidth: plot.layout.line * 0.8,
            strokeDasharray: `${plot.layout.line * 2} ${plot.layout.line * 2}`,
          }"
        />

        <!-- Repère de l'année lue -->
        <line
          v-if="active !== null"
          :x1="plot.x(active)"
          :x2="plot.x(active)"
          :y1="plot.layout.top"
          :y2="plot.layout.top + plot.plotH"
          class="obs-ln-cursor"
        />

        <!-- Points : années marquantes, dernière année, année lue -->
        <template v-for="p in plot.points" :key="p.i">
          <circle
            v-if="p.item.partial || p.i === active || plot.labels.some((l) => l.i === p.i)"
            :cx="p.x"
            :cy="p.y"
            :r="p.i === active ? plot.layout.dot + 1.5 : plot.layout.dot"
            class="obs-ln-dot"
            :class="{ 'is-partial': p.item.partial }"
            :style="{ strokeWidth: p.item.partial ? plot.layout.line * 0.8 : 1.5 }"
          />
        </template>

        <text
          v-for="label in plot.labels"
          :key="`l${label.i}`"
          :x="label.x"
          :y="label.y"
          :text-anchor="label.anchor"
          class="obs-ln-mark"
          :style="{ fontSize: `${plot.layout.font}px` }"
        >
          <tspan class="obs-ln-mark-year">{{ items[label.i]!.label }}</tspan>
          <tspan :dx="plot.layout.font * 0.35" class="obs-ln-mark-value">
            {{ formatNumber(items[label.i]!.value) }}
          </tspan>
        </text>
        <text
          v-if="plot.endRight"
          :x="plot.endRight.x"
          :y="plot.endRight.y"
          class="obs-ln-mark"
          :style="{ fontSize: `${plot.layout.font}px` }"
        >
          <tspan :x="plot.endRight.x" :dy="-plot.layout.font * 0.15" class="obs-ln-mark-year">
            {{ items[last]!.label }}
          </tspan>
          <tspan :x="plot.endRight.x" :dy="plot.layout.font * 1.2" class="obs-ln-mark-value">
            {{ formatNumber(items[last]!.value) }}
          </tspan>
        </text>
      </svg>

      <!-- Infobulle : au-dessus du tracé, toujours dans le cadre -->
      <div
        v-if="current && active !== null"
        class="obs-ln-tip"
        :class="active > last / 2 ? 'is-left' : 'is-right'"
        :style="{
          '--tip-large': tipLeft(0),
          '--tip-compact': tipLeft(1),
          '--tip-wide': tipLeft(2),
        }"
        aria-hidden="true"
      >
        <p class="obs-t2">{{ current.label }}</p>
        <p class="obs-num obs-t1 text-[15px] font-semibold">{{ formatNumber(current.value) }}</p>
        <p class="obs-t3">{{ unite }}</p>
        <p v-if="current.hint" class="obs-t3 mt-1 max-w-[11rem]">{{ current.hint }}</p>
      </div>
      <p class="sr-only" aria-live="polite">
        <template v-if="current">
          {{ current.label }} : {{ formatNumber(current.value) }} {{ unite
          }}<template v-if="current.hint">, {{ current.hint }}</template>
        </template>
      </p>
    </div>

    <p class="obs-t2 mt-4 text-[13px] leading-snug">
      <template v-if="maxIndex !== last">
        Valeur la plus élevée :
        <strong class="obs-num obs-t1">{{ formatNumber(items[maxIndex]!.value) }}</strong>
        ({{ when(items[maxIndex]!) }})
        <span class="obs-t3" aria-hidden="true"> · </span>
      </template>
      Dernière valeur :
      <strong class="obs-num obs-t1">{{ formatNumber(items[last]!.value) }}</strong>
      ({{ when(items[last]!) }})
    </p>
    <p
      v-if="partialLegend && items.some((i) => i.partial)"
      class="obs-t2 mt-3 flex items-center gap-2 text-[13px] leading-snug"
    >
      <svg width="30" height="12" viewBox="0 0 30 12" class="shrink-0" aria-hidden="true">
        <line x1="1" x2="21" y1="6" y2="6" class="obs-ln-line is-partial" stroke-dasharray="4 4" />
        <circle cx="24" cy="6" r="4" class="obs-ln-dot is-partial" stroke-width="2" />
      </svg>
      {{ partialLegend }}
    </p>
    <p class="obs-t3 obs-export-hide obs-chart-hint mt-2 text-xs leading-snug">
      Survolez ou touchez la courbe pour lire la valeur d’une année.
    </p>
  </div>
</template>

<style scoped>
.obs-ln-wrap:focus-visible {
  outline: 2px solid var(--obs-accent);
  outline-offset: 4px;
}

.obs-ln {
  display: none;
  cursor: crosshair;
  /* Le balayage vertical fait défiler la page ; l'horizontal parcourt les années. */
  touch-action: pan-y;
}

.obs-ln.is-compact {
  display: block;
}

/* Affiché par le mode présentation seulement (règles de `Presenter.vue`). */
.obs-ln.is-wide {
  display: none;
}

@media (min-width: 640px) {
  .obs-ln.is-compact {
    display: none;
  }

  .obs-ln.is-large {
    display: block;
  }
}

.obs-ln-grid {
  stroke: var(--obs-rule);
  stroke-width: 1;
}

.obs-ln-grid.is-base {
  stroke: var(--obs-ink-3);
}

.obs-ln-tick {
  fill: var(--obs-ink-3);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

/* Tracé compact : affiché à mi-échelle, d'où des caractères deux fois plus grands. */
.is-compact .obs-ln-tick {
  font-size: 21px;
}

.obs-ln-area {
  fill: var(--obs-data-1-soft);
  opacity: 0.28;
}

.obs-ln-line {
  fill: none;
  stroke: var(--obs-data-1);
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.obs-ln-line.is-partial {
  stroke-linecap: butt;
}

.obs-ln-dot {
  fill: var(--obs-data-1);
  stroke: var(--obs-surface);
}

/* Année en cours : point évidé, jamais confondu avec une année entière. */
.obs-ln-dot.is-partial {
  fill: var(--obs-surface);
  stroke: var(--obs-data-1);
}

.obs-ln-mark {
  font-variant-numeric: tabular-nums;
}

.obs-ln-mark-year {
  fill: var(--obs-ink-3);
}

.obs-ln-mark-value {
  fill: var(--obs-ink);
  font-weight: 600;
}

.obs-ln-cursor {
  stroke: var(--obs-ink-3);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.obs-ln-tip {
  position: absolute;
  top: 0;
  left: var(--tip-compact);
  z-index: 5;
  min-width: 7rem;
  padding: 0.5rem 0.65rem;
  border: 1px solid var(--obs-rule);
  border-radius: 4px;
  background: var(--obs-surface);
  box-shadow: 0 4px 14px rgba(16, 37, 50, 0.12);
  font-size: 12.5px;
  line-height: 1.35;
  pointer-events: none;
}

.obs-ln-tip.is-right {
  transform: translateX(10px);
}

.obs-ln-tip.is-left {
  transform: translateX(calc(-100% - 10px));
}

@media (min-width: 640px) {
  .obs-ln-tip {
    left: var(--tip-large);
  }
}
</style>
