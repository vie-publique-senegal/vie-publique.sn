/**
 * Présentation de l'Observatoire à la Conférence de Dakar (21/12/2026, UCAD 2).
 *
 * Support événementiel, distinct du tableau de bord et de son mode présentation :
 * `/migrations/conference-dakar-2026` (non indexée, absente de la navigation).
 * Doc : docs/modules/migrations/presentation-conference-dakar.md.
 *
 * TOUT CE QUI SE RETOUCHE EN RÉPÉTITION EST ICI : ordre des écrans (ordre du tableau
 * `CONFERENCE_SLIDES`), titres, intervenants, textes des écrans sans données. Les chiffres,
 * eux, ne sont jamais écrits ici : la page les lit dans l'instantané de l'Observatoire.
 */

export const CONFERENCE_PATH = '/migrations/conference-dakar-2026';

export const CONFERENCE_EVENT = {
  name: 'Conférence de Dakar',
  date: '21 décembre 2026',
  place: 'UCAD 2, Dakar',
  organisation: 'Vie Publique Sénégal',
};

/** Adresse du tableau de bord, écrite en clair et portée par le QR code. */
export const CONFERENCE_TARGET = {
  url: 'https://www.vie-publique.sn/migrations',
  label: 'vie-publique.sn/migrations',
};

/** Intervenants : un seul endroit pour corriger un nom ou une répartition. */
export const CONFERENCE_SPEAKERS = {
  thierno: 'Thierno LO',
  ayoba: 'Ayoba Faye',
  omar: 'Omar',
} as const;
export type ConferenceSpeaker = keyof typeof CONFERENCE_SPEAKERS;

export const CONFERENCE_PARTS = [
  { numero: 1, label: 'Pourquoi' },
  { numero: 2, label: 'Les données' },
  { numero: 3, label: 'Méthode et suites' },
] as const;

export interface ConferenceSlide {
  /** Identifiant stable : nom du bloc de contenu dans la page. */
  id: string;
  /** Partie de la présentation (1 à 3) ; 0 = ouverture, sans bandeau. */
  part: 0 | 1 | 2 | 3;
  /** Rubrique, en petites capitales au-dessus du titre. */
  kicker: string;
  /** Titre affiché : court, lisible du fond de la salle. */
  title: string;
  speakers: ConferenceSpeaker[];
  /** Fond : `dark` = bleu nuit, `light` = blanc, `sand` = sable clair. */
  tone: 'dark' | 'light' | 'sand';
  /** Apparitions progressives : nombre d'étapes après l'affichage de l'écran. */
  steps?: number;
}

/** L'ORDRE DE CE TABLEAU EST L'ORDRE DE PROJECTION. */
export const CONFERENCE_SLIDES: ConferenceSlide[] = [
  {
    id: 'ouverture',
    part: 0,
    kicker: '',
    title: 'Observatoire des migrations',
    speakers: ['thierno'],
    tone: 'dark',
  },
  {
    id: 'pourquoi',
    part: 1,
    kicker: 'Pourquoi cet Observatoire ?',
    title: 'On n’améliore pas ce que l’on ne mesure pas.',
    speakers: ['thierno'],
    tone: 'sand',
  },
  {
    id: 'arrivees',
    part: 2,
    kicker: 'Les arrivées aux Canaries',
    title: 'Des vagues successives, un record en 2024',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
  },
  {
    id: 'mensuel',
    part: 2,
    kicker: 'Que se passe-t-il en 2026 ?',
    title: 'Une année concentrée sur l’automne',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
  },
  {
    id: 'senegalais',
    part: 2,
    kicker: 'Et les Sénégalais ?',
    title: 'Qui est arrivé pendant le pic de l’automne ? On ne le sait pas encore.',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
  },
  {
    id: 'bilan-humain',
    part: 2,
    kicker: 'Le bilan humain',
    title: 'Combien de personnes sont mortes ou ont disparu sur cette route ?',
    speakers: ['ayoba', 'omar'],
    tone: 'dark',
  },
  {
    id: 'departs',
    part: 2,
    kicker: 'Les départs depuis le Sénégal',
    title: 'Des départs observés depuis peu, et en partie seulement',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
  },
  {
    id: 'carte',
    part: 2,
    kicker: 'La géographie des départs',
    title: 'Du fleuve Sénégal à la Casamance, tout le littoral est concerné',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
    steps: 1,
  },
  {
    id: 'visages',
    part: 2,
    kicker: 'Les visages du drame',
    title: 'Derrière chaque chiffre, un nom, une famille qui attend',
    speakers: ['ayoba'],
    tone: 'dark',
  },
  {
    id: 'methode',
    part: 3,
    kicker: 'Comment avons-nous travaillé ?',
    title: 'Chaque chiffre se retrouve dans son document d’origine',
    speakers: ['thierno'],
    tone: 'light',
  },
  {
    id: 'lacunes',
    part: 3,
    kicker: 'Ce que nous ignorons encore',
    title: 'Plus on s’approche des personnes, moins il y a de données',
    speakers: ['thierno'],
    tone: 'sand',
  },
  {
    id: 'angles-morts',
    part: 3,
    kicker: 'Trois exemples',
    title: 'Trois angles morts, mesurés dans nos propres données',
    speakers: ['thierno'],
    tone: 'dark',
  },
  {
    id: 'perspectives',
    part: 3,
    kicker: 'Et maintenant ?',
    title: 'Un Observatoire ouvert, à enrichir ensemble',
    speakers: ['thierno'],
    tone: 'light',
  },
];

