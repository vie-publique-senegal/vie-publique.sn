/**
 * Module Événements (`/evenements/<slug>`) : source unique de chaque événement.
 *
 * Lue par la page (`app/pages/evenements/[slug].vue`), le JSON-LD `Event`, le
 * fichier d'agenda (`/api/evenements/<slug>/calendrier`) et le sitemap. Un
 * événement s'ajoute ici, rien d'autre à toucher (voir docs/modules/evenements/).
 *
 * RÈGLES DE CONTENU
 *  - Uniquement des contenus VALIDÉS : affiche officielle, page Eventbrite,
 *    textes déjà diffusés par la rédaction. Aucun texte ni chiffre inventé.
 *  - Un bloc facultatif vide (programme, intervenants, teaser) n'est PAS affiché :
 *    on le remplit quand la rédaction a validé son contenu, jamais avant.
 *  - Une heure de fin non confirmée n'est jamais affichée ni déclarée aux moteurs
 *    (`endDate` absent du JSON-LD) ; seul l'agenda personnel en a besoin
 *    (`calendarEnd`), et il le signale dans sa description.
 *
 * BILLETTERIE — deux modes :
 *  - `external` : un prestataire (Eventbrite) est le RÉFÉRENTIEL des participants,
 *    des billets et du contrôle des entrées. Vie Publique ne collecte rien.
 *  - `internal` : futur système d'inscription Vie Publique. Prévu dans le type,
 *    NON développé : la page affiche alors le seul lien de contact de l'événement.
 */

/** Fuseau du Sénégal : UTC+0 toute l'année (pas d'heure d'été). */
export const SENEGAL_TIMEZONE = 'Africa/Dakar';

export type EventRegistration =
  | {
      mode: 'external';
      provider: 'eventbrite';
      /** Identifiant Eventbrite de l'événement (widget « checkout ») */
      eventId: string;
      /** Page publique de l'événement chez le prestataire : lien de secours */
      url: string;
      /** Hauteur du cadre d'inscription intégré, en pixels */
      widgetHeight: number;
      free: boolean;
      /**
       * Langue du formulaire intégré (« fr_FR »). Sans elle, Eventbrite applique la langue
       * réglée sur l'événement chez lui (anglais par défaut).
       */
      locale?: string;
    }
  | {
      mode: 'internal';
      free: boolean;
    };

export interface EventProgrammeItem {
  /** « 09h30 » ; absent si l'horaire n'est pas validé */
  time?: string;
  title: string;
  description?: string;
  /** Identifiant d'un visuel de `panels` : le créneau renvoie à sa carte */
  panelId?: string;
}

/**
 * Visuel officiel d'une séquence (panel). Le visuel porte déjà son titre, son horaire
 * et la date : la page n'en répète rien, le texte alternatif le restitue en entier.
 * Fichiers : `<base>-800.webp` et `<base>-1400.webp` (ratio d'origine, aucun recadrage).
 */
export interface EventPanelVisual {
  id: string;
  base: string;
  width: number;
  height: number;
  alt: string;
}

export interface EventSpeaker {
  name: string;
  role?: string;
}

export interface SiteEvent {
  slug: string;
  /** Nature de l'événement, lue avant le titre (« Conférence ») */
  kind: string;
  title: string;
  /** Thème / sous-titre officiel */
  theme: string;
  /** Une phrase : meta description et partage */
  summary: string;
  /** Présentation, un paragraphe par entrée (texte simple) */
  presentation: string[];
  /** Début, ISO 8601 avec fuseau */
  startDate: string;
  /** Fin CONFIRMÉE seulement. Absente tant qu'elle ne l'est pas. */
  endDate?: string;
  /** Mention affichée tant que `endDate` est absente */
  endNote?: string;
  /**
   * Fin retenue pour l'ajout à l'agenda personnel uniquement (un agenda exige une
   * fin). Jamais affichée, jamais déclarée aux moteurs.
   */
  calendarEnd: string;
  /** « 09h30 GMT » : l'heure telle qu'on la lit au Sénégal */
  startTimeLabel: string;
  /** « 09h30 – 16h30 GMT » : affiché seulement quand `endDate` est renseignée */
  hoursLabel?: string;
  /** « Lundi 21 décembre 2026 » */
  dateLabel: string;
  venue: {
    name: string;
    street?: string;
    locality: string;
    region?: string;
    postalCode?: string;
    country: string;
    latitude?: number;
    longitude?: number;
  };
  organizer: { name: string; url: string };
  /** Visuel officiel, servi depuis `public/` */
  image: { src: string; width: number; height: number; alt: string };
  /**
   * Photographie de fond de l'ouverture, SANS texte (la page écrit elle-même le titre, la
   * date et le lieu). Fichiers : `<base>-960.webp` et `<base>-1920.webp`. Absente =
   * l'affiche officielle (`image`) est affichée à droite du texte.
   */
  backdrop?: { base: string; width: number; height: number };
  /** Image de partage (JPEG : WhatsApp et Facebook lisent mal le WebP) */
  shareImage: { src: string; width: number; height: number };
  registration: EventRegistration;
  programme: EventProgrammeItem[];
  /** Programme officiel à télécharger (visuel) */
  programmeDownload?: { src: string; label: string };
  panels: EventPanelVisual[];
  speakers: EventSpeaker[];
  /** Teaser vidéo YouTube validé ; absent = bloc masqué */
  teaser?: { youtubeId: string; title: string };
  /** Page du site liée à l'événement */
  related?: { label: string; to: string; description: string };
  /** Date de mise en ligne de la fiche (sitemap) */
  publishedAt: string;
}

