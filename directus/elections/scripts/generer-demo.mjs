#!/usr/bin/env node
/**
 * Fabrique le jeu de démonstration (`demo/donnees.json`). Aucun appel réseau, aucun hasard :
 * deux exécutions donnent le même fichier. À modifier pour adapter la démo à un autre pays.
 *
 * FICTIF : élections, partis, personnes, électeurs, bureaux de vote, populations, résultats.
 * RÉEL : les noms des régions, départements et communes, car les contours de `public/geo/`
 * sont joints par leur slug.
 *
 * Les identifiants commencent à 900001 : ils ne croisent pas ceux d'une base déjà remplie,
 * et l'import sait reconnaître ce qu'il a déjà posé.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { DOSSIER_DEMO } from './lib/directus.mjs';

const PREMIER_ID = 900001;

/** Fichiers de `demo/fichiers/`, désignés par un identifiant fixe. */
const idFichier = (rang) => `00000000-0000-4000-8000-${String(rang).padStart(12, '0')}`;
const fichiers = [{ id: idFichier(1), fichier: 'document.pdf', title: 'Document de démonstration' }];
const FICHIER_PDF = fichiers[0].id;

/** Tables dans l'ordre d'import : chaque ligne ne désigne que des lignes déjà posées. */
const tables = {
  documents: [],
  news_category: [],
  news: [],
  geo_events: [],
  geo_entities: [],
  geo_entity_versions: [],
  geo_demographic_observations: [],
  election_constituencies: [],
  election_electoral_files: [],
  election_polling_stations: [],
  elections: [],
  elections_documents: [],
  election_political_entities: [],
  election_persons: [],
  election_coalition: [],
  election_electoral_lists: [],
  election_candidates: [],
  election_programs: [],
  election_constituency_results: [],
  election_constituency_coalition_results: [],
};

function ajouter(table, ligne) {
  const complete = { id: PREMIER_ID + tables[table].length, ...ligne };
  tables[table].push(complete);
  return complete;
}

const slugifier = (texte) =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const majuscules = (texte) => slugifier(texte).replace(/-/g, ' ').toUpperCase();
const somme = (liste, valeur) => liste.reduce((total, element) => total + valeur(element), 0);
const pourcentage = (partie, tout) => Math.round((partie / tout) * 10000) / 100;

