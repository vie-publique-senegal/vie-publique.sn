/**
 * Présentation de l'Observatoire à la Conférence de Dakar (21/12/2026, UCAD 2).
 *
 * Le support est une VISITE GUIDÉE de l'Observatoire : les écrans de données montrent le
 * vrai tableau de bord, la vraie carte et le vrai annuaire dans un cadre (aucun graphique
 * redessiné) ; les autres écrans reprennent son identité. Adresse :
 * `/migrations/conference-dakar-2026` (non indexée, absente de la navigation).
 * Doc : docs/modules/migrations/presentation-conference-dakar.md.
 *
 * TOUT CE QUI SE RETOUCHE EN RÉPÉTITION EST ICI : ordre des écrans (ordre du tableau
 * `CONFERENCE_SLIDES`), titres, intervenants, figure montrée, textes des écrans sans
 * données. Aucun chiffre n'est écrit ici : la page les lit dans l'instantané.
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
  { numero: 3, label: 'Méthode et perspectives' },
] as const;

/** Ce qu'un cadre montre : une figure au premier plan, une section, ou la page telle quelle. */
export interface ConferenceView {
  /** Libellé du bouton, quand l'écran a plusieurs vues. */
  label: string;
  /** Identifiant d'une figure du tableau de bord (`[data-obs-figure]`). */
  figure?: string;
  /** Ancre d'une section : la page défile jusque-là, sans rien isoler. */
  anchor?: string;
  /** La carte dans son propre mode plein écran (bouton « Plein écran » de la section 04). */
  fullMap?: boolean;
  /** Agrandissement de la page (vue `anchor`). */
  zoom?: number;
}

export interface ConferenceSlide {
  /** Identifiant stable : nom du bloc de contenu dans la page. */
  id: string;
  /** Partie de la présentation (1 à 3) ; 0 = ouverture. */
  part: 0 | 1 | 2 | 3;
  /** Titre court : bandeau de l'écran et sommaire. */
  title: string;
  speakers: ConferenceSpeaker[];
  /** `dark` seulement là où l'Observatoire est sombre (ouverture, carte). */
  tone: 'dark' | 'light';
  /**
   * Écran qui montre une vraie page de l'Observatoire. `views` : une vue par étape
   * (→ passe à la suivante) ; sans `views`, la page est montrée telle quelle.
   */
  embed?: {
    src: string;
    views?: ConferenceView[];
    /** Portraits floutés et fiches non ouvrables, sauf `?portraits=1` sur l'adresse du support. */
    anonymous?: boolean;
  };
  /** Écran rédigé : nombre d'apparitions progressives après l'affichage. */
  steps?: number;
}

const DASHBOARD = '/migrations';

