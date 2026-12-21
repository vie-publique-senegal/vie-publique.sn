<script setup lang="ts">
import { formatNumber } from '#shared/format';
import { MONTH_NAMES } from '#shared/migrations';
import { cutoffLabel, parseStatPeriod } from '#shared/migrations-periods';
import libraryJson from '~/assets/data/migrations/bibliotheque.json';
import photosJson from '~/assets/data/migrations/photos.json';
import portraitsIndex from '~/assets/data/migrations/portraits-index.json';
import { MIGRATIONS_NAME } from '~/config/migrations';
import {
  CONFERENCE_ACCESS,
  CONFERENCE_ASSISTANT,
  CONFERENCE_CHAIN,
  CONFERENCE_CROSSING,
  CONFERENCE_EVENT,
  CONFERENCE_GAP_LEVELS,
  CONFERENCE_GAPS,
  CONFERENCE_OPENING,
  CONFERENCE_PARTS,
  CONFERENCE_PATH,
  CONFERENCE_QR,
  CONFERENCE_SLIDES,
  CONFERENCE_SPEAKERS,
  CONFERENCE_TARGET,
  CONFERENCE_TERRITORIES,
  CONFERENCE_SOURCE_MARKS,
  CONFERENCE_SOURCES,
  CONFERENCE_WHY,
  type ConferenceSlide,
} from '~/config/migrations-conference';

/**
 * Présentation de l'Observatoire à la Conférence de Dakar (21/12/2026) : une VISITE GUIDÉE
 * du site, projetée par `MigrationsDeckStage`. Support événementiel, hors navigation, non
 * indexé. Ordre, titres, intervenants et textes : `app/config/migrations-conference.ts`.
 *
 * - Écrans de données : le vrai tableau de bord, la vraie carte, le vrai annuaire et la
 *   vraie bibliothèque, dans un cadre (`MigrationsDeckEmbed`). Aucun graphique n'est
 *   redessiné ici, aucun portrait n'est copié : ce que montre le cadre est ce que publie
 *   le site au moment de la projection.
 * - Écrans rédigés (ci-dessous) : identité du tableau de bord, et AUCUN CHIFFRE ÉCRIT —
 *   tout vient de l'instantané (`useMigrationsData`).
 * Doc : docs/modules/migrations/presentation-conference-dakar.md.
 */
definePageMeta({ layout: false });

