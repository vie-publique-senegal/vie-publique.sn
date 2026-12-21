<script setup lang="ts">
import { formatNumber } from '#shared/format';
import { MONTH_NAMES } from '#shared/migrations';
import { niceScale, notablePeaks } from '#shared/migrations-columns';
import { pickFeaturedPortraits } from '#shared/migrations-editorial';
import { cutoffLabel, parseStatPeriod } from '#shared/migrations-periods';
import { portraitSituation } from '#shared/migrations-seo';
import mapJson from '~/assets/data/migrations/map.json';
import photosJson from '~/assets/data/migrations/photos.json';
import portraitsIndex from '~/assets/data/migrations/portraits-index.json';
import featuredJson from '~/assets/data/migrations/visages-accueil.json';
import { MIGRATIONS_NAME } from '~/config/migrations';
import {
  CONFERENCE_CLOSING,
  CONFERENCE_EVENT,
  CONFERENCE_GAP_LEVELS,
  CONFERENCE_GAPS,
  CONFERENCE_METHOD_RULES,
  CONFERENCE_METHOD_SOURCES,
  CONFERENCE_METHOD_STEPS,
  CONFERENCE_PARTS,
  CONFERENCE_PATH,
  CONFERENCE_QR,
  CONFERENCE_ROADMAP,
  CONFERENCE_SLIDES,
  CONFERENCE_SPEAKERS,
  CONFERENCE_TARGET,
  CONFERENCE_WHY_PROBLEMS,
  CONFERENCE_WHY_VERBS,
  type ConferenceSlide,
} from '~/config/migrations-conference';
import type { MigrationsPortraitCard } from '~~/types/migrations';

/**
 * Présentation de l'Observatoire à la Conférence de Dakar (21/12/2026) : treize écrans
 * 16:9, projetés par `MigrationsDeckStage`. Support événementiel, hors navigation, non
 * indexé. Ordre, titres, intervenants et textes : `app/config/migrations-conference.ts`.
 *
 * AUCUN CHIFFRE N'EST ÉCRIT ICI : tout vient de l'instantané de l'Observatoire
 * (`useMigrationsData`) et des fichiers publiés (carte, zones de départ, portraits). Les
 * règles de lecture de la section s'appliquent telles quelles : jamais d'addition entre
 * sources, année en cours toujours hachurée et datée, une détection n'est pas une arrivée,
 * un signalement n'est pas un décès. Doc : docs/modules/migrations/presentation-conference-dakar.md.
 */
definePageMeta({ layout: false });

const { snapshot, model } = useMigrationsData();
const fmt = formatNumber;
const share1 = (pct: number) =>
  `${pct.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const signed = (pct: number) => `${pct > 0 ? '+' : '−'}${Math.abs(Math.round(pct))} %`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const monthShort = (m: number) =>
  cap(MONTH_NAMES[m]!).slice(0, 3) + (MONTH_NAMES[m]!.length > 4 ? '.' : '');

const speakersOf = (slide: ConferenceSlide) =>
  slide.speakers.map((s) => CONFERENCE_SPEAKERS[s]).join(' · ');
const consolidation = new Date(`${model.dateConsolidation}T12:00:00Z`).toLocaleDateString('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

// ─── Écran 1 : carte de la route (courbes SCHÉMATIQUES, comme sur le tableau de bord) ───
const routeMap = mapJson.route;
const canaries = routeMap.markers.find((m) => m.role === 'destination')!;
const routeArcs = routeMap.markers
  .filter((m) => m.role === 'embarquement')
  .map((m) => {
    const mx = (m.x + canaries.x) / 2;
    const my = (m.y + canaries.y) / 2;
    const len = Math.hypot(m.x - canaries.x, m.y - canaries.y);
    // Courbe bombée vers le large : aucune trajectoire réelle n'est figurée.
    return { id: m.id, d: `M${m.x} ${m.y}Q${mx - len * 0.3} ${my} ${canaries.x} ${canaries.y}` };
  });

// ─── Écran 3 : arrivées annuelles depuis 1994 ───
const arrivals = model.arrivals;
const ongoing = arrivals.partial?.persons.at(-1) ?? null;
const ongoingPrev = arrivals.partial?.persons.at(-2) ?? null;
const ongoingEnd = ongoing ? parseStatPeriod(ongoing.obs.periode).end : null;
const lineChart = (() => {
  const W = 1728;
  const H = 640;
  const L = 120;
  const R = 230;
  const T = 70;
  const B = 60;
  const years = arrivals.years;
  const first = years[0]!.year;
  const last = ongoing ? ongoing.year : years.at(-1)!.year;
  const top = niceScale(Math.max(...years.map((y) => y.value), ongoing?.value ?? 0)).top;
  const x = (year: number) => L + ((year - first) / (last - first)) * (W - L - R);
  const y = (value: number) => T + (1 - value / top) * (H - T - B);
  const points = years.map((p) => ({ ...p, x: x(p.year), y: y(p.value) }));
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  const area = `${line}L${points.at(-1)!.x.toFixed(1)} ${y(0)}L${points[0]!.x} ${y(0)}Z`;
  const peaks = notablePeaks(years.map((p) => p.value)).map((i) => points[i]!);
  const lastFull = points.at(-1)!;
  return {
    W,
    H,
    L,
    R,
    line,
    area,
    peaks,
    lastFull,
    showLastFull: !peaks.includes(lastFull),
    ticks: niceScale(top)
      .ticks.filter((t) => t > 0)
      .map((t) => ({ value: t, y: y(t) })),
    base: y(0),
    xTicks: [...points.map((p) => p.year), ...(ongoing ? [ongoing.year] : [])]
      .filter((year) => (year - first) % 4 === 0)
      .map((year) => ({ year, x: x(year) })),
    ongoing: ongoing
      ? { year: ongoing.year, value: ongoing.value, x: x(ongoing.year), y: y(ongoing.value) }
      : null,
  };
})();

// ─── Écran 4 : arrivées mois par mois ───
const monthly = model.monthlyArrivals!;
const focus = monthly.concentration!;
const monthlyCurrent = monthly.years.at(-1)!;
const monthlyPrevious = monthly.years.at(-2)!;
const monthChart = (() => {
  const W = 1140;
  const H = 660;
  const L = 20;
  const T = 70;
  const B = 70;
  const top = niceScale(monthly.max).top;
  const group = (W - L) / 12;
  const h = (v: number) => (v / top) * (H - T - B);
  return {
    W,
    H,
    base: H - B,
    ticks: niceScale(monthly.max)
      .ticks.filter((t) => t > 0)
      .map((t) => ({ value: t, y: H - B - h(t) })),
    months: MONTH_NAMES.map((_, m) => {
      const now = monthlyCurrent.months[m] ?? null;
      const before = monthlyPrevious.months[m] ?? null;
      const gx = L + m * group;
      return {
        m,
        label: monthShort(m),
        cx: gx + group / 2,
        before:
          before === null
            ? null
            : { x: gx + group * 0.12, w: group * 0.3, h: h(before), value: before },
        now: now === null ? null : { x: gx + group * 0.46, w: group * 0.42, h: h(now), value: now },
        peak: focus.topTwo.months.includes(m),
      };
    }),
  };
})();
const focusMonths = focus.topTwo.months.map((m) => MONTH_NAMES[m]).join(' et ');
const monthlyTitle = `${share1(focus.topTwo.pct)} des arrivées de ${focus.year} en ${focusMonths}`;

// ─── Écran 5 : détections de ressortissants sénégalais (Frontex) ───
const frontexYears = model.frontex.years.filter(
  (y) => y.year >= model.frontex.years.at(-1)!.year - 3,
);
const frontexNow = frontexYears.at(-1)!;
const frontexBefore = frontexYears.at(-2)!;
const frontexObserved = frontexNow.statuses.filter((s) => s === 'observe').length;
/** Mêmes mois de l'année précédente : seule comparaison permise avec une année en cours. */
const frontexSamePeriod = frontexBefore.months
  .slice(0, frontexObserved)
  .reduce((sum: number, v) => sum + (v ?? 0), 0);
const frontexSpan = `janvier – ${MONTH_NAMES[frontexObserved - 1]}`;
const frontexChart = (() => {
  const W = 760;
  const H = 590;
  const T = 60;
  const B = 84;
  const top = niceScale(Math.max(...frontexYears.map((y) => y.total))).top;
  const group = W / frontexYears.length;
  return {
    W,
    H,
    base: H - B,
    cols: frontexYears.map((y, i) => ({
      year: y.year,
      value: y.total,
      complete: y.complete,
      x: i * group + group * 0.2,
      w: group * 0.6,
      h: (y.total / top) * (H - T - B),
    })),
  };
})();
const FRONTEX_STATUS: Record<string, string> = {
  a_confirmer: 'à confirmer',
  indisponible: 'non publié',
};
const frontexMonths = frontexNow.months.map((value, m) => ({
  m,
  initial: MONTH_INITIALS[m],
  value,
  status: frontexNow.statuses[m]!,
  label: FRONTEX_STATUS[frontexNow.statuses[m]!] ?? '',
}));

// ─── Écran 6 : bilan humain (Caminando Fronteras), OIM à part ───
const toll = model.toll.filter((t) => t.atlantic && t.total);
const tollWorst = toll
  .filter((t) => !t.partial)
  .reduce((a, b) => (b.atlantic!.value > a.atlantic!.value ? b : a));
const tollLatest = toll.at(-1)!;
const tollChart = (() => {
  const W = 1100;
  const H = 680;
  const T = 96;
  const B = 84;
  const top = niceScale(Math.max(...toll.map((t) => t.total!.value))).top;
  const group = W / toll.length;
  const h = (v: number) => (v / top) * (H - T - B);
  return {
    W,
    H,
    base: H - B,
    cols: toll.map((t, i) => ({
      key: t.periode,
      year: t.year,
      partial: t.partial,
      atlantic: t.atlantic!.value,
      total: t.total!.value,
      x: i * group + group * 0.17,
      w: group * 0.66,
      cx: i * group + group / 2,
      hAtlantic: h(t.atlantic!.value),
      hTotal: h(t.total!.value),
      note: t.partial ? cutoffLabel(t.period.end!, true) : '',
    })),
  };
})();
const mmp = model.tollMmp;
const mmpOf = (year: number) => mmp.years.find((y) => y.year === year)?.value ?? null;
const bilanPhoto = photosJson.emplacements['bilan-humain'];

// ─── Écran 7 : départs signalés (OIM) et interceptions (autorités sénégalaises) ───
const departures = model.departures;
const cumul = model.placesCumul;
const departuresSpan = (() => {
  const start = parseStatPeriod(departures[0]!.periode).start!;
  const end = parseStatPeriod(departures.at(-1)!.periode).end!;
  const month = (iso: string) => `${MONTH_NAMES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
  const months =
    (Number(end.slice(0, 4)) - Number(start.slice(0, 4))) * 12 +
    Number(end.slice(5, 7)) -
    Number(start.slice(5, 7)) +
    1;
  return { label: `${month(start)} – ${month(end)}`, from: month(start), to: month(end), months };
})();
const coverage = snapshot.complementsOIM?.[0] ?? null;
const departChart = (() => {
  const W = 900;
  const H = 480;
  const T = 60;
  const B = 96;
  const top = niceScale(Math.max(...departures.map((d) => d.persons ?? 0))).top;
  const group = W / departures.length;
  return {
    W,
    H,
    base: H - B,
    cols: departures.map((d, i) => ({
      key: d.key,
      label: d.periode,
      persons: d.persons ?? 0,
      boats: d.boats ?? 0,
      x: i * group + group * 0.2,
      w: group * 0.6,
      cx: i * group + group / 2,
      h: ((d.persons ?? 0) / top) * (H - T - B),
    })),
  };
})();
const operations = model.operations.persons;
const opsChart = (() => {
  const W = 520;
  const H = 400;
  const T = 56;
  const B = 84;
  const top = niceScale(Math.max(...operations.map((o) => o.value))).top;
  const group = W / operations.length;
  return {
    W,
    H,
    base: H - B,
    cols: operations.map((o, i) => ({
      year: o.year,
      value: o.value,
      complete: o.complete,
      note: o.end ? `au ${cutoffLabel(o.end, true)}` : '',
      x: i * group + group * 0.2,
      w: group * 0.6,
      cx: i * group + group / 2,
      h: (o.value / top) * (H - T - B),
    })),
  };
})();

