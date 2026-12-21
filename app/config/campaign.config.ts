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
  /** Titre de la campagne, très court */
  title: string;
  /** Une phrase, l'accroche */
  question: string;
  /**
   * Ce qui donne envie de venir ou lève un frein à participer. Une ou deux,
   * courtes : le texte ne répète pas ce que l'affiche dit déjà.
   */
  reassurances: string[];
  /** Échéance telle qu'elle est lue par le citoyen */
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
   * Second bouton, discret, vers une page du site liée à la campagne (ici le
   * tableau de bord dont la conférence présente les données). Facultatif.
   */
  secondary?: { label: string; to: string };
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
  id: 'conference-dakar-2026-12',
  featureKey: 'campaign_conference_dakar',
  enabled: true,
  kind: 'Conférence',
  title: 'Conférence de Dakar sur le drame migratoire',
  question:
    'Pourquoi tant de jeunes partent-ils encore ? Données, témoignages et solutions pour les faire rester.',
  reassurances: [],
  deadlineLabel: 'Lundi 21 décembre 2026 · UCAD 2, Dakar',
  // Le Sénégal est à UTC+0 : la bannière s'éteint à la fin de la journée de conférence.
  endsAt: '2026-12-21T18:00:00Z',
  showCountdown: false,
  ctaLabel: 'Voir le live',
  ctaVariant: 'youtube',
  // Jour de la conférence (21/12/2026) : les directs de la chaîne YouTube de Vie Publique.
  // Avant : la page de l'événement (`/evenements/conference-dakar-2026`) et son inscription.
  url: 'https://www.youtube.com/@ViePubliqueSenegal/streams',
  secondary: { label: "Consulter l'Observatoire", to: '/migrations' },
  image: '/img/conference-dakar-2026.webp',
  imageWidth: 1880,
  imageHeight: 940,
};
