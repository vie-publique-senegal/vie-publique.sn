<script setup lang="ts">
import {
  PUBLIC_API_BASE,
  PUBLIC_API_LICENSE,
  PUBLIC_API_PAGE,
  PUBLIC_API_RATE_LIMIT,
  PUBLIC_API_ROUTE_LIST,
  type PublicApiColumn,
  type PublicApiRoute,
} from '#shared/public-api-elections';

// Documentation de l'API publique. Routes, paramètres et colonnes viennent du contrat partagé :
// rien à recopier ici quand l'API gagne une colonne.

const { siteUrl } = useSiteMetadata();

const title = 'API publique des données électorales du Sénégal';
const description =
  'Scrutins, candidatures, résultats et bureaux de vote du Sénégal en JSON et en CSV : une API ouverte, gratuite, sans clé, sous licence CC BY 4.0.';
const url = `${siteUrl}${PUBLIC_API_PAGE}`;
const base = `${siteUrl}${PUBLIC_API_BASE}`;
const openApiPath = `${PUBLIC_API_BASE}/openapi.json`;

const TYPE_LABELS: Record<PublicApiColumn['type'], string> = {
  string: 'texte',
  integer: 'entier',
  number: 'nombre',
  date: 'date',
};

/** Adresse d'exemple, avec les paramètres obligatoires remplacés par une valeur réelle. */
const examplePath = (route: PublicApiRoute) =>
  PUBLIC_API_BASE +
  route.params.reduce(
    (path, param) => path.replace(`{${param.name}}`, param.example ?? ''),
    route.path,
  );

const pythonExample = `import pandas as pd

url = "${base}/carte-electorale?format=csv"
carte = pd.read_csv(url, encoding="utf-8-sig")
print(carte.sort_values("electeurs", ascending=False).head())`;

const javascriptExample = `const reponse = await fetch("${base}/elections");
const { donnees } = await reponse.json();
console.log(donnees.map((scrutin) => scrutin.nom));`;

const datasetSchema = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: 'Données électorales du Sénégal',
  description,
  url,
  license: PUBLIC_API_LICENSE.url,
  isAccessibleForFree: true,
  inLanguage: 'fr',
  spatialCoverage: 'Sénégal',
  publisher: { '@type': 'Organization', name: 'Vie Publique Sénégal', url: siteUrl },
  distribution: PUBLIC_API_ROUTE_LIST.filter((route) =>
    route.params.every((param) => param.in === 'query'),
  ).flatMap((route) => [
    {
      '@type': 'DataDownload',
      name: `${route.title} (CSV)`,
      encodingFormat: 'text/csv',
      contentUrl: `${base}${route.path}?format=csv`,
    },
    {
      '@type': 'DataDownload',
      name: `${route.title} (JSON)`,
      encodingFormat: 'application/json',
      contentUrl: `${base}${route.path}`,
    },
  ]),
};

useSeoMeta({
  title,
  ogTitle: title,
  description,
  ogDescription: description,
  ogUrl: url,
  twitterCard: 'summary_large_image',
  twitterTitle: title,
  twitterDescription: description,
});

useHead({
  link: [{ rel: 'canonical', href: url }],
  script: [
    {
      key: 'ld-dataset',
      type: 'application/ld+json',
      innerHTML: JSON.stringify(datasetSchema),
    },
  ],
});
</script>