export const SITE_EVENTS: SiteEvent[] = [
  {
    slug: 'conference-dakar-2026',
    kind: 'Conférence',
    title: 'Conférence de Dakar sur le drame migratoire',
    theme: 'Construire des territoires de l’espoir',
    // Sources : page Eventbrite (organisateur : Vie Publique Senegal), affiche
    // officielle et newsletter de la rédaction (docs/modules/newsletter/).
    summary:
      'Une rencontre à Dakar pour parler sans tabou du drame migratoire et imaginer des pistes d’action. Lundi 21 décembre 2026, UCAD 2. Inscription gratuite.',
    presentation: [
      'Une rencontre à Dakar pour parler sans tabou du drame migratoire et imaginer des pistes d’action.',
      'Pourquoi tant de jeunes partent-ils encore ? Vie Publique Sénégal réunit données, témoignages et solutions autour d’un thème : construire des territoires de l’espoir.',
      'Au programme : trois panels d’échange et la signature du Pacte de Dakar.',
    ],
    startDate: '2026-12-21T09:30:00+00:00',
    // Fin harmonisée sur les visuels officiels (affiche, programme, panels : 09h30 – 16h30),
    // confirmée par l'organisation le 20/12/2026. Eventbrite affichait 17h30 : à aligner
    // côté Eventbrite.
    endDate: '2026-12-21T16:30:00+00:00',
    calendarEnd: '2026-12-21T16:30:00+00:00',
    startTimeLabel: '09h30 GMT',
    hoursLabel: '09h30 – 16h30 GMT',
    dateLabel: 'Lundi 21 décembre 2026',
    venue: {
      name: 'Salle de conférence UCAD 2',
      street: 'Fann',
      locality: 'Dakar',
      region: 'Région de Dakar',
      postalCode: '10700',
      country: 'SN',
      // Coordonnées de la page Eventbrite
      latitude: 14.6887164,
      longitude: -17.4673551,
    },
    organizer: { name: 'Vie Publique Sénégal', url: 'https://www.vie-publique.sn' },
    image: {
      src: '/img/conference-dakar-2026.webp',
      width: 1880,
      height: 940,
      alt: 'Affiche de la Conférence de Dakar sur le drame migratoire : « Construire des territoires de l’espoir », lundi 21 décembre 2026, UCAD 2, organisée par Vie Publique. Signature du Pacte de Dakar.',
    },
    // Photographie de l'affiche officielle, sans son texte (fichier fourni par l'organisation)
    backdrop: { base: '/img/evenements/conference-dakar-2026/fond', width: 1920, height: 1081 },
    shareImage: { src: '/img/conference-dakar-2026-partage.jpg', width: 1200, height: 600 },
    registration: {
      mode: 'external',
      provider: 'eventbrite',
      eventId: '2006600175140',
      url: 'https://www.eventbrite.com/e/conference-de-dakar-sur-le-drame-migratoire-tickets-2006600175140',
      widgetHeight: 620,
      free: true,
      locale: 'fr_FR',
    },
    // Programme : visuel officiel « Le programme de la journée », recopié à l'identique.
    programme: [
      { time: '09h30', title: 'Accueil des participants' },
      {
        time: '10h00',
        title: 'Cérémonie d’ouverture',
        description: 'Club des juristes, ASEAPE, Vie Publique Sénégal',
      },
      {
        time: '10h25',
        title: 'Conférence introductive',
        description: 'Ayoba Faye et Momar Assane Diouf',
      },
      {
        time: '10h50',
        title: 'Panel 1',
        description: 'Déterminants des départs et aspirations de la jeunesse',
        panelId: 'panel-1',
      },
      {
        time: '12h00',
        title: 'Projection et échanges',
        description: 'Mini-documentaire, puis échanges avec le public',
      },
      {
        time: '12h25',
        title: 'Panel 2',
        description: 'Familles, associations et collectifs face au drame migratoire',
        panelId: 'panel-2',
      },
      {
        time: '14h20',
        title: 'Panel 3',
        description: 'Politiques de jeunesse et partenariats pour les territoires',
        panelId: 'panel-3',
      },
      {
        time: '15h15',
        title: 'Restitution',
        description: 'Présentation et validation des recommandations',
      },
      { time: '15h55', title: 'Lecture et signature du Pacte de Dakar' },
      { time: '16h20', title: 'Clôture' },
    ],
    programmeDownload: {
      src: '/img/evenements/conference-dakar-2026/programme-conference-dakar-2026.jpg',
      label: 'Télécharger le programme',
    },
    panels: [
      {
        id: 'panel-1',
        base: '/img/evenements/conference-dakar-2026/panel1',
        width: 1880,
        height: 940,
        alt: 'Panel 1, 10h50 : Déterminants des départs et aspirations de la jeunesse. Visuel officiel : pirogues et habitants sur une plage de pêche.',
      },
      {
        id: 'panel-2',
        base: '/img/evenements/conference-dakar-2026/panel2',
        width: 1880,
        height: 940,
        alt: 'Panel 2, 12h25 : Familles, associations et collectifs face au drame migratoire. Visuel officiel : hommes assis sur des filets de pêche entre des pirogues.',
      },
      {
        id: 'panel-3',
        base: '/img/evenements/conference-dakar-2026/panel3',
        width: 1880,
        height: 940,
        alt: 'Panel 3, 14h20 : Politiques de jeunesse et partenariats pour les territoires. Visuel officiel : proue de pirogue et pieux dans l’eau.',
      },
    ],
    // Intervenants : liste à remplir avec les contenus validés (bloc masqué tant que vide)
    speakers: [],
    related: {
      label: 'Consulter l’Observatoire des migrations irrégulières',
      to: '/migrations',
      description:
        'Les chiffres des traversées, les naufrages et les histoires des personnes disparues, à partir de sources publiques.',
    },
    publishedAt: '2026-12-20',
  },
];

