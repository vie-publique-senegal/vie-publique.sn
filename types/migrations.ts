/**
 * Types de l'Observatoire des migrations (`/migrations`).
 * Doc : `docs/modules/migrations/observatoire-migrations.md`.
 *
 * Deux niveaux :
 *  - l'INSTANTANÉ (`MigrationsSnapshot`) : les données telles qu'elles sortent du
 *    classeur de référence, figées dans `app/assets/data/migrations/snapshot.json` ;
 *  - le MODÈLE (`MigrationsModel`) : ce que la page affiche, dérivé de l'instantané
 *    par `buildMigrationsModel()` (`shared/migrations.ts`).
 */

import type { StatPeriod, StatPublicationType } from '../shared/migrations-periods';

/**
 * Statut d'audit d'une valeur.
 *  - `verifie` : lue dans le document d'origine ;
 *  - `secondaire` : relayée par une source secondaire, à confirmer (encadré attribué) ;
 *  - `officiel-incomplet` : publiée sur un site officiel, rapport complet non obtenu.
 */
export type MigrationsAuditStatus = 'verifie' | 'secondaire' | 'officiel-incomplet';

/**
 * Référence d'une publication : ce qu'il faut pour CITER une source sous un
 * graphique. Les champs documentaires (description, couverture, catégorie…) vivent
 * dans la bibliothèque (`MigrationsLibraryDocument`), chargée par `/migrations/ressources`.
 */
export interface MigrationsSource {
  id: string;
  /** Organisme tel que cité (ex. « OIM Sénégal / DTM-DAMT »). */
  organisme: string;
  /** Regroupement par organisme producteur (ex. « OIM »). */
  groupe: string;
  publication: string;
  /** Période couverte par la publication. */
  periode: string | null;
  /** Nature de la publication (déclarée dans editorial.json, jamais déduite de la période). */
  typePublication: StatPublicationType | null;
  /** Année de référence d'un rapport annuel, même arrêté avant le 31 décembre. */
  anneeReference: number | null;
  /** Chiffres provisoires (année en cours, bilan intermédiaire). */
  provisoire: boolean;
  /** Précision publique propre à l'édition (périmètre, date d'arrêt), dite près du graphique. */
  note?: string | null;
  /** La même précision, détaillée, pour « Méthode ». */
  noteDetail?: string | null;
  /** Page d'origine (avec repère de page quand il existe). */
  url: string;
  /** Document de l'éditeur (PDF, fichier), s'il est distinct de la page d'origine. */
  urlDocument: string | null;
}

// ─── Bibliothèque documentaire (`/migrations/ressources`) ────────────────────
// Fichier `app/assets/data/migrations/bibliotheque.json`, produit par
// `npm run migrations:import`. N'est PAS chargé par le tableau de bord.

/** Un document de la bibliothèque : la référence de la source + ses champs documentaires. */
export interface MigrationsLibraryDocument extends MigrationsSource {
  /** Langue du document, si connue. */
  langue: string | null;
  /** Type de publication (filtre « Catégorie »). */
  categorie: string | null;
  /** Nature des données publiées, en clair. */
  nature: string | null;
  /** Ce que contient le document, en une ou deux phrases. */
  description: string | null;
  /** Limites à connaître avant de citer ce document. */
  limites: string | null;
  /** Date de publication telle qu'attestée (« Décembre 2024 »), sinon `null` : jamais devinée. */
  publieLe: string | null;
  /** Clé de tri AAAA-MM : date de publication si connue, sinon fin de la période couverte. */
  tri: string;
  /** Années couvertes (filtre « Année »). */
  annees: number[];
  /** Indicateurs de l'Observatoire tirés de ce document. */
  indicateurs: string[];
  /** Le document a été effectivement téléchargé et ouvert par la rédaction. */
  recupere: boolean;
  /** Première page du document (image locale), seulement s'il a été récupéré. */
  couverture: string | null;
  /**
   * Autres documents du catalogue où les mêmes chiffres se lisent (dépêche qui reprend
   * un bilan officiel, par exemple). La référence d'origine reste le document lui-même.
   */
  alternatives: string[];
  /** Citation demandée par l'éditeur, telle quelle, si elle est publiée. */
  citation: string | null;
}

/** Un organisme producteur de données (catalogue des sources). */
export interface MigrationsOrganisation {
  /** Identifiant d'ancre : `/migrations/ressources#source-<id>`. */
  id: string;
  /** Valeur de `groupe` des sources rattachées. */
  groupe: string;
  nom: string;
  sigle: string | null;
  description: string;
  /** Nature des données produites. */
  donnees: string;
  perimetre: string;
  /** Fréquence de publication ; `null` = non connue (jamais supposée). */
  frequence: string | null;
  limites: string;
  site: { libelle: string; url: string };
  /** Indicateurs de l'Observatoire alimentés par cet organisme (dérivés des observations). */
  indicateurs: string[];
  /** Graphiques du tableau de bord alimentés par cet organisme. */
  figures: { ancre: string; libelle: string }[];
  /** Identifiants des documents associés. */
  documents: string[];
}

/** Une entrée du glossaire : sigle ou notion. */
export interface MigrationsGlossaryEntry {
  /** Identifiant d'ancre : `/migrations/ressources#glossaire-<id>`. */
  id: string;
  terme: string;
  /** Développé du sigle (« Organisation internationale pour les migrations »), si c'en est un. */
  developpe: string | null;
  definition: string;
}

export interface MigrationsLibrary {
  dateConsolidation: string;
  documents: MigrationsLibraryDocument[];
  organismes: MigrationsOrganisation[];
  glossaire: MigrationsGlossaryEntry[];
}