/** L'ORDRE DE CE TABLEAU EST L'ORDRE DE PROJECTION. */
export const CONFERENCE_SLIDES: ConferenceSlide[] = [
  {
    id: 'ouverture',
    part: 0,
    title: 'Observatoire des migrations',
    speakers: ['thierno'],
    tone: 'dark',
  },
  {
    id: 'pourquoi',
    part: 1,
    title: 'Pourquoi cet Observatoire ?',
    speakers: ['thierno'],
    tone: 'light',
  },
  {
    id: 'arrivees',
    part: 2,
    title: 'Les arrivées aux Canaries, année par année',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
    embed: { src: DASHBOARD, views: [{ label: 'Par année', figure: 'fig-arrivees-annuelles' }] },
  },
  {
    id: 'mensuel',
    part: 2,
    title: 'Les arrivées, mois par mois',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
    embed: { src: DASHBOARD, views: [{ label: 'Par mois', figure: 'fig-arrivees-mensuelles' }] },
  },
  {
    id: 'senegalais',
    part: 2,
    title: 'Les Sénégalais dans les données de Frontex',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
    embed: {
      src: DASHBOARD,
      views: [{ label: 'Détections mensuelles', figure: 'fig-frontex-senegal' }],
    },
  },
  {
    id: 'bilan-humain',
    part: 2,
    title: 'Le bilan humain des traversées',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
    embed: {
      src: DASHBOARD,
      views: [
        { label: 'La section', anchor: 'bilan-humain', zoom: 1.3 },
        { label: 'Caminando Fronteras', figure: 'fig-bilan-humain' },
      ],
    },
  },
  {
    id: 'departs',
    part: 2,
    title: 'Les départs signalés depuis le Sénégal',
    speakers: ['ayoba', 'omar'],
    tone: 'light',
    embed: {
      src: DASHBOARD,
      views: [{ label: 'Par période', figure: 'fig-departs-signales' }],
    },
  },
  {
    id: 'carte',
    part: 2,
    title: 'Les zones de départ',
    speakers: ['ayoba', 'omar'],
    tone: 'dark',
    embed: {
      src: `${DASHBOARD}?vue=departs#carte`,
      views: [{ label: 'Carte', fullMap: true }],
    },
  },
  {
    id: 'visages',
    part: 2,
    title: 'Les visages du drame',
    speakers: ['ayoba'],
    tone: 'light',
    embed: { src: '/migrations/visages', anonymous: true },
  },
  {
    id: 'sources',
    part: 3,
    title: 'D’où viennent les données ?',
    speakers: ['thierno'],
    tone: 'light',
  },
  {
    id: 'methode',
    part: 3,
    title: 'Du rapport au graphique',
    speakers: ['thierno'],
    tone: 'light',
  },
  {
    id: 'lacunes',
    part: 3,
    title: 'Quelles données nous manquent encore ?',
    speakers: ['thierno'],
    tone: 'light',
  },
  {
    id: 'limites',
    part: 3,
    title: 'Pourquoi les chiffres diffèrent-ils selon les sources ?',
    speakers: ['thierno'],
    tone: 'light',
  },
  {
    id: 'territoires',
    part: 3,
    title: 'Mieux connaître les territoires',
    speakers: ['thierno'],
    tone: 'light',
  },
  {
    id: 'traversee',
    part: 3,
    title: 'La Traversée',
    speakers: ['thierno'],
    tone: 'dark',
  },
  {
    id: 'assistant',
    part: 3,
    title: 'Comprendre les données, en français et en wolof',
    speakers: ['thierno'],
    tone: 'light',
  },
  {
    id: 'acces',
    part: 3,
    title: 'Accéder à l’Observatoire',
    speakers: ['thierno'],
    tone: 'light',
  },
];

/** Écran 1. */
export const CONFERENCE_OPENING = {
  title: 'Observatoire des migrations',
  subtitle: 'Départs, arrivées, vies perdues\u00a0: ce que disent les données',
  // Le périmètre reste écrit : tous les chiffres montrés ensuite concernent cette seule route.
  focus: 'Première étape\u00a0: la route atlantique vers les Canaries, depuis le Sénégal',
};

/** Écran 2 : les trois questions, puis ce que fait Vie Publique. */
export const CONFERENCE_WHY = {
  questions: [
    'Combien de personnes quittent les côtes sénégalaises ?',
    'Combien arrivent aux îles Canaries ?',
    'Combien meurent ou disparaissent en mer ?',
  ],
  constat:
    'Les données disponibles sont dispersées entre plusieurs institutions et organisations, avec des méthodes de collecte, des périmètres et des périodes différents.',
  reponse:
    'Vie Publique rassemble, recoupe et visualise ces données pour permettre à chacun de mieux comprendre le phénomène migratoire.',
  /**
   * Couvertures montrées : première page de rapports de la bibliothèque, de producteurs
   * différents (fichiers de `public/migrations-media/couvertures/`, nommés par identifiant
   * de source).
   */
  couvertures: ['oim-jj', 'cf26', 'hcr25', 'es-def20', 'cf24'],
};

