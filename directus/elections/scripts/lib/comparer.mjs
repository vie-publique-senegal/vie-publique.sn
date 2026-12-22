/** Comparaison stricte de deux schémas : tout écart est listé, code de sortie 1. */

/**
 * Une relation posée directement en base n'a pas de métadonnées (`meta: null`). Recréée par
 * l'API, elle reçoit toujours celles par défaut, sans changement de comportement : les deux
 * formes sont tenues pour équivalentes. Toute autre valeur reste un écart.
 */
const avecMetaParDefaut = (relation) => ({
  ...relation,
  meta: relation.meta ?? {
    many_collection: relation.collection,
    many_field: relation.field,
    one_collection: relation.related_collection,
    one_deselect_action: 'nullify',
  },
});

/** Aplati un schéma en `chemin → valeur`. */
function aplatir(schema) {
  const plat = new Map();
  const poser = (chemin, valeur) => {
    if (valeur && typeof valeur === 'object' && !Array.isArray(valeur)) {
      for (const [cle, sousValeur] of Object.entries(valeur)) poser(`${chemin}.${cle}`, sousValeur);
    } else {
      plat.set(chemin, JSON.stringify(valeur ?? null));
    }
  };
  for (const { collection, fields = [], relations = [], ...reste } of [
    ...schema.dossiers,
    ...schema.collections,
  ]) {
    poser(collection, reste);
    for (const champ of fields) poser(`${collection}/champ/${champ.field}`, champ);
    for (const relation of relations)
      poser(`${collection}/relation/${relation.field}`, avecMetaParDefaut(relation));
  }
  return plat;
}

export function comparerSchemas(a, b, nomA, nomB) {
  const [platA, platB] = [aplatir(a), aplatir(b)];
  const ecarts = [...new Set([...platA.keys(), ...platB.keys()])]
    .filter((cle) => (platA.get(cle) ?? 'null') !== (platB.get(cle) ?? 'null'))
    .sort();
  for (const cle of ecarts) {
    console.log(`  ≠ ${cle}\n      ${nomA} : ${platA.get(cle)}\n      ${nomB} : ${platB.get(cle)}`);
  }
  if (ecarts.length > 0) {
    console.error(`\n✗ ${ecarts.length} écart(s) entre ${nomA} et ${nomB}`);
    process.exitCode = 1;
  } else {
    console.log(`✓ Schémas identiques (${platA.size} propriétés comparées)`);
  }
  return ecarts.length;
}