export interface MigrationsObservation {
  vue: string;
  indicateur: string;
  segment: string;
  periode: string;
  /** `null` = donnée qualitative ou absente — jamais confondue avec zéro. */
  valeur: number | null;
  unite: string | null;
  perimetre: string;
  idSource: string;
  audit: MigrationsAuditStatus;
  /** Libellé public du statut, lisible sans la couleur. */
  auditLibelle: string;
  /** Page du document ou autre repère. */
  repere: string;
}

/**
 * État d'une valeur. Quatre cas à ne jamais confondre :
 *   - `observe`      : valeur publiée et retenue (un zéro observé en fait partie) ;
 *   - `provisoire`   : valeur publiée, retenue, mais annoncée comme révisable ;
 *   - `a_confirmer`  : valeur publiée mais contredite ou douteuse — conservée dans
 *                      les données, NON affichée ni additionnée tant qu'elle n'est pas confirmée ;
 *   - `indisponible` : aucune valeur publiée.
 */
export type MigrationsValueStatus = 'observe' | 'provisoire' | 'a_confirmer' | 'indisponible';

/**
 * Décision éditoriale sur UN mois d'une série, saisie dans `editorial.json`
 * (jamais déduite : un zéro n'est pas mis en doute automatiquement). La valeur
 * brute reste intacte dans `mois`.
 */
export interface MigrationsMonthFlag {
  /** Mois concerné (AAAA-MM). */
  mois: string;
  statut: Exclude<MigrationsValueStatus, 'observe'>;
  /** Raison, publiable. */
  motif: string;
  /** Sources qui fondent la décision (identifiants du catalogue). */
  references: string[];
  /** Date de la décision (AAAA-MM-JJ). */
  decideLe: string;
  /** Quand la décision doit être réexaminée. */
  reexamen: string;
}

export interface MigrationsFrontexComplement {
  idSource: string;
  /** Date d'édition du fichier (AAAA-MM-JJ). */
  edition: string;
  route: string;
  frontiere: string;
  nationalite: string;
  unite: string;
  /** Repère dans le fichier d'origine (onglet + ligne). */
  repere: string;
  /**
   * Détections mensuelles par année, de janvier à décembre, LIMITÉES AUX MOIS
   * PUBLIÉS : la dernière année peut compter moins de 12 valeurs. Un zéro est une
   * valeur publiée ; un mois absent n'est pas un zéro.
   */
  mois: Record<string, number[]>;
  /** Dernier mois publié (AAAA-MM). */
  dernierMois: string;
  /** Décisions éditoriales mois par mois (valeurs brutes inchangées dans `mois`). */
  statuts: MigrationsMonthFlag[];
}

/** Un lieu de départ transcrit de la carte d'un bulletin OIM. */
export interface MigrationsPlace {
  /** Toponyme tel que transcrit de la carte. */
  lieu: string;
  /** Nom affiché. */
  nom: string;
  pirogues: number;
  personnes: number;
  /** `suspendu` : toponyme non identifié avec certitude → tableau seulement, pas de repère. */
  placement: 'place' | 'suspendu';
  /**
   * Confiance de la géolocalisation : `elevee` (correspondance unique, graphie attestée),
   * `moyenne` (repère « localisation probable »), `faible` (non placé).
   */
  confiance: MigrationsGeoConfidence;
  region: string | null;
  departement: string | null;
  commune: string | null;
  /** Sources de géolocalisation (référentiels ouverts), en clair. */
  references: string[];
  note: string | null;
}

export type MigrationsGeoConfidence = 'elevee' | 'moyenne' | 'faible';

/** Un lieu de départ cumulé sur plusieurs bulletins compatibles (périodes disjointes). */
export interface MigrationsPlaceTotal extends MigrationsPlace {
  /** Détail par période, dans l'ordre chronologique. */
  parPeriode: { periode: string; idSource: string; pirogues: number; personnes: number }[];
}

/** Part des personnes (ou embarcations) recensées que la carte représente. */
export interface MigrationsCoverage {
  total: number;
  /** Lieux placés avec une confiance élevée. */
  confirme: number;
  /** Lieux placés avec une confiance moyenne (« localisation probable »). */
  probable: number;
  /** Lieux non placés : comptés dans le total, absents de la carte. */
  nonPlace: number;
}

/** Chiffres clés de l'ouverture pour une période au choix. */
export interface MigrationsHeadline {
  /** Clé d'URL (`2026`, `2025`…). */
  key: string;
  year: number;
  /** Année en cours : cumuls partiels, périodes différentes selon l'organisme. */
  provisional: boolean;
  arrivals: MigrationsHeadlineFigure | null;
  toll: MigrationsHeadlineFigure | null;
  /** Évolution des arrivées par rapport à la période COMPARABLE (jamais partiel vs complet). */
  change: { pct: number; basis: string } | null;
  /** Pourquoi l'évolution n'est pas calculée, le cas échéant. */
  changeMissing: string | null;
  /** Embarcations arrivées sur la même période que `arrivals`, si publiées. */
  boats: number | null;
}

export interface MigrationsHeadlineFigure {
  value: number;
  /** Période couverte, en clair (« du 1er janvier au 30 novembre 2026 », « année complète »). */
  periode: string;
  /** Période à afficher près du chiffre (« Année 2025 », « Bilan annuel 2025 », « Janv. – nov. 2026 »). */
  periodeCourte: string;
  /** Organisme, en clair. */
  source: string;
  idSource: string;
}

export interface MigrationsPlacesPeriod {
  idSource: string;
  periode: string;
  lieux: MigrationsPlace[];
}