const { snapshot, model } = useMigrationsData();
const fmt = formatNumber;
const share1 = (pct: number) =>
  `${pct.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const speakersOf = (slide: ConferenceSlide) =>
  slide.speakers.map((s) => CONFERENCE_SPEAKERS[s]).join(' · ');

// ─── Notes de lecture des écrans de données (une ligne sous la page montrée) ───
const ongoing = model.arrivals.partial?.persons.at(-1) ?? null;
const ongoingEnd = ongoing ? parseStatPeriod(ongoing.obs.periode).end : null;
const focus = model.monthlyArrivals?.concentration ?? null;
const focusMonths = focus ? focus.topTwo.months.map((m) => MONTH_NAMES[m]).join(' et ') : '';

// ─── « Du rapport au graphique » : le dernier bulletin de l'OIM sur les départs ───
const bulletin = model.departures.at(-1)!;
const bulletinSource = model.sources.find((s) => s.id === bulletin.idSource) ?? null;
const bulletinPlaces = bulletin.places.length;
const bulletinPlacesSum = bulletin.places.reduce((sum, p) => sum + p.personnes, 0);
// Bibliothèque entière (toutes les publications référencées), pas seulement celles que
// le tableau de bord cite : même décompte que la page Ressources.
const publications = snapshot.sources.length;
const organisations = new Set(snapshot.sources.map((s) => s.groupe)).size;

// Écran « D’où viennent les données ? » : les organismes du catalogue, en bref. Logo
// seulement s'il est librement réutilisable (`photos.json`), sinon sigle ou repère court.
const sourceLogos = ((photosJson as { logos?: unknown }).logos ?? {}) as Record<
  string,
  { src: string; alt: string } | null
>;
const sourceOrgs = (
  libraryJson as {
    organismes: {
      id: string;
      nom: string;
      sigle: string | null;
      donnees: string;
      documents: unknown[];
    }[];
  }
).organismes.map((org) => ({
  id: org.id,
  nom: org.nom,
  donnees: org.donnees,
  documents: org.documents.length,
  logo: sourceLogos[org.id] ?? null,
  mark: org.sigle ?? CONFERENCE_SOURCE_MARKS[org.id] ?? '',
}));

// ─── Annuaire : nombre de portraits publiés et période des signalements ───
const portraitCount = portraitsIndex.portraits.length;
const portraitSpan = (() => {
  const stamps = portraitsIndex.portraits
    .map((p) => {
      const [month, year] = (p.signalement ?? '').toLowerCase().split(' ');
      const m = MONTH_NAMES.indexOf(month ?? '');
      return m >= 0 && year ? { key: Number(year) * 12 + m, text: `${month} ${year}` } : null;
    })
    .filter((x): x is { key: number; text: string } => x !== null)
    .sort((a, b) => a.key - b.key);
  return stamps.length ? { from: stamps[0]!.text, to: stamps.at(-1)!.text } : null;
})();

// ─── « Quelles données nous manquent encore ? » ───
const gapColumn = (id: string) => CONFERENCE_GAP_LEVELS.findIndex((l) => l.id === id);

// ─── « Ce que mesure chaque chiffre » : deux décomptes d'une même année, un pourcentage situé ───
const toll = model.toll.filter((t) => t.atlantic && t.total);
const tollRef = toll
  .filter((t) => !t.partial)
  .reduce((a, b) => (b.atlantic!.value > a.atlantic!.value ? b : a));
const mmpRef = model.tollMmp.years.find((y) => y.year === tollRef.year)?.value ?? null;
const lastProfile = [...model.departures].reverse().find((d) => d.nationalities.length) ?? null;
const unknownNationality = lastProfile?.nationalities.find((n) => n.unknown) ?? null;

// ─── Photographie de l'écran « territoires » : la plage de Kayar (emplacement `chronologie`),
// avec son crédit — un lieu de départ, jamais l'image d'arrivée de la section 02 ───
const coastPhoto = photosJson.emplacements.chronologie;

// ─── Assistant : montré en direct seulement là où il est allumé ───
const assistantOn = ref(false);
onMounted(async () => {
  try {
    const status = await $fetch<{ enabled: boolean }>('/api/migrations/assistant');
    assistantOn.value = status.enabled === true;
  } catch {
    assistantOn.value = false;
  }
});

// ─── Référencement : page événementielle, jamais indexée ───
// L'absence d'indexation n'est pas une protection : rien de confidentiel n'est affiché ici.
useRobotsRule('noindex, nofollow');
useSeoMeta({
  title: `Présentation de l’Observatoire – ${CONFERENCE_EVENT.name}, ${CONFERENCE_EVENT.date}`,
  description: `Support de présentation de l’${MIGRATIONS_NAME} de Vie Publique Sénégal.`,
  robots: 'noindex, nofollow',
});
useHead({
  // `obs-presenting` : la garde d'app.vue ne recharge jamais la page pendant une projection.
  htmlAttrs: { class: 'obs-deck obs-presenting', lang: 'fr' },
  link: [{ rel: 'canonical', href: `https://www.vie-publique.sn${CONFERENCE_PATH}` }],
});
</script>