/**
 * Écran « Du rapport au graphique » : le parcours d'UN chiffre, celui du dernier bulletin
 * de l'OIM sur les départs. Les valeurs et la période sont lues dans l'instantané.
 */
export const CONFERENCE_CHAIN = [
  {
    titre: 'Le rapport publié',
    texte: 'Le bulletin est lu en entier, dans sa version d’origine.',
  },
  {
    titre: 'Les données extraites',
    texte: 'Personnes et embarcations sont relevées séparément, avec la page et la période.',
  },
  {
    titre: 'La vérification',
    texte: 'Le total publié est rapproché du détail par localité.',
  },
  {
    titre: 'Les localités',
    texte:
      'Chaque lieu reçoit une position référencée et un niveau de confiance, ou n’est pas placé.',
  },
  {
    titre: 'Le graphique et la carte',
    texte: 'Le chiffre paraît avec sa source, sa période et le lien vers le rapport.',
  },
];

/**
 * Écran « Quelles données nous manquent encore ? » : état des séries INTÉGRÉES À
 * L'OBSERVATOIRE (pas « dans le monde »), établi le 20/12/2026. Trois niveaux, à critère
 * explicite — aucun score :
 *   - `documente` : une série publiée par un organisme, intégrée, couvrant le sujet entier ;
 *   - `partiel` : des données intégrées qui ne couvrent qu'une partie du sujet (périmètre,
 *     période ou cas individuels) ;
 *   - `absent` : aucune série intégrée.
 */
export const CONFERENCE_GAP_LEVELS = [
  { id: 'documente', label: 'Disponible' },
  { id: 'partiel', label: 'Partiellement documenté' },
  { id: 'absent', label: 'Non disponible dans l’Observatoire' },
] as const;
export type ConferenceGapLevel = (typeof CONFERENCE_GAP_LEVELS)[number]['id'];

export const CONFERENCE_GAPS: { sujet: string; niveau: ConferenceGapLevel; constat: string }[] = [
  {
    sujet: 'Arrivées aux Canaries',
    niveau: 'documente',
    constat: 'Série officielle du ministère espagnol de l’Intérieur',
  },
  {
    sujet: 'Ensemble des départs depuis le Sénégal',
    niveau: 'partiel',
    constat: 'Seulement les départs signalés à l’OIM, sur certaines périodes',
  },
  {
    sujet: 'Nationalités des personnes arrivées',
    niveau: 'partiel',
    constat: 'Détections de Frontex ; pas de répartition complète des arrivées',
  },
  {
    sujet: 'Localités de départ',
    niveau: 'partiel',
    constat: 'Quelques localités chiffrées ; ailleurs, des zones citées sans effectif',
  },
  {
    sujet: 'Décès et disparitions en mer',
    niveau: 'partiel',
    constat: 'Deux séries, deux méthodes : des bilans documentés, pas un recensement',
  },
  {
    sujet: 'Origine géographique des personnes',
    niveau: 'partiel',
    constat: 'Connue au cas par cas ; le lieu d’embarquement ne la dit pas',
  },
  {
    sujet: 'Situation des familles',
    niveau: 'partiel',
    constat: 'Des signalements individuels, aucun recensement',
  },
  {
    sujet: 'Profils socio-économiques',
    niveau: 'absent',
    constat: 'Profession, revenus, niveau d’instruction : absents des séries intégrées',
  },
  {
    sujet: 'Motivations du départ',
    niveau: 'absent',
    constat: 'Aucune série statistique intégrée à ce stade',
  },
];

