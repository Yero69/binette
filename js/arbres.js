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

  // Ajouts de janvier 2027, mois communs à la pépinière Promesse de Fleurs et aux sources citées
  olive: r([3, 4], [5, 6], [10, 11, 12], [4, 6], 'Les olives vertes se cueillent au début de l’automne, les noires plus tard.', [GIRONDE + 'oliviers_vf_web.pdf', JM + 'olivier.html', JM + 'recolte-olives.html', 'https://www.consoglobe.com/entretien-olivier-printemps-taille-engrais-cg']),
  lemon: r([], [4, 5, 6], [11, 12, 1, 2], null, 'Il craint le gel : en pot à l’abri l’hiver, sauf en climat très doux. Certaines variétés fleurissent plusieurs fois par an.', [TR + 'citronnier-quelles-varietes-planter.html', JM + 'citronnier-4-saisons.html', 'https://agritrop.cirad.fr/545031/1/545031.pdf']),
  orange: r([2, 3], [], [11, 12, 1, 2, 3], null, 'Il craint le gel : en pot à l’abri l’hiver, sauf en climat très doux.', [JM + 'oranger-en-pot.html', TR + 'oranger-1-4-tige-pot-4-5l-1101190.html']),
  mandarin: r([], [3, 4, 5], [11, 12, 1], null, 'La taille n’est pas nécessaire : retire seulement le bois mort après la récolte.', ['https://www.ferrierefleurs.com/clementinier-citrus-x-clementina/', JM + 'clementinier-mandarinier-entretien-arrosage-taille.html', TR + 'mandarinier-1-4-tige-pot-5l-1140340.html']),
  kumquat: r([], [6, 7], [12, 1, 2, 3], null, 'L’arbre supporte de courtes gelées, mais pas ses fruits. Mes sources ne sont pas d’accord sur le moment de la taille.', [TR + 'kumquat-plantation-entretien-recolte.html', JM + 'kumquat.html']),
  pomegranate: r([], [6, 7, 8], [9, 10, 11], null, 'Taille-le peu : les fruits viennent sur le vieux bois. Mes sources ne sont pas d’accord sur le mois.', [JM + 'grenadier.html', TR + 'grenadier-mollar-elche-1-4-tige-bourriche-1080807.html']),
  medlar: r([], [5], [10, 11], null, 'Il se taille très peu. Les nèfles se mangent blettes, après les premières gelées.', [JM + 'neflier.html', 'https://www.esneux.be/uploads/Neflier_Mespilus_germanica.docx']),
  loquat: r([], [10, 11], [5, 6], null, 'Il fleurit à l’automne et ne fructifie que dans les régions douces. Taille légère après la récolte.', [JM + 'neflier-du-japon.html', JM.replace('fiche', 'boutique') + 'neflier-du-japon-coppertone-eriobotrya-japonica', TR + 'neflier-japon-demi-tige-ctr-15-litres-128074.html']),
  kiwi: r([12, 1, 2], [5, 6], [10, 11], [3, 5], 'Il faut un pied mâle et un pied femelle, sauf variété autofertile. Cueille avant les gelées.', ['https://jardiner-malin.fr/fiche/kiwi.html', TR + 'comment-planter-tailler-entretenir-kiwi.html', 'https://www.agrobio-bretagne.org/wp-content/uploads/2012/04/fiche_kiwi.pdf'], true),
  jujube: r([], [6, 7], [9, 10], [4, 5], 'Une taille légère tous les deux ou trois ans suffit.', ['https://ecophytopic.fr/sites/default/files/2024-11/Fiche_technique_Jujubier.pdf', JM + 'jujubier.html']),
  'strawberry-tree': r([], [10, 11, 12], [10, 11], null, 'Il porte ses fleurs et ses fruits en même temps. Retire seulement le bois mort, au printemps.', [FS + 'planete/definitions/botanique-arbouse-19661/', JM + 'arbousier-taille-plantation.html']),
  feijoa: r([], [5, 6], [10, 11], null, 'Deux arbres donnent plus de fruits, sauf variété autofertile. Ne taille qu’après un hiver rude.', [JM + 'feijoa.html', JM.replace('fiche', 'boutique') + 'goyavier-du-bresil-triumph-feijoa-sellowiana']),
  pistachio: r([], [4], [9], [6, 8], 'Il faut un pied mâle et un pied femelle.', ['https://dalival.com/wp-content/uploads/2024/11/Fiche-conseil-pistachier-Dalival-2024.pdf', 'https://www.reussir.fr/articles/des-pistachiers-sur-le-sol-francais', JM + 'pistachier.html']),
  'sea-buckthorn': r([], [4], [8, 9], null, 'Il faut un pied mâle pour cinq ou six pieds femelles. Ses rameaux sont très épineux : mets des gants.', [JM + 'argousier.html', 'https://ecophytopic.fr/sites/default/files/2024-11/Fiche_technique_Argousier.pdf', 'https://www.landi.ch/api/fr/catalog/74433/print/true'], true),
  'cornelian-cherry': r([], [2, 3], [8, 9], null, 'Cueille les cornouilles bien rouges et souples. Taille très légère, après la floraison.', [JM + 'cornouiller-male.html', 'https://www.lapetiteloiterie.fr/lpl/wp-content/uploads/cornus-mas.pdf', 'https://www.rtbf.be/article/le-cornouiller-male-est-en-fleur-tout-savoir-sur-cet-arbuste-indigene-oublie-11686478']),
  goji: r([2, 3], [6, 7], [8, 9, 10], null, 'Il donne ses premiers fruits au bout de deux ans environ, et beaucoup plus après quatre ou cinq ans.', ['https://www.mr-bricolage.fr/baie-de-goji-lyciet-de-barbarie.html', JM.replace('fiche', 'boutique') + 'baies-de-goji-princess-tao-lycium-barbarum', JM + 'baies-goji-lyciet.html'], true),
  tayberry: r([], [5, 6], [7, 8], null, 'Après la récolte, coupe les tiges qui ont donné des fruits et garde les nouvelles.', ['https://www.mr-bricolage.fr/mure-framboise-tayberry-rubus-tayberry.html', 'https://www.mr-bricolage.fr/mure-framboise-loganberry-rubus-fruticosus.html', RHS + 'plants/details?plantid=4923'], true),
};
/** Soins des jeunes arbres : arrosage et premières années sans taille. */
export const SOURCES_JEUNES = [
  'https://montpellier.fr/sites/default/files/2024-12/fiche-technique-Entretien-de-la-jeune-plantation.pdf',
  'https://epiais-rhus.fr/wp-content/uploads/2024/10/document_fichier_fr_conseils_plantation.pdf',
  'https://espacepourlavie.ca/taille-de-formation-des-jeunes-arbres-fruitiers',
];
