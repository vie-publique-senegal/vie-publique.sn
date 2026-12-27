<script setup lang="ts">
import {
  ASSOCIATION_ID,
  ASSOCIATION_PROFILES,
  ASSOCIATION_SCHEMA,
  ASSOCIATION_URL,
} from '#shared/association';

const { siteName, siteUrl, keywords, themeColor } = useSiteMetadata();

const title = 'À Propos de Vie Publique Sénégal | Qui Sommes-Nous';
const description =
  "Vie-publique.sn est une plateforme citoyenne indépendante dédiée à la promotion de la transparence et de l'accessibilité de l'information publique au Sénégal. Projet ouvert, participatif et open source.";
const url = `${siteUrl}/a-propos/qui-sommes-nous`;
const image = `${siteUrl}/og-image.png`;

useSeoMeta({
  title,
  ogTitle: title,
  description,
  ogDescription: description,
  ogImage: image,
  ogUrl: url,
  twitterCard: 'summary_large_image',
  twitterTitle: title,
  twitterDescription: description,
  twitterImage: image,
  keywords: [
    ...keywords,
    'à propos vie publique sénégal',
    'transparence sénégal',
    'information publique sénégal',
    'open source sénégal',
    'plateforme citoyenne',
    'gouvernance transparente',
    'civic tech sénégal',
  ].join(', '),
});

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
    {
      '@type': 'ListItem',
      position: 2,
      name: 'À Propos',
      item: `${siteUrl}/a-propos/qui-sommes-nous`,
    },
  ],
};

const organizationSchema = {
  '@context': 'https://schema.org',
  ...ASSOCIATION_SCHEMA,
  foundingDate: '2024',
  address: {
    '@type': 'PostalAddress',
    addressCountry: 'SN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    email: 'contact@vie-publique.sn',
    telephone: '+221784364444',
    contactType: 'Customer Service',
  },
  sameAs: ASSOCIATION_PROFILES,
};

const aboutPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  name: 'À Propos de Vie Publique Sénégal',
  url,
  inLanguage: 'fr-SN',
  isPartOf: {
    '@type': 'WebSite',
    name: siteName,
    url: siteUrl,
  },
  about: { '@id': ASSOCIATION_ID },
  publisher: { '@id': ASSOCIATION_ID },
  primaryImageOfPage: {
    '@type': 'ImageObject',
    url: image,
  },
  description,
};

// Head Configuration
useHead({
  htmlAttrs: { lang: 'fr-SN' },
  link: [{ rel: 'canonical', href: url }],
  meta: [
    { name: 'theme-color', content: themeColor },
    { name: 'author', content: siteName },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: siteName },
    { property: 'og:locale', content: 'fr_SN' },
    { name: 'robots', content: 'index, follow' },
    { name: 'geo.region', content: 'SN' },
    { name: 'geo.placename', content: 'Dakar' },
  ],
  script: [
    { type: 'application/ld+json', innerHTML: JSON.stringify(organizationSchema) },
    { type: 'application/ld+json', innerHTML: JSON.stringify(breadcrumbSchema) },
    { type: 'application/ld+json', innerHTML: JSON.stringify(aboutPageSchema) },
  ],
});
</script>

