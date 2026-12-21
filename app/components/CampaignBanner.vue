<script setup lang="ts">
/**
 * Bannière de campagne temporaire (page d'accueil).
 * Contenu et durée de vie : `app/config/campaign.config.ts`.
 *
 * PLACEMENT — elle vient APRÈS la recherche et les accès rapides, pas sous le
 * titre d'accueil : collée au « Accès facilité à l'information publique au
 * Sénégal », elle se lisait comme un sous-titre de Vie-Publique, et elle
 * repoussait la recherche, qui est l'action principale de la page.
 *
 * FORME — carte blanche à anneau, le gabarit standard des sections du site
 * (`ui.card` dans `app/app.config.ts`), et non un aplat de couleur : l'affiche
 * de campagne a elle-même un fond quasi blanc, un aplat derrière elle jurait.
 * L'affiche porte déjà le titre, donc le texte à côté ne répète que ce qu'elle
 * ne dit pas : qui organise, la question posée, les freins levés, l'échéance.
 *
 * BOUTON — jaune des boutons du site (`#FFD400`), texte sombre : la seule action de la carte
 * doit se voir. Variante `ctaVariant: 'youtube'` : rouge + logo YouTube, pour un direct. C'est aussi le SEUL lien : il est étiré sur toute la carte, donc
 * l'image, le titre et le texte sont cliquables sans lien en double.
 *
 * Le compte à rebours, facultatif (`showCountdown`), est volontairement NEUTRE.
 *
 * LOGO DU PORTEUR — facultatif (`partner`) : affiché pour une campagne d'un
 * tiers, absent pour une annonce de Vie Publique.
 *
 * Rendu côté serveur de bout en bout. Le visuel est auto-hébergé, aux proportions de
 * son cadre (aucun recadrage), avec `width`/`height` : aucun décalage de mise en
 * page. Il est chargé en `eager` + `fetchpriority="high"` À DESSEIN : mesuré, il
 * EST l'élément LCP de l'accueil (ordinateur comme mobile) — un `loading="lazy"`
 * retarderait donc la métrique au lieu de l'aider. À retirer en même temps que la
 * campagne : le LCP repassera sur le contenu habituel.
 */
import { CAMPAIGN_BANNER } from '~/config/campaign.config';

const campaign = CAMPAIGN_BANNER;

const { isFeatureEnabled } = useFeatureFlags();

const endsAtMs = Date.parse(campaign.endsAt);

const isVisible = computed(
  () => campaign.enabled && Date.now() < endsAtMs && isFeatureEnabled(campaign.featureKey),
);

/** « Dernier jour » le jour J, « J-2 » avant : l'urgence est le premier levier. */
const countdown = computed(() => {
  const days = Math.ceil((endsAtMs - Date.now()) / 86_400_000);
  return days <= 1 ? 'Dernier jour' : `J-${days}`;
});

// UTM : la destination doit pouvoir attribuer les visites venues de Vie-Publique.
// Lien interne (`/…`) : même onglet, sans UTM — ils couperaient la session GA4.
const isInternal = campaign.url.startsWith('/');
const ctaUrl = isInternal
  ? campaign.url
  : `${campaign.url}?utm_source=vie-publique.sn&utm_medium=banner&utm_campaign=${campaign.id}`;

const isYoutube = campaign.ctaVariant === 'youtube';

const { trackCampaignClick } = useAnalytics();

const onCtaClick = () => {
  trackCampaignClick(campaign.id);
};
</script>