<template>
  <div>
    <MigrationsDeckStage
      :slides="CONFERENCE_SLIDES"
      :parts="CONFERENCE_PARTS"
      :brand="MIGRATIONS_NAME"
      :speakers-of="speakersOf"
    >
      <!-- ═══ Ouverture : l'univers de la page d'accueil, sa carte réelle à droite ═══ -->
      <template #ouverture="{ near }">
        <div class="s-open">
          <div class="s-open-map" aria-hidden="true">
            <MigrationsDeckEmbed
              inert
              src="/migrations"
              title="Carte de la route atlantique, page d’accueil de l’Observatoire"
              :load="near"
            />
          </div>
          <div class="s-open-text">
            <p class="s-open-brand">
              <MigrationsLogo :size="46" />
              {{ CONFERENCE_EVENT.organisation }}
            </p>
            <h1 class="deck-serif">{{ CONFERENCE_OPENING.title }}</h1>
            <p class="s-open-sub deck-serif">{{ CONFERENCE_OPENING.subtitle }}</p>
            <p class="s-open-focus">{{ CONFERENCE_OPENING.focus }}</p>
          </div>
          <p class="s-open-event">
            {{ CONFERENCE_EVENT.name }} · {{ CONFERENCE_EVENT.date }} · {{ CONFERENCE_EVENT.place }}
          </p>
        </div>
      </template>

      <!-- ═══ Pourquoi ce tableau de bord ? ═══ -->
      <template #pourquoi="{ slide }">
        <div class="deck-pad s-why">
          <div class="s-why-text">
            <h2 class="deck-title">{{ slide.title }}</h2>
            <ol>
              <li v-for="question in CONFERENCE_WHY.questions" :key="question">{{ question }}</li>
            </ol>
            <p class="constat">{{ CONFERENCE_WHY.constat }}</p>
            <p class="reponse">{{ CONFERENCE_WHY.reponse }}</p>
          </div>
          <figure class="s-why-covers">
            <div>
              <img
                v-for="cover in CONFERENCE_WHY.couvertures"
                :key="cover"
                :src="`/migrations-media/couvertures/${cover}.jpg`"
                alt=""
              />
            </div>
            <figcaption class="deck-source">
              Quelques-uns des rapports de la bibliothèque documentaire, qui réunit
              <b>{{ publications }} publications de {{ organisations }} organismes</b>.
            </figcaption>
          </figure>
        </div>
      </template>

      <!-- ═══ Notes de lecture des écrans qui montrent le tableau de bord ═══ -->
      <template v-if="ongoingEnd" #note-arrivees>
        <p>
          Toutes nationalités. <b>L’année en cours est arrêtée au {{ cutoffLabel(ongoingEnd) }}</b>
          : elle se compare à la même période de l’année précédente, pas à une année entière.
        </p>
      </template>
      <template v-if="focus" #note-mensuel>
        <p>
          <b>
            {{ cap(focusMonths) }} {{ focus.year }} : {{ share1(focus.topTwo.pct) }} des arrivées
            publiées de l’année.
          </b>
          La valeur d’un mois est la différence entre deux cumuls officiels de fin de mois.
        </p>
      </template>
      <template #note-senegalais>
        <p>
          <b>Une détection de Frontex n’est pas une arrivée.</b> Les données publiées ne permettent
          pas une répartition exhaustive des arrivées aux Canaries par nationalité.
        </p>
      </template>
      <template #note-bilan-humain>
        <p>
          Décès et disparitions sont comptés ensemble :
          <b>une personne disparue n’est pas déclarée décédée.</b>
        </p>
      </template>
      <template #note-departs>
        <p>
          <b>Départs signalés à l’OIM</b>, sur les périodes de ses bulletins. Ce ne sont ni des
          interceptions ni des arrivées : trois mesures distinctes, jamais additionnées.
        </p>
      </template>
      <template #note-visages>
        <p>
          <b>Un travail de documentation du journaliste Ayoba Faye, initiative #PortésDisparus.</b>
          {{ portraitCount }} portraits publiés<template v-if="portraitSpan"
            >, signalements de {{ portraitSpan.from }} à {{ portraitSpan.to }}</template
          >. Un signalement daté n’est jamais un décès présumé.
        </p>
      </template>

      <!-- ═══ Du rapport au graphique : le parcours d'un chiffre ═══ -->
      <template #methode="{ slide, near }">
        <div class="deck-pad s-chain">
          <h2 class="deck-title">{{ slide.title }}</h2>
          <div class="s-chain-row">
            <figure class="s-chain-cover">
              <img src="/migrations-media/couvertures/oim-jj.jpg" alt="" />
              <figcaption v-if="bulletinSource">
                <b>{{ bulletinSource.organisme }}</b>
                {{ bulletinSource.publication }}
              </figcaption>
            </figure>
            <div class="s-chain-data">
              <p class="label">Données extraites du bulletin</p>
              <dl>
                <div>
                  <dt>Période</dt>
                  <dd>{{ bulletin.periode }}</dd>
                </div>
                <div v-if="bulletin.persons !== null">
                  <dt>Personnes à bord</dt>
                  <dd>{{ fmt(bulletin.persons) }}</dd>
                </div>
                <div v-if="bulletin.boats !== null">
                  <dt>Embarcations</dt>
                  <dd>{{ fmt(bulletin.boats) }}</dd>
                </div>
                <div v-if="bulletinPlaces">
                  <dt>Localités de départ</dt>
                  <dd>{{ bulletinPlaces }}</dd>
                </div>
              </dl>
              <p v-if="bulletinPlaces && bulletin.persons !== null" class="check">
                Détail par localité : {{ fmt(bulletinPlacesSum) }} personnes
                <template v-if="bulletinPlacesSum === bulletin.persons">
                  , égal au total publié.
                </template>
                <template v-else>, pour un total publié de {{ fmt(bulletin.persons) }}.</template>
              </p>
            </div>
            <figure class="s-chain-live">
              <div class="s-mini is-chart">
                <MigrationsDeckEmbed
                  inert
                  src="/migrations"
                  title="Départs signalés, figure du tableau de bord"
                  figure="fig-departs-signales"
                  :zoom="1.3"
                  :load="near"
                />
              </div>
              <figcaption>La figure publiée, avec sa source et sa période</figcaption>
            </figure>
          </div>
          <ol class="s-chain-steps">
            <li v-for="(stage, i) in CONFERENCE_CHAIN" :key="stage.titre">
              <b>{{ i + 1 }}. {{ stage.titre }}</b>
              {{ stage.texte }}
            </li>
          </ol>
        </div>
      </template>

      <!-- ═══ Quelles données nous manquent encore ? ═══ -->
      <template #sources="{ slide }">
        <div class="deck-pad s-src">
          <h2 class="deck-title">{{ slide.title }}</h2>
          <p class="counts">
            <span>
              <b>{{ publications }}</b>
              {{ CONFERENCE_SOURCES.publications }}
            </span>
            <span>
              <b>{{ organisations }}</b>
              {{ CONFERENCE_SOURCES.organismes }}
            </span>
            <em>{{ CONFERENCE_SOURCES.lead }}</em>
          </p>
          <ul>
            <li v-for="org in sourceOrgs" :key="org.id">
              <span class="mark">
                <img v-if="org.logo" :src="org.logo.src" :alt="org.logo.alt" />
                <template v-else>{{ org.mark }}</template>
              </span>
              <div>
                <h3>{{ org.nom }}</h3>
                <p>{{ org.donnees }}</p>
              </div>
            </li>
          </ul>
          <p class="deck-source">{{ CONFERENCE_SOURCES.more }}</p>
        </div>
      </template>
      <template #lacunes="{ slide }">
        <div class="deck-pad s-gaps">
          <h2 class="deck-title">{{ slide.title }}</h2>
          <table>
            <thead>
              <tr>
                <th scope="col" />
                <th v-for="level in CONFERENCE_GAP_LEVELS" :key="level.id" scope="col">
                  {{ level.label }}
                </th>
                <th scope="col">État des connaissances</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="gap in CONFERENCE_GAPS" :key="gap.sujet">
                <th scope="row">{{ gap.sujet }}</th>
                <td v-for="(level, i) in CONFERENCE_GAP_LEVELS" :key="level.id" class="cell">
                  <span v-if="i === gapColumn(gap.niveau)" class="dot" :class="`is-${level.id}`">
                    <span class="sr-only">{{ level.label }}</span>
                  </span>
                </td>
                <td class="constat">{{ gap.constat }}</td>
              </tr>
            </tbody>
          </table>
          <p class="deck-source">
            État des séries intégrées à l’Observatoire au
            {{ cutoffLabel(model.dateConsolidation) }}. Une donnée non disponible ici peut exister
            ailleurs : elle reste à produire, à partager ou à réunir.
          </p>
        </div>
      </template>

      <!-- ═══ Ce que mesure chaque chiffre ═══ -->
      <template #limites="{ slide }">
        <div class="deck-pad s-limits">
          <h2 class="deck-title">{{ slide.title }}</h2>
          <div class="s-limits-grid">
            <section v-if="mmpRef !== null">
              <h3>Route atlantique, {{ tollRef.shortLabel }} : deux méthodes, deux décomptes</h3>
              <div class="pair">
                <p class="value">{{ fmt(tollRef.atlantic!.value) }}</p>
                <p>
                  <b>Caminando Fronteras</b>
                  Décès et disparitions documentés à partir des alertes reçues en mer et des
                  témoignages des familles. Chiffre de la route atlantique.
                </p>
              </div>
              <div class="pair">
                <p class="value">{{ fmt(mmpRef) }}</p>
                <p>
                  <b>OIM, Missing Migrants Project</b>
                  Un minimum documenté, cas par cas : seuls les décès et disparitions que l’OIM a pu
                  vérifier sur cette route.
                </p>
              </div>
              <p class="rule">
                Aucun des deux chiffres n’est faux, et aucun ne corrige l’autre : ils ne mesurent
                pas la même chose, ne s’additionnent pas et ne se remplacent pas.
              </p>
            </section>
            <section v-if="unknownNationality && lastProfile">
              <h3>Nationalité non renseignée : un bulletin, un périmètre</h3>
              <div class="pair">
                <p class="value">{{ unknownNationality.value }} %</p>
                <p>
                  <b>OIM, départs signalés au Sénégal</b>
                  Part des personnes dont la nationalité n’est pas renseignée dans le bulletin
                  {{ lastProfile.periode.toLowerCase() }}.
                </p>
              </div>
              <p class="rule">
                Cette part ne vaut que pour ce bulletin et pour les départs qu’il signale. Elle ne
                décrit ni l’ensemble des départs, ni les personnes arrivées aux Canaries.
              </p>
            </section>
          </div>
        </div>
      </template>

      <!-- ═══ Mieux connaître les territoires (projet) ═══ -->
      <template #territoires="{ slide }">
        <div class="s-land">
          <div class="s-land-text">
            <p class="deck-status">{{ CONFERENCE_TERRITORIES.statut }}</p>
            <h2 class="deck-title">{{ slide.title }}</h2>
            <p class="intention">{{ CONFERENCE_TERRITORIES.intention }}</p>
            <p class="label">Quatre notions à ne pas confondre</p>
            <dl>
              <div v-for="item in CONFERENCE_TERRITORIES.distinctions" :key="item.terme">
                <dt>{{ item.terme }}</dt>
                <dd>{{ item.texte }}</dd>
              </div>
            </dl>
            <p class="label">Données à rapprocher</p>
            <p class="donnees">{{ CONFERENCE_TERRITORIES.donnees.join(' · ') }}</p>
            <p class="deck-source">{{ CONFERENCE_TERRITORIES.note }}</p>
          </div>
          <figure class="s-land-photo">
            <img :src="coastPhoto.src.replace('.jpg', '-1600.jpg')" :alt="coastPhoto.alt" />
            <figcaption>
              {{ coastPhoto.legende }} Photo : {{ coastPhoto.credit }}, {{ coastPhoto.source }}
            </figcaption>
          </figure>
        </div>
      </template>

      <!-- ═══ La Traversée (à l'essai) ═══ -->
      <template #traversee>
        <div class="s-cross">
          <img src="/migrations-media/conference/la-traversee.jpg" alt="" />
          <div class="s-cross-text">
            <p class="deck-status">{{ CONFERENCE_CROSSING.statut }}</p>
            <h2 class="deck-serif">{{ CONFERENCE_CROSSING.title }}</h2>
            <p class="sub">{{ CONFERENCE_CROSSING.subtitle }}</p>
            <p class="texte">{{ CONFERENCE_CROSSING.texte }}</p>
          </div>
          <p class="s-cross-mention">{{ CONFERENCE_CROSSING.mention }}</p>
        </div>
      </template>

      <!-- ═══ Comprendre les données, en français et en wolof ═══ -->
      <template #assistant="{ slide, near }">
        <div class="deck-pad s-ask">
          <div class="s-ask-text">
            <h2 class="deck-title">{{ slide.title }}</h2>
            <p class="principe">{{ CONFERENCE_ASSISTANT.principe }}</p>
            <p class="label">Deux questions pour la démonstration</p>
            <ul class="questions">
              <li v-for="question in CONFERENCE_ASSISTANT.questions" :key="question">
                {{ question }}
              </li>
            </ul>
            <dl>
              <div v-for="etat in CONFERENCE_ASSISTANT.etats" :key="etat.langue">
                <dt>{{ etat.langue }}</dt>
                <dd>
                  <b>{{ etat.etat }}</b>
                </dd>
              </div>
            </dl>
          </div>
          <figure class="s-ask-view">
            <!-- En direct là où l'assistant est allumé ; sinon, une capture de l'interface réelle -->
            <div v-if="assistantOn" class="s-ask-live">
              <MigrationsDeckEmbed
                assistant
                src="/migrations"
                title="Assistant de l’Observatoire"
                :load="near"
              />
            </div>
            <template v-else>
              <img src="/migrations-media/conference/assistant.png" alt="" />
              <figcaption class="deck-source">
                Capture de l’assistant à l’essai : question posée et réponse obtenue le
                {{ CONFERENCE_EVENT.date }}.
              </figcaption>
            </template>
          </figure>
        </div>
      </template>

      <!-- ═══ Accéder à l'Observatoire ═══ -->
      <template #acces="{ slide, near }">
        <div class="deck-pad s-access">
          <div class="s-access-text">
            <h2 class="deck-title">{{ slide.title }}</h2>
            <svg
              class="qr"
              :viewBox="`-2 -2 ${CONFERENCE_QR.size + 4} ${CONFERENCE_QR.size + 4}`"
              role="img"
              :aria-label="`QR code : ${CONFERENCE_TARGET.url}`"
              shape-rendering="crispEdges"
            >
              <rect
                x="-2"
                y="-2"
                :width="CONFERENCE_QR.size + 4"
                :height="CONFERENCE_QR.size + 4"
                fill="#fff"
              />
              <path :d="CONFERENCE_QR.d" fill="#071d2b" />
            </svg>
            <p class="url">{{ CONFERENCE_TARGET.label }}</p>
            <p class="invitation">{{ CONFERENCE_ACCESS.invitation }}</p>
            <p class="deck-source">{{ CONFERENCE_EVENT.organisation }}</p>
          </div>
          <div class="s-access-views" aria-hidden="true">
            <div class="s-mini is-desktop">
              <MigrationsDeckEmbed
                inert
                src="/migrations"
                title="Le tableau de bord sur ordinateur"
                :load="near"
              />
            </div>
            <div class="s-mini is-phone">
              <MigrationsDeckEmbed
                inert
                src="/migrations"
                title="Le tableau de bord sur téléphone"
                :load="near"
              />
            </div>
          </div>
        </div>
      </template>
    </MigrationsDeckStage>
  </div>
</template>

<style>
/* Écrans rédigés : mêmes polices, graisses et couleurs que le tableau de bord. Pas de fond
   alterné, pas de chiffres dorés, pas de rubrique en capitales : le blanc, l'encre, une
   couleur d'interface. */
.deck-slide .label {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: var(--ink-3);
}
.deck-status {
  display: inline-block;
  margin: 0;
  padding: 6px 18px;
  border: 1.5px solid currentColor;
  border-radius: 999px;
  font-size: 21px;
  font-weight: 600;
  color: var(--accent);
}

/* Miniature vivante d'une page du site : montrée, pas manipulée. */
.s-mini {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--rule);
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 18px 50px rgba(7, 29, 43, 0.16);
}
.s-mini iframe {
  max-width: none;
  transform-origin: 0 0;
}