// ─── Écran 8 : carte des départs ───
const senegal = mapJson.senegal;
const mapPlaces = senegal.places as Record<string, { x: number; y: number; probable: boolean }>;
const placed = cumul.places
  .filter((p) => p.placement === 'place' && mapPlaces[p.lieu])
  .map((p) => ({ ...p, ...mapPlaces[p.lieu]! }))
  .sort((a, b) => a.y - b.y);
const unplaced = cumul.places.filter((p) => p.placement !== 'place');
const maxPersons = Math.max(...placed.map((p) => p.personnes));
/** Surface du cercle proportionnelle à l'effectif publié. */
const radius = (persons: number) => 5 + Math.sqrt(persons / maxPersons) * 15;
/** Étiquettes rangées dans l'océan, à gauche, sans jamais déplacer un repère. */
const circleLabels = (() => {
  const gap = 27;
  let previous = -Infinity;
  return placed.map((p) => {
    const ly = Math.max(p.y, previous + gap);
    previous = ly;
    return { ...p, r: radius(p.personnes), ly, name: p.nom.replace(/\s*\(.+\)$/, '') };
  });
})();
/**
 * Zones de départ documentées hors des cartes de l'OIM (chantier « Départs et cartographie »).
 * Lues SI le fichier publié existe : la présentation ne dépend pas de ce chantier. Sans lui,
 * la carte ne montre que les cercles de l'OIM et l'écran n'a pas d'apparition progressive.
 * Même règle que `departureZones()` : seules ces trois natures font une zone de départ (un
 * secours, un naufrage ou la résidence des passagers ne prouvent pas un départ).
 */
interface DeckTerritory {
  cle: string;
  nom: string;
  region: string | null;
  observations: { nature: string }[];
}
const territoryFiles = import.meta.glob<{ controleLe: string; territoires: DeckTerritory[] }>(
  '~/assets/data/migrations/territoires.json',
  { eager: true, import: 'default' },
);
const territories = Object.values(territoryFiles)[0] ?? null;
const DEPARTURE_NATURES = ['zone-citee', 'depart', 'preparatifs'];
const departureZones = (territories?.territoires ?? []).filter((t) =>
  t.observations.some((o) => DEPARTURE_NATURES.includes(o.nature)),
);
const territoriesCheckedOn = territories
  ? new Date(`${territories.controleLe}T12:00:00Z`).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
  : '';
const circled = new Set(cumul.places.map((p) => p.lieu));
const rings = departureZones
  .filter((t) => !circled.has(t.cle) && mapPlaces[t.cle])
  .map((t) => ({ ...t, x: mapPlaces[t.cle]!.x, y: mapPlaces[t.cle]!.y }));
/** Zones regroupées par région, du nord au sud (ordre du fichier). */
const ringGroups = (() => {
  const groups: { region: string; names: string[] }[] = [];
  for (const ring of rings) {
    const region = ring.region ?? '';
    const group = groups.find((g) => g.region === region);
    if (group) group.names.push(ring.nom);
    else groups.push({ region, names: [ring.nom] });
  }
  return groups;
})();

// ─── Écran 9 : les visages du drame (sélection éditoriale déjà publiée sur le tableau de bord) ───
const cards = portraitsIndex.portraits as unknown as MigrationsPortraitCard[];
const faces = pickFeaturedPortraits(cards, featuredJson.selection).map((face) => {
  const card = cards.find((c) => c.slug === face.slug)!;
  return { ...face, situation: portraitSituation(card) };
});
const reports = (() => {
  const stamp = (text: string) => {
    const [month, year] = text.trim().toLowerCase().split(/\s+/);
    const m = MONTH_NAMES.indexOf(month ?? '');
    return m < 0 || !year ? null : { key: Number(year) * 12 + m, text };
  };
  const stamps = cards
    .filter((c) => c.statut === 'signale' && c.signalement)
    .map((c) => stamp(c.signalement!))
    .filter((s) => s !== null)
    .sort((a, b) => a.key - b.key);
  return { total: cards.length, from: stamps[0]?.text ?? '', to: stamps.at(-1)?.text ?? '' };
})();
const onlyReports = cards.every((c) => c.statut === 'signale');

// ─── Écran 10 : méthode — jusqu'où vont les données de l'année en cours ───
const currentYear = monthlyCurrent.year;
const lastDay = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const frontexEnd = `${currentYear}-${String(frontexObserved).padStart(2, '0')}-${lastDay(currentYear, frontexObserved)}`;
const coverageEnds: Record<(typeof CONFERENCE_METHOD_SOURCES)[number]['key'], string | null> = {
  es: ongoingEnd,
  sn: operations.at(-1)?.end ?? null,
  mmp: mmp.ongoing?.end ?? null,
  frontex: frontexEnd,
  dtm: parseStatPeriod(departures.at(-1)!.periode).end,
  cf: tollLatest.period.end,
};
const coverageRows = CONFERENCE_METHOD_SOURCES.map((source) => {
  const end = coverageEnds[source.key];
  const month = end ? Number(end.slice(5, 7)) : 0;
  const day = end ? Number(end.slice(8, 10)) : 0;
  return {
    ...source,
    end,
    label: end ? cutoffLabel(end, true) : 'n. d.',
    share: end ? (month - 1 + day / lastDay(currentYear, month)) / 12 : 0,
  };
}).sort((a, b) => (b.end ?? '').localeCompare(a.end ?? ''));
const organisations = new Set(model.sources.map((s) => s.groupe)).size;

// ─── Écran 11 : disponibilité des données ───
const gapColumn = (id: string) => CONFERENCE_GAP_LEVELS.findIndex((l) => l.id === id);

// ─── Écran 12 : trois angles morts, lus dans les données ───
const lastProfile = [...departures].reverse().find((d) => d.nationalities.length) ?? null;
const unknownNationality = lastProfile?.nationalities.find((n) => n.unknown) ?? null;
const sameYear = tollWorst.year!;
const mmpSameYear = mmpOf(sameYear);

