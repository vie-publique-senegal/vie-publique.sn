import { describe, expect, it } from 'vitest';
import {
  PUBLIC_API_ROUTE_LIST,
  PUBLIC_API_ROUTES,
  buildOpenApi,
  candidacyToPublic,
  electionToPublic,
  projectRow,
  resultToPublic,
  stationToPublic,
  toCsv,
} from '#shared/public-api-elections';

const keysOf = (id: keyof typeof PUBLIC_API_ROUTES) =>
  PUBLIC_API_ROUTES[id].columns.map(({ key }) => key);

describe('API publique des élections : contrat', () => {
  // Contrat de la v1 : ajouter une colonne en FIN de liste est permis ; en retirer, renommer
  // ou déplacer une casse les outils des réutilisateurs et demande une v2.
  it('garde les colonnes publiées', () => {
    expect(
      Object.fromEntries(PUBLIC_API_ROUTE_LIST.map((r) => [r.path, r.columns.map((c) => c.key)])),
    ).toMatchInlineSnapshot(`
        {
          "/carte-electorale": [
            "circonscription",
            "nom",
            "perimetre",
            "region",
            "electeurs",
            "bureaux",
            "lieux",
            "communes",
            "pays",
          ],
          "/carte-electorale/{circonscription}": [
            "commune",
            "pays",
            "representation_diplomatique",
            "localite",
            "lieu",
            "bureau",
            "electeurs",
          ],
          "/elections": [
            "slug",
            "nom",
            "type",
            "annee",
            "statut",
            "date_tour_1",
            "date_tour_2",
            "page",
          ],
          "/elections/{slug}": [
            "slug",
            "nom",
            "type",
            "annee",
            "statut",
            "date_tour_1",
            "date_tour_2",
            "page",
            "inscrits",
            "votants",
            "bulletins_nuls",
            "suffrages_exprimes",
            "taux_participation",
            "majorite_absolue",
            "quotient_national",
          ],
          "/elections/{slug}/candidatures": [
            "ordre",
            "formation",
            "nom",
            "sigle",
            "type",
            "tete_de_liste_prenom",
            "tete_de_liste_nom",
            "voix_tour_1",
            "pourcentage_tour_1",
            "voix_tour_2",
            "pourcentage_tour_2",
            "sieges",
            "sieges_departementaux",
            "sieges_nationaux",
          ],
          "/elections/{slug}/resultats": [
            "circonscription",
            "nom",
            "type",
            "departement",
            "region",
            "inscrits",
            "sieges",
            "participation_10h",
            "participation_12h",
            "participation_14h",
            "participation_17h",
            "votants_tour_1",
            "bulletins_nuls_tour_1",
            "suffrages_exprimes_tour_1",
            "taux_participation_tour_1",
            "en_tete_tour_1",
            "en_tete_nom_tour_1",
            "en_tete_voix_tour_1",
            "en_tete_pourcentage_tour_1",
            "votants_tour_2",
            "bulletins_nuls_tour_2",
            "suffrages_exprimes_tour_2",
            "taux_participation_tour_2",
            "en_tete_tour_2",
            "en_tete_nom_tour_2",
            "en_tete_voix_tour_2",
            "en_tete_pourcentage_tour_2",
          ],
        }
      `);
  });

  it('remplit chaque colonne depuis sa fonction de conversion', () => {
    const geo = { nom: null, departement: null, region: null };
    const produced = {
      election: electionToPublic({}, ''),
      candidatures: candidacyToPublic({}),
      resultats: resultToPublic({}, geo),
      bureaux: stationToPublic({}),
    };
    for (const [id, row] of Object.entries(produced)) {
      expect(Object.keys(row).sort(), id).toEqual([...keysOf(id as keyof typeof produced)].sort());
    }
  });

  it('ne laisse sortir aucune donnée personnelle ni note interne', () => {
    const row = projectRow(
      PUBLIC_API_ROUTES.candidatures.columns,
      candidacyToPublic({
        name: 'Liste',
        notes: 'interne',
        head_of_list: {
          first_name: 'Awa',
          last_name: 'Diop',
          birthdate: '1980-01-01',
          birthplace: 'Thiès',
          voter_number: '123456789',
          facebook: 'https://exemple.test',
        },
      }),
    );
    expect(row.tete_de_liste_nom).toBe('Diop');
    expect(JSON.stringify(row)).not.toMatch(/1980|Thiès|123456789|exemple|interne/);
  });
});

describe('API publique des élections : valeurs', () => {
  const { columns } = PUBLIC_API_ROUTES.candidatures;

  it('distingue zéro et absence de valeur', () => {
    const row = projectRow(
      columns,
      candidacyToPublic({ sieges: 0, voix: null, pourcentage: '54.28' }),
    );
    expect(row.sieges).toBe(0);
    expect(row.voix_tour_1).toBeNull();
    expect(row.pourcentage_tour_1).toBe(54.28);
  });

  it('additionne les sièges nationaux et départementaux', () => {
    // Le champ `sieges` du CMS ne porte que les sièges nationaux
    expect(candidacyToPublic({ sieges: 29, sieges_departement: 101 })).toMatchObject({
      sieges: 130,
      sieges_nationaux: 29,
      sieges_departementaux: 101,
    });
    expect(candidacyToPublic({ sieges: 1 }).sieges).toBe(1);
    expect(candidacyToPublic({}).sieges).toBeNull();
  });

  it('traduit les valeurs connues et laisse passer les autres', () => {
    expect(electionToPublic({ type: 'presidential', status: 'completed' }, '')).toMatchObject({
      type: 'presidentielle',
      statut: 'termine',
    });
    expect(electionToPublic({ type: 'referendum' }, '').type).toBe('referendum');
  });

  it('n’attribue pas les chiffres du premier tour au second', () => {
    const geo = { nom: 'Dakar', departement: 'Dakar', region: 'Dakar' };
    const row = resultToPublic(
      { winning_votes: 10, winning_coalition: { name: 'A', political_entity: { slug: 'a' } } },
      geo,
    );
    expect(row.en_tete_tour_1).toBe('a');
    expect(row.en_tete_tour_2).toBeUndefined();
    expect(row.en_tete_voix_tour_2).toBeUndefined();
  });
});

describe('API publique des élections : CSV', () => {
  const columns = [
    { key: 'nom', type: 'string', description: '' },
    { key: 'voix', type: 'integer', description: '' },
  ] as const;

  it('échappe virgules et guillemets, et neutralise les formules', () => {
    const csv = toCsv(columns, [
      { nom: 'École "A", Dakar', voix: 0 },
      { nom: '=1+1', voix: -5 },
      { nom: null, voix: null },
    ]);
    expect(csv).toBe('\uFEFFnom,voix\r\n"École ""A"", Dakar",0\r\n\'=1+1,-5\r\n,\r\n');
  });
});

describe('API publique des élections : OpenAPI', () => {
  it('décrit chaque route et chacun de ses paramètres d’adresse', () => {
    const document = buildOpenApi('https://exemple.test');
    expect(Object.keys(document.paths)).toEqual(PUBLIC_API_ROUTE_LIST.map(({ path }) => path));
    for (const route of PUBLIC_API_ROUTE_LIST) {
      const inPath = [...route.path.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
      const declared = route.params.filter((p) => p.in === 'path').map((p) => p.name);
      expect(declared, route.path).toEqual(inPath);
    }
  });
});