/* ── Ouverture ── */
.s-open {
  position: absolute;
  inset: 0;
  background: var(--navy);
  color: #fff;
}
.s-open-map {
  position: absolute;
  top: 150px;
  right: 0;
  width: 900px;
  height: 770px;
  overflow: hidden;
}
.s-open-map .deck-embed {
  background: var(--navy);
}
.s-open-map iframe {
  position: absolute;
  top: 0;
  left: -1020px;
  width: 1920px;
  height: 1000px;
  max-width: none;
}
.s-open-map::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to right, var(--navy), rgba(7, 29, 43, 0) 14%),
    linear-gradient(to left, var(--navy) 15%, rgba(7, 29, 43, 0) 26%),
    linear-gradient(to bottom, var(--navy), rgba(7, 29, 43, 0) 10%),
    linear-gradient(to top, var(--navy), rgba(7, 29, 43, 0) 12%);
  pointer-events: none;
}
.s-open-text {
  position: absolute;
  top: 250px;
  left: 120px;
  width: 1000px;
}
.s-open-brand {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 0 0 56px;
  font-size: 28px;
  font-weight: 600;
}
.s-open h1 {
  margin: 0;
  font-size: 108px;
  line-height: 1.04;
}
.s-open-sub {
  margin: 22px 0 0;
  font-size: 54px;
  text-wrap: balance;
  font-style: italic;
  line-height: 1.12;
  color: var(--sand);
}
.s-open-focus {
  margin: 40px 0 0;
  font-size: 30px;
  color: #c9d8de;
}
.s-open-event {
  position: absolute;
  left: 120px;
  bottom: 70px;
  margin: 0;
  font-size: 26px;
  color: #9fb4bd;
}