/** Sans zones documentées, l'écran de la carte n'a rien à dévoiler. */
const slides = CONFERENCE_SLIDES.map((slide) =>
  slide.id === 'carte' && !rings.length ? { ...slide, steps: 0 } : slide,
);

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
  style: [{ key: 'deck-page', innerHTML: '@page{size:1920px 1080px;margin:0}' }],
});
</script>

<template>
  <div>
    <!-- Hachures : une donnée en cours ou provisoire n'est jamais dessinée comme une année complète -->
    <svg width="0" height="0" aria-hidden="true" style="position: absolute">
      <defs>
        <pattern
          id="deck-hatch-teal"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="10" height="10" fill="#d5ece8" />
          <rect width="5" height="10" fill="#00897b" />
        </pattern>
        <pattern
          id="deck-hatch-sand"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="10" height="10" fill="#0d2c3d" />
          <rect width="5" height="10" fill="#ebc77d" />
        </pattern>
        <pattern
          id="deck-hatch-white"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="10" height="10" fill="#0d2c3d" />
          <rect width="5" height="10" fill="#5f7f8f" />
        </pattern>
        <pattern
          id="deck-hatch-ochre"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="10" height="10" fill="#f3e3cc" />
          <rect width="5" height="10" fill="#c2761c" />
        </pattern>
        <pattern
          id="deck-hatch-grey"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="10" height="10" fill="#eef2f3" />
          <rect width="4" height="10" fill="#a7b1b7" />
        </pattern>
      </defs>
    </svg>

    <MigrationsDeckStage
      :slides="slides"
      :parts="CONFERENCE_PARTS"
      :brand="MIGRATIONS_NAME"
      :speakers-of="speakersOf"
    >
      <!-- ═══ 1 · Ouverture ═══ -->
      <template #ouverture="{ slide }">
        <div class="s-open">
          <svg
            class="s-open-map"
            :viewBox="`0 0 ${routeMap.width} ${routeMap.height}`"
            aria-hidden="true"
          >
            <path
              v-for="c in routeMap.countries"
              :key="c.iso"
              :d="c.d"
              :class="{ 'is-sn': c.iso === 'SEN' }"
            />
            <path :d="routeMap.canaries" class="is-canaries" />
            <path
              v-for="arc in routeArcs"
              :key="arc.id"
              :d="arc.d"
              class="arc"
              :class="{ 'is-sn': arc.id === 'senegal' }"
            />
            <circle :cx="canaries.x" :cy="canaries.y" r="7" class="dot" />
            <text :x="canaries.x - 16" :y="canaries.y - 16" text-anchor="end">Îles Canaries</text>
            <template v-for="m in routeMap.markers" :key="m.id">
              <text
                v-if="m.id === 'senegal'"
                :x="m.x - 62"
                :y="m.y + 4"
                text-anchor="end"
                class="is-sn"
              >
                Sénégal
              </text>
            </template>
          </svg>
          <div class="s-open-text">
            <p class="s-open-brand">
              <MigrationsLogo :size="56" />
              {{ CONFERENCE_EVENT.organisation }}
            </p>
            <h1 class="deck-big">{{ slide.title }}</h1>
            <p class="s-open-sub">La route atlantique vers les îles Canaries</p>
            <p class="s-open-question">Quel éclairage sur le Sénégal ?</p>
            <p class="s-open-event">
              <b>{{ CONFERENCE_EVENT.name }}</b>
              {{ CONFERENCE_EVENT.date }} · {{ CONFERENCE_EVENT.place }}
            </p>
          </div>
        </div>
      </template>

      <!-- ═══ 2 · Pourquoi cet Observatoire ? ═══ -->
      <template #pourquoi="{ slide }">
        <div class="deck-pad s-why">
          <p class="deck-kicker">{{ slide.kicker }}</p>
          <h2 class="deck-title s-why-quote">«&nbsp;{{ slide.title }}&nbsp;»</h2>
          <div class="s-why-grid">
            <div class="s-why-problems">
              <p class="s-label">Le constat</p>
              <ul>
                <li
                  v-for="(problem, i) in CONFERENCE_WHY_PROBLEMS"
                  :key="problem"
                  :style="{ '--i': i }"
                >
                  {{ problem }}
                </li>
              </ul>
            </div>
            <svg class="s-why-arrow" viewBox="0 0 120 60" aria-hidden="true">
              <path d="M4 30h100M84 10l22 20-22 20" />
            </svg>
            <div class="s-why-answer">
              <p class="s-label">Notre réponse</p>
              <ol>
                <li v-for="(item, i) in CONFERENCE_WHY_VERBS" :key="item.verb">
                  <span class="n">{{ i + 1 }}</span>
                  <b>{{ item.verb }}</b>
                  <i>{{ item.hint }}</i>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </template>

      <!-- ═══ 3 · Arrivées aux Canaries depuis 1994 ═══ -->
      <template #arrivees="{ slide }">
        <div class="deck-pad">
          <p class="deck-kicker">{{ slide.kicker }}</p>
          <h2 class="deck-title">{{ slide.title }}</h2>
          <svg
            class="s-chart"
            :viewBox="`0 0 ${lineChart.W} ${lineChart.H}`"
            role="img"
            :aria-label="`Arrivées par la mer aux Canaries, de ${arrivals.years[0]!.year} à ${arrivals.latest.year}`"
          >
            <g class="grid">
              <template v-for="tick in lineChart.ticks" :key="tick.value">
                <line :x1="lineChart.L" :x2="lineChart.W - lineChart.R" :y1="tick.y" :y2="tick.y" />
                <text :x="lineChart.L - 16" :y="tick.y + 8" text-anchor="end">
                  {{ fmt(tick.value) }}
                </text>
              </template>
              <line
                class="base"
                :x1="lineChart.L"
                :x2="lineChart.W - lineChart.R"
                :y1="lineChart.base"
                :y2="lineChart.base"
              />
              <text
                v-for="tick in lineChart.xTicks"
                :key="tick.year"
                :x="tick.x"
                :y="lineChart.base + 40"
                text-anchor="middle"
              >
                {{ tick.year }}
              </text>
            </g>
            <path :d="lineChart.area" class="area" />
            <path :d="lineChart.line" class="line" />
            <g v-for="peak in lineChart.peaks" :key="peak.year" class="peak">
              <circle :cx="peak.x" :cy="peak.y" r="9" />
              <text :x="peak.x" :y="peak.y - 54" text-anchor="middle" class="year">
                {{ peak.year }}
              </text>
              <text :x="peak.x" :y="peak.y - 20" text-anchor="middle" class="value">
                {{ fmt(peak.value) }}
              </text>
            </g>
            <g v-if="lineChart.showLastFull" class="peak is-small">
              <circle :cx="lineChart.lastFull.x" :cy="lineChart.lastFull.y" r="7" />
              <text :x="lineChart.lastFull.x + 18" :y="lineChart.lastFull.y + 44" class="year">
                {{ lineChart.lastFull.year }} : {{ fmt(lineChart.lastFull.value) }}
              </text>
            </g>
            <g v-if="lineChart.ongoing" class="ongoing">
              <line
                :x1="lineChart.lastFull.x"
                :y1="lineChart.lastFull.y"
                :x2="lineChart.ongoing.x"
                :y2="lineChart.ongoing.y"
              />
              <circle :cx="lineChart.ongoing.x" :cy="lineChart.ongoing.y" r="10" />
              <text :x="lineChart.ongoing.x + 22" :y="lineChart.ongoing.y - 30" class="year">
                {{ lineChart.ongoing.year }} · provisoire
              </text>
              <text :x="lineChart.ongoing.x + 22" :y="lineChart.ongoing.y + 8" class="value">
                {{ fmt(lineChart.ongoing.value) }}
              </text>
              <text :x="lineChart.ongoing.x + 22" :y="lineChart.ongoing.y + 40" class="note">
                au {{ ongoingEnd ? cutoffLabel(ongoingEnd, true) : '' }}
              </text>
            </g>
          </svg>
        </div>
        <p class="deck-source">
          <b>Source : ministère espagnol de l’Intérieur.</b>
          Arrivées par la mer aux îles Canaries, toutes nationalités, années complètes
          {{ arrivals.years[0]!.year }} – {{ arrivals.latest.year }} ; {{ ongoing?.year }} : cumul
          provisoire {{ arrivals.partial?.rangeLabel }}, non comparable à une année entière.
        </p>
      </template>

      <!-- ═══ 4 · Que se passe-t-il en 2026 ? ═══ -->
      <template #mensuel="{ slide }">
        <div class="deck-pad s-split">
          <div class="s-split-text">
            <p class="deck-kicker">{{ slide.kicker }}</p>
            <h2 class="deck-title is-compact">{{ slide.title }}</h2>
            <p class="deck-big s-figure">{{ share1(focus.topTwo.pct) }}</p>
            <p class="s-figure-text">
              des arrivées de {{ focus.year }} ont eu lieu en <b>{{ focusMonths }}</b>
              <span>{{ fmt(focus.topTwo.value) }} personnes sur {{ fmt(focus.total) }}</span>
            </p>
            <p
              v-if="ongoing && ongoingPrev && arrivals.partial?.changePct != null"
              class="s-compare"
            >
              <b>{{ signed(arrivals.partial.changePct) }}</b>
              par rapport à la même période de {{ ongoingPrev.year }}
              <span
                >{{ fmt(ongoing.value) }} contre {{ fmt(ongoingPrev.value) }},
                {{ arrivals.partial.rangeLabel }}</span
              >
            </p>
          </div>
          <svg
            class="s-split-chart"
            :viewBox="`0 0 ${monthChart.W} ${monthChart.H}`"
            role="img"
            :aria-label="monthlyTitle"
          >
            <g class="grid">
              <template v-for="tick in monthChart.ticks" :key="tick.value">
                <line x1="0" :x2="monthChart.W" :y1="tick.y" :y2="tick.y" />
                <text x="0" :y="tick.y - 10">{{ fmt(tick.value) }}</text>
              </template>
              <line
                class="base"
                x1="0"
                :x2="monthChart.W"
                :y1="monthChart.base"
                :y2="monthChart.base"
              />
            </g>
            <g v-for="month in monthChart.months" :key="month.m">
              <rect
                v-if="month.before"
                :x="month.before.x"
                :y="monthChart.base - month.before.h"
                :width="month.before.w"
                :height="month.before.h"
                class="bar-before"
              />
              <rect
                v-if="month.now"
                :x="month.now.x"
                :y="monthChart.base - month.now.h"
                :width="month.now.w"
                :height="month.now.h"
                class="bar-now"
                :class="{ 'is-peak': month.peak }"
              />
              <text
                v-if="month.now && month.peak"
                :x="month.now.x + month.now.w / 2"
                :y="monthChart.base - month.now.h - 16"
                text-anchor="middle"
                class="bar-value"
              >
                {{ fmt(month.now.value) }}
              </text>
              <text
                v-if="!month.now"
                :x="month.cx + 14"
                :y="monthChart.base - 16"
                text-anchor="middle"
                class="bar-nd"
              >
                n. d.
              </text>
              <text
                :x="month.cx"
                :y="monthChart.base + 42"
                text-anchor="middle"
                class="bar-label"
                :class="{ 'is-peak': month.peak }"
              >
                {{ month.label }}
              </text>
            </g>
            <g class="legend" transform="translate(150 24)">
              <rect width="26" height="26" class="bar-before" />
              <text x="38" y="21">{{ monthlyPrevious.year }}</text>
              <rect x="130" width="26" height="26" class="bar-now" />
              <text x="168" y="21">{{ monthlyCurrent.year }}</text>
              <rect x="260" width="26" height="26" class="bar-now is-peak" />
              <text x="298" y="21">{{ cap(focusMonths) }} {{ monthlyCurrent.year }}</text>
            </g>
          </svg>
        </div>
        <p class="deck-source">
          <b>Source : ministère espagnol de l’Intérieur, bulletins de fin de mois.</b>
          Arrivées par la mer aux Canaries, toutes nationalités ; valeur mensuelle = différence
          entre deux cumuls officiels. n. d. : bulletin non encore publié.
        </p>
      </template>

      <!-- ═══ 5 · Et les Sénégalais ? ═══ -->
      <template #senegalais="{ slide }">
        <div class="deck-pad">
          <p class="deck-kicker">{{ slide.kicker }}</p>
          <h2 class="deck-title">{{ slide.title }}</h2>
          <div class="s-sn">
            <figure class="s-sn-years">
              <figcaption>Détections de ressortissants sénégalais, par année</figcaption>
              <svg
                :viewBox="`0 0 ${frontexChart.W} ${frontexChart.H}`"
                role="img"
                aria-label="Détections de ressortissants sénégalais par Frontex, par année"
              >
                <line
                  class="base"
                  x1="0"
                  :x2="frontexChart.W"
                  :y1="frontexChart.base"
                  :y2="frontexChart.base"
                />
                <g v-for="col in frontexChart.cols" :key="col.year">
                  <rect
                    :x="col.x"
                    :y="frontexChart.base - col.h"
                    :width="col.w"
                    :height="Math.max(col.h, 1)"
                    :fill="col.complete ? '#00897b' : 'url(#deck-hatch-teal)'"
                  />
                  <text
                    :x="col.x + col.w / 2"
                    :y="frontexChart.base - col.h - 16"
                    text-anchor="middle"
                    class="bar-value"
                  >
                    {{ fmt(col.value) }}
                  </text>
                  <text
                    :x="col.x + col.w / 2"
                    :y="frontexChart.base + 40"
                    text-anchor="middle"
                    class="bar-label"
                  >
                    {{ col.year }}
                  </text>
                  <text
                    v-if="!col.complete"
                    :x="col.x + col.w / 2"
                    :y="frontexChart.base + 68"
                    text-anchor="middle"
                    class="bar-sub"
                  >
                    janv. – {{ monthShort(frontexObserved - 1).toLowerCase() }}
                  </text>
                </g>
              </svg>
            </figure>
            <div class="s-sn-months">
              <p class="s-sn-caption">{{ frontexNow.year }}, mois par mois</p>
              <ol>
                <li v-for="month in frontexMonths" :key="month.m" :class="`is-${month.status}`">
                  <span class="i">{{ month.initial }}</span>
                  <span v-if="month.status === 'observe'" class="v">{{
                    fmt(month.value ?? 0)
                  }}</span>
                  <span v-else class="v">?</span>
                </li>
              </ol>
              <p class="s-sn-legend">
                <span
                  v-for="month in frontexMonths.filter((x) => x.status !== 'observe')"
                  :key="month.m"
                >
                  {{ cap(MONTH_NAMES[month.m]!) }} : {{ month.label }}
                </span>
              </p>
              <p class="s-sn-fact">
                <b>{{ fmt(frontexNow.total) }}</b> détections de {{ frontexSpan }}
                {{ frontexNow.year }}, contre <b>{{ fmt(frontexSamePeriod) }}</b> sur les mêmes mois
                de {{ frontexBefore.year }}.
              </p>
              <p class="s-sn-warning">
                Une détection Frontex n’est pas une arrivée enregistrée par l’Espagne : les deux
                séries ne se rapprochent pas.
              </p>
            </div>
          </div>
        </div>
        <p class="deck-source">
          <b>Source : Frontex, détections mensuelles de franchissements irréguliers.</b>
          Route ouest-africaine, nationalité sénégalaise ; édition du fichier consultée pour la
          consolidation du {{ consolidation }}.
        </p>
      </template>

      <!-- ═══ 6 · Le bilan humain ═══ -->
      <template #bilan-humain="{ slide }">
        <img
          v-if="bilanPhoto"
          :src="bilanPhoto.src.replace('.jpg', '-1600.jpg')"
          alt=""
          class="s-toll-photo"
        />
        <div class="deck-pad s-split s-toll">
          <div class="s-split-text">
            <p class="deck-kicker">{{ slide.kicker }}</p>
            <h2 class="deck-title is-compact">{{ slide.title }}</h2>
            <p class="deck-big s-figure">{{ fmt(tollWorst.atlantic!.value) }}</p>
            <p class="s-figure-text">
              personnes mortes ou disparues en <b>{{ tollWorst.year }}</b> sur la route atlantique
              <span
                >bilan annuel le plus lourd documenté, sur {{ fmt(tollWorst.total!.value) }} toutes
                routes vers l’Espagne</span
              >
            </p>
            <p class="s-compare">
              <b>{{ fmt(tollLatest.atlantic!.value) }}</b>
              {{ tollLatest.label }}
              <span>{{
                tollLatest.partial
                  ? 'bilan provisoire, non comparable à une année entière'
                  : 'dernier bilan annuel'
              }}</span>
            </p>
          </div>
          <svg
            class="s-split-chart"
            :viewBox="`0 0 ${tollChart.W} ${tollChart.H}`"
            role="img"
            aria-label="Décès et disparitions documentés par Caminando Fronteras, par année"
          >
            <g class="legend" transform="translate(0 6)">
              <rect width="26" height="26" fill="#ebc77d" />
              <text x="38" y="21">Route atlantique vers les Canaries</text>
              <rect x="470" width="26" height="26" fill="#5f7f8f" />
              <text x="508" y="21">Autres routes vers l’Espagne</text>
            </g>
            <line class="base" x1="0" :x2="tollChart.W" :y1="tollChart.base" :y2="tollChart.base" />
            <g v-for="col in tollChart.cols" :key="col.key">
              <rect
                :x="col.x"
                :y="tollChart.base - col.hTotal"
                :width="col.w"
                :height="col.hTotal - col.hAtlantic"
                :fill="col.partial ? 'url(#deck-hatch-white)' : '#5f7f8f'"
              />
              <rect
                :x="col.x"
                :y="tollChart.base - col.hAtlantic"
                :width="col.w"
                :height="Math.max(col.hAtlantic, 1)"
                :fill="col.partial ? 'url(#deck-hatch-sand)' : '#ebc77d'"
              />
              <text
                :x="col.cx"
                :y="tollChart.base - col.hTotal - 40"
                text-anchor="middle"
                class="bar-value is-sand"
              >
                {{ fmt(col.atlantic) }}
              </text>
              <text
                :x="col.cx"
                :y="tollChart.base - col.hTotal - 12"
                text-anchor="middle"
                class="bar-sub"
              >
                sur {{ fmt(col.total) }}
              </text>
              <text :x="col.cx" :y="tollChart.base + 38" text-anchor="middle" class="bar-label">
                {{ col.year }}
              </text>
              <text
                v-if="col.note"
                :x="col.cx"
                :y="tollChart.base + 66"
                text-anchor="middle"
                class="bar-sub"
              >
                au {{ col.note }}
              </text>
            </g>
          </svg>
        </div>
        <p class="deck-source">
          <b>Source : Caminando Fronteras</b>, bilans annuels (décès et disparitions réunis ;
          certains arrêtés avant le 31 décembre).
          <template v-if="mmpSameYear !== null">
            Autre méthode, série distincte : l’OIM (Missing Migrants Project) recense
            {{ fmt(mmpSameYear) }} morts et disparus sur cette route en {{ sameYear }}. Les deux
            séries ne s’additionnent jamais.
          </template>
          Photo : {{ bilanPhoto?.credit }}, {{ bilanPhoto?.source }}.
        </p>
      </template>

      <!-- ═══ 7 · Les départs depuis le Sénégal ═══ -->
      <template #departs="{ slide }">
        <div class="deck-pad">
          <p class="deck-kicker">{{ slide.kicker }}</p>
          <h2 class="deck-title">{{ slide.title }}</h2>
          <div class="s-dep">
            <div class="s-dep-main">
              <div class="s-dep-figures">
                <p>
                  <b class="deck-big">{{ fmt(cumul.persons) }}</b>
                  personnes estimées à bord
                </p>
                <p>
                  <b class="deck-big">{{ fmt(cumul.boats) }}</b>
                  embarcations
                </p>
                <p class="is-period">
                  <b>{{ departures.length }} bulletins de l’OIM</b>
                  {{ departuresSpan.label }}
                </p>
              </div>
              <svg
                :viewBox="`0 0 ${departChart.W} ${departChart.H}`"
                role="img"
                aria-label="Départs signalés par bulletin de l’OIM"
              >
                <line
                  class="base"
                  x1="0"
                  :x2="departChart.W"
                  :y1="departChart.base"
                  :y2="departChart.base"
                />
                <g v-for="col in departChart.cols" :key="col.key">
                  <rect
                    :x="col.x"
                    :y="departChart.base - col.h"
                    :width="col.w"
                    :height="col.h"
                    fill="#00897b"
                  />
                  <text
                    :x="col.cx"
                    :y="departChart.base - col.h - 16"
                    text-anchor="middle"
                    class="bar-value"
                  >
                    {{ fmt(col.persons) }}
                  </text>
                  <text
                    :x="col.cx"
                    :y="departChart.base + 38"
                    text-anchor="middle"
                    class="bar-label is-small"
                  >
                    {{ col.label }}
                  </text>
                  <text :x="col.cx" :y="departChart.base + 70" text-anchor="middle" class="bar-sub">
                    {{ col.boats }} embarcation{{ col.boats > 1 ? 's' : '' }}
                  </text>
                </g>
              </svg>
            </div>
            <aside class="s-dep-side">
              <p class="s-label">Autre indicateur, à ne pas additionner</p>
              <p class="s-dep-side-title">Personnes interceptées au Sénégal</p>
              <svg
                :viewBox="`0 0 ${opsChart.W} ${opsChart.H}`"
                role="img"
                aria-label="Personnes interceptées au Sénégal, par année"
              >
                <line
                  class="base"
                  x1="0"
                  :x2="opsChart.W"
                  :y1="opsChart.base"
                  :y2="opsChart.base"
                />
                <g v-for="col in opsChart.cols" :key="col.year">
                  <rect
                    :x="col.x"
                    :y="opsChart.base - col.h"
                    :width="col.w"
                    :height="col.h"
                    :fill="col.complete ? '#c2761c' : 'url(#deck-hatch-ochre)'"
                  />
                  <text
                    :x="col.cx"
                    :y="opsChart.base - col.h - 14"
                    text-anchor="middle"
                    class="bar-value"
                  >
                    {{ fmt(col.value) }}
                  </text>
                  <text :x="col.cx" :y="opsChart.base + 36" text-anchor="middle" class="bar-label">
                    {{ col.year }}
                  </text>
                  <text
                    v-if="col.note"
                    :x="col.cx"
                    :y="opsChart.base + 64"
                    text-anchor="middle"
                    class="bar-sub"
                  >
                    {{ col.note }}
                  </text>
                </g>
              </svg>
              <p class="s-dep-side-note">Opérations recensées par les autorités sénégalaises.</p>
            </aside>
          </div>
        </div>
        <p class="deck-source">
          <b>Sources : OIM Sénégal, suivi des lieux de départ</b> (départs signalés, par période de
          deux mois<template v-if="coverage"
            >, {{ coverage.pointsFocaux }} points focaux : couverture partielle du
            littoral</template
          >) ; ministère de l’Intérieur du Sénégal et CILMI (interceptions).
        </p>
      </template>

      <!-- ═══ 8 · La géographie des départs ═══ -->
      <template #carte="{ slide, step }">
        <div class="deck-pad s-map">
          <svg
            class="s-map-svg"
            :viewBox="`-205 -6 555 ${senegal.height + 12}`"
            role="img"
            aria-label="Carte des localités de départ documentées au Sénégal"
          >
            <path v-for="n in senegal.neighbours" :key="n.iso" :d="n.d" class="neighbour" />
            <path v-for="r in senegal.regions" :key="r.name" :d="r.d" class="region" />
            <g class="deck-step" :class="{ 'is-off': step < 1 }">
              <circle
                v-for="ring in rings"
                :key="ring.cle"
                :cx="ring.x"
                :cy="ring.y"
                r="5.5"
                class="ring"
              />
            </g>
            <g v-for="place in circleLabels" :key="place.lieu">
              <path :d="`M${place.x - place.r} ${place.y}L${-20} ${place.ly}h-6`" class="leader" />
              <circle
                :cx="place.x"
                :cy="place.y"
                :r="place.r"
                class="circle"
                :class="{ 'is-probable': place.probable }"
              />
              <text x="-32" :y="place.ly + 5" text-anchor="end" class="place">
                {{ place.name }}
                <tspan class="count" dx="6">{{ fmt(place.personnes) }}</tspan>
              </text>
            </g>
          </svg>
          <div class="s-map-text">
            <p class="deck-kicker">{{ slide.kicker }}</p>
            <h2 class="deck-title is-compact">{{ slide.title }}</h2>
            <ul class="s-map-legend">
              <li>
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <circle cx="20" cy="20" r="15" class="circle" />
                </svg>
                <p>
                  <b>{{ cumul.places.length }} localités chiffrées par l’OIM</b>
                  {{ fmt(cumul.persons) }} personnes, {{ departuresSpan.label }}
                </p>
              </li>
              <li>
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <circle cx="20" cy="20" r="15" class="circle is-probable" />
                </svg>
                <p>
                  <b>Localisation probable</b>
                  village identifié avec prudence<template v-if="unplaced.length">
                    ; {{ unplaced.map((p) => p.nom).join(', ') }} ({{
                      fmt(unplaced.reduce((s, p) => s + p.personnes, 0))
                    }}
                    personnes) n’a pas pu être situé</template
                  >
                </p>
              </li>
              <li v-if="rings.length" class="deck-step" :class="{ 'is-off': step < 1 }">
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <circle cx="20" cy="20" r="10" class="ring" />
                </svg>
                <p>
                  <b>{{ rings.length }} autres zones de départ documentées</b>
                  presse, autorités : aucun effectif attribué
                </p>
              </li>
            </ul>
            <p v-if="rings.length" class="s-map-groups deck-step" :class="{ 'is-off': step < 1 }">
              <span v-for="group in ringGroups" :key="group.region"
                ><b>{{ group.region }}</b> {{ group.names.join(', ') }}</span
              >
            </p>
          </div>
        </div>
        <p class="deck-source">
          <b>Carte partielle.</b> Sources : OIM Sénégal (cartes des bulletins)<template
            v-if="rings.length"
          >
            ; presse et sources officielles citées dans l’Observatoire, relues le
            {{ territoriesCheckedOn }}</template
          >. Repère = centre de la localité, jamais un point d’embarquement.
        </p>
      </template>

      <!-- ═══ 9 · Les visages du drame ═══ -->
      <template #visages="{ slide }">
        <div class="deck-pad s-faces">
          <div class="s-faces-head">
            <div>
              <p class="deck-kicker">{{ slide.kicker }}</p>
              <h2 class="deck-title">{{ slide.title }}</h2>
            </div>
            <p class="s-faces-count">
              <b class="deck-big">{{ reports.total }}</b>
              signalements publiés<br />{{ reports.from }} – {{ reports.to }}
            </p>
          </div>
          <!-- Noms et photographies : masqués dans les enregistrements Clarity -->
          <ul class="s-faces-list" data-clarity-mask="true">
            <li v-for="face in faces" :key="face.slug">
              <img
                :src="face.src"
                :alt="`Portrait de ${face.nomPublic}`"
                width="800"
                height="1000"
                :style="{ objectPosition: face.cadrage }"
              />
              <p class="name">{{ face.nomPublic }}</p>
              <p class="meta">{{ face.age }}</p>
              <p class="status">{{ face.situation }}</p>
            </li>
          </ul>
        </div>
        <p class="deck-source">
          <b>Documentation : journaliste Ayoba Faye, initiative #PortésDisparus.</b>
          Photographies issues de ses publications.
          <template v-if="onlyReports"
            >Un signalement daté n’est ni la situation actuelle, ni un constat de décès.</template
          >
        </p>
      </template>

      <!-- ═══ 10 · Comment avons-nous travaillé ? ═══ -->
      <template #methode="{ slide }">
        <div class="deck-pad s-method">
          <p class="deck-kicker">{{ slide.kicker }}</p>
          <h2 class="deck-title">{{ slide.title }}</h2>
          <ol class="s-method-steps">
            <li v-for="(item, i) in CONFERENCE_METHOD_STEPS" :key="item.label">
              <span class="n">{{ i + 1 }}</span>
              <b>{{ item.label }}</b>
              <i>{{ item.hint }}</i>
            </li>
          </ol>
          <div class="s-method-grid">
            <div class="s-method-coverage">
              <p class="s-label">
                Jusqu’où vont les données de {{ currentYear }} ? Chaque source a son calendrier
              </p>
              <div class="months" aria-hidden="true">
                <span v-for="(initial, m) in MONTH_INITIALS" :key="m">{{ initial }}</span>
              </div>
              <ul>
                <li v-for="row in coverageRows" :key="row.key">
                  <p>
                    <b>{{ row.mesure }}</b>
                    {{ row.organisme }}
                  </p>
                  <div class="track">
                    <span class="fill" :style="{ width: `${row.share * 100}%` }" />
                    <span class="end" :style="{ left: `${row.share * 100}%` }">{{
                      row.label
                    }}</span>
                  </div>
                </li>
              </ul>
            </div>
            <div class="s-method-rules">
              <p class="s-label">Trois règles</p>
              <ul>
                <li v-for="rule in CONFERENCE_METHOD_RULES" :key="rule">{{ rule }}</li>
              </ul>
              <p class="count">
                <b>{{ model.sources.length }}</b> publications relues,
                <b>{{ organisations }}</b> organismes
              </p>
            </div>
          </div>
        </div>
        <p class="deck-source">
          <b>Données consolidées le {{ consolidation }}.</b> Presse et partenaires de terrain :
          événements, zones de départ et portraits, toujours avec la source citée.
        </p>
      </template>

      <!-- ═══ 11 · Ce que nous ignorons encore ═══ -->
      <template #lacunes="{ slide }">
        <div class="deck-pad s-gaps">
          <p class="deck-kicker">{{ slide.kicker }}</p>
          <h2 class="deck-title">{{ slide.title }}</h2>
          <div
            class="s-gaps-table"
            role="table"
            aria-label="Disponibilité des données dans l’Observatoire"
          >
            <div class="head" role="row">
              <span />
              <span
                v-for="level in CONFERENCE_GAP_LEVELS"
                :key="level.id"
                :class="`is-${level.id}`"
                >{{ level.label }}</span
              >
              <span />
            </div>
            <div
              v-for="gap in CONFERENCE_GAPS"
              :key="gap.sujet"
              class="row"
              role="row"
              :class="`is-${gap.niveau}`"
            >
              <b>{{ gap.sujet }}</b>
              <span
                v-for="(level, i) in CONFERENCE_GAP_LEVELS"
                :key="level.id"
                class="cell"
                :class="{
                  'is-on': i === gapColumn(gap.niveau),
                  'is-before': i < gapColumn(gap.niveau),
                }"
              />
              <i>{{ gap.constat }}</i>
            </div>
          </div>
        </div>
        <p class="deck-source">
          <b>État de notre corpus au {{ consolidation }}</b
          >, d’après les sources intégrées à l’Observatoire. Une donnée absente de notre corpus peut
          exister ailleurs : elle reste à produire, à partager ou à réunir.
        </p>
      </template>

      <!-- ═══ 12 · Trois angles morts ═══ -->
      <template #angles-morts="{ slide }">
        <div class="deck-pad s-blind">
          <p class="deck-kicker">{{ slide.kicker }}</p>
          <h2 class="deck-title">{{ slide.title }}</h2>
          <ul>
            <li v-if="unknownNationality && lastProfile">
              <p class="deck-big">{{ unknownNationality.value }} %</p>
              <p class="lead">des personnes parties sans nationalité renseignée</p>
              <p class="detail">
                Départs signalés au Sénégal, {{ lastProfile.periode.toLowerCase() }} : dernière
                répartition publiée par l’OIM.
              </p>
            </li>
            <li>
              <p class="deck-big">{{ departuresSpan.months }} mois</p>
              <p class="lead">d’observation des départs, pas un de plus</p>
              <p class="detail">
                Aucun bulletin dans notre corpus avant {{ departuresSpan.from }}, ni après
                {{ departuresSpan.to }}.
              </p>
            </li>
            <li v-if="mmpSameYear !== null">
              <p class="deck-big is-pair">
                {{ fmt(tollWorst.atlantic!.value) }} <i>ou</i> {{ fmt(mmpSameYear) }}
              </p>
              <p class="lead">morts et disparus en {{ sameYear }}, selon la méthode</p>
              <p class="detail">
                Même route, deux recensements : Caminando Fronteras et l’OIM. Des disparus ne sont
                jamais comptés.
              </p>
            </li>
          </ul>
        </div>
        <p class="deck-source">
          <b>Sources : OIM Sénégal ; Caminando Fronteras ; OIM, Missing Migrants Project.</b>
          Les deux bilans humains ne s’additionnent pas et ne se remplacent pas.
        </p>
      </template>

      <!-- ═══ 13 · Perspectives et appel à contribution ═══ -->
      <template #perspectives="{ slide }">
        <div class="deck-pad s-next">
          <div class="s-next-main">
            <p class="deck-kicker">{{ slide.kicker }}</p>
            <h2 class="deck-title">{{ slide.title }}</h2>
            <div class="s-next-cols">
              <div
                v-for="(column, i) in CONFERENCE_ROADMAP"
                :key="column.statut"
                :class="`is-${i}`"
              >
                <p class="s-label">{{ column.statut }}</p>
                <ul>
                  <li v-for="item in column.items" :key="item">{{ item }}</li>
                </ul>
              </div>
            </div>
            <p class="s-next-closing">{{ CONFERENCE_CLOSING }}</p>
          </div>
          <div class="s-next-qr">
            <svg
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
            <p class="hint">Consultez, vérifiez, contribuez</p>
          </div>
        </div>
      </template>
    </MigrationsDeckStage>
  </div>