export interface MigrationsPlacesMaps {
  /** Repère dans les bulletins (ex. « Carte 1, page 1 de chaque bulletin »). */
  repere: string;
  /** Attribution des positions géographiques. */
  attribution: string;
  periodes: MigrationsPlacesPeriod[];
}

/**
 * Valeur publiée avec son qualificatif : `>` = « plus de » dans la source. Le seuil
 * n'est jamais arrondi ni transformé en valeur exacte.
 */
export interface MigrationsBoundedValue {
  operateur: '>' | '=';
  valeur: number;
}

/** Une catégorie d'événements d'un bulletin OIM (clé stable, libellé de la source, nombre). */
export interface MigrationsOimEventCategory {
  cle: 'incident' | 'recrutement' | 'depart' | 'passageHauteMer' | 'construction';
  libelle: string;
  nombre: number;
}

/**
 * Ce qu'un bulletin OIM (DAMT) publie EN PLUS des départs : catégories d'événements,
 * incidents, passages en haute mer, recrutements, arrivées citées. Conservé pour
 * contrôle et évolution ultérieure ; rien ne s'additionne aux départs signalés, aux
 * chiffres des autorités sénégalaises ni aux séries espagnoles.
 */
export interface MigrationsOimComplement {
  idSource: string;
  /** Même libellé que la période des départs du bulletin. */
  periode: string;
  repere: string;
  /** Points focaux communautaires actifs sur la période. */
  pointsFocaux: number | null;
  couverture: 'partielle';
  /** Étendue du littoral couvert, mot de la source (« De Saint-Louis à Ziguinchor »). */
  couvertureLibelle: string | null;
  evenements: { total: number; categories: MigrationsOimEventCategory[] };
  /**
   * Incidents : `interceptions` et `personnesInterceptees` en sont un SOUS-ENSEMBLE ;
   * `personnesTraverseeEchouee` = personnes à bord de pirogues qui ont échoué la
   * traversée — ni décédées, ni disparues.
   */
  incidents: {
    evenements: number;
    personnes: number;
    interceptions: number;
    personnesInterceptees: number;
    personnesTraverseeEchouee: number;
  } | null;
  /** Pirogues aperçues en haute mer : distinctes des départs signalés. */
  passagesHauteMer: { embarcations: number; personnes: number } | null;
  recrutement: { evenements: number; personnes: MigrationsBoundedValue } | null;
  /** « Impliqués dans des préparatifs de départ » (recrutements et interceptions). */
  preparatifsDepart: { personnes: MigrationsBoundedValue } | null;
  /**
   * Agrégat publié : départs signalés + pirogues aperçues en haute mer. Ce n'est
   * PAS un nombre de départs.
   */
  departsEtPassages: { personnes: number } | null;
  /** Arrivées aux Canaries citées par le bulletin : contexte, jamais une série. */
  arriveesCanaries: {
    source: string;
    perimetre: string;
    valeurs: { periode: string; valeur: number }[];
    variationPublieePct: number | null;
  } | null;
  /** Ventilations publiées par le bulletin (`false` = non publiée, jamais zéro). */
  profils: { nationalite: boolean; sexe: boolean; age: boolean };
}

export interface MigrationsSigle {
  sigle: string;
  definition: string;
}

export interface MigrationsSnapshot {
  /** Date de consolidation du classeur (AAAA-MM-JJ) — distincte des périodes observées. */
  dateConsolidation: string;
  sources: MigrationsSource[];
  observations: MigrationsObservation[];
  frontex: MigrationsFrontexComplement;
  /** Ventilation géographique des départs signalés (elle détaille les totaux, sans s'y ajouter). */
  cartesOIM: MigrationsPlacesMaps;
  /** Compléments des bulletins OIM (événements, incidents…) : contrôle, aucune série. */
  complementsOIM: MigrationsOimComplement[];
  /** Cumuls officiels de fin de mois des arrivées aux Canaries (toutes nationalités). */
  arriveesMensuelles?: MigrationsMonthlyCumuls;
  /** Détections annuelles par nationalité, route ouest-africaine (Frontex). */
  frontexNationalites?: MigrationsDetectionTable;
  /** Détections annuelles par route et type de frontière (Frontex) : comparaison, hors parcours principal. */
  frontexRoutes?: MigrationsDetectionTable;
  /** Décès et disparitions par zone de départ sur la route atlantique (Caminando Fronteras). */
  bilanZonesDepart?: MigrationsTollZoneTable;
  /** Départs signalés au Sénégal, bulletins OIM de 2020 à 2023 : série à part des bulletins récents. */
  departsHistoriqueOIM?: MigrationsDepartureHistoryTable;
  sigles: MigrationsSigle[];
}

/**
 * Cumul officiel des arrivées depuis le 1er janvier, relevé à la fin d'un mois dans un
 * bulletin du ministère espagnol de l'Intérieur. Un mois sans bulletin n'a PAS de ligne :
 * une donnée absente n'est jamais un zéro.
 */
export interface MigrationsMonthlyCumul {
  annee: number;
  /** 1 = janvier … 12 = décembre */
  mois: number;
  cumul: number;
  idSource: string;
  /** Bulletin où le cumul a été relevé */
  url: string;
}

export interface MigrationsMonthlyCumuls {
  indicateur: string;
  segment: string;
  unite: string;
  perimetre: string;
  repere: string;
  /** Comment une valeur mensuelle est obtenue (différence de deux cumuls successifs). */
  methode: string;
  /** Date du dernier contrôle de la série (AAAA-MM-JJ) */
  controleLe: string;
  cumuls: MigrationsMonthlyCumul[];
}

// ─── Modèle d'affichage ──────────────────────────────────────────────────────