/* ── Pourquoi ── */
.s-why {
  display: grid;
  grid-template-columns: 880px 1fr;
  gap: 70px;
  align-items: center;
}
.s-why ol {
  margin: 44px 0 0;
  padding: 0;
  list-style: none;
}
.s-why li {
  padding: 22px 0;
  border-top: 1px solid var(--rule);
  font-size: 37px;
  font-weight: 600;
  letter-spacing: -0.015em;
  text-wrap: balance;
}
.s-why li:last-child {
  border-bottom: 1px solid var(--rule);
}
.s-why .constat {
  margin: 40px 0 0;
  font-size: 31px;
  color: var(--ink-2);
}
.s-why .reponse {
  margin: 22px 0 0;
  font-size: 36px;
  font-weight: 700;
  letter-spacing: -0.015em;
  text-wrap: balance;
  color: var(--accent);
}
.s-why-covers {
  margin: 0;
}
.s-why-covers > div {
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  justify-content: center;
  flex-wrap: wrap;
}
.s-why-covers img {
  height: 262px;
  border: 1px solid var(--rule);
  box-shadow: 0 10px 30px rgba(7, 29, 43, 0.14);
}
.s-why-covers figcaption {
  margin-top: 30px;
  text-align: center;
}

/* ── Du rapport au graphique ── */
.s-chain-row {
  display: grid;
  grid-template-columns: 270px 480px 1fr;
  gap: 50px;
  align-items: start;
  margin-top: 44px;
}
.s-chain figure {
  margin: 0;
}
.s-chain figcaption {
  margin-top: 14px;
  font-size: 21px;
  line-height: 1.3;
  color: var(--ink-3);
}
.s-chain figcaption b {
  display: block;
  color: var(--ink-2);
}
.s-chain-cover img {
  width: 270px;
  border: 1px solid var(--rule);
  box-shadow: 0 10px 30px rgba(7, 29, 43, 0.14);
}
.s-chain-data dl {
  margin: 14px 0 0;
}
.s-chain-data dl > div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 20px;
  padding: 16px 0;
  border-top: 1px solid var(--rule);
}
.s-chain-data dt {
  font-size: 27px;
  color: var(--ink-2);
}
.s-chain-data dd {
  margin: 0;
  font-size: 34px;
  font-weight: 700;
}
.s-chain-data .check {
  margin: 0;
  padding-top: 16px;
  border-top: 1px solid var(--rule);
  font-size: 23px;
  color: var(--ink-3);
}
/* Vignette lisible du fond de la salle : cadre plus large, page moins réduite. */
.s-mini.is-chart {
  width: 830px;
  height: 468px;
}
.s-mini.is-chart iframe {
  width: 1107px;
  height: 624px;
  transform: scale(0.75);
}
.s-chain-steps {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 34px;
  margin: 0;
  padding: 24px 0 0;
  border-top: 1px solid var(--rule);
  list-style: none;
  font-size: 21px;
  line-height: 1.35;
  color: var(--ink-2);
}
.s-chain-steps b {
  display: block;
  margin-bottom: 4px;
  font-size: 23px;
  color: var(--ink);
}