<template>
  <section
    v-if="isVisible"
    class="group relative overflow-hidden rounded-xl bg-white ring-1 ring-gray-200 transition hover:ring-gray-300 dark:bg-gray-800 dark:ring-gray-700 dark:hover:ring-gray-600"
    :aria-label="`${campaign.kind} : ${campaign.title}`"
  >
    <div class="flex flex-col sm:flex-row sm:items-center">
      <!--
        Affiche décorative (`alt=""`) : elle reprend le titre, que le texte porte
        déjà juste à côté. L'annoncer la ferait lire deux fois à un lecteur d'écran.
      -->
      <div class="shrink-0 sm:w-[44%] lg:w-[40%]">
        <img
          :src="campaign.image"
          alt=""
          :width="campaign.imageWidth"
          :height="campaign.imageHeight"
          class="w-full object-cover"
          :style="{ aspectRatio: `${campaign.imageWidth} / ${campaign.imageHeight}` }"
          loading="eager"
          fetchpriority="high"
          decoding="async"
        />
      </div>

      <div class="flex min-w-0 flex-1 flex-col gap-3 p-5 sm:p-6">
        <!-- Le logo seul dit où mène le lien : pas besoin d'une phrase pour ça -->
        <template v-if="campaign.partner">
          <img
            :src="campaign.partner.logoLight"
            :alt="campaign.partner.name"
            width="360"
            height="131"
            class="h-4 w-auto self-start dark:hidden"
            loading="lazy"
            decoding="async"
          />
          <img
            :src="campaign.partner.logoDark"
            :alt="campaign.partner.name"
            width="360"
            height="131"
            class="hidden h-4 w-auto self-start dark:block"
            loading="lazy"
            decoding="async"
          />
        </template>

        <div>
          <p
            v-if="campaign.badge"
            class="mb-2 inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-sky-800 dark:bg-sky-900 dark:text-sky-100"
          >
            {{ campaign.badge }}
          </p>
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white sm:text-xl">
            {{ campaign.title }}
          </h2>
          <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
            {{ campaign.question }}
          </p>
        </div>

        <ul
          v-if="campaign.reassurances.length"
          class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400"
        >
          <li v-for="item in campaign.reassurances" :key="item" class="flex items-center gap-1.5">
            <UIcon
              name="i-heroicons-check-circle"
              class="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-gray-500"
              aria-hidden="true"
            />
            {{ item }}
          </li>
        </ul>

        <!-- La date garde sa propre ligne, au-dessus des boutons, dans le style de l'accroche -->
        <p v-if="campaign.deadlineLabel" class="text-sm text-gray-600 dark:text-gray-300">
          <template v-if="campaign.showCountdown">
            <span class="font-semibold tabular-nums">{{ countdown }}</span>
            &middot;
          </template>
          {{ campaign.deadlineLabel }}
        </p>

        <div class="flex flex-wrap items-center gap-3">
          <!--
            Seul lien de la carte, étiré sur toute sa surface (`after:inset-0`) :
            un clic n'importe où mène à la destination, sans lien en double pour
            le clavier ni pour les lecteurs d'écran.
          -->
          <NuxtLink
            :to="ctaUrl"
            :target="isInternal ? undefined : '_blank'"
            :rel="isInternal ? undefined : 'noopener'"
            class="campaign-cta inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-base font-semibold transition after:absolute after:inset-0 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012274] dark:focus-visible:outline-white"
            :class="{ 'campaign-cta--youtube': isYoutube }"
            @click="onCtaClick"
          >
            <UIcon
              v-if="isYoutube"
              name="i-simple-icons-youtube"
              class="h-5 w-5"
              aria-hidden="true"
            />
            {{ campaign.ctaLabel }}
            <UIcon
              v-if="!isYoutube"
              name="i-heroicons-arrow-right"
              class="h-5 w-5"
              aria-hidden="true"
            />
          </NuxtLink>

          <!-- Au-dessus du lien étiré (`relative z-10`), sinon il ne recevrait aucun clic -->
          <NuxtLink
            v-if="campaign.secondary"
            :to="campaign.secondary.to"
            :target="campaign.secondary.to.startsWith('/') ? undefined : '_blank'"
            :rel="campaign.secondary.to.startsWith('/') ? undefined : 'noopener'"
            class="relative z-10 inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-base font-medium text-gray-900 ring-1 ring-inset ring-gray-300 transition hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012274] dark:text-white dark:ring-gray-600 dark:hover:bg-gray-700 dark:focus-visible:outline-white"
          >
            <UIcon
              :name="campaign.secondary.icon ?? 'i-heroicons-chart-bar'"
              class="h-5 w-5"
              aria-hidden="true"
            />
            {{ campaign.secondary.label }}
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Jaune des boutons du site (`#FFD400`, celui des pages de document), texte sombre. */
.campaign-cta {
  background-color: #ffd400;
  color: #111827;
}

.campaign-cta:hover {
  background-color: #facc15;
}

/* Rouge YouTube légèrement assombri : le blanc y garde un contraste de 5:1 (AA). */
.campaign-cta--youtube {
  background-color: #e00000;
  color: #fff;
}

.campaign-cta--youtube:hover {
  background-color: #c00000;
}
</style>
