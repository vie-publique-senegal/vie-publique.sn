<script setup lang="ts">
import { CAMPAIGN_BANNER } from '~/config/campaign.config';

/**
 * Ligne d'annonce au-dessus de l'ouverture du tableau de bord : la campagne en
 * cours de l'accueil (`app/config/campaign.config.ts`), en une phrase et un lien.
 * Même source que la bannière de l'accueil : texte, destination et extinction
 * automatique (`endsAt`) ne sont écrits qu'une fois.
 *
 * Tableau de bord seulement : ni sur les fiches de portrait (aucune sollicitation
 * à côté d'un nom), ni en mode présentation (masquée par `html.obs-presenting`).
 * Pas de mesure d'audience propre : la liste des événements `migrations_*` est
 * fermée ; vers une page du site, le passage se lit dans GA4 (page précédente).
 */
const campaign = CAMPAIGN_BANNER;

const visible = computed(() => campaign.enabled && Date.now() < Date.parse(campaign.endsAt));

// Lien interne (`/…`) : même onglet, sans UTM. Simple <a> (chargement complet), pas de
// NuxtLink : rien n'est préchargé depuis le tableau de bord (règle de la section).
const isInternal = campaign.url.startsWith('/');
const url = isInternal
  ? campaign.url
  : `${campaign.url}?utm_source=vie-publique.sn&utm_medium=observatoire&utm_campaign=${campaign.id}`;
</script>

<template>
  <p v-if="visible" class="obs-conf">
    <span class="obs-conf-title">{{ campaign.title }}</span>
    <span class="obs-conf-when">{{ campaign.deadlineLabel }}</span>
    <a
      :href="url"
      :target="isInternal ? undefined : '_blank'"
      :rel="isInternal ? undefined : 'noopener'"
      class="obs-conf-link"
    >
      {{ campaign.ctaLabel }}<span aria-hidden="true">&nbsp;&rarr;</span>
      <span class="sr-only"> à la conférence{{ isInternal ? '' : ' (nouvel onglet)' }}</span>
    </a>
  </p>
</template>

<style scoped>
.obs-conf {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.125rem 0.875rem;
  padding: 0.375rem 1.25rem;
  background: var(--obs-sand);
  color: #102532;
  font-size: 0.8125rem;
  line-height: 1.4;
  text-align: center;
}

.obs-conf-title {
  font-weight: 600;
}

.obs-conf-link {
  display: inline-flex;
  min-height: 2rem;
  align-items: center;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.obs-conf-link:hover {
  text-decoration-thickness: 2px;
}

.obs-conf-link:focus-visible {
  outline: 2px solid #102532;
  outline-offset: 2px;
}

:global(html.obs-presenting .obs-conf) {
  display: none;
}
</style>