/** Une valeur affichée, avec l'observation dont elle vient (source, repère, statut). */
export interface MigrationsValue {
  value: number;
  obs: MigrationsObservation;
}

export interface MigrationsYearValue extends MigrationsValue {
  year: number;
}

/** Une année de la série mensuelle des arrivées. */
export interface MigrationsMonthlyArrivalsYear {
  year: number;
  /** 12 entrées ; `null` = mois sans bulletin (jamais zéro). */
  months: (number | null)[];
  /** Nombre de mois publiés, depuis janvier. */
  published: number;
  /** Cumul officiel au dernier mois publié. */
  total: number;
}

/** Part d'un ou de plusieurs mois dans le cumul de l'année, en % non arrondi. */
export interface MigrationsMonthlyShare {
  /** Indices de mois (0 = janvier), dans l'ordre du calendrier. */
  months: number[];
  value: number;
  pct: number;
}

/** Arrivées mensuelles aux Canaries, toutes nationalités : différences de cumuls officiels. */
export interface MigrationsMonthlyArrivals {
  years: MigrationsMonthlyArrivalsYear[];
  /** Plus forte valeur mensuelle (échelle commune aux deux années). */
  max: number;
  /** Concentration de la dernière année : mois le plus fort, et les deux plus forts. */
  concentration: {
    year: number;
    /** Nombre de mois couverts par le cumul (11 = janvier à novembre). */
    published: number;
    total: number;
    peak: MigrationsMonthlyShare;
    topTwo: MigrationsMonthlyShare;
  } | null;
}

export interface MigrationsArrivals {
  /** Années COMPLÈTES, par ordre chronologique. */
  years: MigrationsYearValue[];
  latest: MigrationsYearValue | null;
  previous: MigrationsYearValue | null;
  /** Variation de `latest` par rapport à `previous`, en % non arrondi. */
  changePct: number | null;
  /** Cumul partiel à date égale (ex. 1er janvier – 30 novembre). */
  partial: {
    /** Libellé long de la période sans l'année (« du 1er janvier au 30 novembre »). */
    rangeLabel: string;
    persons: MigrationsYearValue[];
    boats: MigrationsYearValue[];
    /** Variation des personnes, dernière année vs précédente, en % non arrondi. */
    changePct: number | null;
  } | null;
}

/** Deux mesures des arrivées de Sénégalais pour une même année — jamais additionnées. */
export interface MigrationsSenegaleseYear {
  year: number;
  /** Ressortissants annoncés par le CILMI (via l'APS). */
  cilmi: MigrationsValue | null;
  /** Détections Frontex sur l'année entière. */
  frontexTotal: number | null;
  /** Détections Frontex de janvier à novembre. */
  frontexJanNov: number | null;
  /** Détections Frontex de décembre. */
  frontexDec: number | null;
}

export interface MigrationsTollPeriod {
  periode: string;
  /** Libellé long (« du 1er janvier au 15 décembre 2024 ») : méthodologie, sources. */
  label: string;
  /** Libellé d'affichage (« 2024 », « Janv. – mai 2026 ») : titres, axes, légendes. */
  shortLabel: string;
  /** Période lue : année de référence, type de publication, bornes, statut. */
  period: StatPeriod;
  year: number;
  /** Bilan intermédiaire (ex. cinq premiers mois) : présenté à part des bilans annuels. */
  partial: boolean;
  total: MigrationsValue | null;
  atlantic: MigrationsValue | null;
  /** Autres routes vers l'Espagne = total − route atlantique (calculé, jamais publié tel quel). */
  others: number | null;
}

/**
 * Décès et disparitions documentés par l'OIM (Missing Migrants Project) sur la route
 * atlantique. Série INDÉPENDANTE de celle de Caminando Fronteras : méthodes différentes,
 * jamais additionnées, jamais substituées l'une à l'autre.
 */
export interface MigrationsTollMmp {
  /** Années entières, par ordre chronologique. */
  years: MigrationsYearValue[];
  /** Dernier cumul publié de l'année en cours, avec sa date d'arrêt (AAAA-MM-JJ). */
  ongoing: (MigrationsYearValue & { end: string }) | null;
  /** Cumuls antérieurs de l'année en cours : conservés au tableau, jamais tracés. */
  history: MigrationsValue[];
}

export interface MigrationsShareItem {
  label: string;
  value: number;
  /** Modalité « non renseignée » : en gris, toujours en dernier. */
  unknown: boolean;
  obs: MigrationsObservation;
}

export interface MigrationsDeparturePeriod {
  /** Clé stable pour les filtres et l'URL (ex. `avril-mai-2026`). */
  key: string;
  periode: string;
  idSource: string;
  persons: number | null;
  boats: number | null;
  /**
   * `true` : le bulletin ne publie pas de total dans l'instantané ; les valeurs
   * sont la somme des lieux de sa carte.
   */
  totalsFromMap: boolean;
  /** Lignes d'origine des totaux (tableau, CSV, source). */
  rows: MigrationsDataRow[];
  /** Vide si aucune ventilation cohérente n'est publiée pour la période. */
  nationalities: MigrationsShareItem[];
  /** Hommes / femmes / enfants de la même période, si publiés. */
  sexAge: MigrationsShareItem[];
  places: MigrationsPlace[];
}

export interface MigrationsFrontexYear {
  year: number;
  /**
   * 12 cases : valeur RETENUE (zéro observé compris) ou `null` si le mois n'est pas
   * publié ou si sa valeur est à confirmer. Voir `statuses` pour distinguer.
   */
  months: (number | null)[];
  /** État de chacun des 12 mois. */
  statuses: MigrationsValueStatus[];
  /** Somme des valeurs retenues. */
  total: number;
  /** Les 12 mois ont une valeur retenue. */
  complete: boolean;
}