/** Répartit un entier selon des poids, au plus fort reste : la somme est toujours exacte. */
function repartir(total, poids) {
  const totalPoids = somme(poids, (p) => p);
  const parts = poids.map((p, rang) => {
    const exact = (total * p) / totalPoids;
    return { rang, entier: Math.floor(exact), reste: exact - Math.floor(exact) };
  });
  const manque = total - somme(parts, (p) => p.entier);
  [...parts]
    .sort((a, b) => b.reste - a.reste || a.rang - b.rang)
    .slice(0, manque)
    .forEach((p) => (p.entier += 1));
  return parts.map((p) => p.entier);
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

const ajouterDocument = (title, description) =>
  ajouter('documents', {
    status: 'published',
    title,
    slug: slugifier(title),
    description,
    family: 'election',
    type: 'election',
    publish_date: '2020-01-15',
    source_name: 'Jeu de démonstration',
    file: FICHIER_PDF,
  });

const docRegles = ajouterDocument(
  'Règles électorales (démonstration)',
  'Document fictif, sans valeur juridique.',
);
const docCarte = ajouterDocument(
  'Arrêté portant carte électorale (démonstration)',
  'Document fictif, sans valeur juridique.',
);
const docProgramme = ajouterDocument(
  'Programme du Parti du Baobab (démonstration)',
  "Programme fictif d'un parti fictif.",
);

// ---------------------------------------------------------------------------
// Actualités : l'accueil du module affiche celles de la catégorie « Election »
// ---------------------------------------------------------------------------

const categorie = ajouter('news_category', { name: 'Election', slug: 'election' });
for (const [title, date_published, content] of [
  [
    'Présidentielle 2020 : second tour organisé (démonstration)',
    '2020-10-05T09:00:00',
    '<p>Article fictif : aucun candidat n’a obtenu la majorité absolue au premier tour.</p>',
  ],
  [
    'Législatives 2021 : la campagne est ouverte (démonstration)',
    '2021-02-21T09:00:00',
    '<p>Article fictif : trois listes se présentent aux élections législatives.</p>',
  ],
]) {
  ajouter('news', {
    status: 'published',
    title,
    slug: slugifier(title),
    content,
    date_published,
    category: categorie.id,
    featured: false,
  });
}

// ---------------------------------------------------------------------------
// Géographie et circonscriptions
// ---------------------------------------------------------------------------

const DATE_DECOUPAGE = '2020-01-01';
const evenement = ajouter('geo_events', {
  status: 'published',
  slug: 'decoupage-demonstration',
  type: 'snapshot_reference',
  description: 'Extrait du découpage administratif, pour la démonstration',
  effective_date: DATE_DECOUPAGE,
  source_document: docRegles.id,
});

function ajouterEntite(level, name, slug, parent) {
  const entite = ajouter('geo_entities', {
    status: 'published',
    slug,
    level,
    country: 'SN',
    name_current: name,
  });
  ajouter('geo_entity_versions', {
    status: 'published',
    entity: entite.id,
    name,
    parent: parent?.id ?? null,
    valid_from: DATE_DECOUPAGE,
    valid_from_precision: 'borne_superieure',
    source_event: evenement.id,
    uk: `${entite.id}|${DATE_DECOUPAGE}`,
    open_key: entite.id,
  });
  return entite;
}

/** `slugs` : slugs publics des communes, distincts de celui de leur département. */
const DEPARTEMENTS = [
  {
    nom: 'Dakar',
    sieges: 3,
    communes: [
      ['Dakar-Plateau', 'dakar-plateau'],
      ['Yoff', 'yoff'],
    ],
  },
  {
    nom: 'Thiès',
    sieges: 2,
    communes: [
      ['Thiès Nord', 'thies-nord'],
      ['Kayar', 'kayar'],
    ],
  },
  {
    nom: 'Saint-Louis',
    sieges: 1,
    communes: [
      ['Saint-Louis', 'saint-louis-saint-louis'],
      ['Gandon', 'gandon'],
    ],
  },
  {
    nom: 'Tambacounda',
    sieges: 1,
    communes: [
      ['Tambacounda', 'tambacounda-tambacounda'],
      ['Missirah', 'missirah-tambacounda'],
    ],
  },
  {
    nom: 'Ziguinchor',
    sieges: 1,
    communes: [
      ['Ziguinchor', 'ziguinchor-ziguinchor'],
      ['Niaguis', 'niaguis'],
    ],
  },
];

const fichierElectoral = (scope, libelle, document) =>
  ajouter('election_electoral_files', {
    status: 'published',
    name: `Fichier électoral 2020 — ${libelle} (démonstration)`,
    scope,
    year: 2020,
    revision_type: 'ordinaire',
    period_start: '2020-02-01',
    period_end: '2020-07-31',
    document,
  });
const fichierNational = fichierElectoral('national', 'national', docCarte.id);
const fichierDiaspora = fichierElectoral('diaspora', 'diaspora', docCarte.id);

/** Bureaux de vote : deux lieux de deux bureaux, de 320 à 590 électeurs chacun. */
function ajouterBureaux(electoral_file, constituency, lieux, details) {
  for (const polling_place of lieux) {
    for (const office_number of ['1', '2']) {
      const rang = tables.election_polling_stations.length;
      ajouter('election_polling_stations', {
        status: 'published',
        electoral_file,
        constituency,
        polling_place,
        office_number,
        voters: 320 + ((rang * 73) % 271),
        ...details,
      });
    }
  }
}

const circonscriptions = [];
for (const [rang, { nom, sieges, communes }] of DEPARTEMENTS.entries()) {
  const region = ajouterEntite('region', nom, `region-${slugifier(nom)}`, null);
  const departement = ajouterEntite('departement', nom, `departement-${slugifier(nom)}`, region);
  const circonscription = ajouter('election_constituencies', {
    status: 'published',
    name: majuscules(nom),
    type: 'national',
    nationale_type: 'departement',
    seats: sieges,
    region: majuscules(nom),
    slug: slugifier(nom),
    geo_entity: departement.id,
  });
  circonscriptions.push(circonscription);

  for (const [rangCommune, [nomCommune, slugCommune]] of communes.entries()) {
    const commune = ajouterEntite(
      'commune',
      nomCommune,
      `commune-${slugifier(nomCommune)}-${slugifier(nom)}`,
      departement,
    );
    const edition = 'Démonstration (valeur fictive)';
    ajouter('geo_demographic_observations', {
      status: 'published',
      entity: commune.id,
      year: 2020,
      observation_type: 'estimate',
      source_edition: edition,
      population: 10000 - rang * 1000 - rangCommune * 3000,
      uk: `${commune.id}|2020|estimate|${edition}`,
    });
    ajouter('election_constituencies', {
      status: 'published',
      name: nomCommune,
      type: 'national',
      nationale_type: 'commune',
      slug: slugCommune,
      geo_entity: commune.id,
    });
    ajouterBureaux(
      fichierNational.id,
      circonscription.id,
      [`ECOLE DEMO ${majuscules(nomCommune)} A`, `ECOLE DEMO ${majuscules(nomCommune)} B`],
      { municipality: majuscules(nomCommune), implantation: 'COUR PRINCIPALE' },
    );
  }
}

const zoneDiaspora = ajouter('election_constituencies', {
  status: 'published',
  name: 'AFRIQUE OUEST',
  type: 'diaspora',
  seats: 1,
  slug: 'afrique-ouest',
});
circonscriptions.push(zoneDiaspora);
for (const [country, locality] of [
  ['MALI', 'BAMAKO'],
  ["COTE D'IVOIRE", 'ABIDJAN'],
]) {
  ajouterBureaux(fichierDiaspora.id, zoneDiaspora.id, [`CONSULAT DEMO ${locality}`], {
    country,
    locality,
    diplomatic_representation: country,
  });
}

const inscrits = (circonscription) =>
  somme(
    tables.election_polling_stations.filter((b) => b.constituency === circonscription.id),
    (b) => b.voters,
  );

// ---------------------------------------------------------------------------
// Partis et personnes : créés une fois, réutilisés d'un scrutin à l'autre
// ---------------------------------------------------------------------------

const PARTIS = [
  { nom: 'Parti du Baobab', sigle: 'PBD', type: 'party', couleur: '#15803D' },
  { nom: 'Coalition du Grand Fleuve', sigle: 'CGF', type: 'coalition', couleur: '#1D4ED8' },
  { nom: 'Union des Dunes', sigle: 'UDD', type: 'coalition', couleur: '#D97706' },
  { nom: 'Liste indépendante de la Lagune', sigle: 'LIL', type: 'independent', couleur: '#7C3AED' },
].map((parti) => {
  const logo = {
    id: idFichier(fichiers.length + 1),
    fichier: `${slugifier(parti.nom)}.png`,
    title: `Logo fictif : ${parti.nom}`,
  };
  fichiers.push(logo);
  return { ...parti, logo: logo.id };
}).map((parti) => ({
  ...parti,
  entite: ajouter('election_political_entities', {
    status: 'published',
    name: parti.nom,
    slug: slugifier(parti.nom),
    acronym: parti.sigle,
    type: parti.type,
    color: parti.couleur,
    logo: parti.logo,
    description: 'Formation politique fictive.',
  }),
}));

const PRENOMS = [
  ['Awa', 'F'],
  ['Moussa', 'M'],
  ['Fatou', 'F'],
  ['Ibrahima', 'M'],
  ['Mariama', 'F'],
  ['Cheikh', 'M'],
  ['Aminata', 'F'],
];
/** Noms de plantes : aucune confusion possible avec une personne réelle. */
const NOMS = [
  'Tamarinier',
  'Flamboyant',
  'Hibiscus',
  'Bougainvillier',
  'Palétuvier',
  'Citronnelle',
];
const PROFESSIONS = [
  'Juriste',
  'Médecin',
  'Architecte',
  'Comptable',
  'Journaliste',
  'Fonctionnaire',
];

function creerPersonne() {
  const rang = tables.election_persons.length;
  if (rang >= PRENOMS.length * NOMS.length) throw new Error('Plus de noms fictifs disponibles.');
  // 7 prénoms et 6 noms, premiers entre eux : 42 couples tous différents.
  const [first_name, gender] = PRENOMS[rang % PRENOMS.length];
  const last_name = NOMS[rang % NOMS.length];
  const profession = PROFESSIONS[(rang * 5 + Math.floor(rang / 4)) % PROFESSIONS.length];
  return ajouter('election_persons', {
    status: 'published',
    first_name,
    last_name,
    slug: slugifier(`${first_name} ${last_name}`),
    gender,
    profession,
    short_bio: 'Personne fictive, créée pour la démonstration.',
  });
}
const chefs = PARTIS.map(() => creerPersonne());

function ajouterListe({ name, type, election, coalition, constituency, is_substitute }, personnes) {
  const liste = ajouter('election_electoral_lists', {
    status: 'published',
    name,
    type,
    election: election.id,
    coalition: coalition.id,
    constituency: constituency?.id ?? null,
    is_substitute: Boolean(is_substitute),
  });
  const candidats = personnes.map((personne, rang) =>
    ajouter('election_candidates', {
      status: 'published',
      person: personne.id,
      // Champs d'identité d'origine, encore présents et remplis en production
      first_name: personne.first_name,
      last_name: personne.last_name,
      gender: personne.gender,
      profession: personne.profession,
      position: rang + 1,
      electoral_list: liste.id,
      is_substitute: Boolean(is_substitute),
      is_elected: false,
    }),
  );
  return { liste, candidats };
}

const ajouterParticipation = (parti, rang) =>
  ajouter('election_coalition', {
    status: 'published',
    political_entity: parti.entite.id,
    list_order: rang + 1,
    color: parti.couleur,
    logo: parti.logo,
    // Posé en seconde passe par l'import : le candidat n'existe pas encore.
    head_of_list: null,
  });

// ---------------------------------------------------------------------------
// Résultats
// ---------------------------------------------------------------------------

/** Dépouillement d'une circonscription : les votes de chacun somment aux exprimés. */
function depouiller(circonscription, taux, coalitions, poids) {
  const voters = inscrits(circonscription);
  const votants = Math.round(voters * taux);
  const nuls = Math.round(votants * 0.012);
  const exprimes = votants - nuls;
  const voix = repartir(exprimes, poids);
  const classement = coalitions
    .map((coalition, rang) => ({ coalition, voix: voix[rang] }))
    .sort((a, b) => b.voix - a.voix);
  return { circonscription, voters, votants, nuls, exprimes, classement };
}

function ajouterClassement(resultat, tour, { classement, exprimes }) {
  for (const { coalition, voix } of classement) {
    ajouter('election_constituency_coalition_results', {
      status: 'published',
      result: resultat.id,
      coalition: coalition.id,
      round: tour,
      votes: voix,
      percentage: pourcentage(voix, exprimes),
    });
  }
}

const voixDe = (tour, coalition) =>
  somme(tour, (d) => d.classement.find((c) => c.coalition === coalition)?.voix ?? 0);

function totaux(tour) {
  const voters = somme(tour, (d) => d.voters);
  const votants = somme(tour, (d) => d.votants);
  return {
    registered_voters: voters,
    voters_count: votants,
    null_ballots: somme(tour, (d) => d.nuls),
    valid_votes: somme(tour, (d) => d.exprimes),
    participation_rate: pourcentage(votants, voters),
  };
}

function ajouterElection(champs) {
  const election = ajouter('elections', {
    status: 'completed',
    description: 'Scrutin fictif : partis, candidats et résultats sont inventés.',
    electoral_file_national: fichierNational.id,
    electoral_file_diaspora: fichierDiaspora.id,
    pv_upload_active: false,
    ...champs,
  });
  ajouter('elections_documents', { elections_id: election.id, documents_id: docRegles.id });
  return election;
}

const TAUX = [0.61, 0.58, 0.64, 0.55, 0.52, 0.47];

// --- Présidentielle à deux tours --------------------------------------------

const presidentielle = ajouterElection({
  name: 'Présidentielle 2020 (démonstration)',
  slug: 'presidentielle-demo',
  type: 'presidential',
  year: 2020,
  rounds: 2,
  election_date: '2020-10-04',
  election_date_round_2: '2020-10-25',
  campaign_start_date: '2020-09-13',
  campaign_end_date: '2020-10-02',
});
const candidatures = PARTIS.map((parti, rang) => {
  const coalition = ajouterParticipation(parti, rang);
  const { candidats } = ajouterListe(
    {
      name: `${parti.nom} — présidentielle`,
      type: 'national',
      election: presidentielle,
      coalition,
    },
    [chefs[rang]],
  );
  coalition.head_of_list = candidats[0].id;
  return coalition;
});
ajouter('election_programs', {
  status: 'published',
  participation: candidatures[0].id,
  document: docProgramme.id,
  language: 'french',
});

const POIDS_PRESIDENTIELLE = [
  [38, 34, 18, 10],
  [41, 30, 20, 9],
  [27, 44, 19, 10],
  [36, 25, 31, 8],
  [33, 28, 15, 24],
  [40, 37, 14, 9],
];
const POIDS_SECOND_TOUR = [
  [54, 46],
  [57, 43],
  [41, 59],
  [55, 45],
  [58, 42],
  [51, 49],
];
const tour1 = circonscriptions.map((c, i) =>
  depouiller(c, TAUX[i], candidatures, POIDS_PRESIDENTIELLE[i]),
);
const finalistes = [...candidatures]
  .sort((a, b) => voixDe(tour1, b) - voixDe(tour1, a))
  .slice(0, 2);
const tour2 = circonscriptions.map((c, i) =>
  depouiller(c, TAUX[i] - 0.04, finalistes, POIDS_SECOND_TOUR[i]),
);

for (const [i, t1] of tour1.entries()) {
  const t2 = tour2[i];
  const taux = pourcentage(t1.votants, t1.voters);
  const aHeure = (part) => Math.round(taux * part * 10) / 10;
  const resultat = ajouter('election_constituency_results', {
    status: 'published',
    election: presidentielle.id,
    constituency: t1.circonscription.id,
    voters: t1.voters,
    voters_count: t1.votants,
    null_ballots: t1.nuls,
    valid_votes: t1.exprimes,
    participation_rate: taux,
    participation_10h: aHeure(0.2),
    participation_12h: aHeure(0.42),
    participation_14h: aHeure(0.65),
    participation_17h: aHeure(0.93),
    winning_coalition: t1.classement[0].coalition.id,
    winning_votes: t1.classement[0].voix,
    winning_percentage: pourcentage(t1.classement[0].voix, t1.exprimes),
    round_2_voters_count: t2.votants,
    round_2_null_ballots: t2.nuls,
    round_2_valid_votes: t2.exprimes,
    round_2_participation_rate: pourcentage(t2.votants, t2.voters),
    round_2_winning_coalition: t2.classement[0].coalition.id,
    round_2_winning_votes: t2.classement[0].voix,
    round_2_winning_percentage: pourcentage(t2.classement[0].voix, t2.exprimes),
  });
  ajouterClassement(resultat, 1, t1);
  ajouterClassement(resultat, 2, t2);
}

Object.assign(presidentielle, totaux(tour1));
presidentielle.absolute_majority = Math.floor(presidentielle.valid_votes / 2) + 1;
for (const coalition of candidatures) {
  coalition.voix = voixDe(tour1, coalition);
  coalition.pourcentage = pourcentage(coalition.voix, presidentielle.valid_votes);
}
const exprimesTour2 = somme(tour2, (d) => d.exprimes);
for (const coalition of finalistes) {
  coalition.round_2_voix = voixDe(tour2, coalition);
  coalition.round_2_pourcentage = pourcentage(coalition.round_2_voix, exprimesTour2);
}

// --- Législatives : scrutin majoritaire local, proportionnelle nationale -----

const SIEGES_NATIONAUX = 4;
const legislatives = ajouterElection({
  name: 'Législatives 2021 (démonstration)',
  slug: 'legislatives-demo',
  type: 'legislative',
  year: 2021,
  rounds: 1,
  election_date: '2021-03-14',
  campaign_start_date: '2021-02-21',
  campaign_end_date: '2021-03-12',
});

const POIDS_LEGISLATIVES = [
  [44, 35, 21],
  [46, 32, 22],
  [30, 48, 22],
  [33, 24, 43],
  [41, 36, 23],
  [37, 42, 21],
];
const equipes = PARTIS.slice(0, 3).map((parti, rang) => {
  const coalition = ajouterParticipation(parti, rang);
  const commun = { election: legislatives, coalition };
  const colistiers = Array.from({ length: SIEGES_NATIONAUX - 1 }, creerPersonne);
  const nationale = ajouterListe(
    { ...commun, name: `${parti.nom} — nationale`, type: 'national' },
    [chefs[rang], ...colistiers],
  );
  coalition.head_of_list = nationale.candidats[0].id;
  return { parti, coalition, commun, nationale, locales: new Map() };
});
// Une liste par circonscription ; l'Union des Dunes est absente de la diaspora et de
// Ziguinchor, pour montrer une présence partielle dans les statistiques.
for (const circonscription of circonscriptions) {
  for (const [rang, equipe] of equipes.entries()) {
    if (rang === 2 && ['afrique-ouest', 'ziguinchor'].includes(circonscription.slug)) continue;
    const personnes = Array.from({ length: circonscription.seats }, creerPersonne);
    equipe.locales.set(
      circonscription,
      ajouterListe(
        {
          ...equipe.commun,
          name: `${equipe.parti.nom} — ${circonscription.name}`,
          type: circonscription.type === 'diaspora' ? 'diaspora' : 'departmental',
          constituency: circonscription,
        },
        personnes,
      ),
    );
  }
}

const elire = (candidats) => candidats.forEach((candidat) => (candidat.is_elected = true));
const depouillement = circonscriptions.map((circonscription, i) => {
  const presents = equipes.filter((e) => e.locales.has(circonscription));
  return depouiller(
    circonscription,
    TAUX[i] - 0.08,
    presents.map((e) => e.coalition),
    presents.map((e) => POIDS_LEGISLATIVES[i][equipes.indexOf(e)]),
  );
});
const siegesLocaux = new Map(equipes.map((e) => [e.coalition, 0]));
for (const d of depouillement) {
  const { coalition, voix } = d.classement[0];
  const { liste, candidats } = equipes
    .find((e) => e.coalition === coalition)
    .locales.get(d.circonscription);
  elire(candidats);
  siegesLocaux.set(coalition, siegesLocaux.get(coalition) + d.circonscription.seats);
  const resultat = ajouter('election_constituency_results', {
    status: 'published',
    election: legislatives.id,
    constituency: d.circonscription.id,
    seat: d.circonscription.seats,
    voters: d.voters,
    voters_count: d.votants,
    null_ballots: d.nuls,
    valid_votes: d.exprimes,
    participation_rate: pourcentage(d.votants, d.voters),
    winning_coalition: coalition.id,
    winning_list: liste.id,
    winning_votes: voix,
    winning_percentage: pourcentage(voix, d.exprimes),
  });
  ajouterClassement(resultat, 1, d);
}
Object.assign(legislatives, totaux(depouillement));
legislatives.national_quotient =
  Math.round((legislatives.valid_votes / SIEGES_NATIONAUX) * 100) / 100;
const siegesNationaux = repartir(
  SIEGES_NATIONAUX,
  equipes.map((e) => voixDe(depouillement, e.coalition)),
);
for (const [rang, { coalition, nationale }] of equipes.entries()) {
  coalition.voix = voixDe(depouillement, coalition);
  coalition.pourcentage = pourcentage(coalition.voix, legislatives.valid_votes);
  // Le site additionne `sieges` (national) et `sieges_departement`.
  coalition.sieges = siegesNationaux[rang];
  coalition.sieges_departement = siegesLocaux.get(coalition);
  elire(nationale.candidats.slice(0, siegesNationaux[rang]));
}

// ---------------------------------------------------------------------------

const ecrire = (nom, contenu) =>
  writeFileSync(path.join(DOSSIER_DEMO, nom), `${JSON.stringify(contenu, null, 2)}\n`);
ecrire('donnees.json', tables);
ecrire('fichiers.json', fichiers);
for (const [table, lignes] of Object.entries(tables)) console.log(`  ${table} : ${lignes.length}`);
console.log(`✓ ${somme(Object.values(tables), (l) => l.length)} lignes`);
