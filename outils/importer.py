"""Fabrique js/base.js à partir de Hedgerow Data (CC0) : https://github.com/hedgerow-garden/hedgerow-data
Usage : python3 -I outils/importer.py <dossier hedgerow-data>   (demande PyYAML)"""
import glob, json, os, re, subprocess, sys
import yaml

# id | nom | pluriel (s = ajouter un s) | catégorie | port dans la vue illustrée
NOMS = """almond|Amandier|s|arbre|arbre
apple|Pommier|s|arbre|arbre
apricot|Abricotier|s|arbre|arbre
aronia|Aronia|s|petit|baies
artichoke|Artichaut|s|legume|courgette
arugula|Roquette|s|legume|epinard
asian-pear|Nashi|s|arbre|arbre
asparagus|Asperge|s|legume|carotte
basil|Basilic|s|aromate|epinard
black-currant|Cassissier|s|petit|baies
black-raspberry|Framboisier noir|Framboisiers noirs|petit|baies
black-salsify|Scorsonère|s|legume|poireau
black-walnut|Noyer noir|Noyers noirs|arbre|arbre
blackberry|Mûrier-ronce|Mûriers-ronces|petit|baies
blueberry|Myrtillier|s|petit|baies
bok-choy|Pak-choï|s|legume|laitue
borage|Bourrache|s|aromate|fleur
broccoli|Brocoli|s|legume|laitue
brussels-sprouts|Chou de Bruxelles|Choux de Bruxelles|legume|tomate
bunching-onion|Ciboule|s|legume|oignon
cabbage|Chou pommé|Choux pommés|legume|laitue
calendula|Souci|s|fleur|fleur
cauliflower|Chou-fleur|Choux-fleurs|legume|laitue
celeriac|Céleri-rave|Céleris-raves|legume|betterave
celery|Céleri branche|Céleris branches|legume|epinard
chamomile|Camomille|s|aromate|fleur
chinese-chestnut|Châtaignier de Chine|Châtaigniers de Chine|arbre|arbre
chives|Ciboulette|s|aromate|oignon
cilantro|Coriandre|s|aromate|carotte
collards|Chou cavalier|Choux cavaliers|legume|epinard
comfrey|Consoude|s|aromate|epinard
cucumber|Concombre|s|legume|courgette
dandelion|Pissenlit|s|legume|epinard
dill|Aneth|s|aromate|carotte
echinacea|Échinacée|s|fleur|fleur
edamame|Edamame|s|legume|haricot
eggplant|Aubergine|s|legume|haricot
elderberry|Sureau|Sureaux|petit|baies
endive|Chicorée frisée et scarole|Chicorées|legume|laitue
english-walnut|Noyer|s|arbre|arbre
fava-bean|Fève|s|legume|haricot
fig|Figuier|s|arbre|arbre
florence-fennel|Fenouil bulbeux|Fenouils|legume|carotte
garlic-chives|Ciboule de Chine|Ciboules de Chine|aromate|oignon
garlic|Ail|Aulx|legume|oignon
ginger|Gingembre|s|aromate|poireau
goji|Goji|s|petit|baies
gooseberry|Groseillier à maquereau|Groseilliers à maquereau|petit|baies
grape|Vigne|s|arbre|arbre
hardy-kiwi|Kiwaï|s|arbre|arbre
haskap|Camérisier|s|petit|baies
hazelnut|Noisetier|s|arbre|arbre
hot-pepper|Piment|s|legume|haricot
jostaberry|Caseillier|s|petit|baies
kale|Chou kale|Choux kale|legume|epinard
kohlrabi|Chou-rave|Choux-raves|legume|betterave
lavender|Lavande|s|aromate|fleur
lemon-balm|Mélisse|s|aromate|epinard
lemon-verbena|Verveine citronnelle|Verveines citronnelles|aromate|epinard
lemongrass|Citronnelle|s|aromate|oignon
lima-bean|Haricot de Lima|Haricots de Lima|legume|haricot
lingonberry|Airelle rouge|Airelles rouges|petit|baies
lovage|Livèche|s|aromate|epinard
marigold|Œillet d'Inde|Œillets d'Inde|fleur|fleur
marjoram|Marjolaine|s|aromate|epinard
melon|Melon|s|legume|courgette
miners-lettuce|Claytone de Cuba|Claytones de Cuba|legume|epinard
mint|Menthe|s|aromate|epinard
mulberry|Mûrier|s|arbre|arbre
mustard-greens|Moutarde brune|Moutardes brunes|legume|epinard
napa-cabbage|Chou chinois|Choux chinois|legume|laitue
nasturtium|Capucine|s|fleur|fleur
nectarine|Nectarinier|s|arbre|arbre
okra|Gombo|s|legume|tomate
oregano|Origan|s|aromate|epinard
parsley|Persil|s|aromate|carotte
parsnip|Panais|Panais|legume|carotte
pawpaw|Asiminier|s|arbre|arbre
pea|Petit pois|Petits pois|legume|tomate
peach|Pêcher|s|arbre|arbre
peanut|Arachide|s|legume|haricot
pear|Poirier|s|arbre|arbre
pecan|Pacanier|s|arbre|arbre
persimmon|Plaqueminier (kaki)|Plaqueminiers|arbre|arbre
plum|Prunier|s|arbre|arbre
pole-bean|Haricot à rames|Haricots à rames|legume|tomate
potato|Pomme de terre|Pommes de terre|legume|haricot
pumpkin|Citrouille|s|legume|courgette
quince|Cognassier|s|arbre|arbre
radicchio|Chicorée rouge|Chicorées rouges|legume|laitue
raspberry|Framboisier|s|petit|baies
red-currant|Groseillier|s|petit|baies
rhubarb|Rhubarbe|s|legume|betterave
rosemary|Romarin|s|aromate|carotte
rutabaga|Rutabaga|s|legume|betterave
sage|Sauge|s|aromate|epinard
salsify|Salsifis|Salsifis|legume|poireau
serviceberry|Amélanchier|s|petit|baies
shallot|Échalote|s|legume|oignon
sour-cherry|Cerisier acide (griottier)|Griottiers|arbre|arbre
stevia|Stévia|s|aromate|epinard
strawberry|Fraisier|s|petit|baies
sunflower|Tournesol|s|fleur|tournesol
sweet-alyssum|Alysse odorante|Alysses odorantes|fleur|fleur
sweet-cherry|Cerisier|s|arbre|arbre
sweet-corn|Maïs doux|Maïs doux|legume|mais
sweet-pepper|Poivron|s|legume|haricot
sweet-potato|Patate douce|Patates douces|legume|courgette
swiss-chard|Blette|s|legume|betterave
tansy|Tanaisie|s|aromate|fleur
thyme|Thym|s|aromate|epinard
tomatillo|Tomatillo|s|legume|tomate
turmeric|Curcuma|s|aromate|poireau
turnip|Navet|s|legume|radis
watercress|Cresson de fontaine|Cressons|legume|epinard
watermelon|Pastèque|s|legume|courgette
winter-squash|Courge d'hiver|Courges|legume|courgette"""
# Déjà décrites dans especes.js avec des sources françaises : on n'y ajoute que les variétés.
CONNUES = {'beet': 'betterave', 'bush-bean': 'haricot', 'carrot': 'carotte', 'leek': 'poireau', 'lettuce': 'laitue', 'onion': 'oignon', 'radish': 'radis', 'spinach': 'epinard', 'summer-squash': 'courgette', 'tomato': 'tomate'}
# Variétés courantes en France, absentes de la base américaine. Des noms seulement, sans autre donnée.
FRANCE = {
    'tomato': 'Cœur de bœuf, Marmande, Saint-Pierre, Noire de Crimée, Rose de Berne, Cornue des Andes, Roma, Green Zebra, Ananas, Montfavet, Matina, Sungold, Black Cherry, Poire jaune, Brandywine',
    'carrot': 'Nantaise, De Colmar, Touchon, Marché de Paris, De Carentan, Chantenay, Blanche des Vosges, Jaune du Doubs',
    'summer-squash': "Verte non coureuse d'Italie, Ronde de Nice, Gold Rush, Verte des maraîchers, Defender, Blanche de Virginie",
    'lettuce': 'Reine de mai, Batavia, Feuille de chêne, Rougette de Montpellier, Romaine blonde maraîchère, Lollo rossa, Sucrine, Grosse blonde paresseuse, Appia',
    'radish': 'De 18 jours, National, Flamboyant, Gaudry, Noir gros rond d’hiver, Rose de Chine',
    'bush-bean': 'Contender, Triomphe de Farcy, Fin de Bagnols, Mascotte, Aiguillon, Coco nain, Flageolet chevrier, Beurre de Rocquencourt',
    'pole-bean': 'Coco de Paimpol, Tarbais, Blauhilde, Phénomène, Merveille de Venise, À cosse violette',
    'onion': "Jaune paille des vertus, Rouge de Florence, Stuttgart, Sturon, De Roscoff, Doux des Cévennes, Blanc de Paris",
    'leek': 'Bleu de Solaise, De Carentan, Gros long d’été, Jaune du Poitou, De Saint-Victor',
    'spinach': "Géant d'hiver, Viking, Matador, Monstrueux de Viroflay",
    'beet': "Crapaudine, Boltardy, Noire plate d'Égypte",
    'potato': 'Charlotte, Bintje, Ratte, Belle de Fontenay, Amandine, Mona Lisa, Agata, Désirée, Vitelotte, Roseval, Nicola, Annabelle, Sirtema',
    'eggplant': 'Violette de Barbentane, De Florence, Longue noire, Listada de Gandia, Blanche ronde à œuf, Bonica',
    'sweet-pepper': "Doux d'Espagne, Doux des Landes, Corno di Toro, Yolo Wonder, Chocolat, Petit marseillais",
    'hot-pepper': "D'Espelette, Gorria, Tabasco, Bird's Eye",
    'cucumber': 'Le Généreux, Vert long maraîcher, Tanja, Lemon, Vert petit de Paris, Rollinson’s Telegraph',
    'melon': 'Charentais, Vedrantais, Cantaloup, Ancien vieille France, Petit gris de Rennes, Jaune canari',
    'pea': 'Merveille de Kelvedon, Petit provençal, Télégraphe, Douce Provence, Carouby de Maussane, Norli',
    'winter-squash': 'Potimarron, Butternut, Musquée de Provence, Sucrine du Berry, Longue de Nice, Pâtisson, Patidou, Bleu de Hongrie, Spaghetti végétal, Red Kuri',
    'pumpkin': "Jack O'Lantern, Rouge vif d'Étampes",
    'garlic': "Rose de Lautrec, Violet de Cadours, Blanc de Lomagne, Thermidrome, Germidour, Messidrome",
    'shallot': 'Grise, Jermor, Longor, Red Sun, Golden Gourmet',
    'cabbage': 'Cœur de bœuf des vertus, De Milan, Quintal d’Alsace, Rouge tête noire, De Pontoise',
    'sweet-corn': 'Tasty Sweet, Bijou, Damaun', 'turnip': 'De Nancy, Boule d’or, Long de Croissy, Marteau, De Milan',
    'strawberry': 'Gariguette, Mara des bois, Charlotte, Ciflorette, Cirafine, Reine des vallées, Manille',
    'rhubarb': 'Framboise rouge, Mikoot', 'mint': 'Verte, Poivrée, Nanah, Chocolat', 'basil': 'Grand vert, Fin vert, Marseillais, Citron',
    'thyme': 'Citron, Serpolet, De Provence', 'parsley': 'Géant d’Italie, Frisé vert foncé', 'celery': 'Plein blanc doré, Vert d’Elne', 'swiss-chard': 'Verte à carde blanche, Blonde à couper',
    'endive': 'Cornet d’Anjou, De Meaux, Wallonne, Grosse bouclée', 'asparagus': "D'Argenteuil", 'artichoke': 'Camus de Bretagne, Gros vert de Laon, Violet de Provence',
    'apple': 'Reine des reinettes, Belle de Boskoop, Reinette grise du Canada, Elstar, Calville blanc, Melrose', 'pear': 'Conférence, Williams, Doyenné du Comice, Beurré Hardy, Louise-Bonne d’Avranches, Passe-Crassane',
    'plum': "Reine-Claude, Mirabelle de Nancy, Quetsche d'Alsace, D'Ente, Sainte-Catherine", 'sweet-cherry': 'Burlat, Napoléon, Cœur de pigeon, Summit', 'apricot': 'Bergeron, Polonais, Rouge du Roussillon, Luizet',
    'peach': 'Sanguine, Redwing, Reine des vergers', 'fig': 'Goutte d’or, Longue d’août, Madeleine des deux saisons', 'english-walnut': 'Franquette, Mayette, Parisienne, Fernor', 'hazelnut': "Merveille de Bollwiller, Fertile de Coutard, Segorbe, Ennis",
    'grape': 'Chasselas de Fontainebleau, Muscat de Hambourg, Italia, Perdin', 'black-currant': 'Noir de Bourgogne, Andega', 'raspberry': 'Meeker, Malling Promise, Zeva',
}
FRANCAIS = {'Spearmint': 'Menthe verte', 'Greek': 'Grec', 'French': 'De Provence', 'English': 'Anglais', 'French Breakfast': 'French Breakfast (de 18 jours)', 'Cherry': 'Tomate cerise', 'Merveille de Quatre Saisons': 'Merveille des quatre saisons', 'Winter Marvel': "Merveille d'hiver", "Brune D'Hiver": "Brune d'hiver", 'Oakleaf': 'Oakleaf (feuille de chêne)', 'Bartlett': 'Bartlett (Williams)', 'Bosc': 'Beurré Bosc', 'Green Gage': 'Green Gage (reine-claude verte)', 'Marseilles': 'Marseille', 'Cinnamon': 'Cannelle', 'Thai': 'Thaï', 'Lettuce Leaf': 'Feuille de laitue', 'Rhubarb': 'Rhubarb Chard'}
NOTES = {
    'garlic': 'On plante des gousses, pointe en haut.', 'potato': 'On plante des tubercules germés. Butte les tiges au fur et à mesure.', 'shallot': 'On plante de petits bulbes.',
    'sweet-potato': 'On plante des boutures obtenues à partir d’un tubercule germé. Elle ne supporte pas le froid.', 'asparagus': 'On plante des griffes. Pas de récolte la première année, très peu la deuxième.',
    'strawberry': 'Les fraisiers non remontants donnent surtout à partir de la deuxième saison.', 'ginger': 'On fait germer un morceau de rhizome au chaud avant de le sortir.',
}
FAMILLES = {'Amaryllidaceae': 'Alliacées', 'Asteraceae': 'Astéracées', 'Ericaceae': 'Éricacées', 'Ebenaceae': 'Ébénacées', 'Betulaceae': 'Bétulacées', 'Tropaeolaceae': 'Tropéolacées', 'Verbenaceae': 'Verbénacées'}
EFFETS = {'trap-crop': 'détourne des ravageurs', 'deters-pests': 'moins de ravageurs', 'attracts-beneficials': 'attire des insectes utiles', 'attracts-pollinators': 'attire les pollinisateurs', 'support': 'sert de tuteur', 'ground-cover': 'couvre le sol', 'shares-pests': 'mêmes maladies ou ravageurs'}

