/**
 * Mention de financement de l'Election Civic Tech Fund (ECTF, AfricTivistes) —
 * source UNIQUE du texte, des logos et des rubriques concernées.
 *
 * Le Fonds a soutenu la « Plateforme électorale citoyenne » (novembre 2025 –
 * octobre 2026) : la mention ne s'affiche donc que sur les rubriques listées dans
 * `ECTF_FUNDED_SECTIONS`, jamais sur le reste du site (voir
 * `/a-propos/financement-independance` : le Fonds ne finance pas la structure
 * globale de l'association).
 *
 * Texte : formule institutionnelle du Fonds, reprise de la plateforme sœur
 * `election.blogueurs.bj` — ne pas la reformuler. Logos : fichiers officiels du
 * site du Fonds, ni recolorés ni déformés (`public/logos/ectf/`).
 */

/** Préfixes de route des rubriques soutenues par le Fonds. */
export const ECTF_FUNDED_SECTIONS = ['/elections-senegal', '/collectivites-territoriales'] as const;

export function isEctfFundedPath(path: string): boolean {
  return ECTF_FUNDED_SECTIONS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export const ECTF_FUNDING_NOTICE =
  'Cette rubrique a été conçue avec le soutien financier du Election Civic Tech Fund de AfricTivistes. ' +
  'Son contenu relève de la seule responsabilité de Vie Publique Sénégal et ne reflète pas ' +
  'nécessairement les opinions de AfricTivistes. Ce fonds est mené dans le cadre des projets ' +
  'AHEAD Africa et Digitalise Youth.';

export interface FundingLogo {
  name: string;
  src: string;
  /** Dimensions réelles du fichier (évite tout décalage de mise en page au chargement). */
  width: number;
  height: number;
  /** Classes de hauteur d'affichage : les logos n'ont pas les mêmes proportions. */
  sizeClass: string;
  url: string;
}

export const ECTF_FUNDING_LOGOS: FundingLogo[] = [
  {
    name: 'Election Civic Tech Fund',
    src: '/logos/ectf/election-civic-tech-fund.webp',
    width: 207,
    height: 168,
    sizeClass: 'h-12 sm:h-14',
    url: 'https://electioncivictechfund.africtivistes.com/fr/projects/4',
  },
  {
    name: 'AfricTivistes',
    src: '/logos/ectf/africtivistes.webp',
    width: 295,
    height: 132,
    sizeClass: 'h-9 sm:h-11',
    url: 'https://africtivistes.com/',
  },
];
