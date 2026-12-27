/**
 * L'association Vie Publique Sénégal, éditrice de vie-publique.sn — source UNIQUE de son nom,
 * de son adresse et de son identité dans les données structurées.
 *
 * Partage des rôles : vie-publique.sn = l'information publique ; viepubliquesenegal.org =
 * l'association. Les pieds de page y mènent par un lien ordinaire, sans `nofollow`.
 */
export const ASSOCIATION_NAME = 'Vie Publique Sénégal';

export const ASSOCIATION_URL = 'https://viepubliquesenegal.org';

/** Identifiant déclaré par viepubliquesenegal.org lui-même : ne pas le modifier d'un seul côté. */
export const ASSOCIATION_ID = `${ASSOCIATION_URL}/#association`;

/** URL publique stable et matricielle : Google n'accepte pas une adresse de fichier hachée. */
const ASSOCIATION_LOGO = 'https://www.vie-publique.sn/logos/logo-transparent-carre.png';

/**
 * L'association en JSON-LD, pour tout `publisher`, `author` ou `organizer` de la plateforme.
 * Jamais `creator` d'une donnée d'un tiers. Le nom et le logo accompagnent toujours
 * l'identifiant : un moteur ne va pas les chercher sur l'autre site.
 */
export const ASSOCIATION_SCHEMA = {
  '@type': 'NGO',
  '@id': ASSOCIATION_ID,
  name: ASSOCIATION_NAME,
  url: `${ASSOCIATION_URL}/`,
  logo: { '@type': 'ImageObject', url: ASSOCIATION_LOGO },
};

/** Profils officiels de l'association. */
export const ASSOCIATION_PROFILES = [
  'https://x.com/ViePubliqueSN',
  'https://www.facebook.com/ViePubliqueSenegal',
  'https://www.instagram.com/viepubliquesn/',
  'https://www.linkedin.com/company/vie-publique-sn/',
];

/** Pages de référence de la PLATEFORME (site et application), pas de l'association. */
export const PLATFORM_PROFILES = [
  'https://www.wikidata.org/wiki/Q140571616',
  'https://github.com/vie-publique-senegal/vie-publique.sn',
  'https://play.google.com/store/apps/details?id=sn.viepublique.app',
  'https://apps.apple.com/app/id6757257552',
];
