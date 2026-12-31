// Repères du verger, pour la France. null ou [] : pas trouvé dans deux sources concordantes, donc « Non renseigné ».
// taille, floraison, recolte : mois. fruits : années entre la plantation et les premières récoltes.
// libre : arbuste ou liane, qui se taille dès les premières années.
const JM = 'https://www.jardiner-malin.fr/fiche/', TR = 'https://www.truffaut.com/', RHS = 'https://www.rhs.org.uk/', HB = 'https://www.hornbach.ch/projets/', FS = 'https://www.futura-sciences.com/';
const ANNEES = ['https://homegarden.cahnr.uconn.edu/factsheets/fruit-trees-that-fail-to-bear', 'https://yardandgarden.extension.iastate.edu/faq/how-soon-will-newly-planted-fruit-tree-begin-bear-fruit'];
const NOIX = ['https://starkbros.com/growing-guide/article/nut-trees-how-many-years-until-harvest', 'https://extension.oregonstate.edu/catalog/pub/em-8907-growing-walnuts-oregon'];
const BXL = 'https://document.environnement.brussels/opac_css/elecfile/IF_Potager_Jardinfruitier_fruittuin_FR';
const GIRONDE = 'https://gironde.chambre-agriculture.fr/fileadmin/user_upload/Nouvelle-Aquitaine/100_Inst-Gironde/Documents/pdf_diversifier_votre_activite/2024_fichediv_';
const CASSIS = FS + 'maison/questions-reponses/jardinage-cassissier-planter-recolter-fruits-genereux-23922/';
const r = (taille, floraison, recolte, fruits, note, sources, libre = false) => ({ taille, floraison, recolte, fruits, note, sources, libre });
const PECHER = [[2, 3], [3, 4], [6, 7, 8, 9], [2, 4], 'Il fructifie sur le bois de l’année précédente. La récolte dépend beaucoup de la variété.', [JM + 'pecher.html', 'https://www.consoglobe.com/les-arbres-fruitiers-a-tailler-en-fevrier-cg', ...ANNEES]];