<template>
  <div class="container mx-auto min-h-screen max-w-3xl px-4 pb-16">
    <AppBreadcrumb
      :items="[{ label: 'Élections', to: '/elections-senegal' }, { label: 'API publique' }]"
    />

    <header class="mt-4">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white md:text-3xl">
        API publique des données électorales
      </h1>
      <p class="mt-3 text-base leading-relaxed text-gray-600 dark:text-gray-300">
        Scrutins, candidatures, résultats et bureaux de vote du Sénégal, en JSON et en CSV. L’accès
        est libre et gratuit, sans clé ni inscription.
      </p>
      <p class="mt-4 text-sm text-gray-600 dark:text-gray-300">
        Adresse de base :
        <code class="break-all text-gray-900 dark:text-white">{{ base }}</code>
      </p>
      <p class="mt-2 text-sm">
        <a :href="openApiPath" class="text-sky-700 underline dark:text-sky-400">
          Description OpenAPI
        </a>
      </p>
    </header>

    <section class="mt-10" aria-labelledby="demarrer">
      <h2 id="demarrer" class="text-xl font-semibold text-gray-900 dark:text-white">
        Premiers pas
      </h2>
      <p class="mt-3 leading-relaxed text-gray-600 dark:text-gray-300">
        Chaque adresse répond en JSON. Ajoutez
        <code class="text-gray-900 dark:text-white">?format=csv</code> pour télécharger un tableau
        lisible dans Excel, LibreOffice ou Google Sheets.
      </p>
      <h3 class="mt-5 text-sm font-semibold text-gray-900 dark:text-white">Python</h3>
      <pre
        tabindex="0"
        class="mt-2 overflow-x-auto rounded-lg bg-gray-50 p-4 text-xs leading-relaxed text-gray-800 dark:bg-gray-800 dark:text-gray-200"
      ><code>{{ pythonExample }}</code></pre>
      <h3 class="mt-5 text-sm font-semibold text-gray-900 dark:text-white">JavaScript</h3>
      <pre
        tabindex="0"
        class="mt-2 overflow-x-auto rounded-lg bg-gray-50 p-4 text-xs leading-relaxed text-gray-800 dark:bg-gray-800 dark:text-gray-200"
      ><code>{{ javascriptExample }}</code></pre>
    </section>

    <section class="mt-10" aria-labelledby="donnees">
      <h2 id="donnees" class="text-xl font-semibold text-gray-900 dark:text-white">
        Données disponibles
      </h2>
      <article
        v-for="route in PUBLIC_API_ROUTE_LIST"
        :id="route.id"
        :key="route.id"
        class="mt-6 border-t border-gray-100 pt-6 dark:border-gray-700"
      >
        <h3 class="font-semibold text-gray-900 dark:text-white">{{ route.title }}</h3>
        <code class="mt-1 block break-all text-sm text-gray-700 dark:text-gray-300">
          {{ route.path }}
        </code>
        <p class="mt-2 leading-relaxed text-gray-600 dark:text-gray-300">{{ route.description }}</p>

        <dl v-if="route.params.length" class="mt-3 space-y-1 text-sm">
          <div v-for="param in route.params" :key="param.name">
            <dt class="inline">
              <code class="text-gray-900 dark:text-white">{{ param.name }}</code>
              <span class="text-gray-500 dark:text-gray-400">
                ({{ param.in === 'path' ? 'dans l’adresse' : 'facultatif' }})
              </span>
            </dt>
            <dd class="inline text-gray-600 dark:text-gray-300">: {{ param.description }}</dd>
          </div>
        </dl>

        <p class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <a :href="examplePath(route)" class="text-sky-700 underline dark:text-sky-400">
            Exemple en JSON<span class="sr-only"> : {{ route.title }}</span>
          </a>
          <a
            :href="`${examplePath(route)}?format=csv`"
            class="text-sky-700 underline dark:text-sky-400"
          >
            Exemple en CSV<span class="sr-only"> : {{ route.title }}</span>
          </a>
        </p>

        <details class="mt-3 text-sm">
          <summary class="cursor-pointer py-1 text-gray-700 dark:text-gray-300">
            {{ route.columns.length }} champs<span class="sr-only"> : {{ route.title }}</span>
          </summary>
          <dl class="mt-2 space-y-2">
            <div v-for="column in route.columns" :key="column.key">
              <dt>
                <code class="break-all text-gray-900 dark:text-white">{{ column.key }}</code>
                <span class="text-gray-500 dark:text-gray-400">
                  · {{ TYPE_LABELS[column.type] }}
                </span>
              </dt>
              <dd class="text-gray-600 dark:text-gray-300">
                {{ column.description
                }}<template v-if="column.values"> : {{ column.values.join(', ') }}</template>
              </dd>
            </div>
          </dl>
        </details>
      </article>
    </section>

    <section class="mt-12" aria-labelledby="lecture">
      <h2 id="lecture" class="text-xl font-semibold text-gray-900 dark:text-white">
        Bien lire les données
      </h2>
      <ul class="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-gray-600 dark:text-gray-300">
        <li>
          Une valeur <code>null</code> (cellule vide en CSV) signifie « non publié ou non renseigné
          », jamais zéro. Une liste vide signifie que rien n’est encore publié pour ce scrutin.
        </li>
        <li>
          Les participations de 10 h à 17 h sont des relevés du jour du vote : elles ne sont pas
          connues partout.
        </li>
        <li>
          Le nombre de lieux de vote compte des noms différents dans une circonscription : deux
          écoles du même nom n’y comptent que pour une.
        </li>
        <li>
          Les données viennent de sources officielles : Direction générale des élections, Direction
          de l’automatisation des fichiers et Conseil constitutionnel. En cas d’écart, la
          publication officielle fait foi.
        </li>
      </ul>
    </section>

    <section class="mt-10" aria-labelledby="conditions">
      <h2 id="conditions" class="text-xl font-semibold text-gray-900 dark:text-white">
        Conditions d’utilisation
      </h2>
      <ul class="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-gray-600 dark:text-gray-300">
        <li>
          Licence
          <a
            :href="PUBLIC_API_LICENSE.url"
            target="_blank"
            rel="noopener noreferrer"
            class="text-sky-700 underline dark:text-sky-400"
            >{{ PUBLIC_API_LICENSE.nom }}</a
          >
          : réutilisation libre, y compris commerciale, en citant « Vie-Publique.sn » avec un lien
          vers la page source.
        </li>
        <li>
          {{ PUBLIC_API_RATE_LIMIT }} requêtes par minute et par adresse IP. Au-delà, l’API répond
          429 et indique quand réessayer. Les données changent peu et peuvent avoir quelques minutes
          de retard : gardez-en une copie plutôt que de les redemander.
        </li>
        <li>
          Les champs existants ne changeront pas dans cette version (<code>v1</code>) ; de nouveaux
          champs peuvent s’y ajouter.
        </li>
      </ul>
      <p class="mt-4 text-gray-600 dark:text-gray-300">
        Une erreur dans les données, un besoin particulier ?
        <NuxtLink to="/contact" class="text-sky-700 underline dark:text-sky-400"
          >Écrivez-nous</NuxtLink
        >.
      </p>
    </section>
  </div>
</template>
