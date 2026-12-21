/**
 * Bannière de campagne temporaire (page d'accueil).
 *
 * Source unique des textes, du visuel, de la destination et de la durée de vie.
 *
 * TROIS FAÇONS DE L'ÉTEINDRE, de la plus souple à la plus définitive :
 *  1. Sans déploiement : créer le flag nommé par `featureKey` dans la
 *     collection Directus `vp_feature_flags` et le passer à `enabled: false`
 *     (effet en 5 min, le temps du cache de `/api/features/flags`).
 *  2. Toute seule : la bannière disparaît après `endsAt`, SSR compris.
 *  3. Dans le code : `enabled: false` ci-dessous, ou retirer `<CampaignBanner />`
 *     de `app/pages/index.vue`.
 *
 * La bannière n'est pas fermable : pas de croix, pas de mémorisation par
 * visiteur. C'est le flag Directus qui fait office d'interrupteur.
 */
import { MIGRATIONS_NAME } from '#shared/migrations-seo';
import { MIGRATIONS_PATHS } from './migrations';

export interface CampaignBanner {
  /** Identifiant de campagne, aussi utilisé comme valeur `utm_campaign` */
  id: string;
  /**
   * Clé du feature flag. Tant qu'elle n'existe pas dans Directus, la valeur de
   * `DEFAULT_FEATURES` (app/config/features.config.ts) s'applique.
   */
  featureKey: string;
  /** Garde-fou local, prime sur tout le reste */
  enabled: boolean;
  /** Nature de l'annonce, lue par les lecteurs d'écran avant le titre (« Conférence », « Consultation citoyenne ») */
  kind: string;
  /** Pastille visible au-dessus du titre (« Nouveau »). Facultative. */
  badge?: string;
  /** Titre de la campagne, très court */
  title: string;
  /** Une phrase, l'accroche */
  question: string;
  /**
   * Ce qui donne envie de venir ou lève un frein à participer. Une ou deux,
   * courtes : le texte ne répète pas ce que l'affiche dit déjà.
   */
  reassurances: string[];
  /** Échéance telle qu'elle est lue par le citoyen ; vide = ligne absente */
  deadlineLabel: string;
  /** Fin réelle (ISO) : sert au compte à rebours ET à l'extinction automatique */
  endsAt: string;
  /**
   * Compte à rebours « J-3 » devant l'échéance. Il a un sens pour une date
   * limite (consultation), pas pour un événement d'une journée : `endsAt` y est
   * l'heure de clôture, le décompte tomberait un jour trop tard.
   */
  showCountdown: boolean;
  /** Libellé du bouton */
  ctaLabel: string;
  /**
   * Habillage du bouton. `youtube` : rouge avec le logo YouTube, pour un lien
   * vers une diffusion en direct. Absent : le jaune des boutons du site.
   */
  ctaVariant?: 'youtube';
  /**
   * Destination. Chemin du site (`/…`) : même onglet, sans UTM (des UTM sur un lien
   * interne couperaient la session GA4). URL externe : nouvel onglet, UTM ajoutés
   * par le composant.
   */
  url: string;
  /**
   * Second bouton, discret, lié à la campagne (ici le replay de la conférence).
   * Facultatif. Adresse externe : nouvel onglet. `icon` : graphique par défaut.
   */
  secondary?: { label: string; to: string; icon?: string };
  /**
   * Visuel de campagne, servi depuis `public/` pour ne pas dépendre d'un autre
   * domaine. Le cadre prend les proportions déclarées ici (`imageWidth` /
   * `imageHeight`) : l'affiche apparaît entière, sans recadrage, quel que soit
   * son format. Un visuel à fond sombre tient dans les DEUX thèmes ; un fond
   * clair éblouit en mode sombre.
   */
  image: string;
  imageWidth: number;
  imageHeight: number;
  /**
   * Porteur de la campagne quand ce n'est pas Vie Publique : son logo s'affiche
   * au-dessus du titre et dit où mène le lien. Absent pour nos propres annonces.
   */
  partner?: {
    name: string;
    /** Le logo sur fond clair, puis celui sur fond sombre */
    logoLight: string;
    logoDark: string;
  };
}

export const CAMPAIGN_BANNER: CampaignBanner = {
  // Depuis le 21/12/2026 au soir, la conférence est passée : même carte, même affiche, mais
  // le texte présente l'Observatoire, la date a disparu et le direct devient le replay.
  // (Avant : annonce de la conférence, bouton « Voir le live », éteinte à 18 h le jour même.)
  // Provisoire : une carte propre au tableau de bord la remplacera.
  id: 'conference-dakar-2026-12',
  featureKey: 'campaign_conference_dakar',
  enabled: true,
  kind: 'Nouveau',
  badge: 'Nouveau',
  title: MIGRATIONS_NAME,
  // Aucun chiffre ici : ils vivent dans le tableau de bord, avec leur source et leur période.
  question:
    'Arrivées aux Canaries, départs signalés, vies perdues en mer : les données présentées à la Conférence de Dakar, réunies et expliquées.',
  reassurances: [],
  deadlineLabel: '',
  // À prolonger ou à éteindre ici (ou par le flag Directus).
  endsAt: '2027-01-31T23:59:59Z',
  showCountdown: false,
  // Le clic sur la carte mène au tableau de bord ; le replay est le second bouton.
  ctaLabel: 'Consulter l’Observatoire',
  url: MIGRATIONS_PATHS.dashboard,
  secondary: {
    label: 'Voir le replay',
    to: 'https://www.youtube.com/@ViePubliqueSenegal/streams',
    icon: 'i-simple-icons-youtube',
  },
  image: '/img/conference-dakar-2026.webp',
  imageWidth: 1880,
  imageHeight: 940,
};
