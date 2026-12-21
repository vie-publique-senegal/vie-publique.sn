// Fiches de faits des figures du tableau de bord : ce que disent les chiffres, comment les
// lire, ce qu'il ne faut pas en conclure. Elles forment le SEUL contexte de l'assistant de
// l'Observatoire (`server/utils/migrations-assistant.ts`) ; elles serviront aussi à
// « Comprendre ces chiffres » (feuille de route, chantier 7).
//
// Module PUR, sans dépendance à Nuxt.
//
// Règles :
//  - AUCUNE valeur écrite ici : chaque nombre, chaque année, chaque période vient du modèle.
//    Un test l'interdit (aucun nombre de deux chiffres ou plus dans ce fichier).
//  - une explication suit les filtres de la page (période des départs, vue de la carte) ;
//  - jamais de taux entre une année en cours et une année entière, jamais d'addition entre
//    sources, jamais d'effectif recalculé depuis un pourcentage, jamais un décès déduit d'une
//    disparition, jamais une donnée absente dite « zéro » ;
//  - une hypothèse de lecture est dite comme telle ; ce que les données ne disent pas est
//    dit « non disponible ».
import type {
  MigrationsDeparturePeriod,
  MigrationsModel,
  MigrationsSnapshot,
} from '../types/migrations';
// Imports de valeur : l'extension est requise par Node, qui exécute ce module tel quel
// depuis le script d'export des textes ; tsc la refuse hors de ce cas.
// prettier-ignore
// @ts-expect-error TS5097 : extension `.ts` imposée par l'exécution directe sous Node
import { formatNumber } from './format.ts';
// prettier-ignore
// @ts-expect-error TS5097 : extension `.ts` imposée par l'exécution directe sous Node
import { changePct, departureChange, expandMonths, latestPublishedProfile, MONTH_NAMES, periodToSentence } from './migrations.ts';
// prettier-ignore
// @ts-expect-error TS5097 : extension `.ts` imposée par l'exécution directe sous Node
import { cutoffLabel, parseStatPeriod } from './migrations-periods.ts';

/** Une question fréquente, avec sa réponse vérifiable et, au besoin, la figure à consulter. */
export interface MigrationsExplainQuestion {
  q: string;
  r: string;
  /** Figure où lire la réponse (ancre publique `fig-…`). */
  voir?: { label: string; figure: string };
}

export interface MigrationsExplanation {
  figure: string;
  /** L'essentiel, en une phrase. */
  resume: string;
  /** Ce que disent les chiffres : valeurs principales et comparaisons valables. */
  chiffres: string[];
  /** Comment lire le graphique. */
  lecture: string[];
  /** À garder en tête : limites, périmètre, ce qu'il ne faut pas en conclure. */
  limites: string[];
  questions: MigrationsExplainQuestion[];
  /**
   * Texte court, écrit pour être DIT : c'est lui qu'on enregistre (français) et qu'on
   * traduit (wolof). Un enregistrement n'est proposé que si ce texte n'a pas changé.
   */
  oral: string;
}

/** État de la page dont dépendent les explications. */
export interface MigrationsExplainContext {
  /** Période des départs signalés choisie (section 03 et carte). Défaut : la dernière. */
  departureKey?: string;
  /** Vue de la carte. Défaut : les départs. */
  mapView?: 'departs' | 'evenements' | 'route';
  /** Carte des départs sur le cumul des bulletins. Défaut : oui. */
  mapCumul?: boolean;
}

// ─── Mise en forme ───────────────────────────────────────────────────────────

const n = formatNumber;
const pct0 = (pct: number) => `${Math.abs(Math.round(pct))} %`;
const pct1 = (pct: number) =>
  `${Math.abs(pct).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
/** « une hausse de 73 % » / « une baisse de 62 % ». */
const move = (pct: number) => `une ${pct < 0 ? 'baisse' : 'hausse'} de ${pct0(pct)}`;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const list = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(', ')} et ${items.at(-1)}` : (items[0] ?? '');
const plural = (count: number, word: string) => `${n(count)} ${word}${count > 1 ? 's' : ''}`;
/** « Juin–juillet 2026 » → « juin et juillet 2026 » (se dit, s'écrit et s'entend). */
const months = (periode: string) => expandMonths(periode).toLowerCase().replace('–', ' et ');
/** « 1er janv.–30 nov. 2026 » → « du 1er janvier au 30 novembre 2026 ». */
const span = (periode: string) => periodToSentence(periode);

// ─── Construction ────────────────────────────────────────────────────────────

