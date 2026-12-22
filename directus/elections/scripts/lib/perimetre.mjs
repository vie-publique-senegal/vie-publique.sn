/** Collections nécessaires au module électoral, telles que déployées en production. */

/** Dossiers d'affichage (sans table). */
export const DOSSIERS = ['Election', 'Geography', 'Documents', 'NewsFolder'];

export const COLLECTIONS = [
  // Module électoral
  'elections',
  'elections_documents',
  'election_candidates',
  'election_coalition',
  'election_coalition_videos',
  'election_constituencies',
  'election_constituency_coalition_results',
  'election_constituency_results',
  'election_electoral_files',
  'election_electoral_guide',
  'election_electoral_lists',
  'election_persons',
  'election_political_entities',
  'election_polling_stations',
  'election_programs',
  'election_pvs',
  // Anciennes collections, encore lues par le site en repli
  'carte',
  'election_map_diaspora',
  'election_map_national',
  // Référentiel géographique versionné
  'geo_demographic_observations',
  'geo_entities',
  'geo_entity_names',
  'geo_entity_versions',
  'geo_event_entities',
  'geo_events',
  // Documents rattachés aux élections, aux fichiers électoraux et aux programmes
  'document_families',
  'document_types',
  'documents',
  // Actualités affichées sur l'accueil du module
  'news',
  'news_category',
];

/** Dossiers de la médiathèque désignés par les champs de fichier du schéma. */
export const DOSSIERS_FICHIERS = [
  { id: '66aad108-cc1e-4967-8b4c-5df13106b47f', name: 'documents' },
  { id: 'd4a49339-90cd-4103-805a-279d2fc3e052', name: 'election' },
  { id: '66680854-2ee5-4d36-8067-1a930e1bfb7c', name: 'news' },
];