// ─── Écran « Pourquoi » ───────────────────────────────────────────────────────────

/** Les difficultés auxquelles répond l'Observatoire (constat). */
export const CONFERENCE_WHY_PROBLEMS = [
  'Des données dispersées entre plusieurs organismes',
  'Des définitions et des périodes qui diffèrent',
  'Des chiffres difficiles à retrouver et à comparer',
  'Une connaissance encore partielle au Sénégal',
  'Des statistiques loin des réalités humaines',
];

/** La réponse de Vie Publique : cinq verbes. */
export const CONFERENCE_WHY_VERBS = [
  { verb: 'Centraliser', hint: 'les publications de référence' },
  { verb: 'Documenter', hint: 'source, période, définition' },
  { verb: 'Vérifier', hint: 'dans le document d’origine' },
  { verb: 'Visualiser', hint: 'graphiques et cartes' },
  { verb: 'Ouvrir', hint: 'à tous, gratuitement' },
];

// ─── Écran « Méthode » ────────────────────────────────────────────────────────────

export const CONFERENCE_METHOD_STEPS = [
  { label: 'Collecte', hint: 'rapports, bulletins, bilans officiels' },
  { label: 'Qualification', hint: 'qui publie, quoi, sur quel périmètre' },
  { label: 'Vérification', hint: 'relecture page par page, recoupement' },
  { label: 'Consolidation', hint: 'une valeur, une source, une période' },
  { label: 'Publication', hint: 'graphiques, cartes, données ouvertes' },
];

/**
 * Familles de sources et ce que chacune mesure. `ids` : documents du catalogue de
 * l'Observatoire ; la page en déduit le dernier mois couvert en 2026 (jamais saisi ici).
 */
export const CONFERENCE_METHOD_SOURCES = [
  { key: 'es', organisme: 'Ministère espagnol de l’Intérieur', mesure: 'Arrivées aux Canaries' },
  { key: 'sn', organisme: 'Autorités sénégalaises, CILMI', mesure: 'Interceptions au Sénégal' },
  { key: 'mmp', organisme: 'OIM · Missing Migrants Project', mesure: 'Décès et disparitions' },
  { key: 'frontex', organisme: 'Frontex', mesure: 'Détections par nationalité' },
  {
    key: 'dtm',
    organisme: 'OIM · suivi des lieux de départ',
    mesure: 'Départs signalés au Sénégal',
  },
  { key: 'cf', organisme: 'Caminando Fronteras', mesure: 'Décès et disparitions' },
] as const;

export const CONFERENCE_METHOD_RULES = [
  'Un indicateur, une définition',
  'Une source, un périmètre',
  'Des séries jamais additionnées entre elles',
];

// ─── Écran « Ce que nous ignorons encore » ────────────────────────────────────────