export interface MigrationsSexAgePeriod {
  periode: string;
  /** Segments dans l'ordre de la source (Hommes, Femmes, Enfants). */
  segments: MigrationsShareItem[];
}

/** Une année de la série des opérations des autorités sénégalaises. */
export interface MigrationsOperationYear extends MigrationsValue {
  year: number;
  /** Année entière selon la source. Sinon la valeur est un cumul arrêté en cours d'année. */
  complete: boolean;
  /** Dernier jour couvert (AAAA-MM-JJ) d'un cumul ; `null` pour une année entière. */
  end: string | null;
  /** Autres sources qui donnent la même valeur pour la même année (jamais additionnées). */
  confirmations: MigrationsObservation[];
}

/**
 * Opérations des autorités sénégalaises (interceptions, embarcations arraisonnées).
 * Une autre mesure que les départs signalés, les sauvetages ou les arrivées :
 * rien ici ne s'additionne avec eux.
 */
export interface MigrationsOperations {
  /** Interceptions par année, ordre chronologique ; une seule valeur par année. */
  persons: MigrationsOperationYear[];
  /** Embarcations arraisonnées, pour les mêmes années ; `point: null` = non publié. */
  boats: { year: number; point: MigrationsOperationYear | null }[];
  /**
   * Sous-période publiée d'un cumul (mêmes source et date d'arrêt) : sa part du
   * cumul est calculée, jamais saisie.
   */
  focus: (MigrationsValue & { of: MigrationsOperationYear; sharePct: number }) | null;
  /**
   * Étrangers parmi les personnes d'une année (sous-ensemble publié). `others` est le
   * solde, calculé : la source ne dit pas la nationalité de ces autres personnes.
   */
  origin: {
    year: number;
    total: MigrationsOperationYear;
    foreigners: MigrationsValue;
    others: number;
    foreignPct: number;
  } | null;
}

export interface MigrationsModel {
  dateConsolidation: string;
  arrivals: MigrationsArrivals;
  /** Série mensuelle des arrivées (absente si l'instantané ne la porte pas). */
  monthlyArrivals: MigrationsMonthlyArrivals | null;
  senegalese: MigrationsSenegaleseYear[];
  toll: MigrationsTollPeriod[];
  /** Série OIM / Missing Migrants Project (route atlantique), distincte de `toll`. */
  tollMmp: MigrationsTollMmp;
  departures: MigrationsDeparturePeriod[];
  sexAge: MigrationsSexAgePeriod[];
  operations: MigrationsOperations;
  /** Pays d'embarquement cités (ligne qualitative de la carte). */
  embarkation: { countries: string[]; obs: MigrationsObservation } | null;
  frontex: {
    years: MigrationsFrontexYear[];
    /** Plus forte valeur mensuelle de la série (échelle commune). */
    max: number;
    /** Dernier mois dont la valeur est RETENUE, en clair (« septembre 2026 »). */
    lastMonthLabel: string;
  };
  /** Détections annuelles par nationalité sur la route ouest-africaine (`null` si non importées). */
  frontexNationalities: MigrationsDetectionSet | null;
  /** Détections annuelles par route Frontex : jamais des pays d'embarquement. */
  frontexRoutes: MigrationsDetectionSet | null;
  /** Bilan humain par zone de départ : bilans annuels et bilans janvier – mai, jamais mêlés. */
  tollZones: { annual: MigrationsTollZoneYear[]; janMay: MigrationsTollZoneYear[] } | null;
  /** Départs signalés de 2020 à 2023 : jamais versés dans `departures` (carte, profils, cumul). */
  departuresHistory: MigrationsDepartureHistory | null;
  /** Chiffres clés de l'ouverture, de la période la plus récente à la plus ancienne. */
  headlines: MigrationsHeadline[];
  /** Cumul des lieux de départ sur les bulletins compatibles, et périodes retenues. */
  placesCumul: {
    periodes: string[];
    persons: number;
    boats: number;
    places: MigrationsPlaceTotal[];
  };
  /** Sources effectivement utilisées par la page. */
  sources: MigrationsSource[];
}

/** Une ligne de tableau / d'export CSV sous une figure. */
export interface MigrationsDataRow {
  indicateur: string;
  segment: string;
  periode: string;
  valeur: number | null;
  unite: string | null;
  perimetre: string;
  idSource: string;
  repere: string;
  statut: string;
  /** Lien propre à la ligne (bulletin du mois) : remplace celui de la source dans le CSV. */
  url?: string;
  /**
   * Organisme et publication d'une ligne dont la source n'est pas au catalogue
   * (zone documentée par une dépêche, par exemple) : lus à défaut de `idSource`.
   */
  organisme?: string;
  publication?: string;
  /**
   * Place de la ligne quand plusieurs se recoupent : valeur retenue, confirmation d'une
   * autre source, sous-ensemble d'une autre ligne. Sert à ne rien compter deux fois.
   */
  lecture?: string;
}

/** Contenus Directus liés (section « Ressources »). */
export interface MigrationsRelatedItem {
  id: number;
  title: string;
  /** Lien interne vers la page du contenu. */
  to: string;
  date: string | null;
  /** Rubrique ou type de document. */
  kind: string;
  cover: string | null;
  /** Début du texte, nettoyé (articles seulement). */
  excerpt: string | null;
}

export interface MigrationsRelatedContent {
  articles: MigrationsRelatedItem[];
  documents: MigrationsRelatedItem[];
}

/**
 * Photographie éditoriale. Aucune image n'est publiée sans crédit ni texte
 * alternatif ; une image générée n'est jamais présentée comme un fait réel.
 */