<template>
  <div class="container mx-auto min-h-screen max-w-4xl px-4 py-8 pb-16">
    <AppBreadcrumb :items="[{ label: 'À propos' }]" />

    <article class="prose prose-sm mx-auto dark:prose-invert sm:prose lg:prose-lg">
      <h1>À Propos</h1>

      <p class="text-sm text-gray-600 dark:text-gray-400">
        Dernière modification : 27 décembre 2026
      </p>

      <p>
        Vie-publique.sn est une plateforme citoyenne, indépendante et open source. Elle rassemble
        les informations publiques du Sénégal (Journal officiel, lois et règlements, budget,
        rapports d'audit, nominations…) et les rend faciles à trouver et à comprendre. Notre
        objectif : des citoyens mieux informés, qui peuvent suivre l'action publique et y prendre
        part.
      </p>

      <p>
        Lancée en 2024 comme initiative citoyenne, elle est aujourd'hui éditée par l'association Vie
        Publique Sénégal. Voir la page <NuxtLink to="/a-propos/gouvernance">Gouvernance</NuxtLink>.
      </p>

      <h3>Indépendance et financement</h3>

      <p>
        Vie Publique Sénégal n'est affiliée à aucun gouvernement ni à aucune organisation politique.
        Elle est financée par des appels à projets ouverts aux associations et par les contributions
        de ses membres, et s'appuie aussi sur leur engagement bénévole. Aucun partenaire financier
        ne siège dans nos instances ni n'intervient dans le choix de nos sujets.
      </p>

      <h3>Participer</h3>

      <p>
        Une question, une erreur à signaler, une information à transmettre ou l'envie de
        contribuer&nbsp;?
      </p>

      <ul>
        <li>
          Par mail :
          <a href="mailto:contact@vie-publique.sn">contact@vie-publique.sn</a>
        </li>
        <li>Par téléphone : <a href="tel:+221784364444">+221 78 436 44 44</a></li>
        <li>
          Sur le code source :
          <a
            href="https://github.com/vie-publique-senegal/vie-publique.sn"
            target="_blank"
            rel="noopener noreferrer"
            >GitHub</a
          >
        </li>
        <li>
          Comme membre :
          <a :href="`${ASSOCIATION_URL}/fr/collaborer/rejoindre-l-association/`"
            >rejoindre l'association</a
          >
        </li>
      </ul>

      <h3>Les coulisses techniques</h3>

      <p>
        Architecture, outils, usage de l'IA et coûts de fonctionnement : tout est raconté sur la
        page
        <NuxtLink to="/tech/coulisses-civic-tech">Les coulisses techniques</NuxtLink>.
      </p>

      <h3>Contributeurs</h3>

      <ProjectContributors class="w-full" />

      <h3>Sources des Données</h3>

      <p>
        Les documents et informations publiés sur la plateforme sont récupérés directement des
        sources publiques, puis centralisés, enrichis, croisés avant d'être publiés sur Vie Publique
        dans le but de faciliter leur accès et leur utilisation par le public.
      </p>

      <h3>Licence et réutilisation des contenus</h3>

      <p>
        Les documents officiels reproduits sur la plateforme (lois, décrets, Journal officiel,
        rapports publics…) sont des actes publics relevant du domaine public : ils sont librement
        réutilisables.
      </p>

      <p>
        Le contenu éditorial produit par Vie-Publique.sn (synthèses, fiches, dossiers,
        visualisations, données structurées) est mis à disposition sous licence
        <a
          href="https://creativecommons.org/licenses/by/4.0/deed.fr"
          target="_blank"
          rel="noopener noreferrer"
          >Creative Commons Attribution 4.0 (CC BY 4.0)</a
        >
        : vous pouvez le réutiliser, le partager et l'adapter librement, y compris à des fins
        commerciales, à condition de créditer « Vie-Publique.sn » et d'ajouter un lien vers la page
        source.
      </p>

      <p>
        Le code source de la plateforme est open source, publié sur
        <a
          href="https://github.com/vie-publique-senegal/vie-publique.sn"
          target="_blank"
          rel="noopener noreferrer"
          >GitHub</a
        >
        sous licence GNU AGPL v3.
      </p>

      <h3>Avertissement</h3>

      <p>Cette application ne représente aucune entité officielle du Gouvernement du Sénégal.</p>

      <p>Elle permet d'accéder à des informations publiques disponibles en ligne, notamment :</p>

      <ul>
        <li>Textes officiels</li>
        <li>Journaux officiels</li>
        <li>Lois et décrets</li>
        <li>Publications institutionnelles</li>
        <li>Informations électorales publiées officiellement</li>
      </ul>

      <p>
        Toutes les données proviennent exclusivement de sources publiques officielles accessibles au
        public, notamment :
      </p>

      <ul>
        <li>
          <a href="https://www.presidence.sn" target="_blank" rel="noopener">presidence.sn</a>
        </li>
        <li><a href="https://www.primature.sn" target="_blank" rel="noopener">primature.sn</a></li>
        <li><a href="https://www.cena.sn" target="_blank" rel="noopener">cena.sn</a></li>
        <li><a href="https://dge.sn" target="_blank" rel="noopener">dge.sn</a></li>
        <li><a href="https://assemblee.sn" target="_blank" rel="noopener">assemblee.sn</a></li>
      </ul>

      <p>
        Les contenus sont reproduits à des fins informatives et éducatives uniquement, après leur
        publication officielle par les autorités compétentes.
      </p>

      <p>
        Cette application n'est affiliée, sponsorisée ni approuvée par aucune institution
        gouvernementale.
      </p>

      <p>
        Vie Publique SN ne collecte ni données électorales personnelles, ni votes, ni données
        sensibles liées au processus électoral.
      </p>

      <p>
        Pour toute information officielle et juridiquement opposable, les utilisateurs doivent
        consulter directement les sites gouvernementaux concernés.
      </p>
    </article>
  </div>
</template>
