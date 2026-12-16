<script setup lang="ts">
/**
 * Mention des partenaires en bas de l'accueil — volontairement discrète :
 * une ligne de logos en niveaux de gris (couleur au survol sur ordinateur).
 * La vitrine de l'association est sur le site institutionnel.
 * En chargement, en erreur ou sans partenaire : rien n'est affiché.
 */
const { partners } = usePartners();
</script>

<template>
  <section v-if="partners.length > 0" aria-label="Partenaires" class="py-2">
    <p class="mb-3 text-center text-xs text-gray-400 dark:text-gray-500">Avec le soutien de</p>
    <ul class="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:gap-x-6">
      <li v-for="partner in partners" :key="partner.id">
        <component
          :is="partner.website ? 'a' : 'span'"
          :href="partner.website || undefined"
          :target="partner.website ? '_blank' : undefined"
          :rel="partner.website ? 'noopener noreferrer' : undefined"
          :title="partner.name"
          class="partner-logo block"
        >
          <img
            :src="useCmsImage(partner.logo, '80')"
            :alt="partner.name"
            class="h-6 w-auto max-w-[96px] object-contain sm:h-7 sm:max-w-[112px]"
            loading="lazy"
          />
        </component>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.partner-logo img {
  filter: grayscale(1);
  opacity: 0.55;
  /* fait disparaître le fond blanc des logos JPG sur un fond légèrement teinté */
  mix-blend-mode: multiply;
  transition:
    filter 0.2s ease,
    opacity 0.2s ease;
}
:root.dark .partner-logo img {
  /* négatif + « screen » : le fond blanc des logos devient transparent,
     le tracé sombre devient clair sur #15202B */
  filter: grayscale(1) invert(1);
  mix-blend-mode: screen;
  opacity: 0.5;
}
@media (hover: hover) {
  a.partner-logo:hover img,
  a.partner-logo:focus-visible img {
    filter: none;
    mix-blend-mode: normal;
    opacity: 1;
  }
}
</style>