</template>

<style scoped>
/* Toutes les longueurs sont en pixels de la toile 1 920 × 1 080 (mise à l'échelle par la scène). */
.s-label {
  margin: 0 0 18px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-3);
}
.deck-title.is-compact {
  font-size: 52px;
}

/* Graphiques */
svg .grid line {
  stroke: var(--rule);
  stroke-width: 1.5;
}
svg .grid text,
svg .legend text {
  font-size: 24px;
  fill: var(--ink-3);
}
svg .legend text {
  fill: var(--ink-2);
}
svg line.base {
  stroke: var(--ink-3);
  stroke-width: 2;
}
svg .bar-value {
  font-size: 32px;
  font-weight: 700;
  fill: var(--ink);
}
svg .bar-value.is-sand {
  fill: var(--sand);
}
svg .bar-label {
  font-size: 26px;
  font-weight: 600;
  fill: var(--ink-2);
}
svg .bar-label.is-small {
  font-size: 22px;
}
svg .bar-sub,
svg .bar-nd {
  font-size: 22px;
  fill: var(--ink-3);
}

/* 1 · Ouverture */
.s-open {
  position: absolute;
  inset: 0;
  background: radial-gradient(1200px 900px at 78% 45%, #0f3a4d 0%, var(--navy) 70%);
}
.s-open-map {
  position: absolute;
  top: 20px;
  right: -40px;
  width: 1100px;
  height: 1040px;
}
.s-open-map path {
  fill: #123f51;
  stroke: #2f6072;
  stroke-width: 0.8;
}
.s-open-map path.is-sn {
  fill: var(--sand);
  stroke: var(--sand);
}
.s-open-map path.is-canaries {
  fill: var(--turquoise);
  stroke: var(--turquoise);
  stroke-width: 2.5;
}
.s-open-map path.arc {
  fill: none;
  stroke: rgba(82, 214, 193, 0.55);
  stroke-width: 1.6;
  stroke-dasharray: 5 5;
}
.s-open-map path.arc.is-sn {
  stroke: var(--sand);
  stroke-width: 2.6;
  stroke-dasharray: none;
}
.s-open-map .dot {
  fill: none;
  stroke: var(--turquoise);
  stroke-width: 1.5;
}
.s-open-map text {
  font-size: 17px;
  font-weight: 600;
  fill: var(--turquoise);
}
.s-open-map text.is-sn {
  fill: var(--sand);
}
.s-open-text {
  position: absolute;
  left: 96px;
  top: 150px;
  width: 1000px;
}
.s-open-brand {
  display: flex;
  align-items: center;
  gap: 20px;
  margin: 0 0 96px;
  font-size: 30px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-2);
}
.s-open h1 {
  margin: 0;
  font-size: 132px;
  line-height: 1;
  text-wrap: balance;
}
.s-open-sub {
  margin: 48px 0 0;
  font-size: 46px;
  color: var(--ink-2);
}
.s-open-question {
  margin: 10px 0 0;
  font-family: var(--serif);
  font-size: 52px;
  font-style: italic;
  color: var(--sand);
}
.s-open-event {
  margin: 110px 0 0;
  padding-top: 30px;
  border-top: 2px solid var(--rule);
  font-size: 30px;
  color: var(--ink-2);
}
.s-open-event b {
  display: block;
  font-size: 36px;
  color: var(--ink);
}