export function getSiteEvent(slug: string): SiteEvent | undefined {
  return SITE_EVENTS.find((event) => event.slug === slug);
}

/** Un événement est passé quand sa fin (confirmée, sinon celle de l'agenda) est dépassée. */
export function isEventPast(event: SiteEvent, now = Date.now()): boolean {
  return now > Date.parse(event.endDate ?? event.calendarEnd);
}

/** Adresse lisible d'un lieu, sur une ligne. */
export function formatVenue(event: SiteEvent): string {
  const { name, street, locality } = event.venue;
  return [name, street, locality].filter(Boolean).join(', ');
}

/** Horodatage iCalendar UTC : 20261221T093000Z */
function icsDate(iso: string): string {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

/** Échappement d'un texte iCalendar (RFC 5545 § 3.3.11). */
function icsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Pliage des lignes à 75 octets (RFC 5545 § 3.1). */
function icsFold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let size = 0;
  for (const char of line) {
    const charSize = new TextEncoder().encode(char).length;
    if (size + charSize > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += char;
    size += charSize;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

/** Description de l'entrée d'agenda : présentation, lien, mention de fin non confirmée. */
function calendarDescription(event: SiteEvent, pageUrl: string): string {
  return [event.theme, event.endDate ? '' : (event.endNote ?? ''), pageUrl]
    .filter(Boolean)
    .join('\n');
}

/** Fichier iCalendar (.ics) d'un événement. */
export function buildEventIcs(event: SiteEvent, siteUrl: string): string {
  const pageUrl = `${siteUrl}/evenements/${event.slug}`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vie Publique Senegal//Evenements//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.slug}@vie-publique.sn`,
    `DTSTAMP:${icsDate(`${event.publishedAt}T00:00:00Z`)}`,
    `DTSTART:${icsDate(event.startDate)}`,
    `DTEND:${icsDate(event.endDate ?? event.calendarEnd)}`,
    `SUMMARY:${icsText(event.title)}`,
    `DESCRIPTION:${icsText(calendarDescription(event, pageUrl))}`,
    `LOCATION:${icsText(formatVenue(event))}`,
    `URL:${pageUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(icsFold).join('\r\n')}\r\n`;
}

/** Lien « Ajouter à Google Agenda ». */
export function googleCalendarUrl(event: SiteEvent, siteUrl: string): string {
  const pageUrl = `${siteUrl}/evenements/${event.slug}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${icsDate(event.startDate)}/${icsDate(event.endDate ?? event.calendarEnd)}`,
    details: calendarDescription(event, pageUrl),
    location: formatVenue(event),
    ctz: SENEGAL_TIMEZONE,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