/**
 * Niveaux de disponibilité DANS LE CORPUS DE L'OBSERVATOIRE (pas « dans le monde »).
 * Qualification établie le 20/12/2026 à partir de l'audit des sources intégrées ; aucun
 * score, aucun pourcentage de couverture.
 */
export const CONFERENCE_GAP_LEVELS = [
  { id: 'documente', label: 'Disponible et documenté' },
  { id: 'partiel', label: 'Partiel' },
  { id: 'insuffisant', label: 'Insuffisamment documenté' },
  { id: 'absent', label: 'Absent de notre corpus' },
] as const;
export type ConferenceGapLevel = (typeof CONFERENCE_GAP_LEVELS)[number]['id'];

export const CONFERENCE_GAPS: { sujet: string; niveau: ConferenceGapLevel; constat: string }[] = [
  {
    sujet: 'Arrivées aux Canaries',
    niveau: 'documente',
    constat: 'Série officielle depuis 1994, mois par mois depuis 2025',
  },
  {
    sujet: 'Décès et disparitions',
    niveau: 'partiel',
    constat: 'Deux séries, deux méthodes ; des naufrages non signalés',
  },
  {
    sujet: 'Nationalités des arrivants',
    niveau: 'partiel',
    constat: 'Détections Frontex seulement, publiées avec retard',
  },
  {
    sujet: 'Départs depuis le Sénégal',
    niveau: 'partiel',
    constat: 'Huit mois observés, par périodes de deux mois',
  },
  {
    sujet: 'Localités d’embarquement',
    niveau: 'partiel',
    constat: 'Quelques localités chiffrées ; ailleurs, des faits isolés',
  },
  {
    sujet: 'Situation des familles',
    niveau: 'insuffisant',
    constat: 'Des signalements individuels, aucun recensement',
  },
  {
    sujet: 'Territoires d’origine des candidats',
    niveau: 'insuffisant',
    constat: 'Au cas par cas ; l’embarquement ne le dit pas',
  },
  {
    sujet: 'Profils socio-économiques',
    niveau: 'absent',
    constat: 'Sexe et âge seulement, en pourcentages',
  },
  {
    sujet: 'Motivations des départs',
    niveau: 'absent',
    constat: 'Aucune enquête dans les sources intégrées',
  },
  {
    sujet: 'Vulnérabilité des territoires',
    niveau: 'absent',
    constat: 'Croisement avec les données locales à construire',
  },
];

// ─── Écran « Perspectives » ───────────────────────────────────────────────────────

/** Ne jamais annoncer comme disponible ce qui ne l'est pas : trois colonnes distinctes. */
export const CONFERENCE_ROADMAP = [
  {
    statut: 'En ligne aujourd’hui',
    items: [
      'Tableau de bord, séries depuis 1994',
      'Carte des départs et des événements',
      'Annuaire « Les visages du drame »',
      'Sources, méthode, données à télécharger',
    ],
  },
  {
    statut: 'En cours',
    items: [
      'Explication des graphiques, en langage clair',
      'Zones de départ : enrichissement territorial',
      'Récit immersif de la traversée',
      'Actualisation à chaque nouvelle publication',
    ],
  },
  {
    statut: 'Nos ambitions',
    items: [
      'Carte des territoires de vulnérabilité',
      'Profils et territoires d’origine',
      'Accès en wolof, assistant conversationnel',
      'Travail commun : chercheurs, administrations, associations, journalistes',
    ],
  },
];

export const CONFERENCE_CLOSING = 'Compter, c’est déjà refuser l’oubli.';

/**
 * QR code de `CONFERENCE_TARGET.url` (niveau de correction M), en tracé SVG : aucun
 * service externe, aucune dépendance à l'affichage. À régénérer si l'adresse change
 * (procédure dans la doc) et à relire avec un téléphone.
 */