src = sys.argv[1]
lire = lambda f: yaml.safe_load(open(os.path.join(src, f), encoding='utf-8'))
urls = {r['id']: r['url'] for r in lire('references.yaml') if r.get('url')}
crops = {c['id']: c for c in (yaml.safe_load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(src, 'crops/*.yaml'))))}
table = {l.split('|')[0]: l.split('|')[1:] for l in NOMS.splitlines()}
inconnues = set(crops) ^ (set(table) | set(CONNUES))
if inconnues: sys.exit(f'Plantes à nommer en français ou disparues : {sorted(inconnues)}')

def distance(c):
    n = c['spacingCm']['inRow']
    return f'{n:g} cm' if n < 100 else f'{n / 100:.1f} m'.replace('.0', '').replace('.', ',')

def varietes(c):
    l, vus = [], set()
    for v in c.get('varieties') or []:
        if v.get('deprecated'): continue
        d = v.get('daysToMaturity')
        l.append([FRANCAIS.get(v['name'], v['name'])] + ([d['min'], d['max']] if d else []))
    l += [[n.strip()] for n in FRANCE.get(c['id'], '').split(',') if n.strip()]
    return [v for v in sorted(l, key=lambda v: v[0].lower()) if not (v[0].lower() in vus or vus.add(v[0].lower()))]