/** Écran « Mieux connaître les territoires » : un PROJET, aucun indicateur ni résultat. */
export const CONFERENCE_TERRITORIES = {
  statut: 'Projet · aucune donnée publiée à ce jour',
  intention:
    'Une cartographie des territoires de vulnérabilité, pour comprendre d’où viennent les personnes qui partent et dans quelles conditions.',
  distinctions: [
    { terme: 'Lieu de résidence', texte: 'où la personne vivait avant le départ' },
    { terme: 'Territoire d’origine', texte: 'd’où elle vient, où est sa famille' },
    { terme: 'Lieu d’embarquement', texte: 'd’où la pirogue est partie' },
    { terme: 'Facteurs de vulnérabilité', texte: 'ce qui, sur place, pèse sur la décision' },
  ],
  donnees: ['Emploi', 'Éducation', 'Conditions socio-économiques', 'Activités économiques locales'],
  note: 'Ces données existent dans des organismes différents. Elles restent à réunir, territoire par territoire, avec ceux qui les produisent.',
};

/** Écran « La Traversée ». Décisions éditoriales : docs/modules/migrations/la-traversee.md. */
export const CONFERENCE_CROSSING = {
  title: 'La Traversée',
  subtitle: 'Un récit documentaire immersif',
  texte:
    'Donner à comprendre les conditions de la traversée et l’attente des proches, à partir de récits documentés.',
  statut: 'À l’essai · à essayer sur le tableau de bord dès le 22 décembre',
  mention: 'Capture de la version à l’essai · scène reconstituée, silhouettes illustratives',
};

/**
 * Écran de l'assistant : présenté À L'ESSAI, ouvert au public sur le tableau de bord le
 * 22/12/2026 (décision du 21/12/2026). Jamais de réponse simulée.
 */
export const CONFERENCE_ASSISTANT = {
  questions: [
    'Combien de personnes sont arrivées aux Canaries en 2025 ?',
    'Que savons-nous des départs depuis le Sénégal ?',
  ],
  principe:
    'L’assistant répond à partir des seules données du tableau de bord, et cite les figures d’où vient chaque réponse.',
  etats: [
    {
      langue: 'Français',
      etat: 'À l’essai',
      detail: 'à essayer sur le tableau de bord dès le 22 décembre',
    },
    {
      langue: 'Wolof',
      etat: 'À l’essai',
      detail: 'réponses pas encore relues par la rédaction',
    },
  ],
};

/** Dernier écran. */
export const CONFERENCE_ACCESS = {
  invitation: 'Consultez les données, les sources et les portraits.',
};

/**
 * QR code de `CONFERENCE_TARGET.url` (niveau de correction M), en tracé SVG : aucun
 * service externe, aucune dépendance à l'affichage. À régénérer si l'adresse change
 * (procédure dans la doc) et à relire avec un téléphone.
 */
