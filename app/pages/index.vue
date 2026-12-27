<script setup lang="ts">
import { PLATFORM_PROFILES } from '#shared/association';
import HomeFeaturedDocuments from '~/components/HomeFeaturedDocuments.vue';

const { siteName, siteUrl, defaultTitle, defaultDescription, defaultImage, keywords, themeColor } =
  useSiteMetadata();

useSeoMeta({
  title: defaultTitle,
  ogTitle: defaultTitle,
  description: defaultDescription,
  ogDescription: defaultDescription,
  ogImage: defaultImage,
  ogUrl: siteUrl,
  twitterCard: 'summary_large_image',
  twitterTitle: defaultTitle,
  twitterDescription: defaultDescription,
  twitterImage: defaultImage,
  keywords: [
    ...keywords,
    'lois décrets Sénégal',
    'codes juridiques Sénégal',
    'rapports audit Sénégal',
  ].join(', '),
});

// Complète le nœud WebSite du `@graph` global (même `@id`) : un seul WebSite sur la page. Son
// éditeur, l'association, vient de `schemaOrg.identity` (nuxt.config.ts).
useSchemaOrg([
  defineWebSite({
    alternateName: 'Vie-Publique.sn',
    description: defaultDescription,
    isAccessibleForFree: true,
    sameAs: PLATFORM_PROFILES,
    potentialAction: [
      {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${siteUrl}/recherche?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    ],
  }),
]);

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Accueil',
      item: siteUrl,
    },
  ],
};

useHead({
  htmlAttrs: { lang: 'fr-SN' },
  link: [{ rel: 'canonical', href: siteUrl }],
  meta: [
    { name: 'theme-color', content: themeColor },
    { name: 'author', content: siteName },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: siteName },
    { name: 'robots', content: 'index, follow' },
    { name: 'geo.region', content: 'SN' },
    { name: 'geo.placename', content: 'Dakar' },
    { name: 'geo.position', content: '14.7645042;-17.3660286' },
    { name: 'ICBM', content: '14.7645042, -17.3660286' },
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify(breadcrumbSchema),
    },
  ],
});

// Utilisation du composable centralisé pour les données de navigation
const { navigationCards } = useNavigationCards();

const { isFeatureEnabled } = useFeatureFlags();
</script>

<template>
  <div class="container mx-auto p-2 sm:p-4">
    <div class="py-4 text-center">
      <h1 class="text-2xl font-light leading-tight text-gray-900 dark:text-white md:text-4xl">
        Accès facilité à<br /><span class="font-medium text-gray-700 dark:text-gray-300"
          >l'information publique au Sénégal</span
        >
      </h1>
    </div>

    <HomeSearchSection />

    <HomeQuickAccess :navigation-cards="navigationCards" />

    <div class="">
      <div class="my-8">
        <CampaignBanner />
      </div>

      <div class="my-8">
        <HomeBudgetHighlight />
      </div>
      <div class="my-8">
        <HomeFeaturedDocuments />
      </div>
      <div class="my-8">
        <HomeNews />
      </div>
      <div v-if="isFeatureEnabled('menu_dossiers')" class="my-8">
        <HomeDossiers />
      </div>

      <div class="my-8">
        <HomeGovernmentHighlight />
      </div>

      <div v-if="isFeatureEnabled('menu_organigramme_etat')" class="my-8">
        <HomeEtatOrganisation />
      </div>

      <div class="my-8">
        <HomePodcasts />
      </div>
      <div class="my-8">
        <HomeAssemblyQuestions />
      </div>
      <div class="my-8">
        <HomeNewsletter />
      </div>
      <div class="my-8">
        <HomeAppPromo />
      </div>
      <div class="my-8">
        <HomeSocialNetworks />
      </div>
      <div class="my-8 hidden">
        <HomeWhatsAppChannel />
      </div>
      <div class="my-8">
        <PartnersSection />
      </div>

      <UDivider site="sm" class="mt-4" />

      <div class="mt-4 text-center text-sm text-gray-500 dark:text-gray-400 sm:px-8">
        🛈 Vie-Publique est tenu par des bénévoles <br />
        si vous voyez une erreur merci de nous aider à corriger
      </div>
    </div>
  </div>
</template>

<style scoped>
.grid-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 0.5rem;
}
</style>