/* 2 · Pourquoi */
.s-why-quote {
  font-size: 92px;
  max-width: 1500px;
}
.s-why-grid {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: grid;
  grid-template-columns: 720px 150px 1fr;
  align-items: center;
  gap: 30px;
}
.s-why-problems ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.s-why-problems li {
  width: fit-content;
  margin: 0 0 14px calc(var(--i) * 34px - (var(--i) * var(--i)) * 8px);
  padding: 14px 24px;
  border: 1.5px dashed #b9a877;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.6);
  font-size: 29px;
  white-space: nowrap;
  color: var(--ink-2);
  transform: rotate(calc((var(--i) - 2) * 0.9deg));
}
.s-why-arrow {
  width: 130px;
  fill: none;
  stroke: var(--teal);
  stroke-width: 5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.s-why-answer {
  padding: 40px 48px;
  border-radius: 18px;
  background: var(--navy);
  color: #fff;
}
.s-why-answer .s-label {
  color: var(--turquoise);
}
.s-why-answer ol {
  margin: 0;
  padding: 0;
  list-style: none;
}
.s-why-answer li {
  display: grid;
  grid-template-columns: 52px 290px 1fr;
  align-items: baseline;
  padding: 11px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
}
.s-why-answer .n {
  font-size: 24px;
  font-weight: 700;
  color: var(--sand);
}
.s-why-answer b {
  font-family: var(--serif);
  font-size: 44px;
  font-weight: 600;
}
.s-why-answer i {
  font-size: 26px;
  font-style: normal;
  color: #c9d8de;
}

/* 3 · Arrivées */
.s-chart {
  position: absolute;
  left: 0;
  bottom: 30px;
  width: 1728px;
  height: 640px;
}
.s-chart .area {
  fill: rgba(0, 137, 123, 0.14);
}
.s-chart .line {
  fill: none;
  stroke: var(--data);
  stroke-width: 5;
  stroke-linejoin: round;
}
.s-chart .peak circle {
  fill: #fff;
  stroke: var(--data);
  stroke-width: 5;
}
.s-chart .peak .year {
  font-size: 26px;
  font-weight: 600;
  fill: var(--ink-3);
}
.s-chart .peak .value {
  font-size: 36px;
  font-weight: 700;
  fill: var(--ink);
}
.s-chart .ongoing line {
  stroke: var(--ochre);
  stroke-width: 5;
  stroke-dasharray: 10 9;
}
.s-chart .ongoing circle {
  fill: #fff;
  stroke: var(--ochre);
  stroke-width: 5;
}
.s-chart .ongoing .year {
  font-size: 26px;
  font-weight: 700;
  fill: var(--ochre);
}
.s-chart .ongoing .value {
  font-size: 40px;
  font-weight: 700;
  fill: var(--ink);
}
.s-chart .ongoing .note {
  font-size: 24px;
  fill: var(--ink-3);
}

/* Écrans en deux colonnes : chiffre à gauche, graphique à droite */
.s-split {
  display: grid;
  grid-template-columns: 560px 1fr;
  gap: 60px;
  align-items: end;
}
.s-split-text {
  align-self: start;
}
.s-split-chart {
  width: 100%;
}
.s-figure {
  margin: 44px 0 0;
  font-size: 150px;
  color: var(--accent);
}
.s-figure-text {
  margin: 14px 0 0;
  font-size: 34px;
  line-height: 1.25;
}
.s-figure-text span,
.s-compare span {
  display: block;
  margin-top: 8px;
  font-size: 24px;
  color: var(--ink-3);
}
.s-compare {
  margin: 34px 0 0;
  padding-top: 26px;
  border-top: 2px solid var(--rule);
  font-size: 30px;
  line-height: 1.25;
}
.s-compare b {
  margin-right: 8px;
  font-family: var(--serif);
  font-size: 58px;
  color: var(--ink);
}
svg .bar-before {
  fill: #c3d2d8;
}
svg .bar-now {
  fill: var(--data);
}
svg .bar-now.is-peak {
  fill: var(--ochre);
}
svg .bar-label.is-peak {
  fill: var(--ochre);
  font-weight: 700;
}

/* 5 · Sénégalais */
.s-sn {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 20px;
  display: grid;
  grid-template-columns: 760px 1fr;
  gap: 90px;
  align-items: end;
}
.s-sn-years {
  margin: 0;
}
.s-sn-years figcaption,
.s-sn-caption {
  margin: 0 0 6px;
  font-size: 26px;
  font-weight: 700;
  color: var(--ink-2);
}
.s-sn-months ol {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 6px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}
.s-sn-months li {
  display: grid;
  gap: 6px;
  padding: 12px 0 14px;
  border-radius: 8px;
  background: #d5ece8;
  text-align: center;
}
.s-sn-months li .i {
  font-size: 22px;
  font-weight: 700;
  color: var(--ink-3);
}
.s-sn-months li .v {
  font-size: 24px;
  font-weight: 700;
}
.s-sn-months li.is-a_confirmer,
.s-sn-months li.is-indisponible {
  background: repeating-linear-gradient(45deg, #eef2f3 0 6px, #cfd7db 6px 10px);
}
.s-sn-months li.is-a_confirmer .v,
.s-sn-months li.is-indisponible .v {
  font-size: 34px;
  line-height: 0.8;
  color: var(--ink-3);
}
.s-sn-legend {
  display: flex;
  justify-content: flex-end;
  gap: 26px;
  margin: 12px 0 0;
  font-size: 22px;
  color: var(--ink-3);
}
.s-sn-fact {
  margin: 44px 0 0;
  font-size: 36px;
  line-height: 1.3;
}
.s-sn-fact b {
  font-family: var(--serif);
  font-size: 50px;
}
.s-sn-warning {
  margin: 34px 0 0;
  padding: 22px 28px;
  border-left: 6px solid var(--ochre);
  background: var(--surface-2);
  font-size: 28px;
  color: var(--ink-2);
}

/* 6 · Bilan humain */
.s-toll-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.16;
  filter: grayscale(0.6);
}
.s-toll .s-figure {
  color: var(--sand);
}
.s-toll .deck-title {
  font-size: 48px;
}

/* 7 · Départs */
.s-dep {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 24px;
  display: grid;
  grid-template-columns: 1fr 600px;
  gap: 70px;
  align-items: end;
}
.s-dep-figures {
  display: flex;
  align-items: flex-end;
  gap: 56px;
  margin-bottom: 8px;
}
.s-dep-figures p {
  margin: 0;
  font-size: 28px;
  color: var(--ink-2);
}
.s-dep-figures b.deck-big {
  display: block;
  font-size: 118px;
  color: var(--accent);
}
.s-dep-figures p.is-period {
  padding: 0 0 6px 40px;
  border-left: 2px solid var(--rule);
  line-height: 1.4;
}
.s-dep-figures p.is-period b {
  display: block;
  color: var(--ink);
}
.s-dep-main svg {
  width: 900px;
}
.s-dep-side {
  padding: 34px 40px 28px;
  border-radius: 18px;
  background: var(--sand-soft);
}
.s-dep-side .s-label {
  margin-bottom: 8px;
  color: var(--ochre);
}
.s-dep-side-title {
  margin: 0 0 6px;
  font-family: var(--serif);
  font-size: 38px;
  font-weight: 600;
}
.s-dep-side-note {
  margin: 4px 0 0;
  font-size: 22px;
  color: var(--ink-3);
}

/* 8 · Carte */
.s-map {
  display: grid;
  grid-template-columns: 838px 1fr;
  gap: 60px;
}
.s-map-svg {
  height: 856px;
  margin-top: -20px;
  border-radius: 18px;
  background: #d9e9ee;
}
.s-map-svg .neighbour {
  fill: #f4f7f8;
  stroke: #9fb0b8;
  stroke-width: 0.6;
}
.s-map-svg .region {
  fill: #fff;
  stroke: #9fb0b8;
  stroke-width: 0.7;
}
.circle {
  fill: rgba(0, 137, 123, 0.72);
  stroke: #0b6b60;
  stroke-width: 1.2;
}
.circle.is-probable {
  fill: rgba(0, 137, 123, 0.3);
  stroke-dasharray: 3 2.4;
}
.ring {
  fill: #fff;
  stroke: #c2761c;
  stroke-width: 2.2;
}
.s-map-svg .leader {
  fill: none;
  stroke: #7c8f99;
  stroke-width: 0.7;
}
.s-map-svg .place {
  font-size: 16.5px;
  font-weight: 600;
  fill: #102532;
}
.s-map-svg .place .count {
  font-weight: 700;
  fill: #0b6b60;
}
.s-map-text {
  padding-top: 10px;
}
.s-map-legend {
  margin: 50px 0 0;
  padding: 0;
  list-style: none;
}
.s-map-legend li {
  display: grid;
  grid-template-columns: 56px 1fr;
  gap: 20px;
  align-items: start;
  margin-bottom: 26px;
}
.s-map-legend svg {
  width: 56px;
  height: 56px;
}
.s-map-legend svg .circle,
.s-map-legend svg .ring {
  stroke-width: 3;
}
.s-map-legend svg .circle.is-probable {
  stroke-dasharray: 6 5;
}
.s-map-legend p {
  margin: 0;
  font-size: 26px;
  line-height: 1.3;
  color: var(--ink-2);
}
.s-map-legend p b {
  display: block;
  font-size: 30px;
  color: var(--ink);
}
.s-map-groups {
  margin: 6px 0 0 76px;
  font-size: 26px;
  line-height: 1.45;
  color: var(--ink-2);
}
.s-map-groups span {
  display: block;
}
.s-map-groups b {
  margin-right: 6px;
  color: var(--ochre);
}

/* 9 · Visages */
.s-faces-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 60px;
}
.s-faces-count {
  flex: none;
  margin: 0;
  font-size: 26px;
  line-height: 1.3;
  text-align: right;
  color: var(--ink-2);
}
.s-faces-count b {
  display: block;
  font-size: 96px;
  color: var(--sand);
}
.s-faces-list {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 10px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 40px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.s-faces-list img {
  display: block;
  width: 100%;
  height: 400px;
  border-radius: 12px;
  object-fit: cover;
  object-position: 50% 20%;
  background: var(--petrol);
}
.s-faces-list .name {
  margin: 18px 0 0;
  font-family: var(--serif);
  font-size: 38px;
  font-weight: 600;
  line-height: 1.1;
}
.s-faces-list .meta {
  margin: 6px 0 0;
  font-size: 26px;
  color: var(--ink-2);
}
.s-faces-list .status {
  margin: 2px 0 0;
  font-size: 24px;
  color: var(--sand);
}

/* 10 · Méthode */
.s-method-steps {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;
  margin: 40px 0 0;
  padding: 0;
  list-style: none;
}
.s-method-steps li {
  position: relative;
  display: grid;
  gap: 2px;
  padding: 20px 20px 20px 52px;
  background: var(--navy);
  color: #fff;
  clip-path: polygon(0 0, calc(100% - 26px) 0, 100% 50%, calc(100% - 26px) 100%, 0 100%, 26px 50%);
}
.s-method-steps li:first-child {
  clip-path: polygon(0 0, calc(100% - 26px) 0, 100% 50%, calc(100% - 26px) 100%, 0 100%);
  padding-left: 30px;
}
.s-method-steps .n {
  font-size: 20px;
  font-weight: 700;
  color: var(--sand);
}
.s-method-steps b {
  font-family: var(--serif);
  font-size: 36px;
  font-weight: 600;
}
.s-method-steps i {
  padding-right: 20px;
  font-size: 21px;
  font-style: normal;
  line-height: 1.25;
  color: #c9d8de;
}
.s-method-grid {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 14px;
  display: grid;
  grid-template-columns: 1fr 480px;
  gap: 70px;
  align-items: end;
}
.s-method-coverage .months,
.s-method-coverage .track {
  margin-left: 520px;
}
.s-method-coverage .months {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  margin-right: 110px;
  font-size: 20px;
  font-weight: 700;
  text-align: center;
  color: var(--ink-3);
}
.s-method-coverage ul {
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
}
.s-method-coverage li {
  position: relative;
  display: flex;
  align-items: center;
  height: 58px;
  border-top: 1.5px solid var(--rule);
}
.s-method-coverage li p {
  position: absolute;
  left: 0;
  width: 510px;
  margin: 0;
  font-size: 20px;
  line-height: 1.2;
  color: var(--ink-3);
}
.s-method-coverage li p b {
  display: block;
  font-size: 25px;
  color: var(--ink);
}
.s-method-coverage .track {
  position: relative;
  flex: 1;
  height: 26px;
  margin-right: 110px;
  border-radius: 4px;
  background: repeating-linear-gradient(45deg, #eef2f3 0 6px, #dbe2e5 6px 10px);
}
.s-method-coverage .fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 4px 0 0 4px;
  background: var(--data);
}
.s-method-coverage .end {
  position: absolute;
  top: -3px;
  margin-left: 12px;
  font-size: 23px;
  font-weight: 700;
  white-space: nowrap;
  color: var(--ink);
}
.s-method-rules {
  padding: 30px 36px;
  border-radius: 18px;
  background: var(--sand-soft);
}
.s-method-rules ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.s-method-rules li {
  padding: 13px 0;
  border-top: 1.5px solid #e6dcc3;
  font-family: var(--serif);
  font-size: 30px;
  font-weight: 600;
  line-height: 1.2;
}
.s-method-rules .count {
  margin: 14px 0 0;
  font-size: 24px;
  color: var(--ink-2);
}
.s-method-rules .count b {
  font-size: 34px;
  color: var(--teal);
}

/* 11 · Disponibilité des données */
.s-gaps-table {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 10px;
}
.s-gaps-table .head,
.s-gaps-table .row {
  display: grid;
  grid-template-columns: 480px repeat(4, 150px) 1fr;
  align-items: center;
}
.s-gaps-table .head span {
  padding: 0 8px 16px;
  font-size: 21px;
  font-weight: 700;
  line-height: 1.15;
  text-align: center;
  color: var(--ink-2);
}
.s-gaps-table .row {
  height: 64px;
  border-top: 1.5px solid var(--rule);
}
.s-gaps-table .row b {
  font-size: 29px;
}
.s-gaps-table .row i {
  padding-left: 36px;
  font-size: 24px;
  font-style: normal;
  color: var(--ink-2);
}
.s-gaps-table .cell {
  position: relative;
  height: 100%;
}
.s-gaps-table .cell::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 3px;
  margin-top: -1.5px;
  background: var(--rule);
}
.s-gaps-table .cell.is-before::before {
  background: currentColor;
  opacity: 0.35;
}
.s-gaps-table .cell.is-on::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 34px;
  height: 34px;
  margin: -17px 0 0 -17px;
  border-radius: 50%;
  background: currentColor;
}
.s-gaps-table .row.is-documente .cell {
  color: var(--data);
}
.s-gaps-table .row.is-partiel .cell {
  color: #d9a441;
}
.s-gaps-table .row.is-insuffisant .cell {
  color: var(--ochre);
}
.s-gaps-table .row.is-absent .cell {
  color: var(--unknown);
}
.s-gaps-table .row.is-absent .cell.is-on::after {
  border: 4px solid var(--unknown);
  background: var(--surface);
  box-sizing: border-box;
}