export interface MigrationsPhoto {
  /** Chemin public (`/migrations-media/photos/…`), adresse complète ou identifiant de fichier du CMS. */
  src: string;
  alt: string;
  credit: string;
  legende?: string | null;
  /** Publication ou fonds d'où vient l'image, et son adresse. */
  source?: string | null;
  sourceUrl?: string | null;
  width?: number | null;
  height?: number | null;
}

// ─── Contenus éditoriaux : événements et portraits (V2) ──────────────────────
// Seuls les champs PUBLICS figurent ici. Les données de travail (contacts des
// familles, preuves d'accord, notes) n'ont pas de type : elles ne doivent jamais
// entrer dans le dépôt ni dans un fichier servi au navigateur.

/** Ce que désigne le lieu rattaché à un événement. */
/**
 * À ne jamais confondre : lieu de départ, lieu des dernières nouvelles, lieu de
 * l'incident (ou du secours), localité de résidence des personnes concernées.
 */
export type MigrationsPlaceNature = 'depart' | 'dernieres-nouvelles' | 'incident' | 'residence';

export type MigrationsFigureStatus = 'confirme' | 'provisoire' | 'inconnu';

export interface MigrationsEventFigure {
  /** Rôle du chiffre (ordre et libellé d'affichage stables). */
  cle: 'embarcations' | 'a-bord' | 'secourus' | 'deces' | 'disparus' | 'autre';
  libelle: string;
  /** `null` = inconnu. Jamais déduit par soustraction. */
  valeur: number | null;
  statut: MigrationsFigureStatus;
}

export interface MigrationsEventSource {
  titre: string;
  media: string;
  url: string;
  date: string | null;
}

/** Révision d'un bilan : l'ancien chiffre reste visible, daté et sourcé. */
export interface MigrationsEventRevision {
  date: string;
  libelle: string;
  valeur: number | null;
  source: string;
}

export interface MigrationsEventPhoto {
  src: string;
  credit: string;
  alt: string;
  legende: string | null;
  /**
   * `true` : l'image montre le LIEU, pas l'événement. La mention « Photo
   * d'illustration » est alors toujours affichée avec le crédit.
   */
  illustration: boolean;
  /** Fonds d'où vient l'image et sa licence (« Wikimedia Commons, CC BY-SA 4.0 »), et son adresse. */
  source: string | null;
  sourceUrl: string | null;
}

export interface MigrationsEventVideo {
  titre: string;
  /** Identifiant YouTube : la vidéo n'est chargée qu'au clic. */
  youtubeId: string;
  url: string;
}

export interface MigrationsEvent {
  id: string;
  /** Adresse stable de la fiche : `/migrations/evenements/<slug>`. */
  slug: string;
  /**
   * `true` : fiche non validée par la rédaction. N'existe que sur le serveur de
   * développement (prévisualisation) : jamais dans le fichier public ni dans le build.
   */
  brouillon: boolean;
  titre: string;
  /** Nature du fait, en clair (« Naufrage », « Secours en mer »…). */
  type: string | null;
  resume: string;
  /** Récit documenté, en paragraphes (facultatif : le résumé suffit pour un fait bref). */
  recitTexte: string[];
  /** Date du fait (AAAA-MM-JJ) : sert au classement. */
  dateFait: string;
  /** Précision en clair quand la date est une période ou une attribution. */
  dateLibelle: string | null;
  /** Date du dernier bilan vérifié. */
  dateMaj: string;
  /** Date de première publication de la fiche (AAAA-MM-JJ). */
  datePublication: string | null;
  /** À qui le bilan est attribué (autorité, média). */
  attribution: string | null;
  lieu: {
    nom: string;
    nature: MigrationsPlaceNature;
    /** Clé d'un lieu PLACÉ de lieux.json ; absent = pas de position publique fiable. */
    cle: string | null;
  };
  chiffres: MigrationsEventFigure[];
  revisions: MigrationsEventRevision[];
  /** Articles qui couvrent l'événement (un événement ≠ un article). */
  sources: MigrationsEventSource[];
  photo: MigrationsEventPhoto | null;
  /** Photographies supplémentaires de la fiche. */
  photos: MigrationsEventPhoto[];
  videos: MigrationsEventVideo[];
  /** Articles de Vie-Publique.sn sur le même fait : ils gardent leur adresse d'origine. */
  articles: { titre: string; to: string }[];
  /** Identifiants d'événements liés (même embarcation, même localité…). */
  lies: string[];
  /** Lien interne vers un récit publié, s'il existe. */
  recit: string | null;
  aLaUne: boolean;
}

/**
 * `signale` = signalement repris tel quel, daté : la personne a été signalée sans
 * nouvelles à une date donnée, sans que sa situation d'aujourd'hui soit affirmée.
 */
export type MigrationsPortraitStatus = 'disparu' | 'decede' | 'retrouve' | 'signale';
/**
 * Situation d'une fiche : vérifiée (publique) ou `a-verifier` — valeur réservée à la
 * prévisualisation privée locale, jamais acceptée par `toPublicPortraits`.
 */
export type MigrationsPortraitSituation = MigrationsPortraitStatus | 'a-verifier';

export type MigrationsPortraitLinkType = 'publication' | 'reportage' | 'article' | 'video';

export interface MigrationsPortraitLink {
  /** `publication` = publication d'origine du journaliste ; `video` = témoignage filmé. */
  type: MigrationsPortraitLinkType;
  titre: string;
  media: string | null;
  url: string;
}