plantes, ajouts = [], {}
for k, c in crops.items():
    # daysToMaturity part de la mise en place pour les plantes repiquées, du semis pour les autres.
    depart = 'plant' if 'indoorStart' in c['windows'] or k in ('garlic', 'potato', 'shallot') else 'semis'
    if k in CONNUES:
        ajouts[CONNUES[k]] = {'depart': depart, 'varietes': varietes(c)}
        continue
    nom, pl, cat, port = table[k]
    f = {}
    for w, cle in (('indoorStart', 'abri'), ('directSow', 'dehors'), ('fallSow', 'dehors'), ('transplant', 'plant')):
        if w in c['windows']:
            v = c['windows'][w]
            if k in ('garlic', 'potato', 'shallot'): cle = 'plant'
            f.setdefault(cle, []).append([1 if v['frost'] == 'last' else 0, v['weeksEarliest'], v['weeksLatest']])
    d = c.get('daysToMaturity')
    utiles = {'windows', 'daysToMaturity', 'spacingCm', 'minSoilTemperatureC'}
    refs = [r for r in c['references'] if r['id'] != 'wikidata' and r['id'] in urls]
    s = [urls[r['id']] for r in refs if utiles & set(r['fields'])]
    s += [urls[r['id']] for r in refs if urls[r['id']] not in s]
    lat = c['family'][0].upper() + c['family'][1:]
    p = {'id': k, 'nom': nom, 'pluriel': nom + 's' if pl == 's' else pl, 'latin': c['scientificName'], 'cat': cat, 'port': port, 'famille': FAMILLES.get(lat, lat.replace('aceae', 'acées')),
         'gelif': c['frostTolerance'] == 'tender', 'sol': c.get('minSoilTemperatureC'), 'vivace': c['lifeCycle'] == 'perennial' and k != 'garlic', 'fenetres': f, 'depart': depart, 'jours': [d['min'], d['max']] if d else None,
         'espacement': distance(c), 'note': NOTES.get(k), 'sources': s[:4], 'varietes': varietes(c)}
    if len(p['sources']) < 2: # règle du projet : deux sources par plante
        print('écartée, une seule source :', nom)
        continue
    plantes.append({a: b for a, b in p.items() if b not in (None, False)})

