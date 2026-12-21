// Deux récits : la pirogue partie de Fass Boye le 10 juillet 2023 et celle partie de Bargny le 19 novembre 2026.
// Chaque phrase reprend un fait publié par la source citée ; rien n'est déduit ni complété.
// Chiffres des deux récits : ceux des fiches d'événement de l'Observatoire (EVT-006 Bargny, EVT-008 Fass Boye).
const docs={
 ap:['AP, 18 déc. 2023 (reprise)','https://www.tribuneindia.com/news/world/hallucinations-thirst-and-desperation-how-migrants-endured-36-days-at-sea-573145'],
 maese:['Ministère sénégalais, repris par Dakaractu, 15 août 2023','https://www.dakaractu.com/Immigration-irreguliere-Sur-une-embarcation-de-101-passagers-qui-a-quitte-Fass-Boye-Thies--38-ont-ete-secourus-MAESE_a237032.html'],
 oim:['OIM et autorités, citées par Al Jazeera, 16 août 2023','https://www.aljazeera.com/news/2023/8/16/dozens-feared-dead-after-boat-capsizes-off-cape-verde'],
 reuters:['Reuters, 22 août 2023 (reprise)','https://www.thestar.com.my/news/world/2023/08/22/senegal-brings-back-survivors-of-drifting-migrant-boat'],
 reue:['Urgentistes de l’hôpital d’El Hierro, 2024','https://www.reue.org/wp-content/uploads/2025/11/01-02.pdf'],
 samou:['Samou et al., revue Atmosphere, 2023','https://www.mdpi.com/2073-4433/14/7/1142'],
 miami:['Université de Miami, courant des Canaries','https://web.archive.org/web/2022id_/https://oceancurrents.rsmas.miami.edu/atlantic/canary.html'],
 afp:['AFP, reprise par Le360 Afrique, 17 déc. 2026','https://afrique.le360.ma/societe/migration-au-senegal-un-survivant-raconte-sa-traversee-maudite-hante-par-219-morts-en-mer_V5OC36DJURFMVIQ3ACCHVYYWLE/'],
 finfo:['France Info, reportage à Bargny, 15 déc. 2026','https://www.youtube.com/watch?v=UAH9O9dg9so'],
 obs:['Observatoire, fiche de l’événement','https://www.vie-publique.sn/migrations/evenements/pirogue-bargny-novembre-2026'],
 obsfb:['Observatoire, fiche de l’événement','https://www.vie-publique.sn/migrations/evenements/pirogue-fass-boye-juillet-2023']
};
// [titre, repère de temps et de lieu, texte, source]
const fbChapters=[
['Fass Boye','Fass Boye · 10 juillet 2023','Une pirogue de pêche quitte Fass Boye, dans la région de Thiès, pour les îles Canaries. Selon les rescapés cités par le ministère sénégalais des Affaires étrangères, 101 personnes sont à bord.','maese'],
['Une semaine de mer','Jour 1 · Le départ','Le voyage devait durer une semaine, écrit l’agence AP. À bord, 101 hommes et garçons, dont des pêcheurs de Fass Boye.','ap'],
['Lentement, sans incident','Jours 1 à 4 · En mer','Les premiers jours, la traversée avance lentement mais sans incident, selon les rescapés interrogés par l’AP.','ap'],
['Le vent tourne','Jour 5 · En mer','Au cinquième jour, les vents deviennent contraires. Les tensions montent à bord, raconte à l’AP un pêcheur de Fass Boye.','ap'],
['Plus de carburant','Jour 10 · En mer','« Quand nous pouvions presque voir l’Espagne, le carburant s’est épuisé », dit un rescapé à l’AP. C’est le dixième jour. La pirogue est poussée toujours plus loin de sa destination.','ap'],
['Les cargos passent','Dérive · En mer','Presque chaque jour, d’immenses cargos croisent la pirogue et la déstabilisent. Aucun ne lui porte secours, rapporte l’AP.','ap'],
['Un mois','Vers le trentième jour · En mer','Aucune terre n’est en vue. À l’approche du premier mois, des hommes se jettent à l’eau pour tenter de nager jusqu’à un rivage. Trente hommes et garçons sont morts ainsi, disent les rescapés à l’AP.','ap'],
['Des lumières','Jour 36 · 14 août 2023','Deux nuits plus tard, des lumières apparaissent. C’est le Zillarri, un navire d’appui à la pêche au thon. La pirogue est à 290 kilomètres au nord-est du Cap-Vert. Il reste 38 survivants.','ap'],
['Palmeira','Île de Sal · Cap-Vert','Le navire reçoit l’ordre de conduire les rescapés au port le plus proche : Palmeira, sur l’île de Sal. Sept d’entre eux doivent être hospitalisés, selon un responsable de santé cité par l’AFP.','oim'],
['Le bilan','Bilan publié · Août 2023','Selon l’OIM : 38 rescapés, dont quatre enfants de 12 à 16 ans ; les dépouilles de sept personnes ; 56 personnes portées disparues. Le 21 août, 37 rescapés sont ramenés au Sénégal par avion.','oim']
];
function ref(key,where,title,body){return [where,title,body,docs[key][0]+' ↗',docs[key][1]]}
// Repères : une étape sans repère vaut null, le bouton « Repères » est alors masqué.
const fbFacts=[
ref('maese','Ministère sénégalais · 15 août 2023','101 personnes à bord','Le nombre vient des témoignages des rescapés, rapportés par le ministère. La taille de la pirogue n’a pas été publiée : celle de la scène est schématique.'),
ref('reue','Hôpital d’El Hierro · 2024','1 400 à 1 800 km','Des médecins urgentistes de l’île d’El Hierro décrivent des traversées de 1 400 à 1 800 km, en 8 à 15 jours, sur de petites embarcations en bois ou en fibre.'),
ref('samou','Étude scientifique · 2023','La mer en été','Sur la côte nord du Sénégal, l’été est la saison où la houle est la plus faible : environ 1,2 mètre. La mer de cette scène est simulée, ce n’est pas celle de juillet 2023.'),
null,
ref('oim','Caminando Fronteras · 20 juillet 2023','L’alerte des familles','À Fass Boye, des familles sans nouvelles depuis dix jours alertent l’ONG Caminando Fronteras le 20 juillet.'),
ref('miami','Océanographie','Le courant des Canaries','Ce courant large et lent porte vers le sud, puis vers l’ouest. Les positions de la pirogue pendant la dérive ne sont pas publiées : le tracé de la carte est schématique.'),
null,
ref('oim','Police du Cap-Vert · 16 août 2023','Une distance, deux mesures','La police cap-verdienne situe la pirogue à près de 320 km de l’île de Sal ; l’AP écrit 290 km. Les sources ne s’accordent pas au kilomètre près.'),
ref('reuters','Reuters · 22 août 2023','Le retour','Certains rescapés ont été descendus de l’avion sur des civières, trop faibles pour se tenir debout.'),
ref('obsfb','Observatoire · Fiche de l’événement','Disparus, pas « morts »','L’OIM compte sept dépouilles et 56 personnes portées disparues. L’AP additionne les deux et écrit 63 morts. La fiche de l’Observatoire garde les deux catégories séparées.')
];
const baChapters=[
['Bargny','Bargny · 19 novembre 2026','Une pirogue quitte Bargny, à 30 kilomètres de Dakar, pour les îles Canaries. Selon le recensement de la mairie, 395 personnes sont à bord.','afp'],
['En plein jour','Jour 1 · Vers 17 heures','La pirogue part en plein jour, vers 17 heures, raconte un rescapé à l’AFP. De petites pirogues chargées de passagers forcent le passage pour rejoindre la grande au dernier moment.','afp'],
['Des familles à bord','Les premiers jours · En mer','Les passagers viennent de plusieurs localités du Sénégal. Parmi eux, des familles : certains ont embarqué avec deux ou trois de leurs enfants, dit le rescapé.','afp'],
['Trempés','Toute la traversée · En mer','« Toute la traversée, on est restés avec les mêmes habits, trempés en permanence d’eau de mer », dit-il. Sa peau en est brûlée, sur les bras et dans le dos.','afp'],
['Le cinquième jour','Jour 5 · En mer','« À partir du cinquième jour, notre voyage a dégénéré », dit le rescapé. Il n’y a plus d’eau potable et presque plus de nourriture.','afp'],
['L’eau de mer','Après le jour 5 · En mer','Il boit une tasse d’eau de mer par jour, pas davantage, et mange quelques biscuits. Il passe des heures à parler avec d’autres passagers, jusqu’à ce qu’ils s’endorment.','afp'],
['Ceux qui meurent','Après le jour 5 · En mer','Des passagers meurent à bord, dont des femmes et des enfants. Faute de glace pour conserver les corps, ils sont jetés à la mer. D’autres personnes se jettent par-dessus bord.','afp'],
['Les garde-côtes','Jour 10 · 28 novembre 2026','Après dix jours en haute mer, la pirogue est secourue par les garde-côtes mauritaniens, au large de la Mauritanie.','afp'],
['En Mauritanie','Mauritanie · Fin novembre 2026','Le rescapé arrive en Mauritanie presque mort de soif et d’épuisement. Ses pieds sont enflés, sa peau brûlée par l’eau de mer.','afp'],
['Le bilan','Bilan provisoire · Décembre 2026','Selon le recensement de la mairie de Bargny : 395 personnes à bord, 176 survivants, dont trois sont morts ensuite. 219 personnes ne sont pas revenues. Aucun bilan officiel n’est consolidé.','afp']
];
const baFacts=[
ref('obs','Observatoire · Fiche de l’événement','Un bilan non confirmé','Les chiffres de la mairie ne sont pas confirmés par les autres autorités : l’OIM évoque 176 personnes à bord à l’arrivée en Mauritanie, les garde-côtes mauritaniens 177.'),
ref('afp','AFP · 17 décembre 2026','600 euros','Le rescapé dit avoir payé 600 euros pour cette traversée.'),
ref('finfo','France Info · 15 décembre 2026','23 mètres, 395 personnes','Sur la plage de Bargny, un habitant montre des pirogues de 23 mètres de long et 2 mètres de profondeur, « les mêmes » que celles des départs. On y met 100, 150, voire 200 personnes, dit-il. La mairie en a recensé 395 dans celle-ci, dont la taille n’a pas été publiée.'),
ref('afp','AFP · 17 décembre 2026','Les vagues','Le rescapé parle de vagues hautes, sans les chiffrer. La mer de cette scène est simulée.'),
ref('reue','Hôpital d’El Hierro · 2024','1 400 à 1 800 km','Des médecins urgentistes de l’île d’El Hierro décrivent des traversées de 1 400 à 1 800 km, en 8 à 15 jours, sur de petites embarcations en bois ou en fibre.'),
ref('finfo','France Info · 15 décembre 2026','Au fond, sur les bancs','« Les enfants et les femmes, on les met en bas. Et les hommes, assis sur les bancs », explique un habitant de Bargny. « À trois jours, tu n’as plus rien à manger ou à boire. Tu peux même mourir de faim ou de soif. »'),
ref('afp','AFP · 17 décembre 2026','Sans demi-tour possible','La vitesse de la pirogue, les vagues hautes et le risque de chavirement empêchent de secourir ceux qui tombent à l’eau, explique le rescapé.'),
null,
ref('afp','AFP · 17 décembre 2026','Une deuxième tentative','En 2023, il avait survécu au naufrage d’une première pirogue. Il dit qu’il repartira si sa situation ne change pas.'),
ref('obs','Observatoire · Fiche de l’événement','Disparus, pas « morts »','L’AFP écrit que 219 personnes ont perdu la vie en mer. La fiche de l’Observatoire les compte comme personnes sans nouvelles, faute de décompte publié.')
];
// Un récit = ses textes, sa carte, sa pirogue et le déroulé de sa scène (8 temps en mer).
// ciel : palette, gros temps (0 à 1) et nuit (0 à 1) pour chacun des 8 temps. jalons : [segment du tracé, fraction].
const stories=[
{id:'fass-boye',nom:'Fass Boye',date:'Été 2023',resume:'101 personnes à bord · 36 jours en mer',photo:'photos/fass-boye.jpg',credit:'Photo d’illustration · Ouest-France',
 chapters:fbChapters,facts:fbFacts,
 segs:['M580 1213 C500 1100 470 850 617 705','C560 800 470 950 423 1062','L351 1147'],
 jalons:[[0,0],[0,.33],[0,.66],[0,1],[1,.33],[1,.66],[1,1],[2,1]],
 lieu:[580,1213,'Fass Boye'],
 reperes:[{p:[505,672],t:'Îles Canaries',pays:1},{p:[351,1147],t:'Sal · Cap-Vert',dx:-10,dy:24,dot:1}],
 fin:{large:[.74/760,525,925],etroit:[1,525,1213,.74]},
 boat:{half:9,beam:1.75,pitch:.66,seat:.432,rows:[6,6,6,6,6,5,5,4,3,2,1],total:101},
 note:['101 silhouettes','Nombre publié · Pirogue schématique'],
 pal:[0,1,2,3,4,5,4,7],storm:[0,0,1,0,0,0,0,0],night:[0,0,0,1,0,0,1,0],swell:[.5,.7,1,1,1,1,.8,.5],
 cargo:4,navire:6,coque:'#cd5125',terre:6.35},
{id:'bargny',nom:'Bargny',date:'Novembre 2026',resume:'395 personnes selon la mairie · 10 jours en mer',photo:'photos/bargny.jpg',credit:'Photo d’illustration · BBC',
 chapters:baChapters,facts:baFacts,
 segs:['M567 1239 C515 1185 512 1040 552 962','L575 952'],
 jalons:[[0,0],[0,.17],[0,.33],[0,.5],[0,.67],[0,.83],[0,1],[1,1]],
 lieu:[567,1239,'Bargny'],
 reperes:[{p:[575,952],t:'Nouadhibou · Mauritanie',dx:-12,dy:5,a:'end',dot:1}],
 fin:{large:[.6/420,575,1085],etroit:[1.15,545,1239,.78]},
 boat:{half:11.5,beam:2.4,pitch:.41,seat:.4,rows:[10,10,10,10,10,10,10,10,10,10,10,9,9,9,9,8,8,8,7,6,5,4,3,2],total:395},
 note:['395 silhouettes','Recensement de la mairie · Pirogue de 23 m, schématique'],
 pal:[6,1,2,5,3,4,1,7],storm:[0,0,.7,0,0,0,0,0],night:[0,0,0,0,1,.4,0,0],swell:[.6,.8,1,1,1,1,.8,.5],
 cargo:null,navire:6,coque:'#7d8b94',terre:6.35}
];
let S=stories[0],chapters=S.chapters;
function facts(){return S.facts}