export const CONFERENCE_QR = {
  size: 29,
  d: 'M0 0h7v1h-7zM9 0h2v1h-2zM13 0h1v1h-1zM16 0h1v1h-1zM19 0h2v1h-2zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM10 1h1v1h-1zM12 1h5v1h-5zM20 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM11 2h1v1h-1zM16 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM12 3h3v1h-3zM17 3h1v1h-1zM20 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM12 4h1v1h-1zM14 4h1v1h-1zM16 4h1v1h-1zM18 4h3v1h-3zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h2v1h-2zM12 5h2v1h-2zM15 5h2v1h-2zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h2v1h-2zM14 7h2v1h-2zM0 8h1v1h-1zM2 8h5v1h-5zM11 8h1v1h-1zM17 8h3v1h-3zM22 8h5v1h-5zM1 9h3v1h-3zM5 9h1v1h-1zM8 9h3v1h-3zM13 9h1v1h-1zM16 9h5v1h-5zM22 9h3v1h-3zM28 9h1v1h-1zM0 10h2v1h-2zM5 10h2v1h-2zM8 10h4v1h-4zM13 10h3v1h-3zM17 10h1v1h-1zM1 11h1v1h-1zM4 11h2v1h-2zM7 11h1v1h-1zM11 11h3v1h-3zM15 11h2v1h-2zM18 11h1v1h-1zM20 11h4v1h-4zM25 11h1v1h-1zM27 11h1v1h-1zM3 12h4v1h-4zM8 12h1v1h-1zM10 12h3v1h-3zM14 12h4v1h-4zM19 12h1v1h-1zM25 12h2v1h-2zM2 13h1v1h-1zM4 13h1v1h-1zM8 13h2v1h-2zM16 13h1v1h-1zM19 13h4v1h-4zM24 13h1v1h-1zM28 13h1v1h-1zM1 14h8v1h-8zM10 14h3v1h-3zM15 14h4v1h-4zM21 14h3v1h-3zM25 14h2v1h-2zM0 15h2v1h-2zM5 15h1v1h-1zM7 15h2v1h-2zM10 15h3v1h-3zM14 15h2v1h-2zM19 15h1v1h-1zM23 15h2v1h-2zM27 15h1v1h-1zM0 16h2v1h-2zM3 16h9v1h-9zM15 16h1v1h-1zM17 16h1v1h-1zM23 16h1v1h-1zM25 16h2v1h-2zM0 17h1v1h-1zM4 17h2v1h-2zM7 17h1v1h-1zM10 17h1v1h-1zM13 17h2v1h-2zM16 17h9v1h-9zM26 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM2 18h1v1h-1zM4 18h3v1h-3zM9 18h2v1h-2zM12 18h4v1h-4zM17 18h1v1h-1zM20 18h1v1h-1zM23 18h1v1h-1zM26 18h1v1h-1zM0 19h1v1h-1zM2 19h2v1h-2zM5 19h1v1h-1zM8 19h1v1h-1zM11 19h1v1h-1zM13 19h1v1h-1zM18 19h1v1h-1zM20 19h1v1h-1zM23 19h2v1h-2zM27 19h1v1h-1zM0 20h1v1h-1zM3 20h1v1h-1zM6 20h1v1h-1zM9 20h3v1h-3zM14 20h5v1h-5zM20 20h5v1h-5zM26 20h3v1h-3zM8 21h2v1h-2zM11 21h2v1h-2zM16 21h5v1h-5zM24 21h5v1h-5zM0 22h7v1h-7zM11 22h2v1h-2zM15 22h3v1h-3zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h3v1h-3zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h2v1h-2zM12 23h1v1h-1zM14 23h1v1h-1zM16 23h1v1h-1zM19 23h2v1h-2zM24 23h1v1h-1zM27 23h2v1h-2zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h1v1h-1zM10 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM20 24h5v1h-5zM26 24h1v1h-1zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM8 25h1v1h-1zM14 25h1v1h-1zM16 25h3v1h-3zM21 25h1v1h-1zM23 25h1v1h-1zM25 25h4v1h-4zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM8 26h1v1h-1zM12 26h1v1h-1zM14 26h3v1h-3zM21 26h7v1h-7zM0 27h1v1h-1zM6 27h1v1h-1zM10 27h1v1h-1zM12 27h4v1h-4zM19 27h2v1h-2zM22 27h2v1h-2zM25 27h1v1h-1zM27 27h1v1h-1zM0 28h7v1h-7zM8 28h4v1h-4zM17 28h1v1h-1zM19 28h1v1h-1zM23 28h4v1h-4z',
};

/**
 * Écran « D’où viennent les données ? » : repère court affiché à la place du logo quand
 * l’organisme n’a ni logo librement réutilisable (`photos.json`) ni sigle. Noms et données
 * exploitées viennent de `bibliotheque.json`, jamais d’ici.
 */
export const CONFERENCE_SOURCE_MARKS: Record<string, string> = {
  'interieur-espagne': 'Espagne',
  'defenseur-du-peuple-espagne': 'Espagne',
  'interieur-senegal': 'Sénégal',
  'caminando-fronteras': 'ONG',
};
export const CONFERENCE_SOURCES = {
  lead: 'Aucun ne mesure la même chose.',
  more: 'Publications, périmètres et limites de chaque source : vie-publique.sn/migrations/ressources',
} as const;