nom_app = lambda k: CONNUES.get(k, k)
paires = [[nom_app(x['crops'][0]), nom_app(x['crops'][1]), int(x['kind'] == 'helps'), next(EFFETS[b] for b in x['benefits'] if b in EFFETS), int(x['evidence'] == 'research')] for x in lire('companions.yaml')]
version = subprocess.run(['git', '-C', src, 'log', '-1', '--format=%h du %cs'], capture_output=True, text=True).stdout.strip()
j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../js/base.js'), 'w', encoding='utf-8') as o:
    o.write(f'// Fichier fabriqué par outils/importer.py : ne pas modifier à la main.\n// Source : Hedgerow Data, version {version}, domaine public (CC0). Noms français ajoutés par Binette.\n'
            '// fenetres : [1 = dernier gel de printemps ou 0 = premier gel d\'automne, semaine de début, semaine de fin].\n')
    o.write('export const PLANTES = [\n' + ',\n'.join(j(p) for p in plantes) + ',\n];\n')
    o.write('// Variétés des espèces déjà décrites dans especes.js.\nexport const AJOUTS = ' + j(ajouts) + ';\n')
    o.write('// [plante, plante, 1 = bon voisin, effet, 1 = essai publié ou 0 = guide universitaire].\nexport const ETUDES = [\n' + ',\n'.join(j(p) for p in paires) + ',\n];\n')
print(len(plantes) + len(ajouts), 'plantes,', sum(len(p['varietes']) for p in plantes + list(ajouts.values())), 'variétés')
