<script setup lang="ts">
import { MIGRATIONS_CROSSING, migrationsCrossingVisible } from '~/config/migrations';

/**
 * Entrée vers « La Traversée » (récit immersif, à l'essai), sous le bandeau des visages.
 *
 * Bloc sombre, sans chiffre : il ne suit pas une figure et n'illustre aucune statistique.
 * Lien ordinaire (chargement complet) : la page de destination n'a pas de layout et porte
 * un cadre ; rien à précharger depuis le tableau de bord.
 *
 * Visible seulement si l'entrée est ouverte (`MIGRATIONS_CROSSING_LIVE`) ou en
 * développement ; jamais dans un cadre (support de conférence) ni en mode présentation.
 */
const framed = ref(false);
onMounted(() => {
  framed.value = window.self !== window.top;
});
const visible = computed(() => migrationsCrossingVisible() && !framed.value);
</script>

<template>
  <section v-if="visible" class="obs-crossing-teaser obs-dark" aria-labelledby="traversee-titre">
    <div class="obs-wrap obs-crossing-teaser-inner">
      <div>
        <p class="obs-crossing-teaser-kicker">Récit immersif</p>
        <h2 id="traversee-titre" class="obs-serif obs-crossing-teaser-title">
          {{ MIGRATIONS_CROSSING.label }}
        </h2>
        <p class="obs-crossing-teaser-text">
          Des pirogues parties du Sénégal, racontées étape par étape d’après les récits des rescapés
          et les bilans publiés. Reconstitution : la mer, le ciel et les embarcations sont simulés.
        </p>
      </div>
      <a :href="MIGRATIONS_CROSSING.path" class="obs-cta is-primary obs-crossing-teaser-cta">
        Entrer dans le récit <span aria-hidden="true">→</span>
      </a>
    </div>
  </section>
</template>

<style>
.theme-migrations .obs-crossing-teaser {
  background: var(--obs-navy);
  color: #fff;
}
.theme-migrations .obs-crossing-teaser-inner {
  display: grid;
  gap: 1.25rem;
  align-items: center;
  padding-block: 1.75rem;
}
@media (min-width: 768px) {
  .theme-migrations .obs-crossing-teaser-inner {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2.5rem;
  }
}
.theme-migrations .obs-crossing-teaser-kicker {
  color: var(--obs-sand);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.theme-migrations .obs-crossing-teaser-title {
  margin-top: 0.35rem;
  font-size: 1.75rem;
  line-height: 1.15;
}
.theme-migrations .obs-crossing-teaser-text {
  max-width: 44rem;
  margin-top: 0.5rem;
  color: rgb(255 255 255 / 0.78);
  font-size: 0.9375rem;
  line-height: 1.55;
}
.theme-migrations .obs-crossing-teaser-cta {
  gap: 0.5rem;
  justify-self: start;
}
html.obs-presenting .obs-crossing-teaser {
  display: none;
}
</style>