/* ── Données manquantes ── */
.s-gaps table {
  width: 100%;
  margin-top: 26px;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 25px;
}
.s-gaps thead th {
  padding: 0 6px 10px;
  font-size: 19px;
  font-weight: 600;
  color: var(--ink-3);
  text-align: center;
  white-space: nowrap;
}
.s-gaps thead th:last-child {
  text-align: left;
}
.s-gaps tbody tr {
  border-top: 1px solid var(--rule);
}
.s-gaps thead th:first-child {
  width: 520px;
}
.s-gaps thead th:not(:first-child):not(:last-child) {
  width: 215px;
  white-space: normal;
  vertical-align: bottom;
}
.s-gaps tbody th {
  padding: 17px 0;
  font-weight: 600;
  text-align: left;
}
.s-gaps .cell {
  text-align: center;
  background: var(--surface-2);
  border-left: 4px solid var(--surface);
}
.s-gaps .dot {
  display: inline-block;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  vertical-align: middle;
}
.s-gaps .dot.is-documente {
  background: var(--data);
}
.s-gaps .dot.is-partiel {
  background: #a5d8d1;
  box-shadow: inset 0 0 0 3px var(--data);
}
.s-gaps .dot.is-insuffisant {
  background: #fff;
  box-shadow: inset 0 0 0 3px var(--data);
}
.s-gaps .dot.is-absent {
  background: var(--unknown);
}
.s-gaps .constat {
  padding-left: 28px;
  font-size: 22px;
  line-height: 1.25;
  color: var(--ink-2);
}
.s-gaps .deck-source {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
}

