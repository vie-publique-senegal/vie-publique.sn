<script setup lang="ts">
import type { MigrationsPhoto } from '~~/types/migrations';

/**
 * Photographie éditoriale : image adaptative, chargée à la demande, toujours
 * accompagnée de son crédit — et de sa légende et de sa source quand elles existent.
 *
 * Sans photo validée, le composant ne rend RIEN. En démonstration (serveur de
 * développement), `placeholder` dessine l'emplacement et dit ce qu'il attend :
 * ce repère n'existe pas dans le build de production.
 */
const props = withDefaults(
  defineProps<{
    photo: MigrationsPhoto | { src: string; credit: string; alt?: string } | null;
    /** Proportions du cadre : l'image est recadrée pour le remplir. */
    ratio?: '21/9' | '16/9' | '3/2' | '4/3' | '1/1' | '4/5';
    /** Largeurs d'affichage, pour que le navigateur choisisse la bonne taille. */
    sizes?: string;
    /** Texte du repère de mise en page (démonstration seulement). */
    placeholder?: string;
    /** Image visible dès l'ouverture : chargée sans attendre. */
    eager?: boolean;
    /** Masque légende et crédit (ils sont alors donnés à côté). */
    bare?: boolean;
    /**
     * Légende et crédit repliés derrière un bouton « Crédit photo », posé sur l'image.
     * Pour les photos d'ambiance des sections seulement : jamais pour un portrait ni pour
     * la photo d'un événement, dont la légende et la mention restent toujours visibles.
     */
    fold?: boolean;
  }>(),
  { ratio: '3/2', sizes: '(min-width: 1024px) 60vw, 100vw', placeholder: '', eager: false },
);

const WIDTHS = [480, 800, 1200, 1800];
/** Fichier du CMS (identifiant nu) : redimensionné par le proxy d'images du site. */
const isCms = computed(() => !!props.photo && !/^(\/|https?:|data:)/.test(props.photo.src));
const src = computed(() =>
  props.photo ? (isCms.value ? useCmsImage(props.photo.src, 75) : props.photo.src) : '',
);
/**
 * Photos locales de la section (et images de Vie Publique, `illustrations/`) : des variantes accompagnent chaque fichier (`<nom>-800.jpg`,
 * `<nom>-900.jpg`, `<nom>-1600.jpg`, produites par `npm run migrations:vignettes`), pour ne pas servir
 * l'original à un écran qui n'en a pas besoin.
 */
const LOCAL = /^\/migrations-media\/(photos|illustrations)\/(.+)\.jpg$/;
/**
 * Portraits : chaque photographie a sa vignette de 360 px (`<slug>-360.jpg`, contrôlée par un
 * test). Les grilles (annuaire, section 06) n'ont pas besoin de l'original, haut de 1 000 px
 * et large d'environ 700 px ; la fiche, elle, le reçoit toujours sur un écran dense.
 */
const PORTRAIT = /^(\/migrations-media\/portraits\/[^/]+)\.jpg$/;
const srcset = computed(() => {
  if (!props.photo) return undefined;
  if (isCms.value)
    return WIDTHS.map((w) => `${useCmsImage(props.photo!.src, 75)}&width=${w} ${w}w`).join(', ');
  if (PORTRAIT.test(props.photo.src))
    return `${props.photo.src.replace(PORTRAIT, '$1-360.jpg')} 360w, ${props.photo.src} 700w`;
  const width = 'width' in props.photo ? props.photo.width : null;
  return LOCAL.test(props.photo.src) && width
    ? [
        `${props.photo.src.replace(/\.jpg$/, '-800.jpg')} 800w`,
        `${props.photo.src.replace(/\.jpg$/, '-900.jpg')} 900w`,
        ...(width > 1600 ? [`${props.photo.src.replace(/\.jpg$/, '-1600.jpg')} 1600w`] : []),
        `${props.photo.src} ${width}w`,
      ].join(', ')
    : undefined;
});
const full = computed(() => (props.photo && 'legende' in props.photo ? props.photo : null));
/**
 * Image de Vie Publique (`illustrations/`) : ni crédit ni légende à donner, donc ni bouton
 * « Crédit photo » ni ligne de légende. Une photographie d'un tiers a toujours son crédit.
 */