export const CONFERENCE_QR = {
  size: 29,
  d: 'M0 0h7v1h-7zM9 0h2v1h-2zM13 0h1v1h-1zM16 0h1v1h-1zM19 0h2v1h-2zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM10 1h1v1h-1zM12 1h5v1h-5zM20 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM11 2h1v1h-1zM16 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM12 3h3v1h-3zM17 3h1v1h-1zM20 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM12 4h1v1h-1zM14 4h1v1h-1zM16 4h1v1h-1zM18 4h3v1h-3zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h2v1h-2zM12 5h2v1h-2zM15 5h2v1h-2zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h2v1h-2zM14 7h2v1h-2zM0 8h1v1h-1zM2 8h5v1h-5zM11 8h1v1h-1zM17 8h3v1h-3zM22 8h5v1h-5zM1 9h3v1h-3zM5 9h1v1h-1zM8 9h3v1h-3zM13 9h1v1h-1zM16 9h5v1h-5zM22 9h3v1h-3zM28 9h1v1h-1zM0 10h2v1h-2zM5 10h2v1h-2zM8 10h4v1h-4zM13 10h3v1h-3zM17 10h1v1h-1zM1 11h1v1h-1zM4 11h2v1h-2zM7 11h1v1h-1zM11 11h3v1h-3zM15 11h2v1h-2zM18 11h1v1h-1zM20 11h4v1h-4zM25 11h1v1h-1zM27 11h1v1h-1zM3 12h4v1h-4zM8 12h1v1h-1zM10 12h3v1h-3zM14 12h4v1h-4zM19 12h1v1h-1zM25 12h2v1h-2zM2 13h1v1h-1zM4 13h1v1h-1zM8 13h2v1h-2zM16 13h1v1h-1zM19 13h4v1h-4zM24 13h1v1h-1zM28 13h1v1h-1zM1 14h8v1h-8zM10 14h3v1h-3zM15 14h4v1h-4zM21 14h3v1h-3zM25 14h2v1h-2zM0 15h2v1h-2zM5 15h1v1h-1zM7 15h2v1h-2zM10 15h3v1h-3zM14 15h2v1h-2zM19 15h1v1h-1zM23 15h2v1h-2zM27 15h1v1h-1zM0 16h2v1h-2zM3 16h9v1h-9zM15 16h1v1h-1zM17 16h1v1h-1zM23 16h1v1h-1zM25 16h2v1h-2zM0 17h1v1h-1zM4 17h2v1h-2zM7 17h1v1h-1zM10 17h1v1h-1zM13 17h2v1h-2zM16 17h9v1h-9zM26 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM2 18h1v1h-1zM4 18h3v1h-3zM9 18h2v1h-2zM12 18h4v1h-4zM17 18h1v1h-1zM20 18h1v1h-1zM23 18h1v1h-1zM26 18h1v1h-1zM0 19h1v1h-1zM2 19h2v1h-2zM5 19h1v1h-1zM8 19h1v1h-1zM11 19h1v1h-1zM13 19h1v1h-1zM18 19h1v1h-1zM20 19h1v1h-1zM23 19h2v1h-2zM27 19h1v1h-1zM0 20h1v1h-1zM3 20h1v1h-1zM6 20h1v1h-1zM9 20h3v1h-3zM14 20h5v1h-5zM20 20h5v1h-5zM26 20h3v1h-3zM8 21h2v1h-2zM11 21h2v1h-2zM16 21h5v1h-5zM24 21h5v1h-5zM0 22h7v1h-7zM11 22h2v1h-2zM15 22h3v1h-3zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h3v1h-3zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h2v1h-2zM12 23h1v1h-1zM14 23h1v1h-1zM16 23h1v1h-1zM19 23h2v1h-2zM24 23h1v1h-1zM27 23h2v1h-2zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h1v1h-1zM10 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM20 24h5v1h-5zM26 24h1v1h-1zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM8 25h1v1h-1zM14 25h1v1h-1zM16 25h3v1h-3zM21 25h1v1h-1zM23 25h1v1h-1zM25 25h4v1h-4zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM8 26h1v1h-1zM12 26h1v1h-1zM14 26h3v1h-3zM21 26h7v1h-7zM0 27h1v1h-1zM6 27h1v1h-1zM10 27h1v1h-1zM12 27h4v1h-4zM19 27h2v1h-2zM22 27h2v1h-2zM25 27h1v1h-1zM27 27h1v1h-1zM0 28h7v1h-7zM8 28h4v1h-4zM17 28h1v1h-1zM19 28h1v1h-1zM23 28h4v1h-4z',
};