/* ── D'où viennent les données : les organismes, en bref ── */
.s-src .counts {
  display: flex;
  align-items: baseline;
  gap: 56px;
  margin: 18px 0 0;
  font-size: 27px;
  color: var(--ink-2);
}
.s-src .counts b {
  margin-right: 12px;
  font-size: 76px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.03em;
  color: var(--ink);
}
.is-dark .s-src .counts b {
  color: var(--sand);
}
.s-src .counts em {
  margin-left: auto;
  font-style: normal;
  color: var(--ink);
}
.s-src ul {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 72px;
  margin: 30px 0 0;
  padding: 0;
  list-style: none;
}
.s-src li {
  display: grid;
  grid-template-columns: 132px 1fr;
  gap: 26px;
  align-items: center;
  min-height: 164px;
  padding: 16px 0;
  border-top: 1px solid var(--rule);
}
.s-src .mark {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 84px;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--data);
  background: var(--surface-2);
  border-radius: 6px;
}
/* Un logo garde son fond blanc : dessiné pour lui, illisible sur le bleu nuit. */
.s-src .mark:has(img) {
  background: #fff;
}
.s-src .mark img {
  max-width: 104px;
  max-height: 52px;
  object-fit: contain;
}
.s-src h3 {
  margin: 0;
  font-size: 25px;
  font-weight: 700;
  line-height: 1.2;
}
.s-src li p {
  margin: 6px 0 0;
  font-size: 20px;
  line-height: 1.32;
  color: var(--ink-2);
}
.s-src .deck-source {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
}

/* ── Ce que mesure chaque chiffre ── */
.s-limits-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 100px;
  margin-top: 56px;
}
.s-limits h3 {
  margin: 0 0 12px;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.015em;
}
.s-limits .pair {
  display: grid;
  grid-template-columns: 230px 1fr;
  gap: 28px;
  align-items: baseline;
  padding: 26px 0;
  border-top: 1px solid var(--rule);
}
.s-limits .pair p {
  margin: 0;
  font-size: 26px;
  color: var(--ink-2);
}
.s-limits .pair p b {
  display: block;
  color: var(--ink);
}
.s-limits .pair .value {
  font-size: 66px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.03em;
  color: var(--ink);
}
.is-dark .s-limits .pair .value {
  color: var(--sand);
}
.s-limits .rule {
  margin: 0;
  padding-top: 26px;
  border-top: 1px solid var(--rule);
  font-size: 27px;
  color: var(--ink);
}