export interface MigrationsPortrait {
  id: string;
  /** Adresse de la fiche : /migrations/visages/<slug>. */
  slug: string;
  /** Nom d'affichage autorisé par la famille. */
  nomPublic: string;
  /** Une disparition n'est pas un décès : le statut est toujours explicite. */
  statut: MigrationsPortraitSituation;
  /** Âge au moment du signalement, tel que validé (« 35 ans », « la vingtaine »). */
  age: string | null;
  /** Date ou année des dernières nouvelles, telle que validée (« 2024 », « mars 2025 »). Vide si inconnue. */
  dernieresNouvelles: string;
  /** Mois du signalement public (« octobre 2024 ») — requis pour le statut `signale`. */
  signalement: string | null;
  annee: number | null;
  /** Localité d'ORIGINE (résidence), seulement si validée — distincte du lieu de départ. */
  localite: string | null;
  /** Date du départ, telle que validée. */
  departDate: string | null;
  /** Localité du DÉPART, seulement si validée. */
  departLieu: string | null;
  /** Récit validé ; vide quand aucun n'a été rédigé (la fiche ne montre alors que les faits). */
  recit: string;
  /** Fil des informations disponibles, du plus ancien au plus récent. */
  chronologie: { date: string; texte: string }[];
  /**
   * `indexable: false` = la photographie n'est pas proposée aux moteurs d'images
   * (`X-Robots-Tag: noindex`, absente du sitemap et des données structurées).
   */
  photo: { src: string; credit: string; indexable?: false } | null;
  /** Témoignages vidéo, reportages, publications d'origine, articles complémentaires. */
  liens: MigrationsPortraitLink[];
  sourcePublique: { titre: string; url: string } | null;
  /** Date de dernière vérification (AAAA-MM-JJ). */
  miseAJour: string;
  evenementId: string | null;
  /**
   * `false` = fiche publiée mais non proposée aux moteurs (`noindex`, hors sitemap).
   * Absent = indexable : seule l'exception est écrite.
   */
  indexable?: false;
}

/**
 * Carte d'un portrait : ce qu'il faut pour la galerie, l'annuaire et les renvois
 * (carte, chronologie). Ni récit, ni chronologie, ni liens : ceux-ci ne sont
 * chargés que par la fiche.
 */
export type MigrationsPortraitCard = Pick<
  MigrationsPortrait,
  | 'id'
  | 'slug'
  | 'nomPublic'
  | 'statut'
  | 'age'
  | 'dernieresNouvelles'
  | 'signalement'
  | 'annee'
  | 'localite'
  | 'departLieu'
  | 'photo'
  | 'evenementId'
  | 'miseAJour'
  | 'indexable'
>;

/** Entrée de la sélection éditoriale du bandeau des visages (`visages-accueil.json`). */
export interface MigrationsFeaturedChoice {
  slug: string;
  /** Prénom d'affichage court, saisi à la main (prénoms composés entiers). */
  prenom?: string;
  /** Position du recadrage (`object-position`), si le visage n'est pas en haut de l'image. */
  cadrage?: string;
}

/** Portrait du bandeau des visages : le strict nécessaire pour une vignette et son lien. */
export interface MigrationsFeaturedPortrait {
  slug: string;
  /** Nom complet : nom accessible du lien et texte alternatif. */
  nomPublic: string;
  /** Prénom d'affichage ; à défaut, le nom public complet (jamais découpé automatiquement). */
  prenom: string;
  /** Âge, seulement s'il est court (« 35 ans ») ; `null` pour « la trentaine ». */
  age: string | null;
  src: string;
  /** Vignette allégée (`<slug>-360.jpg`), pour les photographies de la section. */
  mini: string | null;
  cadrage: string;
}

// ─── Territoires : zones documentées hors des cartes chiffrées de l'OIM ───

/**
 * Ce qu'une source dit d'une localité. Sept natures, jamais confondues : un lieu de
 * secours ne prouve pas un lieu de départ, une localité de résidence non plus.
 */
export type MigrationsTerritoryNature =
  /** Citée comme zone de départ par une institution, sans fait daté précis. */
  | 'zone-citee'
  /** Départ d'une embarcation, dit explicitement par la source. */
  | 'depart'
  /** Tentative déjouée à terre : interpellation de candidats avant l'embarquement. */
  | 'preparatifs'
  /** Interception ou secours en mer au large de la localité (ne dit rien du lieu de départ). */
  | 'secours'
  /** Naufrage ou chavirement au large de la localité. */
  | 'naufrage'
  /** Localité de résidence des personnes concernées. */
  | 'residence'
  /** Constat d'un reportage de terrain. */
  | 'terrain';

/** Qui parle : sert à dire le niveau de fiabilité, jamais à hiérarchiser les localités. */
export type MigrationsTerritorySourceType =
  | 'organisation'
  | 'officielle'
  | 'agence'
  | 'presse'
  | 'terrain';

export interface MigrationsTerritoryObservation {
  nature: MigrationsTerritoryNature;
  /** Date du fait ou de la période (`AAAA`, `AAAA-MM` ou `AAAA-MM-JJ`), pour le tri. */
  date: string;
  /** Date telle qu'on l'affiche (« 15 décembre 2026 », « Février – mai 2026 »). */
  dateLibelle: string;
  /** Ce que dit la source, chiffres compris : du texte, jamais une valeur additionnable. */
  texte: string;
  /** Ce que la source ne dit pas, ou ce qui interdit d'aller plus loin. */
  limites: string | null;
  source: {
    type: MigrationsTerritorySourceType;
    organisme: string;
    titre: string;
    url: string;
    /** Date de publication (`AAAA-MM-JJ`), `null` si elle n'est pas attestée. */
    publieLe: string | null;
  };
}