export function buildMigrationsExplanations(
  model: MigrationsModel,
  snapshot: MigrationsSnapshot,
  context: MigrationsExplainContext = {},
): Record<string, MigrationsExplanation> {
  const out: Record<string, MigrationsExplanation> = {};
  const add = (e: MigrationsExplanation) => (out[e.figure] = e);

  const { arrivals, toll, tollMmp, departures, operations, frontex, senegalese } = model;
  const monthly = model.monthlyArrivals;

  // Repères communs à plusieurs réponses.
  const arrivalsNow = arrivals.partial?.persons.at(-1) ?? null;
  const arrivalsThen = arrivals.partial?.persons.at(-2) ?? null;
  const tollAnnual = toll.filter((t) => !t.partial && t.total && t.atlantic);
  const tollLast = tollAnnual.at(-1) ?? null;
  const tollOngoing = toll.filter((t) => t.partial && t.total && t.atlantic).at(-1) ?? null;
  const senLast = [...senegalese].sort((a, b) => b.year - a.year).find((y) => y.cilmi) ?? null;
  const cumul = model.placesCumul;
  /** « entre décembre 2025 et juillet 2026 » : du premier au dernier mois des bulletins cumulés. */
  const cumulSpan = (() => {
    const start = cumul.periodes.length ? parseStatPeriod(cumul.periodes[0]!).start : null;
    const end = cumul.periodes.length ? parseStatPeriod(cumul.periodes.at(-1)!).end : null;
    if (!start || !end) return '';
    const label = (iso: string) => `${MONTH_NAMES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
    return `entre ${label(start)} et ${label(end)}`;
  })();
  const embarkation = model.embarkation?.countries ?? [];

  /** Les trois mesures qu'on confond le plus souvent, dites côte à côte. */
  const threeNumbers = (): string => {
    const parts: string[] = [];
    if (arrivals.latest)
      parts.push(
        `${n(arrivals.latest.value)} personnes de toutes nationalités sont arrivées aux Canaries en ${arrivals.latest.year} (ministère espagnol de l’Intérieur)`,
      );
    if (senLast?.cilmi)
      parts.push(
        `${n(senLast.cilmi.value)} Sénégalais y sont arrivés en ${senLast.year} selon le CILMI`,
      );
    if (cumul.periodes.length)
      parts.push(
        `${n(cumul.persons)} personnes ont été signalées au départ du Sénégal ${cumulSpan} dans les zones suivies par l’OIM`,
      );
    return `${cap(parts.join(' ; '))}. Ces chiffres ne portent ni sur les mêmes personnes, ni sur les mêmes périodes : on ne peut ni les additionner, ni en soustraire l’un de l’autre.`;
  };

  const whyTwoTolls =
    'Les méthodes diffèrent. Caminando Fronteras part des alertes reçues en mer et des témoignages des familles, sur toutes les routes vers l’Espagne. L’OIM publie un minimum documenté, cas par cas, pour la seule route atlantique. Aucun des deux chiffres n’est faux : ils ne mesurent pas la même chose, ne s’additionnent pas et ne se remplacent pas.';

  // ── 02 · Arrivées annuelles ────────────────────────────────────────────────
  if (arrivals.latest) {
    const { latest, previous, changePct: annual } = arrivals;
    const peak = arrivals.years.reduce((a, b) => (b.value > a.value ? b : a));
    const first = arrivals.years[0]!;
    const partialPct = arrivals.partial?.changePct ?? null;
    const ongoing = arrivalsNow && arrivalsNow.year > latest.year ? arrivalsNow : null;
    const ongoingEnd = ongoing ? parseStatPeriod(ongoing.obs.periode).end : null;
    const resume =
      previous && annual !== null
        ? `En ${latest.year}, ${n(latest.value)} personnes sont arrivées par la mer aux îles Canaries, toutes nationalités confondues : ${move(annual)} par rapport à ${previous.year} (${n(previous.value)}).`
        : `En ${latest.year}, ${n(latest.value)} personnes sont arrivées par la mer aux îles Canaries, toutes nationalités confondues.`;
    const ongoingLine =
      ongoing && arrivalsThen && partialPct !== null
        ? `${cap(span(ongoing.obs.periode))}, ${n(ongoing.value)} personnes sont arrivées, contre ${n(arrivalsThen.value)} sur la même période de ${arrivalsThen.year} : ${move(partialPct)}.`
        : null;
    add({
      figure: 'fig-arrivees-annuelles',
      resume,
      chiffres: [
        ...(ongoingLine ? [ongoingLine] : []),
        `Depuis ${first.year}, première année de la série, l’année la plus haute est ${peak.year}, avec ${n(peak.value)} arrivées.`,
      ],
      lecture: [
        'Chaque colonne (ou chaque point de la courbe) représente une année civile entière.',
        ...(ongoingEnd
          ? [
              `La colonne hachurée est l’année en cours : elle s’arrête au ${cutoffLabel(ongoingEnd)} et n’est pas terminée.`,
            ]
          : []),
        'Le sélecteur au-dessus du graphique change la période affichée, pas les chiffres.',
      ],
      limites: [
        'Ces chiffres comptent toutes les personnes arrivées, quelle que soit leur nationalité et quel que soit le pays d’où elles sont parties. Ce n’est ni le nombre de Sénégalais arrivés, ni le nombre de départs du Sénégal.',
        'Une année en cours ne se compare qu’à la même période de l’année précédente, jamais à une année entière.',
        'Ils comptent les personnes arrivées. Celles qui sont mortes ou ont disparu en mer n’y figurent pas.',
      ],
      questions: [
        {
          q: `Combien de personnes sont arrivées aux Canaries en ${latest.year} ?`,
          r: `${n(latest.value)} personnes, toutes nationalités confondues, selon le bilan annuel du ministère espagnol de l’Intérieur.`,
        },
        ...(embarkation.length
          ? [
              {
                q: 'Ces personnes sont-elles toutes parties du Sénégal ?',
                r: `Non. Les embarcations qui atteignent les Canaries partent de plusieurs pays : l’OIM cite : ${list(embarkation)}. Les arrivées comptées ici ne disent pas le pays de départ.`,
              },
            ]
          : []),
        {
          q: 'Quelle est la différence entre les arrivées, les Sénégalais arrivés et les départs du Sénégal ?',
          r: threeNumbers(),
          voir: { label: 'Voir les chiffres selon la source', figure: 'fig-ecarts-senegalais' },
        },
      ],
      oral: [
        resume,
        ongoingLine ?? '',
        'Attention : ces chiffres comptent toutes les nationalités. Ce n’est pas le nombre de Sénégalais arrivés, ni le nombre de personnes parties du Sénégal.',
      ]
        .filter(Boolean)
        .join(' '),
    });
  }

  // ── 02 · Cumul à date égale : personnes et embarcations ────────────────────
  if (arrivals.partial && arrivalsNow && arrivalsThen) {
    const boatsNow = arrivals.partial.boats.at(-1) ?? null;
    const boatsThen = arrivals.partial.boats.at(-2) ?? null;
    const personsPct = changePct(arrivalsNow.value, arrivalsThen.value);
    const boatsPct = boatsNow && boatsThen ? changePct(boatsNow.value, boatsThen.value) : null;
    const personsLine =
      personsPct !== null
        ? `${cap(span(arrivalsNow.obs.periode))}, ${n(arrivalsNow.value)} personnes sont arrivées aux Canaries, contre ${n(arrivalsThen.value)} sur les mêmes mois de ${arrivalsThen.year} : ${move(personsPct)}.`
        : '';
    const boatsLine =
      boatsNow && boatsThen && boatsPct !== null
        ? `Sur la même période, ${n(boatsNow.value)} embarcations sont arrivées, contre ${n(boatsThen.value)} en ${boatsThen.year} : ${move(boatsPct)}.`
        : '';
    const faster =
      personsPct !== null && boatsPct !== null && personsPct > boatsPct && boatsPct > 0
        ? 'Le nombre de personnes augmente plus vite que le nombre d’embarcations. C’est une observation : les données ne disent pas pourquoi.'
        : '';
    const shared = {
      lecture: [
        'Les deux barres couvrent exactement les mêmes mois de deux années : c’est ce qui rend la comparaison valable.',
        'La barre foncée est l’année la plus récente.',
      ],
      limites: [
        'Personnes et embarcations sont deux unités différentes : elles ont chacune leur graphique et ne se mélangent pas.',
        'Toutes nationalités confondues : ces chiffres ne disent rien des seuls Sénégalais.',
        'Les chiffres de l’année en cours sont provisoires : le ministère espagnol peut les réviser.',
      ],
      questions: [
        {
          q: 'Pourquoi comparer seulement une partie de l’année ?',
          r: 'Parce que l’année en cours n’est pas terminée. Comparer onze mois à douze fausserait le résultat : on compare donc la même période des deux années.',
        },
      ],
    };
    if (personsLine)
      add({
        figure: 'fig-arrivees-a-date',
        resume: personsLine,
        chiffres: [boatsLine, faster].filter(Boolean),
        ...shared,
        oral: [personsLine, 'On compare les mêmes mois des deux années.'].join(' '),
      });
    if (boatsLine)
      add({
        figure: 'fig-embarcations-a-date',
        resume: boatsLine,
        chiffres: [personsLine, faster].filter(Boolean),
        ...shared,
        oral: [boatsLine, 'On compare les mêmes mois des deux années.'].join(' '),
      });
  }

  // ── 02 · Arrivées mois par mois ────────────────────────────────────────────
  if (monthly?.concentration && monthly.years.length >= 2) {
    const c = monthly.concentration;
    const before = monthly.years.at(-2)!;
    const peakMonth = c.peak.months[0]!;
    const peakName = MONTH_NAMES[peakMonth]!;
    const lastName = MONTH_NAMES[c.published - 1]!;
    const sameMonthBefore = before.months[peakMonth] ?? null;
    const missing = monthly.years
      .at(-1)!
      .months.flatMap((v, m) => (v === null ? [MONTH_NAMES[m]!] : []));
    const resume = `En ${c.year}, le seul mois de ${peakName} concentre ${pct1(c.peak.pct)} des arrivées recensées de janvier à ${lastName} : ${n(c.peak.value)} personnes sur ${n(c.total)}.`;
    const compare =
      sameMonthBefore !== null
        ? `En ${peakName} ${before.year}, ${n(sameMonthBefore)} personnes étaient arrivées.`
        : '';
    add({
      figure: 'fig-arrivees-mensuelles',
      resume,
      chiffres: [
        `${cap(list(c.topTwo.months.map((m) => MONTH_NAMES[m]!)))} ${c.year} réunissent ${pct1(c.topTwo.pct)} des arrivées de la période (${n(c.topTwo.value)} personnes).`,
        compare,
      ].filter(Boolean),
      lecture: [
        `Pour chaque mois, deux colonnes côte à côte : ${before.year} et ${c.year}.`,
        ...(missing.length
          ? [
              `« n. d. » signifie « non disponible » : aucun bulletin n’est encore publié pour ${list(missing)} ${c.year}. Ce n’est pas un zéro.`,
            ]
          : []),
      ],
      limites: [
        'Chaque valeur mensuelle est calculée : c’est la différence entre deux cumuls officiels de fin de mois. Ces chiffres sont provisoires.',
        'Toutes nationalités confondues. Cette série ne se compare pas aux détections mensuelles de Sénégalais publiées par Frontex.',
        'Ces chiffres ne disent pas d’où sont parties les embarcations : ils ne mesurent pas les départs du Sénégal.',
      ],
      questions: [
        {
          q: `Pourquoi les arrivées augmentent-elles autant en ${peakName} ?`,
          r: 'Les données montrent la hausse, elles n’en donnent pas la cause. Toute explication (météo, contrôles, routes) serait une hypothèse que ces chiffres ne permettent pas de vérifier.',
        },
        ...(missing.length
          ? [
              {
                q: `Pourquoi ${missing[0]} ${c.year} n’apparaît-il pas ?`,
                r: 'Le bulletin de ce mois n’est pas encore publié. L’Observatoire laisse la case vide plutôt que d’estimer une valeur.',
              },
            ]
          : []),
      ],
      oral: [
        resume,
        compare,
        'Ces chiffres comptent toutes les nationalités et restent provisoires.',
      ]
        .filter(Boolean)
        .join(' '),
    });
  }

  // ── 02 · Détections Frontex de ressortissants sénégalais ───────────────────
  const frontexFull = frontex.years.filter((y) => y.complete).slice(-2);
  if (frontexFull.length === 2) {
    const [before, last] = frontexFull as [(typeof frontexFull)[0], (typeof frontexFull)[0]];
    const change = changePct(last.total, before.total);
    const current = frontex.years.at(-1)!;
    const resume =
      change !== null
        ? `Frontex a compté ${n(last.total)} détections de ressortissants sénégalais sur la route ouest-africaine en ${last.year}, contre ${n(before.total)} en ${before.year} : une ${change < 0 ? 'baisse' : 'hausse'} de ${pct1(change)}.`
        : `Frontex a compté ${n(last.total)} détections de ressortissants sénégalais sur la route ouest-africaine en ${last.year}.`;
    const currentLine = !current.complete
      ? `De janvier à ${frontex.lastMonthLabel} : ${n(current.total)} détections. Ce total est provisoire et ne se compare pas à une année entière.`
      : '';
    add({
      figure: 'fig-frontex-senegal',
      resume,
      chiffres: [currentLine].filter(Boolean),
      lecture: [
        'Chaque point est un mois. Une courbe par année : on compare le même mois d’une année sur l’autre.',
        '« Carte thermique » montre les mêmes chiffres en cases, plus la case est foncée, plus le mois est élevé. « Tableau » donne les valeurs exactes.',
      ],
      limites: [
        'Une détection est un franchissement de frontière constaté, pas une personne : une même personne peut être comptée plus d’une fois.',
        'La série suit la nationalité (sénégalaise), pas le pays de départ : un Sénégalais peut avoir embarqué en Mauritanie, en Gambie ou ailleurs.',
        'Un mois non publié, ou dont la valeur reste à confirmer, est laissé vide. Un vide n’est pas un zéro.',
      ],
      questions: [
        ...(senLast?.cilmi && senLast.frontexTotal !== null
          ? [
              {
                q: 'Combien de Sénégalais sont arrivés aux Canaries ?',
                r: `Deux sources répondent, sans compter la même chose. Pour ${senLast.year}, le CILMI annonce ${n(senLast.cilmi.value)} personnes ; Frontex compte ${n(senLast.frontexTotal)} détections. Les deux chiffres ne s’additionnent pas et l’on n’en fait pas la moyenne.`,
                voir: {
                  label: 'Voir les deux sources côte à côte',
                  figure: 'fig-ecarts-senegalais',
                },
              },
            ]
          : []),
        {
          q: 'Nationalité ou pays de départ : quelle différence ?',
          r: 'La nationalité dit de quel pays la personne est ressortissante. Le pays de départ dit d’où l’embarcation est partie. Des Sénégalais partent d’autres pays, et des ressortissants d’autres pays partent du Sénégal.',
          voir: { label: 'Voir les nationalités au départ du Sénégal', figure: 'fig-nationalites' },
        },
      ],
      oral: [
        resume,
        'Une détection n’est pas une personne : la même personne peut être comptée plus d’une fois.',
      ].join(' '),
    });
  }

  // ── 02 · CILMI et Frontex côte à côte ──────────────────────────────────────
  if (senLast?.cilmi && senLast.frontexTotal !== null) {
    const others = [...senegalese]
      .sort((a, b) => b.year - a.year)
      .filter((y) => y !== senLast && y.cilmi && y.frontexTotal !== null);
    const resume = `Pour ${senLast.year}, le CILMI annonce ${n(senLast.cilmi.value)} Sénégalais arrivés aux Canaries ; Frontex compte ${n(senLast.frontexTotal)} détections de ressortissants sénégalais. Les deux chiffres ne mesurent pas la même chose.`;
    add({
      figure: 'fig-ecarts-senegalais',
      resume,
      chiffres: others.map(
        (y) =>
          `Pour ${y.year} : ${n(y.cilmi!.value)} personnes selon le CILMI, ${n(y.frontexTotal!)} détections selon Frontex.`,
      ),
      lecture: [
        'Une ligne par source, une colonne par année. Un tiret signifie que la source n’a rien publié pour cette année.',
      ],
      limites: [
        'Le CILMI compte des personnes arrivées. Frontex compte des franchissements détectés : une même personne peut y figurer plus d’une fois.',
        'Ces deux chiffres ne s’additionnent jamais et l’on n’en fait jamais la moyenne.',
        'L’Observatoire ne désigne pas un « bon » chiffre : il montre les deux, avec leur source.',
      ],
      questions: [
        {
          q: 'Pourquoi les chiffres du CILMI et de Frontex diffèrent-ils ?',
          r: 'Ils ne comptent pas la même chose. Le CILMI, autorité sénégalaise, communique un nombre de personnes. Frontex, agence européenne, additionne des détections à la frontière, où une personne peut être comptée plusieurs fois.',
        },
        {
          q: 'Quelle est la différence entre les arrivées, les Sénégalais arrivés et les départs du Sénégal ?',
          r: threeNumbers(),
        },
      ],
      oral: resume,
    });
  }

  // ── 03 · Bilan humain, Caminando Fronteras ─────────────────────────────────
  if (tollLast?.total && tollLast.atlantic) {
    const previous = tollAnnual.at(-2) ?? null;
    const resume = `En ${tollLast.shortLabel}, Caminando Fronteras a documenté ${n(tollLast.total.value)} décès et disparitions sur les routes vers l’Espagne, dont ${n(tollLast.atlantic.value)} sur la route atlantique vers les Canaries.`;
    const ongoingLine =
      tollOngoing?.total && tollOngoing.atlantic && tollOngoing.year > tollLast.year
        ? `${cap(tollOngoing.label)}, le bilan provisoire est de ${n(tollOngoing.total.value)} décès et disparitions, dont ${n(tollOngoing.atlantic.value)} sur la route atlantique.`
        : '';
    const mmpLast = tollMmp.years.at(-1) ?? null;
    add({
      figure: 'fig-bilan-humain',
      resume,
      chiffres: [
        ...(previous?.total && previous.atlantic
          ? [
              `En ${previous.shortLabel}, le collectif en avait documenté ${n(previous.total.value)}, dont ${n(previous.atlantic.value)} sur la route atlantique.`,
            ]
          : []),
        ongoingLine,
      ].filter(Boolean),
      lecture: [
        'Chaque colonne est un bilan. La partie foncée est la route atlantique vers les Canaries ; la partie claire, les autres routes vers l’Espagne. Le nombre écrit au-dessus est le total publié.',
        ...(ongoingLine
          ? ['La colonne hachurée est un bilan provisoire, arrêté en cours d’année.']
          : []),
      ],
      limites: [
        'Décès et disparitions sont comptés ensemble. Une personne disparue n’est pas déclarée décédée.',
        'Ces bilans reposent sur les alertes reçues et les témoignages des familles : ils dépendent de ce qui a pu être documenté.',
        'Un bilan provisoire ne se compare pas à un bilan annuel. Aucun taux n’est calculé par rapport aux arrivées : les victimes ne sont pas une part des personnes arrivées.',
        'Ce bilan ne s’additionne pas à celui de l’OIM, présenté juste en dessous.',
      ],
      questions: [
        {
          q: 'Combien de personnes sont mortes ou ont disparu ?',
          r: `Selon Caminando Fronteras : ${n(tollLast.atlantic.value)} sur la route atlantique en ${tollLast.shortLabel}.${mmpLast ? ` Selon l’OIM, qui publie un minimum documenté : ${n(mmpLast.value)} en ${mmpLast.year}.` : ''} Ce sont deux décomptes distincts, jamais additionnés.`,
          voir: { label: 'Voir le décompte de l’OIM', figure: 'fig-bilan-humain-oim' },
        },
        {
          q: 'Pourquoi les chiffres de l’OIM et de Caminando Fronteras diffèrent-ils ?',
          r: whyTwoTolls,
        },
        {
          q: 'Les personnes disparues sont-elles considérées comme décédées ?',
          r: 'Non. Les sources réunissent décès et disparitions dans un même total, mais l’Observatoire ne déduit jamais un décès d’une disparition.',
        },
        {
          q: 'Combien de Sénégalais parmi ces victimes ?',
          r: 'Information non disponible : les bilans repris par l’Observatoire ne donnent pas de répartition par nationalité, et l’Observatoire n’en déduit aucune.',
        },
      ],
      oral: [
        resume,
        ongoingLine,
        'Ces chiffres réunissent les décès et les disparitions : une personne disparue n’est pas déclarée décédée.',
      ]
        .filter(Boolean)
        .join(' '),
    });
  }

  // ── 03 · Bilan humain, OIM / Missing Migrants Project ──────────────────────
  const mmpLast = tollMmp.years.at(-1) ?? null;
  if (mmpLast) {
    const mmpBefore = tollMmp.years.at(-2) ?? null;
    const ongoing = tollMmp.ongoing;
    const resume = `L’OIM a documenté au moins ${n(mmpLast.value)} décès et disparitions sur la route atlantique en ${mmpLast.year}${ongoing ? `, et ${n(ongoing.value)} ${span(ongoing.obs.periode)}` : ''}.`;
    const sameYearCf = tollAnnual.find((t) => t.year === mmpLast.year) ?? null;
    add({
      figure: 'fig-bilan-humain-oim',
      resume,
      chiffres: [
        ...(mmpBefore
          ? [`En ${mmpBefore.year}, l’OIM en avait documenté ${n(mmpBefore.value)}.`]
          : []),
        ...(sameYearCf?.atlantic
          ? [
              `Pour la même route et la même année ${mmpLast.year}, Caminando Fronteras en documente ${n(sameYearCf.atlantic.value)}, avec une autre méthode.`,
            ]
          : []),
      ],
      lecture: [
        'Chaque colonne est une année entière.',
        ...(ongoing
          ? [
              `La colonne hachurée est l’année en cours, arrêtée au ${cutoffLabel(ongoing.end)} : elle n’est pas terminée.`,
            ]
          : []),
      ],
      limites: [
        'C’est un minimum documenté : l’OIM ne retient que les cas qu’elle a pu vérifier. Le nombre réel est inconnu.',
        'La base de l’OIM est révisée en continu : une année peut changer d’une édition à l’autre.',
        'Cette série ne s’additionne pas à celle de Caminando Fronteras et ne la remplace pas.',
      ],
      questions: [
        {
          q: 'Pourquoi les chiffres de l’OIM et de Caminando Fronteras diffèrent-ils ?',
          r: whyTwoTolls,
          voir: { label: 'Voir le bilan de Caminando Fronteras', figure: 'fig-bilan-humain' },
        },
        {
          q: 'Quel chiffre retenir ?',
          r: 'Les deux, chacun avec sa source. L’Observatoire met en avant celui de Caminando Fronteras dans ses chiffres clés et montre celui de l’OIM à part, sans jamais les mélanger.',
        },
      ],
      oral: [resume, 'C’est un minimum : l’OIM ne compte que les cas qu’elle a pu vérifier.'].join(
        ' ',
      ),
    });
  }

  // ── 04 · Départs signalés, nationalités, hommes / femmes / enfants ─────────
  const departure: MigrationsDeparturePeriod | null =
    departures.find((d) => d.key === context.departureKey) ?? departures.at(-1) ?? null;

  if (departure && departure.persons !== null && departure.boats !== null) {
    const trend = departureChange(departures, departure.key);
    const bulletin = snapshot.complementsOIM?.find((c) => c.periode === departure.periode) ?? null;
    const resume = `En ${months(departure.periode)}, l’OIM a recensé ${n(departure.persons)} personnes à bord de ${plural(departure.boats, 'pirogue')} parties du Sénégal.`;
    const trendLine =
      trend && trend.personsPct !== null && trend.previous.persons !== null
        ? `En ${months(trend.previous.periode)}, ${n(trend.previous.persons)} personnes avaient été recensées${trend.previous.boats !== null ? ` à bord de ${plural(trend.previous.boats, 'pirogue')}` : ''} : soit ${move(trend.personsPct)} du nombre de personnes observées.`
        : '';
    const trendLimit =
      trend && trend.personsPct !== null
        ? `Cette ${trend.personsPct < 0 ? 'baisse' : 'hausse'} concerne les départs signalés dans les zones suivies par l’OIM. Elle ne permet pas de conclure que l’ensemble des départs du Sénégal a ${trend.personsPct < 0 ? 'diminué' : 'augmenté'} dans les mêmes proportions.`
        : 'Ces départs sont ceux signalés dans les zones suivies par l’OIM : ils ne couvrent pas nécessairement l’ensemble des départs du Sénégal.';
    const top = [...cumul.places].sort((a, b) => b.personnes - a.personnes).slice(0, 3);
    add({
      figure: 'fig-departs-signales',
      resume,
      chiffres: [
        trendLine,
        ...(cumul.periodes.length > 1
          ? [
              `Sur les ${cumul.periodes.length} bulletins publiés ${cumulSpan} : ${n(cumul.persons)} personnes à bord de ${plural(cumul.boats, 'embarcation')}.`,
            ]
          : []),
      ].filter(Boolean),
      lecture: [
        'Une barre par bulletin de l’OIM, soit une période de deux mois. À gauche les personnes à bord, à droite les embarcations.',
        'La barre foncée est la période choisie en haut de la section.',
      ],
      limites: [
        trendLimit,
        ...(bulletin?.pointsFocaux
          ? [
              `L’OIM s’appuie sur ${bulletin.pointsFocaux} points focaux communautaires${bulletin.couvertureLibelle ? ` (${bulletin.couvertureLibelle.charAt(0).toLowerCase()}${bulletin.couvertureLibelle.slice(1)})` : ''} : la couverture du littoral est partielle.`,
            ]
          : []),
        'Les départs empêchés ne sont pas comptés ici. Ces chiffres ne s’ajoutent ni aux interceptions des autorités, ni aux arrivées aux Canaries.',
      ],
      questions: [
        {
          q: 'Combien de personnes sont parties du Sénégal ?',
          r: `Personne ne le sait avec précision. L’OIM en a signalé ${n(cumul.persons)} ${cumulSpan}, dans les seules zones qu’elle suit. C’est un nombre observé, pas le total des départs.`,
        },
        ...(top.length
          ? [
              {
                q: 'Quels sont les principaux lieux de départ ?',
                r: `Dans les bulletins de l’OIM ${cumulSpan}, les localités les plus citées sont ${list(top.map((p) => `${p.nom} (${n(p.personnes)} personnes)`))}. Chaque repère de la carte marque le centre d’une localité, jamais un point d’embarquement.`,
                voir: { label: 'Voir la carte des départs', figure: 'fig-carte' },
              },
            ]
          : []),
        {
          q: 'Quelle est la différence entre les arrivées, les Sénégalais arrivés et les départs du Sénégal ?',
          r: threeNumbers(),
        },
      ],
      oral: [resume, trendLine, trendLimit].filter(Boolean).join(' '),
    });

    // Nationalités : la période choisie, ou la dernière répartition publiée avant elle.
    const natFrom = latestPublishedProfile(departures, departure.key, 'nationalities');
    if (natFrom) {
      const known = natFrom.nationalities.filter((x) => !x.unknown);
      const unknown = natFrom.nationalities.find((x) => x.unknown) ?? null;
      const sen = known.find((x) => /sénégal/i.test(x.label)) ?? null;
      const others = known.filter((x) => x !== sen && x.value > 0);
      const fallback = natFrom.key !== departure.key;
      const resume = sen
        ? `Parmi les personnes observées au départ du Sénégal en ${months(natFrom.periode)}, ${sen.value} % étaient de nationalité sénégalaise.`
        : `Nationalité des personnes observées au départ du Sénégal en ${months(natFrom.periode)}.`;
      const othersLine = others.length
        ? `Toutes les personnes qui embarquent depuis les côtes sénégalaises ne sont pas de nationalité sénégalaise : ${list(others.map((x) => `${x.value} % de nationalité ${x.label.toLowerCase()}`))}.`
        : '';
      const unknownLine = unknown
        ? `Pour ${unknown.value} % des personnes, la nationalité n’est pas renseignée.`
        : '';
      add({
        figure: 'fig-nationalites',
        resume,
        chiffres: [othersLine, unknownLine].filter(Boolean),
        lecture: [
          'Chaque barre est une part, en pourcentage des personnes observées. L’échelle va de zéro à cent.',
          ...(unknown
            ? [
                'La barre grise est « Non renseignée » : la donnée est inconnue, ce n’est pas une nationalité.',
              ]
            : []),
        ],
        limites: [
          ...(fallback
            ? [
                `Le bulletin de ${months(departure.periode)} ne publie pas les nationalités : le graphique montre la dernière répartition publiée, celle de ${months(natFrom.periode)}. Elle ne décrit pas les départs de ${months(departure.periode)}.`,
              ]
            : []),
          ...(unknown
            ? [
                '« Non renseignée » ne veut pas dire « autres nationalités » : ces personnes peuvent être sénégalaises ou non.',
              ]
            : []),
          'Ces parts valent pour les départs signalés à l’OIM sur cette période : elles ne s’appliquent ni aux arrivées aux Canaries, ni à une autre période.',
          'Aucun nombre de personnes par nationalité n’est calculé à partir de ces pourcentages arrondis.',
        ],
        questions: [
          {
            q: 'Tous ceux qui partent du Sénégal sont-ils sénégalais ?',
            r: others.length
              ? `Non. En ${months(natFrom.periode)}, l’OIM relève aussi ${list(others.map((x) => `${x.value} % de personnes de nationalité ${x.label.toLowerCase()}`))} parmi les personnes observées. Des ressortissants d’autres pays de la région empruntent également cette route.`
              : 'Le bulletin de cette période ne permet pas de le dire.',
          },
          {
            q: 'Nationalité ou pays de départ : quelle différence ?',
            r: 'Ce graphique décrit des personnes parties du Sénégal, quelle que soit leur nationalité. À l’inverse, les chiffres de Frontex et du CILMI décrivent des Sénégalais, quel que soit le pays d’où ils sont partis.',
            voir: { label: 'Voir les Sénégalais sur la route', figure: 'fig-frontex-senegal' },
          },
        ],
        oral: [resume, othersLine, unknownLine].filter(Boolean).join(' '),
      });
    }

    // Hommes, femmes, enfants.
    const sexFrom = latestPublishedProfile(departures, departure.key, 'sexAge');
    if (sexFrom) {
      const fallback = sexFrom.key !== departure.key;
      const parts = sexFrom.sexAge.map((x) => `${x.value} % ${ofLabel(x.label)}`);
      const resume = `Parmi les personnes observées au départ du Sénégal en ${months(sexFrom.periode)} : ${list(parts)}.`;
      const history = model.sexAge
        .filter((p) => p.periode !== sexFrom.periode)
        .map(
          (p) =>
            `${cap(months(p.periode))} : ${list(p.segments.map((x) => `${x.value} % ${ofLabel(x.label)}`))}.`,
        );
      add({
        figure: 'fig-hommes-femmes-enfants',
        resume,
        chiffres: history,
        lecture: [
          '« Répartition » montre une seule période, en anneau : chaque couleur est une catégorie, le nombre au centre est le total de personnes de cette période.',
          '« Évolution » aligne toutes les périodes publiées pour les comparer.',
        ],
        limites: [
          ...(fallback
            ? [
                `Le bulletin de ${months(departure.periode)} ne publie pas cette répartition : le graphique montre celle de ${months(sexFrom.periode)}, avec son propre total.`,
              ]
            : []),
          'Les catégories sont celles de l’OIM. Les pourcentages portent sur les seules personnes pour lesquelles l’information a été relevée.',
          'Aucun nombre d’hommes, de femmes ou d’enfants n’est calculé à partir de ces pourcentages arrondis.',
        ],
        questions: [
          {
            q: 'Quelle est la proportion de femmes et d’enfants ?',
            r: `En ${months(sexFrom.periode)}, parmi les personnes observées au départ du Sénégal : ${list(parts)}. Ces parts changent d’un bulletin à l’autre et ne valent que pour les départs signalés à l’OIM.`,
          },
        ],
        oral: resume,
      });
    }
  }

  // ── 04 · Interceptions des autorités sénégalaises ──────────────────────────
  if (operations.persons.length) {
    const full = operations.persons.filter((p) => p.complete);
    const ongoing = operations.persons.find((p) => !p.complete) ?? null;
    const fullText = list(full.map((p) => `${n(p.value)} en ${p.year}`));
    const resume = ongoing
      ? `Les autorités sénégalaises ont recensé ${n(ongoing.value)} interceptions ${span(ongoing.obs.periode)}${full.length ? `, après ${fullText}` : ''}.`
      : `Les autorités sénégalaises ont recensé ${fullText} interceptions.`;
    const exceeds =
      ongoing && full.length && full.every((p) => ongoing.value > p.value)
        ? `L’année ${ongoing.year}, bien qu’incomplète, dépasse déjà le total de chacune des années entières publiées.`
        : '';
    const focus = operations.focus
      ? `${cap(span(operations.focus.obs.periode))}, ${n(operations.focus.value)} personnes ont été interceptées, soit ${pct0(operations.focus.sharePct)} du total recensé depuis le début de l’année.`
      : '';
    const origin = operations.origin
      ? `En ${operations.origin.year}, ${pct1(operations.origin.foreignPct)} des personnes interpellées étaient de nationalité étrangère (${n(operations.origin.foreigners.value)} sur ${n(operations.origin.total.value)}).`
      : '';
    const missingBoats = operations.boats.filter((b) => !b.point).map((b) => String(b.year));
    const hypothesis =
      'Une hausse des interceptions peut traduire davantage de tentatives de départ, des contrôles renforcés, ou les deux à la fois. Les chiffres seuls ne permettent pas de trancher.';
    add({
      figure: 'fig-operations',
      resume,
      chiffres: [exceeds, focus, origin].filter(Boolean),
      lecture: [
        'Une colonne par année.',
        ...(ongoing?.end
          ? [
              `La colonne hachurée est l’année en cours, arrêtée au ${cutoffLabel(ongoing.end)} : aucun pourcentage d’évolution n’est calculé avec une année entière.`,
            ]
          : []),
        'Les embarcations arraisonnées sont une autre unité : elles sont données à part, sous le graphique.',
      ],
      limites: [
        'Ce ne sont pas des personnes distinctes : aucune source ne dit si une personne interceptée plusieurs fois est comptée plusieurs fois.',
        'Ces chiffres ne s’ajoutent ni aux départs signalés par l’OIM, ni aux arrivées aux Canaries.',
        ...(operations.origin
          ? [
              `La part d’étrangers vaut pour les interpellations de ${operations.origin.year} seulement. La source ne dit pas la nationalité des autres personnes : rien ne permet d’écrire qu’elles sont toutes sénégalaises.`,
            ]
          : []),
        ...(missingBoats.length
          ? [
              `Embarcations arraisonnées en ${list(missingBoats)} : non disponible. Ce n’est pas un zéro.`,
            ]
          : []),
      ],
      questions: [
        {
          q: 'Comment interpréter la hausse des interceptions ?',
          r: `${hypothesis} C’est une hypothèse de lecture, pas une explication établie.`,
        },
        {
          q: 'Une interception, est-ce un départ empêché ?',
          r: 'Les sources ne définissent pas précisément le terme, et chacune garde son vocabulaire (« interceptions », « personnes interpellées », « personnes interceptées »). L’Observatoire reprend ces mots tels quels, sans les traduire en nombre de départs.',
        },
        {
          q: 'Que disent les autorités sénégalaises sur les causes des départs ?',
          r: 'Information non disponible ici : les publications reprises par l’Observatoire donnent des chiffres d’interception, pas une analyse des causes. L’Observatoire n’en avance aucune.',
        },
      ],
      oral: [resume, focus, hypothesis].filter(Boolean).join(' '),
    });
  }

  // ── 05 · Carte ─────────────────────────────────────────────────────────────
  const mapView = context.mapView ?? 'departs';
  if (mapView === 'departs' && departure) {
    const onCumul = (context.mapCumul ?? true) && cumul.periodes.length > 1;
    const places = onCumul ? cumul.places : departure.places;
    const persons = onCumul ? cumul.persons : departure.persons;
    const boats = onCumul ? cumul.boats : departure.boats;
    const when = onCumul ? cumulSpan : `en ${months(departure.periode)}`;
    const top = [...places].sort((a, b) => b.personnes - a.personnes).slice(0, 3);
    const unplaced = places.filter((p) => p.placement !== 'place').map((p) => p.nom);
    const probable = places.filter((p) => p.placement === 'place' && p.confiance === 'moyenne');
    if (places.length && persons !== null && boats !== null) {
      const resume = `Les bulletins de l’OIM signalent, ${when}, des départs depuis ${plural(places.length, 'localité')} du littoral sénégalais : ${n(persons)} personnes à bord de ${plural(boats, 'embarcation')}.`;
      const topLine = `Les localités les plus citées : ${list(top.map((p) => `${p.nom} (${n(p.personnes)} personnes)`))}.`;
      add({
        figure: 'fig-carte',
        resume,
        chiffres: [topLine],
        lecture: [
          'Chaque cercle est une localité de départ signalée. Plus le cercle est grand, plus le nombre de personnes est élevé.',
          ...(probable.length
            ? ['Un cercle en pointillé marque une localisation probable, à confirmer.']
            : []),
          'Touchez un cercle ou une ligne du classement pour lire le détail de la localité.',
        ],
        limites: [
          'Chaque repère marque le centre d’une localité, jamais une plage ni un point d’embarquement.',
          ...(unplaced.length
            ? [
                `${list(unplaced)} : localité non placée sur la carte, faute de position vérifiée. Elle reste comptée dans le classement et dans le total.`,
              ]
            : []),
          'Seuls les départs signalés dans les zones suivies par l’OIM apparaissent : une localité absente de la carte n’est pas une localité sans départ.',
        ],
        questions: [
          {
            q: 'Quels sont les principaux lieux de départ ?',
            r: `${topLine} Ce classement ne porte que sur les départs signalés à l’OIM ${when}.`,
          },
          {
            q: 'Pourquoi ma localité n’apparaît-elle pas ?',
            r: 'La carte ne montre que les localités citées par les bulletins de l’OIM repris ici. L’absence d’un repère signifie que la donnée n’existe pas dans ces bulletins, pas qu’aucun départ n’a eu lieu.',
          },
        ],
        oral: [
          resume,
          topLine,
          'Chaque repère marque le centre d’une localité, pas un point d’embarquement.',
        ].join(' '),
      });
    }
  } else if (mapView === 'route' && embarkation.length) {
    const resume = `Cette carte situe la route atlantique : les pays d’embarquement cités par l’OIM (${list(embarkation)}) et la destination, les îles Canaries.`;
    add({
      figure: 'fig-carte',
      resume,
      chiffres: [],
      lecture: ['Les pays cités sont colorés ; le Sénégal est mis en évidence.'],
      limites: [
        'Les courbes sont schématiques : elles relient un pays aux Canaries, sans représenter un itinéraire réel, un volume ni un point de navigation.',
      ],
      questions: [
        {
          q: 'Toutes les embarcations partent-elles du Sénégal ?',
          r: `Non. L’OIM cite plusieurs pays d’embarquement : ${list(embarkation)}.`,
        },
      ],
      oral: resume,
    });
  } else if (mapView === 'evenements') {
    const resume =
      'Cette carte situe les événements documentés par l’Observatoire : naufrages, disparitions et secours en mer, chacun avec ses sources.';
    add({
      figure: 'fig-carte',
      resume,
      chiffres: [],
      lecture: [
        'Chaque repère est un événement. Touchez-le pour lire sa date, son bilan et ouvrir sa fiche.',
      ],
      limites: [
        'Cette carte n’est pas exhaustive : elle ne montre que les événements vérifiés et publiés dans la chronologie.',
        'Le lieu indiqué peut être le lieu de départ, celui de l’incident ou la localité de résidence des personnes : la fiche le précise.',
        'Les bilans de ces événements ne s’ajoutent à aucun total officiel.',
      ],
      questions: [],
      oral: resume,
    });
  }

  return out;
}

/** « Hommes » → « d’hommes », « Femmes » → « de femmes », « Enfants » → « d’enfants ». */
function ofLabel(label: string): string {
  const word = label.toLowerCase();
  return /^[aeiouyhéè]/.test(word) ? `d’${word}` : `de ${word}`;
}
