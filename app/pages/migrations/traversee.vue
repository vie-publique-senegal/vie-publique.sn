<script setup lang="ts">
import { MIGRATIONS_CROSSING, MIGRATIONS_NAME } from '~/config/migrations';

/**
 * La Traversée — récit immersif de l'Observatoire, À L'ESSAI (21/12/2026).
 *
 * La page ne dessine rien : elle montre, dans un cadre plein écran, le récit copié du dépôt
 * `migration-la-traversee` par `npm run migrations:traversee`
 * (`public/migrations-media/traversee/`). Sans layout : le récit porte son propre en-tête
 * (identité de l'Observatoire, lien de retour vers le tableau de bord).
 *
 * Non indexée, hors sitemap, sans chiffre écrit ici. Les entrées qui y mènent sont
 * commandées par `MIGRATIONS_CROSSING_LIVE`. Doc : docs/modules/migrations/la-traversee.md.
 */
definePageMeta({ layout: false });

// Balise ET en-tête `X-Robots-Tag` : sans cette ligne, l'en-tête du site disait « index »
// alors que la balise disait « noindex » (constaté en production le 21/12/2026).
useRobotsRule('noindex, nofollow');

useSeoMeta({
  title: 'La Traversée, récit immersif',
  description: `Récit immersif de l’${MIGRATIONS_NAME} : des traversées en pirogue vers les Canaries, racontées étape par étape d’après les récits des rescapés et les bilans publiés.`,
  robots: 'noindex, nofollow',
});
useHead({
  htmlAttrs: { class: 'obs-crossing', lang: 'fr' },
  link: [{ rel: 'canonical', href: `https://www.vie-publique.sn${MIGRATIONS_CROSSING.path}` }],
});
</script>

<template>
  <main class="crossing">
    <h1 class="sr-only">La Traversée, récit immersif de l’{{ MIGRATIONS_NAME }}</h1>
    <iframe
      :src="MIGRATIONS_CROSSING.src"
      title="La Traversée, récit immersif"
      allow="autoplay; fullscreen"
    />
  </main>
</template>

<style>
html.obs-crossing,
html.obs-crossing body {
  margin: 0;
  background: #041521;
  overflow: hidden;
}
</style>

<style scoped>
.crossing {
  position: fixed;
  inset: 0;
  height: 100vh;
  height: 100dvh;
  background: #041521;
}
.crossing iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}
</style>
