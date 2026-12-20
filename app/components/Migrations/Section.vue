<script setup lang="ts">
import type { MigrationsPhoto } from '~~/types/migrations';

/**
 * Une section de la page longue : ancre, numéro, titre focalisable (le sommaire
 * mobile y porte le focus), chapeau d'une phrase. Le bouton « Partager » de la section
 * (URL de la section avec ses filtres locaux) n'est rendu qu'avec `share` : sur le tableau
 * de bord, chaque figure a déjà le sien, plus précis.
 *
 * Avec une `photo`, l'en-tête devient un bandeau : numéro et titre sont posés sur
 * l'image, sous un voile bleu nuit. Le bandeau marque la coupure entre deux sections
 * sans ajouter de hauteur (le titre occupe l'image au lieu de la précéder).
 */
interface Props {
  id: string;
  numero: string;
  /** Rubrique courte, au-dessus du titre. */
  kicker: string;
  title: string;
  /** Une phrase, sous le titre. */
  lead?: string;
  /** Affiche le bouton « Partager » de la section (page Ressources). */
  share?: boolean;
  /** Filtres locaux à conserver dans le lien partagé. */
  shareQuery?: Record<string, string>;
  /** Photographie d'ambiance de la section (`photos.json`) ; absente = en-tête simple. */
  photo?: MigrationsPhoto | null;
}

withDefaults(defineProps<Props>(), {
  lead: undefined,
  share: false,
  shareQuery: () => ({}),
  photo: null,
});
</script>

<template>
  <section
    :id="id"
    :aria-labelledby="`${id}-titre`"
    class="obs-section obs-rule scroll-mt-14 border-b py-12 last:border-b-0 sm:py-16"
  >
    <header class="mb-9">
      <div :class="photo ? 'obs-band' : undefined">
        <MigrationsPhoto
          v-if="photo"
          :photo="photo"
          ratio="21/9"
          sizes="(min-width: 1280px) 76rem, 100vw"
          class="obs-band-photo"
          fold
        />
        <div :class="photo ? 'obs-band-text obs-dark' : undefined">
          <div class="flex items-center justify-between gap-4">
            <p class="obs-t3 text-xs font-semibold uppercase tracking-[0.14em]">
              <span class="obs-num">{{ numero }}</span> · {{ kicker }}
            </p>
            <MigrationsShareButton v-if="share" :hash="id" :query="shareQuery" class="text-xs" />
          </div>
          <h2
            :id="`${id}-titre`"
            tabindex="-1"
            class="obs-t1 mt-3 max-w-3xl text-[27px] font-semibold leading-tight tracking-tight sm:text-[34px]"
          >
            {{ title }}
          </h2>
        </div>
      </div>
      <p v-if="lead || $slots.lead" class="obs-lead mt-4">
        <slot name="lead">{{ lead }}</slot>
      </p>
    </header>
    <slot />
  </section>
</template>

<style>
/* En-tête en bandeau : titre posé sur la photographie. Pleine largeur sur téléphone.
   Le voile est un simple dégradé (jamais de masque : règle de robustesse de la section). */
.theme-migrations .obs-band {
  position: relative;
  display: flex;
  overflow: hidden;
  min-height: 13.5rem;
  flex-direction: column;
  justify-content: flex-end;
  margin-inline: -1.25rem;
  background: var(--obs-navy);
}

/* Sélecteur renforcé : `Photo.vue` pose `position: relative` sur la figure repliée. */
.theme-migrations .obs-band .obs-band-photo.obs-photo,
.theme-migrations .obs-band-photo .obs-photo-frame {
  position: absolute;
  inset: 0;
}

.theme-migrations .obs-band-photo .obs-photo-frame {
  aspect-ratio: auto !important;
}

/* Crédit photo en haut à droite : le bas de l'image porte le titre. */
.theme-migrations :is(.obs-band-photo, .obs-sequence-photo) .obs-photo-fold {
  inset: 0.5rem 0.5rem auto;
}

.theme-migrations .obs-band-text.obs-dark {
  position: relative;
  padding: 4.5rem 1.25rem 1.25rem;
  background: linear-gradient(
    to top,
    rgb(7 29 43 / 0.94) 0%,
    rgb(7 29 43 / 0.78) 55%,
    rgb(7 29 43 / 0) 100%
  );
  pointer-events: none;
}

.theme-migrations .obs-band-text :is(a, button, h2) {
  pointer-events: auto;
}

@media (min-width: 640px) {
  .theme-migrations .obs-band {
    min-height: 17rem;
    margin-inline: 0;
    border-radius: 8px;
  }

  .theme-migrations .obs-band-text.obs-dark {
    padding: 6rem 2.5rem 2rem;
  }
}

@media (min-width: 1024px) {
  .theme-migrations .obs-band {
    min-height: 20rem;
  }
}
</style>