/* ── Territoires ── */
.s-land {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr 700px;
}
.s-land-text {
  padding: 60px 80px 50px 120px;
}
.s-land .deck-title {
  margin-top: 26px;
}
.s-land .intention {
  margin: 22px 0 34px;
  font-size: 31px;
  color: var(--ink-2);
}
.s-land dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 50px;
  margin: 12px 0 32px;
}
.s-land dl > div {
  padding: 16px 0;
  border-top: 1px solid var(--rule);
}
.s-land dt {
  font-size: 28px;
  font-weight: 700;
}
.s-land dd {
  margin: 2px 0 0;
  font-size: 24px;
  color: var(--ink-2);
}
.s-land .donnees {
  margin: 10px 0 30px;
  font-size: 29px;
  font-weight: 600;
}
.s-land-photo {
  position: relative;
  margin: 0;
}
.s-land-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.s-land-photo figcaption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 60px 24px 16px;
  background: linear-gradient(to top, rgba(7, 29, 43, 0.85), rgba(7, 29, 43, 0));
  color: #fff;
  font-size: 17px;
  line-height: 1.35;
}

/* ── La Traversée ── */
.s-cross {
  position: absolute;
  inset: 0;
  background: var(--navy);
  color: #fff;
}
.s-cross img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.s-cross::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to right,
    rgba(7, 29, 43, 0.92) 0%,
    rgba(7, 29, 43, 0.55) 42%,
    rgba(7, 29, 43, 0) 70%
  );
}
.s-cross-text {
  position: absolute;
  left: 120px;
  bottom: 110px;
  z-index: 1;
  width: 820px;
}
.s-cross .deck-status {
  color: var(--sand);
}
.s-cross h2 {
  margin: 30px 0 0;
  font-size: 112px;
  line-height: 1.02;
}
.s-cross .sub {
  margin: 12px 0 0;
  font-size: 40px;
  color: #c9d8de;
}
.s-cross .texte {
  margin: 36px 0 0;
  font-size: 32px;
  line-height: 1.4;
}
.s-cross-mention {
  position: absolute;
  right: 40px;
  bottom: 24px;
  z-index: 1;
  margin: 0;
  font-size: 18px;
  color: rgba(255, 255, 255, 0.8);
}

/* ── Assistant ── */
.s-ask {
  display: grid;
  grid-template-columns: 800px 1fr;
  gap: 80px;
}
.s-ask .principe {
  margin: 26px 0 36px;
  font-size: 30px;
  color: var(--ink-2);
}
.s-ask .questions {
  margin: 12px 0 36px;
  padding: 0;
  list-style: none;
}
.s-ask .questions li {
  padding: 16px 0;
  border-top: 1px solid var(--rule);
  font-size: 31px;
  font-weight: 600;
}
.s-ask dl {
  margin: 0;
}
.s-ask dl > div {
  display: grid;
  grid-template-columns: 170px 1fr;
  padding: 14px 0;
  border-top: 1px solid var(--rule);
  font-size: 27px;
}
.s-ask dt {
  font-weight: 700;
}
.s-ask dd {
  margin: 0;
  color: var(--ink-2);
}
.s-ask dd b {
  color: var(--ink);
}
.s-ask-view {
  position: relative;
  margin: 0;
  min-height: 0;
}
.s-ask-view img {
  display: block;
  max-width: 100%;
  height: 800px;
  max-width: 100%;
  object-fit: contain;
  margin: 0 auto;
  border: 1px solid var(--rule);
  border-radius: 14px;
  box-shadow: 0 18px 50px rgba(7, 29, 43, 0.16);
}
.s-ask-view figcaption {
  margin-top: 14px;
  text-align: center;
}
.s-ask-live iframe {
  width: 600px;
  height: 610px;
  max-width: none;
  transform: scale(1.35);
  transform-origin: 0 0;
}
.s-ask-live {
  position: absolute;
  inset: 0 auto auto 0;
  width: 810px;
  height: 824px;
  overflow: hidden;
  border: 1px solid var(--rule);
  border-radius: 14px;
  box-shadow: 0 18px 50px rgba(7, 29, 43, 0.16);
}

/* ── Accès ── */
.s-access {
  display: grid;
  grid-template-columns: 620px 1fr;
  gap: 80px;
  align-items: center;
}
.s-access .qr {
  display: block;
  width: 400px;
  height: 400px;
  margin: 36px 0 26px -14px;
}
.s-access .url {
  margin: 0;
  font-size: 50px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.s-access .invitation {
  margin: 12px 0 30px;
  font-size: 30px;
  color: var(--ink-2);
}
.s-access-views {
  position: relative;
  height: 760px;
}
.s-mini.is-desktop {
  position: absolute;
  top: 40px;
  left: 0;
  width: 936px;
  height: 585px;
}
.s-mini.is-desktop iframe {
  width: 1440px;
  height: 900px;
  transform: scale(0.65);
}
.s-mini.is-phone {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 258px;
  height: 548px;
  border: 8px solid var(--navy);
  border-radius: 34px;
}
.s-mini.is-phone iframe {
  width: 390px;
  height: 858px;
  transform: scale(0.62);
}
</style>
