<script setup lang="ts">
import { formatNumber } from '#shared/format';
import { MONTH_NAMES } from '#shared/migrations';

/**
 * Histogramme comparatif mois par mois, deux années côte à côte, en HTML/CSS : rendu
 * serveur, aucune librairie. Chaque barre porte sa valeur (lisible sans survol).
 *
 * Une seule structure, deux dispositions : colonnes groupées à partir de 768 px, barres
 * horizontales empilées par mois en dessous (douze groupes ne tiennent pas en colonnes
 * lisibles sur un téléphone). Un mois sans donnée affiche « n. d. », jamais une barre à zéro.
 */
interface YearSeries {
  year: number;
  /** 12 entrées ; `null` = donnée non disponible. */
  months: (number | null)[];
}

const props = defineProps<{
  years: YearSeries[];
  /** Plus forte valeur de la série : échelle commune aux deux années. */
  max: number;
  /** Unité, dite aux lecteurs d'écran (« personnes »). */
  unit: string;
}>();

const SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

const hasMissing = computed(() => props.years.some((y) => y.months.some((v) => v === null)));
const ratio = (value: number) => (value / Math.max(props.max, 1)).toFixed(4);
</script>

<template>
  <div class="obs-mc">
    <ul class="obs-mc-legend obs-t2" aria-hidden="true">
      <li v-for="(y, index) in years" :key="y.year">
        <span class="obs-mc-key" :class="`is-s${index}`" />
        {{ y.year }}
      </li>
      <li v-if="hasMissing" class="obs-t3">n. d. : non disponible</li>
    </ul>

    <ol class="obs-mc-months">
      <li v-for="(name, month) in MONTH_NAMES" :key="name" class="obs-mc-month">
        <p class="obs-mc-label obs-t2">
          <span class="md:hidden">{{ name }}</span>
          <span class="hidden md:inline" aria-hidden="true">{{ SHORT[month] }}</span>
          <span class="sr-only hidden md:inline">{{ name }}</span>
        </p>
        <div class="obs-mc-pair">
          <p v-for="(y, index) in years" :key="y.year" class="obs-mc-cell">
            <span class="sr-only">{{ y.year }} : </span>
            <template v-if="y.months[month] !== null && y.months[month] !== undefined">
              <span class="obs-mc-value obs-num obs-t1">
                {{ formatNumber(y.months[month]!) }}
              </span>
              <span class="sr-only"> {{ unit }}</span>
              <span
                class="obs-mc-bar"
                :class="`is-s${index}`"
                :style="{ '--v': ratio(y.months[month]!) }"
                aria-hidden="true"
              />
            </template>
            <template v-else>
              <span class="obs-mc-value obs-mc-na obs-t3" aria-hidden="true">n. d.</span>
              <span class="sr-only">non disponible</span>
            </template>
          </p>
        </div>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.obs-mc-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.25rem;
  font-size: 0.8125rem;
}

.obs-mc-legend li {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.obs-mc-key {
  width: 14px;
  height: 14px;
  border-radius: 2px;
}

.is-s0 {
  background: var(--obs-data-1-soft);
}

.is-s1 {
  background: var(--obs-data-1);
}

/* ── Téléphone : un mois par ligne, deux barres horizontales ── */
.obs-mc-months {
  margin-top: 1rem;
}

.obs-mc-month {
  display: grid;
  grid-template-columns: 5.25rem minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem;
  padding: 0.4rem 0;
  border-top: 1px solid var(--obs-rule);
}

.obs-mc-label {
  font-size: 0.875rem;
}

.obs-mc-label::first-letter {
  text-transform: uppercase;
}

.obs-mc-pair {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.obs-mc-cell {
  /* Ancre les textes pour lecteur d'écran : sans elle, WebKit les place hors de la figure
     et lui prête un défilement fantôme en mode présentation. */
  position: relative;
  display: flex;
  flex-direction: row-reverse;
  justify-content: flex-end;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
}

.obs-mc-bar {
  flex: none;
  width: calc(var(--v) * (100% - 3.75rem));
  min-width: 2px;
  height: 11px;
  border-radius: 0 2px 2px 0;
}

.obs-mc-value {
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.obs-mc-na {
  font-weight: 400;
}

/* ── À partir de 768 px : colonnes groupées, valeur au-dessus de chaque colonne ── */
@media (min-width: 768px) {
  .obs-mc-months {
    display: flex;
    gap: 0.5rem;
    margin-top: 1.25rem;
  }

  .obs-mc-month {
    display: flex;
    flex: 1;
    flex-direction: column-reverse;
    gap: 0.5rem;
    min-width: 0;
    padding: 0;
    border-top: 0;
  }

  .obs-mc-label {
    text-align: center;
    font-size: 0.8125rem;
  }

  .obs-mc-pair {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 3px;
    height: 17rem;
    border-bottom: 1px solid var(--obs-ink-3);
  }

  .obs-mc-cell {
    flex: 1;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 0.3rem;
    max-width: 2.25rem;
    height: 100%;
  }

  .obs-mc-bar {
    width: 100%;
    /* 90 % : réserve la place de la valeur au-dessus de la plus haute colonne. */
    height: calc(var(--v) * 90%);
    /* Strictement proportionnel : un pixel au plus, pour qu'une petite valeur reste visible. */
    min-height: 1px;
    border-radius: 2px 2px 0 0;
  }

  .obs-mc-value {
    font-size: 0.6875rem;
  }
}

@media (min-width: 1024px) {
  .obs-mc-pair {
    height: 20rem;
  }
}
</style>