/* 12 · Angles morts */
.s-blind ul {
  position: absolute;
  left: 0;
  right: 0;
  top: 240px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 56px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.s-blind li {
  padding-top: 34px;
  border-top: 4px solid var(--sand);
}
.s-blind .deck-big {
  margin: 0;
  font-size: 132px;
  color: var(--sand);
  white-space: nowrap;
}
.s-blind .deck-big.is-pair {
  font-size: 92px;
  line-height: 1.36;
}
.s-blind .deck-big i {
  font-size: 40px;
  font-style: italic;
  font-weight: 400;
  color: var(--ink-2);
}
.s-blind .lead {
  margin: 22px 0 0;
  font-size: 36px;
  font-weight: 600;
  line-height: 1.2;
}
.s-blind .detail {
  margin: 14px 0 0;
  font-size: 26px;
  line-height: 1.35;
  color: var(--ink-2);
}

/* 13 · Perspectives */
.s-next {
  display: grid;
  grid-template-columns: 1fr 440px;
  gap: 60px;
}
.s-next-cols {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 34px;
  margin-top: 50px;
}
.s-next-cols > div {
  padding-top: 22px;
  border-top: 5px solid var(--data);
}
.s-next-cols > div.is-1 {
  border-color: #d9a441;
}
.s-next-cols > div.is-2 {
  border-color: var(--unknown);
}
.s-next-cols .s-label {
  color: var(--ink);
}
.s-next-cols ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.s-next-cols li {
  padding: 12px 0;
  border-top: 1.5px solid var(--rule);
  font-size: 28px;
  line-height: 1.25;
  color: var(--ink-2);
}
.s-next-closing {
  position: absolute;
  left: 0;
  bottom: 0;
  margin: 0;
  font-family: var(--serif);
  font-size: 64px;
  font-style: italic;
  font-weight: 600;
  color: var(--teal);
}
.s-next-qr {
  align-self: center;
  padding: 36px;
  border-radius: 24px;
  background: var(--navy);
  text-align: center;
  color: #fff;
}
.s-next-qr svg {
  display: block;
  width: 368px;
  height: 368px;
  border-radius: 10px;
}
.s-next-qr .url {
  margin: 24px 0 0;
  font-size: 30px;
  font-weight: 700;
  white-space: nowrap;
}
.s-next-qr .hint {
  margin: 6px 0 0;
  font-size: 24px;
  color: var(--turquoise);
}
</style>