export const REPERES = {
  abricotier: r([8, 9], [4], [6, 7, 8], [2, 5], '', [BXL, ...ANNEES]),
  cerisier: r([8, 9], [3, 4], [5, 6, 7], [4, 7], 'Taille-le peu, après la récolte.', [BXL, JM + 'cerisier.html', ...ANNEES]),
  figuier: r([3], [4], [7, 8, 9], [2, 3], 'Certaines variétés donnent deux récoltes, d’autres une seule en fin d’été.', [HB + 'tailler-un-figuier/', FS + 'maison/questions-reponses/jardinage-tailler-votre-figuier-24424/', TR + 'comment-planter-tailler-entretenir-figuier.html']),
  pecher: r(...PECHER),
  nectarine: r(...PECHER),
  poirier: r([2, 3], [4, 5], [8, 9, 10], [4, 6], 'La plupart des variétés ont besoin d’une autre variété à proximité.', [BXL, JM + 'taille-pommier-poirier.html', ...ANNEES]),
  pommier: r([2, 3], [4, 5], [8, 9, 10, 11], [2, 5], 'Beaucoup de variétés ont besoin d’une autre variété à proximité.', [BXL, JM + 'taille-pommier-poirier.html', ...ANNEES]),
  prunier: r([8, 9], [3, 4], [7, 8, 9], [3, 6], 'Taille-le peu, après la récolte.', [BXL, 'https://www.gamma.be/fr/conseils-bricolage/a/tailler-arbres-fruitiers', ...ANNEES]),
  quince: r([2], [4, 5], [10, 11], [5, 6], 'Cueille les coings avant les premières gelées.', [JM + 'cognassier.html', TR + 'cognassier-plantation-entretien.html', ...ANNEES]),
  'sour-cherry': r([8, 9], [], [], [3, 5], 'Taille-le peu, après la récolte.', ['https://www.gamma.be/fr/conseils-bricolage/a/tailler-arbres-fruitiers', ...ANNEES]),
  'asian-pear': r([], [4], [8, 9], [2, 3], 'La plupart des variétés ont besoin d’un autre nashi ou d’un poirier à proximité.', [JM + 'nashi-poirier-japonais-culture-recolte.html', TR + 'nashi-shinseiki-pyrus-pyrifolia-shinseiki.html']),
  'english-walnut': r([8, 9], [4, 5], [9, 10], [4, 6], 'Taille-le le moins possible, et jamais en fin d’hiver : la sève coule beaucoup. Issu d’une noix semée, il met plus longtemps à produire.', [RHS + 'pruning/bleeding-from-cuts', RHS + 'nuts/walnuts', JM + 'noyer.html', ...NOIX]),
  'black-walnut': r([8, 9], [], [], null, 'Taille-le le moins possible, et jamais en fin d’hiver : la sève coule beaucoup.', [RHS + 'pruning/bleeding-from-cuts', RHS + 'nuts/walnuts']),
  hazelnut: r([2, 3], [1, 2], [8, 9], [4, 5], 'Taille après la chute des chatons. Deux variétés proches donnent plus de noisettes.', [JM + 'noisetier.html', GIRONDE + 'noisettes_vf_web.pdf', 'https://www.tela-botanica.org/wp-content/uploads/2026/02/Floraison-Noisetier-ODS.pdf']),
  almond: r([], [2, 3], [8, 9, 10], [2, 4], 'Ses fleurs précoces craignent les gelées.', [TR + 'comment-planter-tailler-entretenir-amandier.html', GIRONDE + 'amandes_vf_web.pdf', NOIX[0]]),
  chataignier: r([2, 3], [6, 7], [9, 10], [3, 7], 'Il se taille très peu et a besoin d’une autre variété à proximité.', ['https://gardenersworld.com/how-to/grow-plants/how-to-grow-a-sweet-chestnut-tree', JM + 'chataignier-culture.html', NOIX[0]]),
  pecan: r([], [5, 6], [10, 11], [4, 8], '', ['https://www.reussir.fr/diversification-bientot-de-la-noix-de-pecan-francaise-en-agroforesterie', JM + 'pacanier.html']),
  persimmon: r([2, 3], [5, 6], [10, 11], [2, 3], 'Taille-le légèrement : une taille forte retarde les fruits.', [JM + 'plaqueminier-arbre-a-kaki.html', TR + 'comment-planter-tailler-entretenir-plaqueminier.html', 'https://ecophytopic.fr/sites/default/files/2024-11/Fiche_technique_Plaqueminier.pdf']),
  mulberry: r([2, 3], [5, 6], [7, 8], null, '', [JM + 'murier-morus.html', HB + 'tailler-des-muriers/']),
  pawpaw: r([2, 3], [3, 4], [9, 10], [3, 6], 'Plante deux pieds proches pour avoir des fruits. Les graines sont toxiques.', [JM + 'asiminier.html', 'https://www.greenweez.com/produit/asiminier-triloba-en-pot-de-3-litres/1ROUE1401']),
  serviceberry: r([5], [4, 5], [6, 7, 8], null, 'Il se taille rarement, et seulement après la floraison.', [JM + 'amelanchier.html', 'https://ebben.nl/fr/treeebb/amabrill-amelanchier-autumn-brilliance/pdf'], true),
  grape: r([2, 3], [], [8, 9, 10], [3, 3], 'Taille avant la montée de la sève, sinon elle « pleure ».', [JM + 'taille-de-la-vigne.html', JM + 'vigne.html', GIRONDE + 'raisintable_vf_web.pdf'], true),
  'hardy-kiwi': r([2], [6], [9, 10], [4, 5], 'Sauf variété autofertile, il faut un pied mâle et un pied femelle.', [JM + 'kiwi.html', RHS + 'fruit/kiwi/grow-your-own', FS + 'planete/definitions/botanique-kiwai-7681/'], true),
  raspberry: r([2, 3], [], [6, 7], null, 'Coupe à ras les tiges qui ont déjà donné. Les variétés remontantes produisent aussi d’août à octobre.', ['https://goodfood.brussels/sites/default/files/inline-files/Article%20GP%20Entretien%20des%20framboisiers%20ok.pdf', JM + 'framboisier.html'], true),
  blackberry: r([11], [], [8, 9], [2, 3], 'Coupe à ras les tiges qui ont déjà donné.', [JM + 'mures-murier.html', TR + 'mure-triple-crown-ab-pot-1-5l-791602.html'], true),
  'black-currant': r([2, 3], [4], [7, 8], [2, 2], 'Enlève les plus vieilles branches : les jeunes portent la récolte.', [CASSIS, TR + 'comment-planter-tailler-entretenir-cassissier.html'], true),
  'red-currant': r([2, 3], [], [6, 7, 8], null, 'Enlève les rameaux de plus de trois ans.', [TR + 'comment-planter-tailler-entretenir-groseillier.html', FS + 'maison/questions-reponses/jardinage-planter-groseillier-16720/'], true),
  gooseberry: r([2, 3], [], [], null, 'Garde une forme aérée, sans branche qui touche le sol.', [JM + 'groseillier-a-maquereau.html', TR + 'comment-planter-tailler-entretenir-groseillier.html'], true),
  jostaberry: r([3], [], [7], null, '', ['https://jette.brussels/fr/pdf/proprete-et-environnement/arbres-fruitiers-caseille-josta', TR + 'caseille-josta-pot-5-litres-523570.html'], true),
  blueberry: r([2, 3], [5], [7, 8], [3, 5], 'Les trois premières années, enlève seulement le bois mort ou mal placé.', [JM + 'myrtille-myrtillier.html', TR + 'myrtillier-plantation-taille-entretien.html', 'https://www.agrobio-bretagne.org/voy_content/uploads/2022/02/FICHE_TK_MYRTILLE_WEB.pdf']),
  elderberry: r([2, 3], [6], [8, 9], null, 'Il fleurit sur le bois de l’année précédente.', [JM + 'sureau-sambucus-nigra.html', 'https://www.ebben.nl/fr/treeebb/samnigra-sambucus-nigra/pdf'], true),
  aronia: r([2, 3], [4, 5], [8, 9], null, '', [JM + 'aronia.html', 'https://ebben.nl/fr/treeebb/armelano-aronia-melanocarpa/pdf'], true),
  haskap: r([6, 7], [], [5, 6], [1, 2], 'Taille après la récolte, à partir de la troisième année. Deux variétés donnent plus de fruits.', [JM + 'chevrefeuille-bleu-comestible.html', TR + 'baie-de-mai-martin-1-5l.html']),
  lingonberry: r([], [5, 6, 7], [8, 9], null, '', ['https://ebben.nl/fr/treeebb/vavidaea-vaccinium-vitisidaea/pdf', HB.replace('projets/', 'fr/p/') + 'plant-dairelles-red-pearl-t-12-10-20-cm/4643445/'], true),
};
/** Soins des jeunes arbres : arrosage et premières années sans taille. */
export const SOURCES_JEUNES = [
  'https://montpellier.fr/sites/default/files/2024-12/fiche-technique-Entretien-de-la-jeune-plantation.pdf',
  'https://epiais-rhus.fr/wp-content/uploads/2024/10/document_fichier_fr_conseils_plantation.pdf',
  'https://espacepourlavie.ca/taille-de-formation-des-jeunes-arbres-fruitiers',
];
