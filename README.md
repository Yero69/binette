# Binette

Le carnet de ton potager : une app web gratuite, à installer sur l'écran d'accueil de l'iPhone.

## Dans cette version

- **Accueil** : potager illustré qui pousse selon tes dates, décor par saison, frise d'un an qui regroupe (« 3 à semer »), tâches du jour
- **Potager** : plan quadrillé où dessiner la forme des parcelles, puis tracer rangs, zones et plants
- **Conseils** : rotation, voisins, semis échelonnés
- **Météo** : prévisions, gel, chaleur, vent, besoin d'arrosage, feu vert pour semer
- **Graines** : stock et année limite des sachets, étagère de rangement comme à la maison, liste d'achats
- **À prévoir** : ce qui se sème ou se plante dans les six semaines, pour acheter les graines à temps
- **Balcon** : pots et jardinières posés à leur vraie place
- **Plantes** : favoris, et une bibliothèque illustrée de 178 plantes et plus de 3 200 variétés, avec leurs sources
- **Idées** : un formulaire pour proposer une amélioration, sur GitHub ou par le partage du téléphone
- **Variétés** : plus de 2 200 ont leurs propres mois de récolte, de semis ou de plantation, avec leurs sources
- **Verger** : suivi de chaque arbre d'après sa variété, sa date de plantation et son âge, avec carnet et tâches du mois
- **Réglages** : ville, visite guidée, export et import. Mode sombre et fonctionnement hors ligne

Pas encore là, car il faut un serveur : notifications, partage entre plusieurs personnes, connexion à Muse.

## Mettre en ligne

Dans GitHub : Settings, Pages, « Deploy from a branch », branche `main`, dossier `/ (root)`.

Polices Fredoka et Nunito sous licence SIL OFL 1.1 (voir `fonts/`).

Météo : [Open-Meteo](https://open-meteo.com/), données sous CC BY 4.0, usage non commercial.

Plantes : [Hedgerow Data](https://github.com/hedgerow-garden/hedgerow-data) (domaine public, CC0), traduite et complétée. Merci à ses auteurs. Pour la mettre à jour : `python3 -I outils/importer.py <dossier hedgerow-data>`.