/** Une localité documentée par d'autres sources que la carte chiffrée d'un bulletin OIM. */
export interface MigrationsTerritory {
  /** Clé du repère dans le référentiel des lieux (`lieux.json`), donc sur le fond de carte. */
  cle: string;
  nom: string;
  region: string | null;
  departement: string | null;
  commune: string | null;
  confiance: MigrationsGeoConfidence;
  /** Du plus récent au plus ancien. */
  observations: MigrationsTerritoryObservation[];
}

export interface MigrationsTerritories {
  /** Date du dernier contrôle des sources (`AAAA-MM-JJ`). */
  controleLe: string;
  territoires: MigrationsTerritory[];
}

// ─── Séries intégrées le 21/12/2026 ──────────────────────────────────────────

/** Année en cours d'un tableau annuel de détections : cumul sur les seuls mois retenus. */
export interface MigrationsDetectionPartial {
  annee: number;
  /** Libellé de la colonne dans le classeur (« 2026 janv.–sept. »). */
  libelle: string;
  debut: string;
  fin: string;
  /** Mois publiés par le fichier mais EXCLUS du cumul (AAAA-MM) : jamais lus comme des zéros. */
  moisExclus: string[];
}

export interface MigrationsDetectionRow {
  /** Libellé de la source, intact (« Senegal », « Unknown », « Western African Route »). */
  libelle: string;
  /** Type de frontière (tableau des routes seulement). */
  frontiere: string | null;
  /** Ligne du fichier d'origine (nationalités) ou nombre de catégories sommées (routes). */
  ligne: number | null;
  categories: number | null;
  /** Une valeur par année de `annees`. Un zéro est la valeur brute du fichier. */
  valeurs: number[];
  partiel: number | null;
}

export interface MigrationsDetectionTable {
  idSource: string;
  edition: string;
  onglet: string;
  /** Route et frontière communes à toutes les lignes (tableau des nationalités). */
  route: string | null;
  frontiere: string | null;
  unite: string;
  annees: number[];
  partiel: MigrationsDetectionPartial | null;
  lignes: MigrationsDetectionRow[];
}

/** Une série du comparateur : une nationalité, ou une route et son type de frontière. */
export interface MigrationsDetectionSeries {
  key: string;
  /** Libellé affiché, en français. */
  label: string;
  /** Libellé de la source, gardé au tableau et au CSV. */
  sourceLabel: string;
  /** Catégorie sans nationalité identifiée (« Unknown », « Unspecified… ») : tracée en gris. */
  unknown: boolean;
  /** Série mise en avant et présélectionnée (Sénégal ; route ouest-africaine). */
  focus: boolean;
  values: number[];
  partial: number | null;
  repere: string;
}

export interface MigrationsDetectionSet {
  idSource: string;
  unite: string;
  perimetre: string;
  years: number[];
  partial: { year: number; start: string; end: string; excluded: string[] } | null;
  series: MigrationsDetectionSeries[];
}

export interface MigrationsTollZoneRow {
  annee: number;
  debut: string;
  /** Date d'arrêt du bilan ; `null` si l'édition ne la précise pas. */
  fin: string | null;
  /** Zone telle que publiée ; `null` = ventilation non publiée (seul le total existe). */
  zone: string | null;
  /** Regroupement de lecture (jamais une valeur) : voir `TOLL_ZONE_FAMILIES`. */
  famille: string | null;
  valeur: number | null;
  idSource: string;
  repere: string;
  url: string;
  /** Total publié de la route atlantique pour ce bilan : repère de contrôle, jamais additionné. */
  totalAtlantique: number;
}

export interface MigrationsTollZoneTable {
  indicateur: string;
  unite: string;
  perimetre: string;
  annuel: MigrationsTollZoneRow[];
  janvierMai: MigrationsTollZoneRow[];
}

export interface MigrationsTollZoneGroup {
  family: string;
  /** Libellé publié, ou libellé du regroupement quand la valeur est calculée. */
  label: string;
  value: number;
  /** Vrai si la valeur est la somme de plusieurs zones publiées (Sénégal + Gambie). */
  computed: boolean;
  parts: MigrationsTollZoneRow[];
}

export interface MigrationsTollZoneYear {
  year: number;
  start: string;
  end: string | null;
  /** Total publié de la route atlantique pour ce bilan. */
  total: number;
  groups: MigrationsTollZoneGroup[];
  /** Vrai si l'édition ne publie aucune ventilation : le total n'est imputé à aucune zone. */
  unallocated: boolean;
  idSource: string;
  repere: string;
  url: string;
}

export interface MigrationsDepartureHistoryRow {
  debut: string;
  fin: string;
  /** Libellé du classeur, intact (« Sept.–oct. 2021 »). */
  periode: string;
  /** `null` = non publié dans le passage relu : jamais zéro. */
  personnes: number | null;
  embarcations: number | null;
  idSource: string;
  repere: string;
  url: string;
  /** Une copie du document est archivée par la rédaction. */
  archive: boolean;
}

export interface MigrationsDepartureHistoryTable {
  perimetre: string;
  lignes: MigrationsDepartureHistoryRow[];
  /** Totaux de contrôle saisis à part : l'import refuse une série qui ne les retrouve pas. */
  controles: {
    libelle: string;
    debut: string;
    fin: string;
    personnes: number;
    embarcations: number;
  }[];
}

export interface MigrationsDepartureHistory {
  perimetre: string;
  periods: (MigrationsDepartureHistoryRow & { key: string })[];
  /** Intervalles sans bulletin intégré entre deux périodes (rien n'y est estimé). */
  gaps: { after: string; start: string; end: string; months: number }[];
}