const silent = computed(() => props.bare || (!props.photo?.credit && !full.value?.legende));
const showPlaceholder = import.meta.dev && !!props.placeholder;
</script>

<template>
  <figure v-if="photo" class="obs-photo" :class="{ 'is-folded': fold && !silent }">
    <div class="obs-photo-frame" :style="{ aspectRatio: ratio }">
      <img
        :src="src"
        :srcset="srcset"
        :sizes="srcset ? sizes : undefined"
        :alt="photo.alt ?? ''"
        :loading="eager ? 'eager' : 'lazy'"
        :fetchpriority="eager ? 'high' : undefined"
        decoding="async"
        :width="full?.width ?? undefined"
        :height="full?.height ?? undefined"
      />
    </div>
    <!-- Replié : un élément natif, qui s'ouvre sans JavaScript et au clavier -->
    <div v-if="fold && !silent" class="obs-photo-fold">
      <details>
        <summary>Crédit photo</summary>
        <p>
          <span v-if="full?.legende" class="obs-t2 mr-1">{{ full.legende }}</span>
          <span>Photo : {{ photo.credit }}</span>
          <template v-if="full?.source">
            ·
            <a
              v-if="full.sourceUrl"
              :href="full.sourceUrl"
              target="_blank"
              rel="noopener"
              class="obs-link"
            >
              {{ full.source }}<span class="sr-only"> (nouvel onglet)</span>
            </a>
            <template v-else>{{ full.source }}</template>
          </template>
        </p>
      </details>
    </div>
    <figcaption v-else-if="!silent" class="obs-t3 mt-2 text-xs leading-relaxed">
      <span v-if="full?.legende" class="obs-t2 mr-1">{{ full.legende }}</span>
      <span>Photo : {{ photo.credit }}</span>
      <template v-if="full?.source">
        ·
        <a
          v-if="full.sourceUrl"
          :href="full.sourceUrl"
          target="_blank"
          rel="noopener"
          class="obs-link"
        >
          {{ full.source }}<span class="sr-only"> (nouvel onglet)</span>
        </a>
        <template v-else>{{ full.source }}</template>
      </template>
    </figcaption>
  </figure>
  <div
    v-else-if="showPlaceholder"
    class="obs-photo-slot"
    :style="{ aspectRatio: ratio }"
    role="note"
  >
    <p>
      <strong>Emplacement photo</strong> (visible en démonstration seulement)<br />
      {{ placeholder }}
    </p>
  </div>
</template>

<style scoped>
.obs-photo-frame {
  overflow: hidden;
  background: var(--obs-surface-2);
}

.obs-photo-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Crédit replié : une pastille dans le coin de l'image, le texte au clic. */
.obs-photo.is-folded {
  position: relative;
}

.obs-photo-fold {
  position: absolute;
  inset: auto 0.5rem 0.5rem;
  display: flex;
  justify-content: flex-end;
  pointer-events: none;
}

.obs-photo-fold details {
  max-width: 100%;
  border-radius: 999px;
  background: rgb(7 29 43 / 0.72);
  color: #fff;
  font-size: 0.75rem;
  line-height: 1.5;
  pointer-events: auto;
}

.obs-photo-fold details[open] {
  border-radius: 8px;
  background: rgb(7 29 43 / 0.9);
}

.obs-photo-fold summary {
  display: flex;
  width: fit-content;
  min-height: 1.75rem;
  align-items: center;
  margin-left: auto;
  padding: 0 0.7rem;
  border-radius: 999px;
  cursor: pointer;
  list-style: none;
}

.obs-photo-fold summary::-webkit-details-marker {
  display: none;
}

.obs-photo-fold summary:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -2px;
}

.obs-photo-fold p {
  padding: 0 0.7rem 0.55rem;
  color: #e6edf0;
}

.obs-photo-fold p :is(span, a) {
  color: inherit;
}

.obs-photo-fold p a {
  text-decoration: underline;
}

.obs-photo-slot {
  display: flex;
  max-height: 22rem;
  width: 100%;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  border: 1px dashed var(--obs-ink-3);
  color: var(--obs-ink-2);
  font-size: 0.8125rem;
  line-height: 1.5;
  text-align: center;
}
</style>
