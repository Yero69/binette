import { SOURCES_JEUNES } from './arbres.js';
import { ARBRES, CATEGORIES, ESPECES, SOURCES_CONSEILS, calerSurGel, definirPerso, espece, infoVariete, simple, toutes, varietesDe } from './especes.js';
import { lienVariete } from './varietes.js';
import {
  ETAPES, MODELES, MOIS, aFaire, aSemer, ageArbre, ajuster, attente, aujourdhui, avancement, avis, bonsVoisins, cases, chercher, conflit, croissance, dateValide, duMois, duree, enClair,
  groupes, historique, jardin, etapeArbre, moisArbre, dateSelonVariete, TYPES, varieteArbre, periode, nomArbre, nouveauJardin, position, premiersFruits, prochainSoin, refArbre, rythmeEau, redessiner, reperes, stade, surTerre, taches, voisins, versIso, versNumero, xy,
} from './potager.js';
import { mix, saisonDe, theme } from './saison.js';
import { dansLAir, dessiner } from './scene.js';
import { mascotte } from './mascotte.js';
import { charger, enregistrer, exporter, garderMeteo, importer, lireMeteo } from './stockage.js';
import { alertes, archives, arrosage, chercherLieu, ciel, feuVert, gelees, previsions, resume } from './meteo.js';
import { brancher, dessinPlan, image, miniature, sous, trace } from './plan.js';
import { lancer } from './tuto.js';
import { imageLegume } from './legumes.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NR = 'Non renseigné';
const nouvelId = (l) => `${l}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

let potager = charger();
definirPerso(potager.especes);
let meteo = lireMeteo();
let onglet = 'accueil';
let auj = versNumero(aujourdhui());
let vu = auj; // jour affiché par la scène
let lieux = []; // villes trouvées
// Outils du plan. pose : culture à déplacer ou à dupliquer ; date : semis suivant à prévoir.
// mode : lire (verrouillé), planter, dessiner ou effacer
const plan = { mode: 'lire', forme: 'rang', espece: 'laitue', variete: '', pose: null, date: null, avant: null, photos: {}, vues: {}, main: false };
const filtre = { vue: 'miennes', texte: '', mois: false, cat: '' };
const idee = { type: 'Idée', titre: '', texte: '' }; // gardée tant que l'app est ouverte
let choisir = null; // que faire de la plante choisie dans la grande liste

const ici = () => jardin(potager);
const plusieurs = () => potager.jardins.length > 1;
const nomJardin = (p) => (plusieurs() ? jardin(potager, p.jardin).nom : '');
const trouver = (id, l = 'plantations') => potager[l].find((p) => p.id === id);
const nomDe = (p) => espece(p.espece).nom + (p.variete ? ` « ${p.variete} »` : '');
const metres = (n, pas = ici().pas) => String((n * pas) / 100).replace('.', ',') + ' m';
function place(p) {
  const { pas } = jardin(potager, p.jardin);
  return p.w * p.h === 1 ? 'Une case' : Math.min(p.w, p.h) === 1 ? `Rang de ${metres(Math.max(p.w, p.h), pas)}` : `Zone de ${metres(p.w, pas)} × ${metres(p.h, pas)}`;
}
const verbe = (p) => (p.mode === 'semis' ? 'Semer' : 'Planter');
const moisActuel = () => +versIso(auj).slice(5, 7);
const mesures = () => (potager.lieu && meteo.lat === potager.lieu.lat && meteo.lon === potager.lieu.lon ? resume(meteo.previsions, auj) : null);
const gel = () => (potager.lieu && meteo.lat === potager.lieu.lat && meteo.lon === potager.lieu.lon ? meteo.gelees : null);

calerSurGel(gel());

function dire(texte) {
  $('#message').textContent = texte;
  clearTimeout(dire.t);
  dire.t = setTimeout(() => ($('#message').textContent = ''), 3500);
}
function sauver(suivant, texte) {
  try {
    enregistrer(suivant);
  } catch {
    dire('Enregistrement impossible : la mémoire du navigateur est pleine ou bloquée.');
    return false;
  }
  potager = suivant;
  definirPerso(potager.especes);
  calerSurGel(gel());
  if (texte) dire(texte);
  afficher();
  return true;
}
const mettre = (l, x) => ({ ...potager, [l]: potager[l].some((y) => y.id === x.id) ? potager[l].map((y) => (y.id === x.id ? x : y)) : [...potager[l], x] });
const oter = (l, id) => ({ ...potager, [l]: potager[l].filter((x) => x.id !== id) });

/** Quelqu'un écrit-il ? On ne redessine pas la page sous ses doigts. */
const saisie = () => document.activeElement?.matches('input:not([type=range]), textarea, select');
async function majMeteo(force) {
  const l = potager.lieu;
  if (!l) return;
  const memes = meteo.lat === l.lat && meteo.lon === l.lon;
  const annee = +versIso(auj).slice(0, 4);
  const suite = memes ? { ...meteo } : { lat: l.lat, lon: l.lon };
  const essais = [];
  if (force || !memes || !(Date.now() - meteo.quand < 3600000)) essais.push(previsions(l).then((p) => Object.assign(suite, { previsions: p, quand: Date.now() })));
  if (!memes || meteo.gelAnnee !== annee) essais.push(archives(l, annee).then((a) => Object.assign(suite, { gelees: gelees(a), gelAnnee: annee })));
  if (!essais.length) return;
  const r = await Promise.allSettled(essais);
  if (potager.lieu !== l && (potager.lieu?.lat !== l.lat || potager.lieu?.lon !== l.lon)) return; // lieu changé entre-temps
  if (r.some((x) => x.status === 'fulfilled')) {
    meteo = suite;
    garderMeteo(meteo);
    calerSurGel(gel());
    if (!feuille.open && !saisie()) afficher();
  } else if (force) dire('Météo indisponible pour le moment.');
}

// --- Accueil

function fenetre() {
  const d = new Date(versIso(auj) + 'T00:00:00Z');
  const mois = Array.from({ length: 13 }, (_, i) => Math.round(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 2 + i, 1) / 86400000));
  return { mois, de: mois[0], a: mois[12] };
}
const sombre = matchMedia('(prefers-color-scheme: dark)');

function majTemps() {
  const t = position(vu);
  const th = theme(t);
  const style = document.documentElement.style;
  for (const k in th) style.setProperty('--' + k, th[k]);
  style.setProperty('--accent', sombre.matches ? th.doux : th.fort);
  if (sombre.matches) { style.setProperty('--page', mix(th.fond, '#0b100d', 0.82)); style.setProperty('--astuce', mix(th.fond, '#0b100d', 0.35)); }
  $('meta[name=theme-color]').content = th.fond;
  if (onglet !== 'accueil') return;
  const plants = potager.plantations.filter((p) => p.jardin === potager.actif).flatMap((p) => {
    const g = croissance(p, vu, auj);
    const e = espece(p.espece);
    return g === null ? [] : [{ dessin: e.port, nombre: e.nombre, x: p.x, y: p.y, w: p.w, h: p.h, g }];
  });
  $('#dessin').innerHTML = `<circle cx="195" cy="222" r="180" fill="${th.cercle}"/><g transform="translate(0 -12)">${dessiner(t, ici().terre.map(xy), plants).map(trace).join('')}${dansLAir(t).map(trace).join('')}</g>`;
  const ecart = vu - auj;
  const n = Math.abs(ecart);
  const temps = n < 14 ? pluriel(n, 'jour') : n < 60 ? `${Math.round(n / 7)} semaines` : `${Math.round(n / 30.4)} mois`;
  const quand = !ecart ? "Aujourd'hui" : (ecart > 0 ? 'Dans ' : 'Il y a ') + temps;
  $('#date').innerHTML = `${enClair(versIso(vu))}<small>${quand}</small>`;
  $('#retour').hidden = !ecart;
  const { de, a } = fenetre();
  $('.curseur').style.left = `${((vu - de) / (a - de)) * 100}%`;
  $('#temps').setAttribute('aria-valuetext', `${enClair(versIso(vu), true)}, ${quand}`);
  const m = duMois(potager, vu, auj);
  const l = [['À semer', m.semer], ['À récolter', m.recolter], ['À tailler', m.tailler]].filter((x) => x[1].length);
  $('#mois').innerHTML = `<strong>En ${MOIS[+versIso(vu).slice(5, 7) - 1]}.</strong> ${l.map(([k, x]) => `${k} : ${esc(x.join(', '))}.`).join(' ') || 'Rien de prévu.'}`;
}

function frise() {
  const { mois, de, a } = fenetre();
  const pc = (n) => (n / (a - de)) * 100;
  const bandes = [];
  for (let n = de; n < a; n++) {
    const s = saisonDe(position(n));
    if (bandes.at(-1)?.s === s) bandes.at(-1).n++;
    else bandes.push({ s, n: 1 });
  }
  const NOMS = { hiver: 'Hiver', printemps: 'Printemps', ete: 'Été', automne: 'Automne' };
  const g = groupes(potager, de, a, auj);
  const mot = (type, e) => `${e.n} ${type === 0 ? (e.plant ? 'à planter' : 'à semer') : type === 1 ? 'en terre' : 'à récolter'}`;
  const debut = versIso(de).slice(0, 4), fin = versIso(a - 1).slice(0, 4);
  return `<section class="annee">${plusieurs() ? `<div class="jardins">${pucesJardins()}</div>` : ''}
    <div class="entete"><h2>L'année au potager</h2><strong class="petit">${debut === fin ? debut : `${debut} – ${fin}`}</strong></div>
    <div class="frise">
      <div class="mois">${mois.slice(0, 12).map((m, i) => `<div style="width:${pc(mois[i + 1] - m)}%">${MOIS[+versIso(m).slice(5, 7) - 1][0].toUpperCase()}</div>`).join('')}</div>
      <div class="saisons">${bandes.map((b) => `<div class="${b.s}" style="width:${pc(b.n)}%">${b.n > 60 ? NOMS[b.s] : ''}</div>`).join('')}</div>
      <div class="evts">${g.map((l, type) => l.map((e) => `<div class="t${type}" style="left:${pc(e.de - de)}%;width:calc(${pc(e.a - e.de)}% - 2px);top:${type * 25}px">${mot(type, e)}</div>`).join('')).join('') || '<p class="petit">Tes semis et récoltes apparaîtront ici.</p>'}</div>
      <input type="range" id="temps" min="${de}" max="${a - 1}" step="1" value="${vu}" aria-label="Avancer ou reculer dans l'année" />
      <div class="curseur"></div>
    </div>
    <p id="mois" class="petit"></p>
  </section>`;
}

const installe = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
function installation() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios || installe()) return '';
  return `<div class="carte"><strong>Installe d'abord Binette</strong><p class="petit">Dans Safari, touche Partager, puis « Sur l'écran d'accueil ». Ajoute ensuite tes plantations depuis l'icône : l'app installée a sa propre mémoire, séparée de Safari.</p></div>`;
}

const SVG = {
  soleil: 'M16.500 12a4.500 4.500 0 1 1-9 0 4.500 4.500 0 0 1 9 0zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.300 1.300M17.700 17.700L19 19M5 19l1.300-1.300M17.700 6.300L19 5',
  nuage: 'M7 17a4 4 0 0 1 .5-8A5.500 5.500 0 0 1 18 10.500a3.300 3.300 0 0 1 0 6.500z',
  pluie: 'M7 14a4 4 0 0 1 .5-8A5.500 5.500 0 0 1 18 7.500a3.300 3.300 0 0 1 0 6.500zM9 17l-1 3M13 17l-1 3M17 17l-1 3',
  neige: 'M12 2v20M3.500 7l17 10M20.500 7l-17 10',
};
const icone = (d) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;

function badgeMeteo(m) {
  if (!potager.lieu) return `<button class="temps" data-act="onglet" data-id="reglages">${icone(SVG.soleil)}<span>Météo<small>Choisir ma ville</small></span></button>`;
  if (!m) return `<button class="temps" data-act="actualiser">${icone(SVG.nuage)}<span>Météo<small>Réessayer</small></span></button>`;
  const [, nom, ic] = ciel(m.code);
  return `<button class="temps" data-act="meteo">${icone(SVG[ic])}<span>${m.temp === null ? '–' : Math.round(m.temp)}°<small>${nom}</small></span></button>`;
}
function ficheMeteo() {
  const m = mesures();
  const g = gel();
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  ouvrir(esc(potager.lieu.nom), `<div class="previsions">${m.jours.slice(m.i).map((j, k) => `<div><span>${k ? JOURS[new Date(j.date + 'T00:00:00Z').getUTCDay()] : 'Auj.'}</span>${icone(SVG[ciel(j.code)[2]])}<strong>${j.max === null ? '–' : Math.round(j.max)}°</strong><span>${j.min === null ? '–' : Math.round(j.min)}°</span><small>${j.pluie >= 0.5 ? Math.round(j.pluie) + ' mm' : ''}</small></div>`).join('')}</div>
    <dl class="infos"><dt>Sol à 6 cm</dt><dd>${m.sol === null ? NR : Math.round(m.sol) + '°'}</dd><dt>Dernier gel habituel</dt><dd>${g?.dernier ? enClair('2000-' + g.dernier) : NR}</dd><dt>Premier gel habituel</dt><dd>${g?.premier ? enClair('2000-' + g.premier) : NR}</dd></dl>
    <p class="petit">Les gelées sont les dates médianes des dix dernières années. Données <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, CC BY 4.0.</p>`);
}

const caseSoin = { semer: 'fait', recolter: 'recolte', taille: 'soin', recolte: 'soin', eau: 'soin' };
function carteTache({ id, type, ordre, pas }) {
  let titre, info;
  if (type === 'semer' || type === 'recolter') {
    const p = trouver(id);
    const retard = auj - ordre;
    titre = `${type === 'semer' ? verbe(p) : 'Récolter'} : ${nomDe(p)}`;
    info = type === 'recolter' ? `Prêt depuis le ${enClair(versIso(ordre))}, d'après l'estimation` : retard > 0 ? `Prévu le ${enClair(p.date)}, en retard` : retard === 0 ? "Aujourd'hui" : `Le ${enClair(p.date)}`;
  } else {
    const a = trouver(id, 'arbres');
    titre = `${{ taille: 'Tailler', recolte: 'Récolter', eau: 'Arroser' }[type]} : ${nomArbre(a)}${a.variete ? ` « ${a.variete} »` : ''}`;
    info = `${type === 'eau' ? `Jeune arbre : tous les ${pas} jours par temps sec` : `C'est la période${type === 'taille' ? ', hors gel' : ''}`}${a.lieu ? `. ${a.lieu}` : ''}`;
  }
  const ou = trouver(id) ? nomJardin(trouver(id)) : '';
  if (ou) info += ` · ${ou}`;
  const dessin = trouver(id) ? espece(trouver(id).espece).dessin : dessinArbre(trouver(id, 'arbres'));
  return `<div class="carte ligne tache">${dessin ? imageLegume(dessin) : ''}<div><strong>${esc(titre)}</strong><div class="petit">${esc(info)}</div></div><button class="btn" data-act="${caseSoin[type]}" data-id="${id}" data-soin="${type}" aria-label="Fait : ${esc(titre)}">Fait</button></div>`;
}

function accueil() {
  const m = mesures();
  // la pluie des derniers jours dispense d'arroser les jeunes arbres
  const humide = m && arrosage(m, null, auj).manque < 15;
  const l = taches(potager, auj).filter((t) => t.type !== 'eau' || !humide);
  const enTerre = potager.plantations.filter((p) => p.fait && !p.recolteLe);
  const vide = !potager.plantations.length;
  const eau = m && enTerre.length ? arrosage(m, potager.arroseLe, auj) : null;
  const al = m ? alertes(m, [...new Set(enTerre.map((p) => espece(p.espece)).filter((e) => e.gelif).map((e) => e.pluriel.toLowerCase()))]) : [];
  // d'abord les plantes de l'utilisateur, puis les plus courantes
  const connues = new Set([...potager.graines.filter((s) => s.stock !== 'vide'), ...potager.plantations].map((x) => x.espece));
  const possibles = aSemer(moisActuel()).filter((e) => e.cat !== 'arbre');
  const rang = (e) => (connues.has(e.id) ? 0 : e.base ? 2 : 1);
  const idees = [...possibles].sort((a, b) => rang(a) - rang(b)).slice(0, 5).map((e) => e.pluriel.toLowerCase());
  const cartes = l.map(carteTache);
  if (eau?.arroser) cartes.unshift(`<div class="carte ligne"><div><strong>Arroser le potager</strong><div class="petit">Il manque environ ${eau.manque} mm d'eau, sans vraie pluie d'ici deux jours.</div></div><button class="btn" data-act="arrose">J'ai arrosé</button></div>`);
  return `<section class="scene">
      <svg id="dessin" viewBox="0 0 390 372" role="img" aria-label="Vue de ton potager"></svg>
      <div class="haut"><h1>Binette</h1><div class="ligne">${badgeMeteo(m)}<button class="aide" data-act="tuto" aria-label="Revoir la visite">?</button></div></div>
      <div class="date"><div class="pastille" id="date"></div><button class="btn" id="retour" data-act="retour" hidden>Aujourd'hui</button></div>
    </section>
    ${frise()}
    <section class="bloc" id="afaire">
      ${installation()}
      ${al.map(([t, x]) => `<div class="carte alerte"><strong>${t}</strong><div>${x}</div></div>`).join('')}
      <h2>À faire</h2>
      ${cartes.join('') || `<p class="petit">${vide ? 'Rien pour le moment.' : 'Rien à faire cette semaine.'}</p>`}
      ${eau && !eau.arroser ? `<div class="ligne petit"><span>${eau.manque >= 15 ? `Pluie attendue (${eau.pluie} mm) : pas besoin d'arroser.` : "Pas besoin d'arroser aujourd'hui."}</span><button class="btn clair" data-act="arrose">J'ai arrosé</button></div>` : ''}
      <div class="astuce"><div>${mascotte(vide ? 'salut' : 'montre', saisonDe(position(auj)))}</div><div>${vide
        ? `<strong>On commence par ton potager ?</strong><p>Dessine sa forme sur le quadrillage, puis trace tes rangs.</p><button class="btn" data-act="dessiner">Dessiner mon potager</button>`
        : `<strong>En ${MOIS[moisActuel() - 1]}</strong><p>${idees.length ? `Tu peux semer ou planter : ${idees.join(', ')}.` : 'Rien à semer parmi les plantes que je connais.'}</p>${possibles.length > idees.length ? `<button class="btn" data-act="voir-mois">Voir les ${possibles.length} plantes du mois</button>` : ''}`}</div></div>
    </section>`;
}

// --- Potager : plan quadrillé

const entete = (titre, texte) => `<header class="titre-page"><div class="ligne"><h1>${titre}</h1></div><p>${texte}</p></header>`;
const choix = (nom, l, actuel) => `<div class="choix" role="group">${l.map(([k, n]) => `<button data-act="${nom}" data-id="${k}" aria-pressed="${k === actuel}">${n}</button>`).join('')}</div>`;
const options = (l, choisi) => l.map(([k, n]) => `<option value="${k}"${String(k) === String(choisi) ? ' selected' : ''}>${esc(n)}</option>`).join('');
const listePlantes = () => [...toutes()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((e) => [e.id, e.nom]);

/** Plantes du ruban : la choisie, celles de l'utilisateur, puis les plus courantes. */
function favorites(choisi) {
  const ids = new Set([choisi, ...[...potager.plantations].reverse().map((p) => p.espece), ...potager.graines.map((g) => g.espece), ...potager.especes.map((e) => e.id)].slice(0, 14));
  for (const e of ESPECES) if (!e.base) ids.add(e.id);
  return listePlantes().filter(([id]) => ids.has(id));
}
const ruban = (nom, choisi) => `<div class="ruban" role="radiogroup" aria-label="Plante">${favorites(choisi).map(([id, n]) => `<label><input type="radio" name="${nom}" value="${id}"${id === choisi ? ' checked' : ''} /><span>${imageLegume(espece(id).dessin)}${esc(n)}</span></label>`).join('')}</div>`;
/** Amène le choix actuel au milieu de chaque ruban, sans bouger la page. */
function centrer(racine) {
  for (const r of racine.querySelectorAll('.ruban')) {
    const l = r.querySelector(':checked')?.closest('label');
    if (l) r.scrollLeft = l.offsetLeft - (r.clientWidth - l.offsetWidth) / 2;
  }
}

/** Petite scène : la culture à son stade, dans la terre, avec son légume. */
function scenette(e, g, classe = '') {
  const plants = [40, 88, 136].map((x) => `<g transform="translate(${x} 99) scale(1.55)">${image(e.port, g)}</g>`).join('');
  return `<div class="scenette ${classe}"><svg viewBox="0 0 340 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="250" cy="66" r="62" fill="var(--cercle)"/><path d="M-200 98Q90 88 180 97T540 94V140H-200Z" fill="#6b4026"/><path d="M-200 114Q120 104 540 113V140H-200Z" fill="#55301b"/>${plants}</svg>${imageLegume(e.dessin, 'heros')}</div>`;
}
const reste = (a) => (a.reste ? `Encore ${pluriel(a.reste, 'jour')}` : 'Prêt à récolter');
const jauge = (a) => `<span class="jauge${a.part >= 1 ? ' prete' : ''}"><i style="width:${Math.max(4, a.part * 100)}%"></i></span>`;

function outils() {
  if (plan.pose) return `<div class="carte ligne"><strong>Touche la nouvelle place : ${esc(nomDe(plan.pose.p))}</strong><button class="btn clair" data-act="annuler-pose">Annuler</button></div>`;
  if (plan.mode === 'lire')
    return `<div class="carte ligne"><div><strong>Plan verrouillé</strong><div class="petit">Touche une culture pour l'ouvrir.</div></div><button class="btn fort" data-act="modifier-plan">Modifier</button></div>`;
  if (plan.mode === 'planter')
    return `<div class="ligne"><h2>Que veux-tu planter ?</h2><button class="btn clair" data-act="catalogue">Tout voir</button></div>${ruban('outil', plan.espece)}
      ${choix('forme', [['rang', 'Rang'], ['zone', 'Zone'], ['plant', 'Un plant']], plan.forme)}
      <p class="petit">${plan.forme === 'plant' ? 'Touche une case' : 'Trace avec le doigt'} sur la terre. Pour ouvrir une culture, touche‑la.${plan.date ? ` <strong>Date prévue : ${enClair(plan.date)}.</strong>` : ''}</p>`;
  return `${choix('mode', [['dessiner', 'Ajouter de la terre'], ['effacer', 'Enlever']], plan.mode)}
    <p class="petit">Glisse le doigt pour ${plan.mode === 'dessiner' ? 'ajouter' : 'enlever'} un rectangle. Pour un U, enlève le milieu d'un grand rectangle.</p>
    <div class="deux"><label>Partir d'un modèle<select id="modele"><option value="">Choisir…</option>${options(Object.entries(MODELES).map(([k, v]) => [k, v[0]]), '')}</select></label>
    <label>Une case mesure<select id="pas">${options([[25, '25 cm'], [50, '50 cm'], [100, '1 m']], ici().pas)}</select></label></div>
    <div class="actions"><button class="btn clair" data-act="defaire"${plan.avant ? '' : ' disabled'}>Annuler le dernier geste</button><button class="btn clair" data-act="jardin">Renommer ou supprimer</button></div>`;
}
const pucesJardins = (nouveau) => `<div class="puces" role="group" aria-label="Mes potagers">${potager.jardins.map((j) => `<button data-act="voir-jardin" data-id="${j.id}" aria-pressed="${j.id === potager.actif}">${esc(j.nom)}</button>`).join('')}${nouveau ? '<button class="ajout" data-act="nouveau-jardin">+ Nouveau</button>' : ''}</div>`;
const COTES = [['gauche', 'À gauche'], ['droite', 'À droite'], ['haut', 'En haut'], ['bas', 'En bas']];
const espace = () => `<div class="carte"><h3>Taille de l'espace : ${metres(ici().cols)} × ${metres(ici().lignes)}</h3><p class="petit">Ajoute ou enlève de l'herbe autour de ton potager.</p>
  <div class="cotes">${COTES.map(([k, n]) => `<div><button data-act="ajuster" data-id="${k}" data-n="-2" aria-label="Réduire ${n.toLowerCase()}">−</button><span>${n}</span><button data-act="ajuster" data-id="${k}" data-n="2" aria-label="Agrandir ${n.toLowerCase()}">+</button></div>`).join('')}</div></div>`;
const forme = () => !plan.pose && ['dessiner', 'effacer'].includes(plan.mode);
const libre = () => plan.main || (plan.mode === 'lire' && !plan.pose);
function barre() {
  const photo = forme();
  return `<div class="barre-plan"><button data-act="zoom" data-id="0.75" aria-label="Dézoomer">−</button><button data-act="zoom" data-id="1.34" aria-label="Zoomer">+</button>${plan.mode === 'lire' && !plan.pose ? '' : `<button data-act="main" id="main" aria-pressed="${plan.main}">Se déplacer</button>`}
    ${!photo ? '' : plan.photos[potager.actif] ? '<button class="oter" data-act="oter-photo">× Retirer la photo</button>' : `<button class="droite" data-act="photo">Photo en fond</button>`}<input type="file" id="photo" accept="image/*" hidden /></div>`;
}

function pagePotager() {
  const miennes = potager.plantations.filter((p) => p.jardin === potager.actif);
  const actives = miennes.filter((p) => !p.recolteLe).sort((a, b) => a.date.localeCompare(b.date));
  const finis = miennes.filter((p) => p.recolteLe).sort((a, b) => b.recolteLe.localeCompare(a.recolteLe));
  const carte = (p) => {
    const a = avancement(p, auj);
    const etat = stade(p, auj);
    const texte = p.recolteLe ? `Récolté le ${enClair(p.recolteLe)}` : !p.fait ? `Prévu le ${enClair(p.date)}` : a ? reste(a) : `En terre depuis le ${enClair(p.date)}`;
    return `<button class="culture ${{ Prévu: 'prevu', 'À récolter': 'pret', Récolté: 'fini' }[etat] ?? ''}" data-act="fiche" data-id="${p.id}">${imageLegume(espece(p.espece).dessin)}<strong>${esc(nomDe(p))}</strong><span class="petit">${texte}</span>${a ? jauge(a) : ''}</button>`;
  };
  return `${entete('Potager', `${esc(ici().nom)}, vu de dessus : ${metres(ici().cols)} sur ${metres(ici().lignes)}.`)}
    <section class="bloc">
      ${pucesJardins(true)}
      ${plan.pose || plan.mode === 'lire' ? '' : `<div class="carte ligne en-cours"><strong>Modification en cours</strong><button class="btn fort" data-act="enregistrer-plan">Enregistrer</button></div>` + choix('mode', [['planter', 'Planter'], [plan.mode === 'effacer' ? 'effacer' : 'dessiner', 'Dessiner la forme']], plan.mode)}
      ${outils()}
      ${barre()}
      <div class="grille${libre() ? ' libre' : ''}${plan.main ? ' main' : ''}" id="cadre">${dessinPlan(potager, auj, forme() ? plan.photos[potager.actif] : null)}</div>
      <div class="legende"><span style="--c:var(--semer)">Prévu</span><span style="--c:var(--terre)">En terre</span><span style="--c:var(--recolter)">À récolter</span></div>
      ${forme() ? espace() : ''}
      ${actives.length ? `<h2>Dans ton potager</h2><div class="cultures">${actives.map(carte).join('')}</div>` : ''}
      ${finis.length ? `<h2>Déjà récolté</h2><div class="cultures">${finis.map(carte).join('')}</div>` : ''}
    </section>`;
}

function gestes() {
  const svg = $('#grille');
  if (!svg) return;
  cadrer();
  brancher(svg, ici(), () => {
    if (libre()) return null;
    if (plan.pose) {
      const { p, copie } = plan.pose;
      const essai = (z) => ({ ...p, ...z, jardin: potager.actif, id: copie ? '' : p.id, fait: copie ? true : p.fait, date: copie ? versIso(auj) : p.date });
      return {
        taille: { w: p.w, h: p.h },
        valide: (z) => surTerre(ici(), z) && !conflit(potager, essai(z), auj),
        fini: (z) => {
          if (!surTerre(ici(), z)) return dire('Il faut rester sur la terre.');
          const gene = conflit(potager, essai(z), auj);
          if (gene) return dire(`Place déjà prise par : ${nomDe(gene)}.`);
          plan.pose = null;
          if (copie) { afficher(); formulaire(null, { ...z, espece: p.espece, variete: p.variete, mode: p.mode, duree: p.duree }); }
          else sauver(mettre('plantations', { ...p, ...z, jardin: potager.actif }), 'Déplacé.');
        },
      };
    }
    if (plan.mode === 'planter')
      return {
        forme: plan.forme,
        valide: (z) => surTerre(ici(), z),
        fini: (z, touche) => {
          const p = touche && sous(potager, touche);
          if (p) return fiche(p);
          if (!surTerre(ici(), z)) return dire('Il faut rester sur la terre.');
          formulaire(null, { ...z, espece: plan.espece, variete: plan.variete, date: plan.date ?? undefined });
        },
      };
    return {
      forme: 'zone',
      valide: () => true,
      fini: (z) => {
        const c = new Set(cases(z));
        const terre = plan.mode === 'dessiner' ? [...ici().terre, ...c] : ici().terre.filter((k) => !c.has(k));
        changerTerre(terre);
      },
    };
  }, (dx, dy, f, x, y) => {
    const c = $('#cadre');
    zoomer(f, x, y);
    c.scrollLeft -= dx;
    c.scrollTop -= dy;
  }, (c) => { const p = !plan.pose && sous(potager, c); if (p) fiche(p); });
}
/** Taille des cases à l'écran et position de la vue, gardées pour chaque potager. */
function cadrer() {
  const c = $('#cadre'), j = ici();
  const juste = c.clientWidth / j.cols;
  const v = (plan.vues[j.id] ??= { taille: Math.max(juste, 20), x: null, y: null });
  v.taille = Math.max(juste, Math.min(60, v.taille));
  $('#grille').style.width = `${v.taille * j.cols}px`;
  const [x, y] = [0, 1].map((i) => Math.max(0, Math.min(...j.terre.map((k) => xy(k)[i])) - 1));
  c.scrollLeft = v.x ?? (j.terre.length ? x * v.taille : 0);
  c.scrollTop = v.y ?? (j.terre.length ? y * v.taille : 0);
  c.onscroll = () => { v.x = c.scrollLeft; v.y = c.scrollTop; };
  if ($('#main')) $('#main').hidden = !plan.main && c.scrollWidth <= c.clientWidth + 1 && c.scrollHeight <= c.clientHeight + 1;
}
/** Zoome autour d'un point de l'écran, ou du centre de la vue. */
function zoomer(f, x, y) {
  const c = $('#cadre'), v = plan.vues[potager.actif], r = c.getBoundingClientRect();
  const px = (x ?? r.left + r.width / 2) - r.left, py = (y ?? r.top + r.height / 2) - r.top;
  const avant = v.taille, sx = c.scrollLeft, sy = c.scrollTop;
  v.taille = Math.max(c.clientWidth / ici().cols, Math.min(60, avant * f));
  const k = v.taille / avant;
  v.x = (sx + px) * k - px;
  v.y = (sy + py) * k - py;
  cadrer();
}
function changerTerre(terre, texte) {
  const suivant = redessiner(potager, terre);
  if (!suivant) return dire('Des cultures sont en place ici. Déplace-les ou retire-les d’abord.');
  const avant = ici().terre;
  if (sauver(suivant, texte)) { plan.avant = avant; afficher(); }
}
/** Change de potager affiché. */
function voirJardin(id) {
  if (id === potager.actif) return true;
  plan.avant = null;
  plan.main = false;
  if (!plan.pose) plan.mode = 'lire';
  return sauver({ ...potager, actif: id });
}
function formJardin(j) {
  const n = potager.jardins.length + 1;
  const cultures = j ? potager.plantations.filter((p) => p.jardin === j.id).length : 0;
  ouvrir(j ? 'Ce potager' : 'Nouveau potager', `<form id="jardin" data-id="${j?.id ?? ''}"><label>Nom<input name="nom" maxlength="40" autocomplete="off" required value="${esc(j?.nom ?? `Potager ${n}`)}" /></label>
    ${j ? '' : `<div class="departs" role="radiogroup" aria-label="Forme de départ">${Object.entries(MODELES).map(([k, v], i) => `<label><input type="radio" name="modele" value="${k}"${i === 0 ? ' checked' : ''} /><span>${miniature({ cols: 16, lignes: 14, terre: v[1] })}<b>${v[0]}</b></span></label>`).join('')}</div>
    <label>Espace<select name="taille">${options([['16x14', 'Normal : 16 × 14 cases'], ['24x21', 'Grand : 24 × 21 cases'], ['32x28', 'Très grand : 32 × 28 cases']], '16x14')}</select></label><p class="petit">Tu pourras changer la forme et la taille quand tu veux.</p>`}
    <button class="btn fort large">${j ? 'Enregistrer' : 'Créer ce potager'}</button></form>
    ${j && plusieurs() ? `<div class="actions"><button class="btn danger" data-act="oter-jardin" data-id="${j.id}">Supprimer ce potager${cultures ? ` et ses ${pluriel(cultures, 'culture')}` : ''}</button></div>` : ''}`);
}

// --- Graines et bibliothèque

function calendrier(e) {
  const ligne = (nom, mois, c) => `<span class="nom">${nom}</span>${mois ? MOIS.map((m, i) => `<i class="${mois.includes(i + 1) ? 'on' : ''}" style="--c:${c}"></i>`).join('') : `<span class="nr">${NR}</span>`}`;
  const lire = (nom, mois) => `${nom} : ${mois ? mois.map((m) => MOIS[m - 1]).join(', ') : NR}`;
  return `<div class="barre" role="img" aria-label="${[lire('Semis sous abri', e.abri), lire('Semis dehors', e.exterieur), lire('Plantation', e.plantation), lire('Récolte', e.recolte)].join('. ')}"><span></span>${MOIS.map((m, i) => `<span class="${i + 1 === moisActuel() ? 'ici' : ''}">${m[0].toUpperCase()}</span>`).join('')}${ligne('Semis abri', e.abri, 'var(--semer)')}${ligne('Semis dehors', e.exterieur, 'var(--semer)')}${ligne('Plantation', e.plantation, 'var(--terre)')}${ligne('Récolte', e.recolte, 'var(--recolter)')}</div>`;
}
const jours = (d) => (d ? `${d[0] === d[1] ? d[0] : `${d[0]} à ${d[1]}`} jours` : NR);
const liens = (l) => `<details><summary>Sources</summary>${l.map((u) => `<a href="${u}" target="_blank" rel="noopener">${new URL(u).hostname.replace('www.', '')}</a>`).join('')}</details>`;
function conseils(e) {
  if (e.perso) return '<p class="petit">Plante ajoutée par toi : je n’ai pas de repère vérifié.</p>';
  const v = feuVert(e, mesures(), gel(), auj);
  const tests = voisins(e.id);
  const bons = bonsVoisins(e.id).filter((n) => !tests.bons.includes(n));
  const g2 = gel();
  const g = e.gelif && gel();
  return `${v ? `<p class="feu ${v.ok ? 'oui' : 'non'}">${v.texte}</p>` : ''}${calendrier(e)}
  ${e.base ? `<p class="petit">Mois calculés ${g2?.dernier && g2?.premier ? `d'après le gel habituel à ${esc(potager.lieu.nom)}` : 'pour un dernier gel vers le 20 avril et un premier vers le 31 octobre. Choisis ta ville dans les réglages pour les ajuster'}.</p>` : ''}
  <dl class="infos">${e.latin ? `<dt>Nom latin</dt><dd><em>${e.latin}</em></dd>` : ''}<dt>Récolte après semis</dt><dd>${jours(e.jours.semis)}</dd><dt>Récolte après plantation</dt><dd>${jours(e.jours.plant)}</dd><dt>Entre deux plants</dt><dd>${e.espacement ?? NR}</dd><dt>Famille</dt><dd>${e.famille}</dd>${e.gelif ? `<dt>Craint le gel</dt><dd>${g?.dernier ? `Dehors après le ${enClair('2000-' + g.dernier)}` : 'Oui'}</dd>` : ''}${tests.bons.length ? `<dt>Bons voisins (essais et guides)</dt><dd>${tests.bons.join(', ')}</dd>` : ''}${tests.mauvais.length ? `<dt>À éloigner</dt><dd>${tests.mauvais.join(', ')}</dd>` : ''}${bons.length ? `<dt>Bons voisins (tradition)</dt><dd>${bons.join(', ')}</dd>` : ''}</dl>
  ${e.note ? `<p class="petit">${e.note}</p>` : ''}${e.varietes.length ? `<details><summary>${pluriel(e.varietes.length, 'variété')}</summary><p class="varietes">${e.varietes.map((v) => `<span>${esc(v[0])}${v[1] ? ` <small>${jours(v.slice(1))}</small>` : infoVariete(e.id, v[0])?.r ? ` <small>${periode(infoVariete(e.id, v[0]).r)}</small>` : ''}</span>`).join('')}</p></details>` : ''}
  ${e.base ? '<p class="petit">Repères de guides universitaires, surtout nord-américains : à adapter à ta région.</p>' : ''}${liens(e.base ? [...e.sources, 'https://github.com/hedgerow-garden/hedgerow-data'] : [...new Set([...e.sources, ...SOURCES_CONSEILS])])}`;
}
const badge = (e) => { const n = attente(e, moisActuel()); return n === null ? '' : `<span class="etat ${n ? 'gris' : 't0'}">${n ? `Dans ${n} mois` : 'À semer ce mois-ci'}</span>`; };
const dessinCarte = (e) => imageLegume(e.dessin, 'vignette');
const STOCKS = [['ok', 'En stock'], ['peu', 'Presque vide'], ['vide', 'Épuisé']];

function listeGraines() {
  const q = filtre.texte.trim().toLowerCase();
  const garde = (e, v = '') => (e.nom + ' ' + v).toLowerCase().includes(q) && (!filtre.mois || attente(e, moisActuel()) === 0);
  if (filtre.vue === 'miennes') {
    const l = potager.graines.filter((s) => garde(espece(s.espece), s.variete)).sort((a, b) => espece(a.espece).nom.localeCompare(espece(b.espece).nom, 'fr'));
    return l.map((s) => { const e = espece(s.espece); return `<article class="carte"><div class="ligne debut">${dessinCarte(e)}<div><h3>${esc(nomDe(s))}</h3>${badge(e)}</div><button class="fermer" data-act="oter-graine" data-id="${s.id}" aria-label="Retirer ${esc(nomDe(s))}">×</button></div><div class="choix" role="group" aria-label="Stock">${STOCKS.map(([k, n]) => `<button data-act="stock" data-id="${s.id}" data-stock="${k}" aria-pressed="${s.stock === k}">${n}</button>`).join('')}</div></article>`; }).join('')
      || `<p class="petit">${potager.graines.length ? 'Aucune graine ne correspond.' : 'Note ici tes sachets pour savoir ce qu’il te reste.'}</p>`;
  }
  return grillePlantes({ texte: filtre.texte, cat: filtre.cat, mois: filtre.mois }, 'plante');
}
/** Grille illustrée des plantes, partagée par la bibliothèque et par le choix d'une plante. */
function grillePlantes({ texte, cat, mois }, act, sansArbre) {
  const l = toutes().filter((e) => (!cat || e.cat === cat) && (!sansArbre || e.cat !== 'arbre') && (!mois || attente(e, moisActuel()) === 0))
    .map((e) => ({ e, v: chercher(e, texte) })).filter((x) => x.v).sort((a, b) => a.v.length - b.v.length || a.e.nom.localeCompare(b.e.nom, 'fr'));
  return `<div class="catalogue">${l.map(({ e, v }) => `<button type="button" data-act="${act}" data-id="${e.id}" data-variete="${esc(v[0] ?? '')}">${imageLegume(e.dessin)}<strong>${esc(e.nom)}</strong>${v.length ? `<small>${esc(v.slice(0, 2).join(', '))}</small>` : attente(e, moisActuel()) === 0 ? '<small class="mois-ci">Ce mois-ci</small>' : ''}</button>`).join('')}</div>${l.length ? '' : '<p class="petit">Aucune plante ne correspond.</p>'}`;
}
const puces = (act, cat, sansArbre) => `<div class="puces" role="group" aria-label="Catégorie">${[['', 'Tout'], ...CATEGORIES].filter(([k]) => !sansArbre || k !== 'arbre').map(([k, n]) => `<button type="button" data-act="${act}" data-id="${k}" aria-pressed="${k === cat}">${n}</button>`).join('')}</div>`;

/** Ouvre la grande liste ; suite(id, variete) reçoit le choix. */
function catalogue(titre, suite, sansArbre = true) {
  choisir = { suite, sansArbre, cat: '', texte: '' };
  ouvrir(titre, `<input type="search" id="cherche-plante" placeholder="Tomate, Cœur de bœuf…" aria-label="Chercher une plante ou une variété" autocomplete="off" />${puces('cat-choix', '', sansArbre)}<div id="choix-plantes"></div>
    <button class="btn clair large" data-act="nouvelle-plante">Ajouter une plante absente</button>`);
  listerChoix();
}
const listerChoix = () => ($('#choix-plantes').innerHTML = grillePlantes(choisir, 'choisie', choisir.sansArbre));

const arbreDe = (e) => ARBRES.find((a) => a.base === e.id);
function fichePlante(e) {
  const b = (act, nom, d, c = '') => `<button class="outil ${c}" data-act="${act}" data-id="${e.id}">${icone(d)}${nom}</button>`;
  ouvrir(esc(e.nom), `${scenette(e, 1)}<div class="outils">${e.cat === 'arbre' ? '' : b('planter-ca', 'Planter', 'M12 21v-9M12 12c-5 0-7-3-7-7 5 0 7 3 7 7zM12 14c4 0 6-2 6-6-4 0-6 2-6 6z') + b('graine', "J'ai des graines", ONGLETS.find((o) => o?.[0] === 'graines')[2])}${arbreDe(e) ? b('arbre-ca', 'Au verger', ONGLETS.find((o) => o?.[0] === 'verger')[2]) : ''}${e.perso ? b('oter-espece', 'Retirer', 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', 'danger') : ''}</div>${conseils(e)}`);
}
const pageGraines = () => `${entete('Graines', `Tes sachets, et ${ESPECES.length} plantes à découvrir.`)}
  <section class="bloc">${choix('vue', [['miennes', 'Mes graines'], ['plantes', 'Toutes les plantes']], filtre.vue)}
    <input type="search" id="recherche" placeholder="Rechercher" aria-label="Rechercher" value="${esc(filtre.texte)}" />
    ${filtre.vue === 'plantes' ? puces('cat', filtre.cat) : ''}<button class="btn clair filtre" data-act="ce-mois" aria-pressed="${filtre.mois}">À semer ce mois-ci</button>
    <div class="bloc nu" id="liste">${listeGraines()}</div>
    <button class="btn fort" data-act="${filtre.vue === 'miennes' ? 'graine' : 'nouvelle-plante'}">${filtre.vue === 'miennes' ? 'Ajouter des graines' : 'Ajouter une plante absente'}</button></section>`;

// --- Verger

const NOM_SOIN = { taille: 'Taille', floraison: 'Floraison', recolte: 'Récolte', eau: 'Arrosage', note: 'Note' };
const COULEUR_SOIN = { taille: 'var(--semer)', floraison: 'var(--fleur)', recolte: 'var(--recolter)' };
const SOINS = Object.keys(COULEUR_SOIN);
const dessinArbre = (a) => refArbre(a).dessin;
const ceMois = () => versIso(auj).split('-').slice(0, 2).map(Number);
const quandPlante = (s) => { const [y, m] = s.split('-').map(Number); return m ? `${MOIS[m - 1]} ${y}` : String(y); };
const titreArbre = (a) => `${nomArbre(a)}${a.variete ? ` « ${a.variete} »` : ''}`;
const suiteArbre = (a) => { const p = prochainSoin(a, ...ceMois()); return !p ? '' : `${NOM_SOIN[p.type]} ${p.dans ? `en ${MOIS[p.mois - 1]}` : 'ce mois-ci'}`; };
const ansArbre = (a) => { const n = ageArbre(a, ...ceMois()); return n === null ? '' : `${a.ne ? 'Environ ' : 'Planté depuis '}${n < 1 ? "moins d'un an" : pluriel(n, 'an')}`; };
const annees = ([a, b]) => (a === b ? `en ${a}` : `entre ${a} et ${b}`);

/** L'arbre grandit avec son âge ; ses fruits l'accompagnent. */
function sceneArbre(a) {
  const r = refArbre(a), n = ageArbre(a, ...ceMois());
  const g = n === null ? 0.7 : Math.min(1, 0.15 + n / 12);
  return `<div class="scenette"><svg viewBox="0 0 340 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="250" cy="66" r="62" fill="var(--cercle)"/><path d="M-200 98Q90 88 180 97T540 94V140H-200Z" fill="#86cb58"/><path d="M-200 114Q120 104 540 113V140H-200Z" fill="#6b4026"/><g transform="translate(88 102) scale(${r.libre ? 2.4 : 2.1})">${image(r.libre ? 'baies' : 'arbre', g)}</g></svg>${r.dessin ? imageLegume(r.dessin, 'heros') : ''}</div>`;
}
function calendrierArbre(a) {
  const nom = (k) => `${NOM_SOIN[k]} : ${moisArbre(a, k).map((m) => MOIS[m - 1]).join(', ') || NR}`;
  return `<div class="barre" role="img" aria-label="${SOINS.map(nom).join('. ')}"><span></span>${MOIS.map((m, i) => `<span class="${i + 1 === moisActuel() ? 'ici' : ''}">${m[0].toUpperCase()}</span>`).join('')}${SOINS.map((k) => `<span class="nom">${NOM_SOIN[k]}</span>${moisArbre(a, k).length ? MOIS.map((_, i) => `<i class="${moisArbre(a, k).includes(i + 1) ? 'on' : ''}" style="--c:${COULEUR_SOIN[k]}"></i>`).join('') : `<span class="nr">${NR}</span>`}`).join('')}</div>`;
}
/** Tous les arbres sur une année : une ligne par arbre, une case par mois. */
function anneeVerger() {
  const [annee] = ceMois();
  const ligne = (a) => `<span class="nom">${esc(nomArbre(a))}</span>${MOIS.map((_, i) => {
    const c = SOINS.filter((k) => aFaire(a, k, annee, i + 1)).map((k) => COULEUR_SOIN[k]);
    return `<i${c.length ? ` style="background:linear-gradient(${c.map((x, n) => `${x} ${(n * 100) / c.length}% ${((n + 1) * 100) / c.length}%`).join(',')})"` : ''}></i>`;
  }).join('')}`;
  return `<div class="carte"><h3>L'année du verger</h3><div class="barre verger" role="img" aria-label="Taille, floraison et récolte de tes arbres en ${annee}, détaillées dans chaque fiche"><span></span>${MOIS.map((m, i) => `<span class="${i + 1 === moisActuel() ? 'ici' : ''}">${m[0].toUpperCase()}</span>`).join('')}${potager.arbres.map(ligne).join('')}</div>
    <div class="legende">${SOINS.map((k) => `<span style="--c:${COULEUR_SOIN[k]}">${NOM_SOIN[k]}</span>`).join('')}</div></div>`;
}
function pageVerger() {
  const l = potager.arbres;
  const mois = taches(potager, auj).filter((t) => ['taille', 'recolte', 'eau'].includes(t.type));
  const prets = l.filter((a) => etapeArbre(a, ...ceMois()) === 'production').length;
  return `${entete('Verger', l.length ? `${pluriel(l.length, 'arbre')}${prets ? `, dont ${prets} en âge de produire` : ''}.` : 'Tes arbres fruitiers, où qu’ils soient.')}
  <section class="bloc">${!l.length ? `<div class="astuce"><div>${mascotte('salut', saisonDe(position(auj)))}</div><div><strong>Ton premier arbre ?</strong><p>Dis-moi lequel et quand tu l'as planté. Je m'occupe du calendrier.</p></div></div>` : `
    <h2>Ce mois-ci</h2>${mois.map(carteTache).join('') || '<p class="petit">Rien à faire au verger.</p>'}
    <h2>Mes arbres</h2><div class="cultures">${l.map((a) => `<button class="culture" data-act="arbre-fiche" data-id="${a.id}">${dessinArbre(a) ? imageLegume(dessinArbre(a)) : `<svg class="legume" viewBox="-26 -46 52 53" aria-hidden="true">${image('arbre', 0.9)}</svg>`}<strong>${esc(titreArbre(a))}</strong><span class="petit">${ansArbre(a) || 'Âge à préciser'}</span><span class="petit">${suiteArbre(a)}</span></button>`).join('')}</div>
    ${anneeVerger()}`}
    <button class="btn fort" data-act="arbre">Ajouter un arbre</button></section>`;
}
function ficheArbre(a) {
  const [annee, mois] = ceMois();
  const r = refArbre(a), v = varieteArbre(a), f = premiersFruits(a), etape = etapeArbre(a, annee, mois), pas = rythmeEau(a, annee, mois);
  const b = (act, nom, d, soin = '') => `<button class="outil${act === 'oter-arbre' ? ' danger' : ''}" data-act="${act}" data-id="${a.id}" data-soin="${soin}">${icone(d)}${nom}</button>`;
  const fruits = f && annee < f[0] ? ` Premières récoltes attendues ${annees(f)}.` : '';
  const texte = {
    inconnu: 'Ajoute sa date de plantation ou son âge : je saurai quand attendre les fruits.',
    jeune: `Jeune arbre : il s'enracine.${pas ? ` Arrose-le tous les ${pas} jours par temps sec.` : ''}${r.libre ? '' : ' Laisse-le pousser sans le tailler les trois premières années.'}${fruits}`,
    croissance: `Il grandit encore.${fruits}`,
    production: 'Il est en âge de donner des fruits.',
    installe: "Il est bien installé. Je n'ai pas de repère fiable sur l'âge de ses premiers fruits.",
  }[etape];
  const suivi = a.suivi.map((x, i) => ({ ...x, i })).sort((x, y) => y.date.localeCompare(x.date) || y.i - x.i);
  const jour = (d) => (d.length === 10 ? enClair(d, true) : quandPlante(d));
  ouvrir(esc(titreArbre(a)), `${sceneArbre(a)}<p class="feu oui">${texte}</p>
    <div class="outils">${b('soin', "J'ai taillé", 'M6 6l12 12M18 6L6 18M4 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM16 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0z', 'taille')}${b('soin', "J'ai récolté", 'M5 11h14l-2 9H7zM8 11a4 4 0 0 1 8 0', 'recolte')}${b('soin', "J'ai arrosé", 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', 'eau')}${b('arbre', 'Modifier', 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4')}${b('oter-arbre', 'Retirer', 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13')}</div>
    ${calendrierArbre(a)}
    <dl class="infos"><dt>Âge</dt><dd>${ansArbre(a) || NR}</dd>${a.plante ? `<dt>Planté</dt><dd>${quandPlante(a.plante)}</dd>` : ''}${f ? `<dt>Premières récoltes</dt><dd>${annees(f)}</dd>` : ''}${suiteArbre(a) ? `<dt>Prochaine étape</dt><dd>${suiteArbre(a)}</dd>` : ''}${a.lieu ? `<dt>Lieu</dt><dd>${esc(a.lieu)}</dd>` : ''}</dl>
    ${reperesVariete(v)}${v?.type || r.note ? `<p class="petit">${TYPES[v?.type]?.note ?? r.note}</p>` : ''}
    <h3 class="sous-titre">Son carnet</h3>
    <form id="note-arbre" class="ligne" data-id="${a.id}"><input type="text" name="note" maxlength="200" autocomplete="off" placeholder="Pucerons, 12 kg de pommes…" aria-label="Noter quelque chose" /><button class="btn clair">Noter</button></form>
    ${suivi.map((x) => `<div class="ligne carnet"><div><strong>${esc(x.type === 'note' ? x.note : NOM_SOIN[x.type])}</strong><div class="petit">${jour(x.date)}</div></div><button class="fermer" data-act="oter-suivi" data-id="${a.id}" data-n="${x.i}" aria-label="Effacer cette ligne">×</button></div>`).join('') || '<p class="petit">Rien de noté pour le moment.</p>'}
    <p class="petit">${v?.r ? `Mois de récolte de la variété ${esc(v.nom)}, à avancer dans le sud et à retarder en altitude.` : 'Mois habituels en France pour cet arbre.'} Tu peux les ajuster avec « Modifier ».</p>
    ${liens([...(v?.sources ?? []).map(lienVariete), ...r.sources, ...(etape === 'jeune' ? SOURCES_JEUNES : [])])}`);
}
const grilleArbres = (q) => {
  const l = ARBRES.filter((a) => a.id !== 'autre' && simple(a.nom).includes(simple(q)));
  return `<div class="catalogue">${l.map((a) => `<button type="button" data-act="arbre-choisi" data-id="${a.id}">${imageLegume(a.dessin)}<strong>${esc(a.nom)}</strong></button>`).join('')}</div>`;
};
const choisirArbre = () => ouvrir('Quel arbre ?', `<input type="search" id="cherche-arbre" placeholder="Pommier, noisetier…" aria-label="Chercher un arbre" autocomplete="off" /><div id="choix-arbres">${grilleArbres('')}</div><button class="btn clair large" data-act="arbre-choisi" data-id="autre">Un autre arbre</button>`);

// --- Réglages

const pageReglages = () => `<header class="titre-page"><h1>Réglages</h1><p>Tes données restent sur cet appareil.</p></header>
  <section class="bloc">
    <div class="carte"><h2>Ma ville</h2><p class="petit">${potager.lieu ? `Météo de <strong>${esc(potager.lieu.nom)}</strong>.` : 'Pour la météo, le gel et l’arrosage.'} Seule une position approximative est envoyée au service météo.</p>
      <form id="ville" class="ligne"><input name="nom" type="search" placeholder="Nom de la ville" aria-label="Nom de la ville" maxlength="80" /><button class="btn fort">Chercher</button></form>
      <div id="lieux"></div>${potager.lieu ? '<button class="btn clair" data-act="oublier-lieu">Ne plus utiliser la météo</button>' : ''}</div>
    <div class="carte"><h2>Astuces</h2><label class="coche"><input type="checkbox" id="astuces"${potager.reglages.astuces ? ' checked' : ''} /> Me proposer des semis échelonnés</label><button class="btn clair" data-act="tuto">Revoir la visite</button></div>
    <div class="carte"><h2>Exporter</h2><p class="petit">Crée un fichier avec tout ton potager, à garder dans Fichiers. Fais-le de temps en temps : si l'app est supprimée, ses données le sont aussi.</p><button class="btn fort" data-act="exporter">Exporter mes données</button></div>
    <div class="carte"><h2>Importer</h2><p class="petit">Remplace tout par le contenu d'un fichier exporté.</p><button class="btn clair" data-act="importer">Choisir un fichier</button><input type="file" id="fichier" accept=".json,application/json" hidden /></div>
  </section>`;

// --- Idées : pas de serveur, donc envoi public sur GitHub ou par le partage du téléphone

const DEPOT = 'https://github.com/Yero69/binette/issues';
const texteIdee = () => `${idee.texte.trim()}\n\n(${idee.type} envoyée depuis Binette)`;
const pageIdees = () => `${entete('Idées', 'Aide-moi à faire grandir l’app.')}
  <section class="bloc">
    <div class="astuce"><div>${mascotte('salut', saisonDe(position(auj)))}</div><div><strong>Une envie, un souci ?</strong><p>Une plante qui manque, un bouton mal placé, une idée folle : tout m'intéresse.</p></div></div>
    <form id="idee" novalidate><div class="departs trois" role="radiogroup" aria-label="Sujet">${[['Idée', 'Une idée'], ['Plante', 'Une plante'], ['Erreur', 'Un problème']].map(([k, n]) => `<label><input type="radio" name="type" value="${k}"${k === idee.type ? ' checked' : ''} /><span><b>${n}</b></span></label>`).join('')}</div>
      <label>En quelques mots<input name="titre" maxlength="100" autocomplete="off" value="${esc(idee.titre)}" /></label>
      <label>Raconte (facultatif)<textarea name="texte" rows="5" maxlength="2000">${esc(idee.texte)}</textarea></label>
      <p class="erreur" role="alert"></p>
      <button class="btn fort large">Envoyer sur GitHub</button></form>
    <button class="btn clair" data-act="partager-idee">Envoyer autrement</button>
    <p class="petit">Sur GitHub, ton message sera public et il faut un compte gratuit. N'y mets rien de personnel. « Envoyer autrement » ouvre le partage de ton téléphone : message, mail…</p>
    <a class="btn clair" href="${DEPOT}" target="_blank" rel="noopener">Voir les idées déjà envoyées</a>
  </section>`;
function ideePrete() {
  if (idee.titre.trim()) return true;
  $('#idee .erreur').textContent = 'Écris au moins quelques mots.';
  $('#idee [name=titre]').focus();
  return false;
}

const PAGES = { accueil, potager: pagePotager, verger: pageVerger, graines: pageGraines, idees: pageIdees, reglages: pageReglages };
const ONGLETS = [
  ['accueil', 'Accueil', 'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z'],
  ['potager', 'Potager', 'M4 5h7v6H4zM14 5h6v6h-6zM4 14h7v5H4zM14 14h6v5h-6z'],
  ['verger', 'Verger', 'M12 21v-8M12 3a6 6 0 0 1 5.500 8.300A4.500 4.500 0 0 1 12 14a4.500 4.500 0 0 1-5.500-2.700A6 6 0 0 1 12 3z'],
  null,
  ['graines', 'Graines', 'M6 4h12v16H6zM6 8h12M12 17c-2-1-2.500-3-.5-5 2 1.500 2.500 3.500.5 5z'],
  ['idees', 'Idées', 'M9 18h6M10 21h4M12 3a6 6 0 0 1 3.500 10.900c-.5.4-.5 1.100-.5 1.600H9c0-.5 0-1.200-.5-1.600A6 6 0 0 1 12 3z'],
  ['reglages', 'Réglages', 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6'],
];

function afficher() {
  $('#page').innerHTML = PAGES[onglet]();
  typographie($('#page'));
  $('#nav').innerHTML = ONGLETS.map((o) => (o
    ? `<button data-act="onglet" data-id="${o[0]}"${o[0] === onglet ? ' aria-current="page"' : ''}>${icone(o[2])}${o[1]}</button>`
    : `<button class="plus" data-act="plus" aria-label="Ajouter">${icone('M12 5v14M5 12h14')}</button>`)).join('');
  gestes();
  centrer($('#page'));
  majTemps();
}
function aller(o) {
  onglet = o;
  vu = auj;
  afficher();
  scrollTo(0, 0);
}

// --- Feuilles : fiches et formulaires

const feuille = $('#feuille');
/** Espaces insécables : un « : » ou un guillemet ne se retrouve jamais seul en début ou en fin de ligne. */
function typographie(racine) {
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode;
    if (n.parentNode.nodeName === 'TEXTAREA') continue;
    const t = n.data.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) (?=(m|cm|kg|jours?|mois|ans?)\b)/g, '$1\u00a0');
    if (t !== n.data) n.data = t;
  }
}
function ouvrir(titre, contenu) {
  feuille.innerHTML = `<div class="ligne"><h2 id="feuille-titre">${titre}</h2><button class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>${contenu}`;
  typographie(feuille);
  if (!feuille.open) feuille.showModal();
  feuille.scrollTop = 0;
}
const listeAvis = (l) => l.map((a) => `<p class="feu ${a.bon ? 'oui' : 'non'}">${esc(a.texte)}</p>`).join('');

function fiche(p) {
  const e = espece(p.espece);
  const r = reperes(p, auj);
  const recolte = p.recolteLe ? enClair(p.recolteLe, true) : !r.pret ? NR : r.pret === r.tard ? `Vers le ${enClair(versIso(r.pret), true)}` : `Du ${enClair(versIso(r.pret))} au ${enClair(versIso(r.tard), true)}`;
  const h = historique(potager, p);
  const a = avancement(p, auj);
  const b = (act, nom, d, c = '') => `<button class="outil ${c}" data-act="${act}" data-id="${p.id}">${icone(d)}${nom}</button>`;
  const g = p.recolteLe ? 1 : p.fait ? a?.part ?? 0.5 : 0;
  const phrase = p.recolteLe ? 'Belle récolte !' : !p.fait ? `${verbe(p)} le ${enClair(p.date)}` : a ? (a.reste ? `Encore ${pluriel(a.reste, 'jour')} avant la récolte` : "C'est prêt, à table !") : 'Ça pousse tranquillement';
  ouvrir(esc(nomDe(p)), `${scenette(e, g)}
    <p class="phrase">${phrase}</p>
    ${a ? `<ol class="etapes">${ETAPES.map((n, i) => `<li class="${i < a.etape ? 'passee' : i === a.etape ? 'ici' : ''}"${i === a.etape ? ' aria-current="step"' : ''}>${i || p.mode === 'semis' ? n : 'Plantation'}</li>`).join('')}</ol>` : ''}
    ${p.recolteLe ? '' : `<button class="btn fort large" data-act="${p.fait ? 'recolte' : 'fait'}" data-id="${p.id}">${p.fait ? "J'ai récolté" : "C'est fait aujourd'hui"}</button>`}
    <div class="outils">${p.recolteLe ? b('annuler-recolte', 'Annuler', 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6') : `${b('modifier', 'Modifier', 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4')}${b('deplacer', 'Déplacer', 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3')}${b('dupliquer', 'Dupliquer', 'M9 9h11v11H9zM15 9V4H4v11h5')}`}${b('retirer', 'Retirer', 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', 'danger')}</div>
    ${p.recolteLe ? '' : listeAvis(avis(potager, p, auj))}
    <dl class="infos"><dt>${p.mode === 'semis' ? 'Semis' : 'Plantation'}</dt><dd>${enClair(p.date, true)}</dd><dt>${p.recolteLe ? 'Récolte' : 'Récolte estimée'}</dt><dd>${recolte}</dd><dt>Place</dt><dd>${place(p)}${nomJardin(p) ? `, ${esc(nomJardin(p))}` : ''}</dd>${h.length ? `<dt>Avant, ici</dt><dd>${esc(h.slice(0, 5).map((q) => `${espece(q.espece).nom} (${q.date.slice(0, 4)})`).join(', '))}</dd>` : ''}</dl>
    ${reperesVariete(infoVariete(p.espece, p.variete), true)}
    ${!r.pret && !p.recolteLe ? '<p class="petit">Je n’ai pas de durée fiable pour ce départ. Tu peux noter celle de ton sachet avec « Modifier ».</p>' : ''}
    <details class="carte plis"><summary>Conseils : ${esc(e.nom.toLowerCase())}</summary>${conseils(e)}</details>`);
}

/** Variétés à toucher : d'abord celles déjà utilisées, puis celles dont je connais les mois, puis les autres. */
function pucesVarietes(id, saisie) {
  const q = simple(saisie);
  const miennes = [...potager.graines, ...potager.plantations, ...potager.arbres].filter((g) => (g.nom === undefined ? g.espece : refArbre(g).base ?? g.espece) === id).map((g) => g.variete);
  const l = [...new Map([...miennes, ...varietesDe(id).map((v) => v.nom), ...(espece(id)?.varietes ?? []).map((v) => v[0])].filter(Boolean).map((n) => [simple(n), n]).reverse()).values()].reverse();
  return l.filter((n) => simple(n).includes(q) && simple(n) !== q).slice(0, 30).map((n) => { const r = infoVariete(id, n)?.r; return `<button type="button" data-act="variete" data-id="${esc(n)}">${esc(n)}${r ? `<small>${periode(r)}</small>` : ''}</button>`; }).join('');
}
function majVarietes(f, id) {
  const boite = f.querySelector('.choix-variete'), cle = `${id}|${f.variete.value}`;
  if (boite.dataset.vu === cle) return;
  boite.dataset.vu = cle;
  boite.innerHTML = pucesVarietes(id, f.variete.value);
  boite.scrollLeft = 0;
}
function reperesVariete(v, source = false) {
  if (!v) return '';
  const l = [['Semis', v.s], ['Plantation', v.p], ['Récolte', v.r]].filter((x) => x[1]).map(([n, m]) => `${n} : ${periode(m)}`);
  return `<p class="feu oui"><strong>${esc(v.nom)}</strong>${v.type ? `, ${v.type}` : ''}<br />${l.join('<br />')}</p>${source ? liens(v.sources.map(lienVariete)) : ''}`;
}
let zoneForm = null;
function formulaire(p, z = {}) {
  zoneForm = p ? { x: p.x, y: p.y, w: p.w, h: p.h } : { x: z.x, y: z.y, w: z.w, h: z.h };
  const e = espece(z.espece ?? 'laitue');
  const v = p ?? { espece: e.id, variete: z.variete ?? '', mode: z.mode ?? (e.exterieur || !e.plantation ? 'semis' : 'plant'), date: z.date ?? versIso(auj), duree: z.duree ?? null };
  ouvrir(p ? 'Modifier' : place({ ...zoneForm, jardin: potager.actif }), `<form id="culture" novalidate data-id="${p?.id ?? ''}">
    <div id="apercu-culture"></div>
    <div class="ligne"><h3>Plante</h3><button type="button" class="btn clair" data-act="autre-plante">Tout voir</button></div>
    ${ruban('espece', v.espece)}
    <div class="departs" role="radiogroup" aria-label="Départ">${[['semis', 'Je sème', 'des graines', 0.06], ['plant', 'Je plante', 'un plant, une bulbille', 0.45]].map(([k, n, x, g]) => `<label><input type="radio" name="mode" value="${k}"${k === v.mode ? ' checked' : ''} /><span><svg viewBox="-20 -26 40 34" aria-hidden="true"><path d="M-18 1Q0 -5 18 1V7H-18Z" fill="#6b4026"/>${k === 'semis' ? '<ellipse cx="-7" cy="-8" rx="3" ry="4" fill="#e2a45c"/><ellipse cx="1" cy="-14" rx="3" ry="4" fill="#e2a45c"/><ellipse cx="8" cy="-7" rx="3" ry="4" fill="#c07f3b"/>' : image('laitue', g)}</svg><b>${n}</b>${x}</span></label>`).join('')}</div>
    <div class="jours" role="group" aria-label="Date">${[[-1, 'Hier'], [0, "Aujourd'hui"], [7, 'Dans 7 jours']].map(([k, n]) => `<button type="button" data-act="jour" data-date="${versIso(auj + k)}">${n}</button>`).join('')}</div>
    <label>Date<input type="date" name="date" value="${v.date}" /></label>
    <label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" value="${esc(v.variete)}" /></label><div class="puces choix-variete"></div>
    <details class="plis"${v.duree ? ' open' : ''}><summary>Durée de ton sachet (facultatif)</summary>
    <label>Jours avant récolte<input name="duree" type="number" inputmode="numeric" min="1" max="730" value="${v.duree ?? ''}" /></label></details>
    <div id="indice"></div>
    <p class="erreur" role="alert"></p>
    <button class="btn fort large" id="valider">Enregistrer</button></form>`);
  indice();
  centrer(feuille);
}
function lireFormulaire(f) {
  const ancien = trouver(f.dataset.id);
  const futur = dateValide(f.date.value) && versNumero(f.date.value) > auj;
  const n = f.duree.value.trim() ? Number(f.duree.value) : null;
  return { id: ancien?.id ?? '', espece: f.espece.value, variete: f.variete.value.trim(), ...zoneForm, jardin: ancien?.jardin ?? potager.actif, mode: f.mode.value, date: f.date.value, fait: !futur && (ancien ? ancien.fait : true), duree: n, recolteLe: null };
}
function indice() {
  const f = $('#culture');
  const p = lireFormulaire(f);
  const e = espece(p.espece);
  const feu = p.date === versIso(auj) && feuVert(e, mesures(), gel(), auj);
  const ok = dateValide(p.date);
  const r = ok && reperes({ ...p, duree: Number.isInteger(p.duree) && p.duree > 0 ? p.duree : null }, auj);
  if ($('#apercu-culture').dataset.vu !== p.espece + p.mode) {
    $('#apercu-culture').dataset.vu = p.espece + p.mode;
    $('#apercu-culture').innerHTML = scenette(e, p.mode === 'semis' ? 0.06 : 0.45, 'anime');
  }
  majVarietes(f, p.espece);
  for (const b of f.querySelectorAll('.jours button')) b.setAttribute('aria-pressed', b.dataset.date === p.date);
  $('#valider').textContent = f.dataset.id ? 'Enregistrer' : p.fait ? "C'est en terre !" : 'Je le prévois';
  $('#indice').innerHTML = `<p class="petit">${r?.pret ? `Récolte vers le <strong>${enClair(versIso(r.pret), true)}</strong>, d'après ${p.duree ? 'ta durée' : dateSelonVariete(p, auj) ? 'les mois de ta variété' : 'mes repères'}.` : 'Je n’ai pas de durée fiable pour ce départ. Note celle de ton sachet ci-dessus pour obtenir une date de récolte.'}</p>${reperesVariete(infoVariete(p.espece, p.variete))}${feu ? `<p class="feu ${feu.ok ? 'oui' : 'non'}">${feu.texte}</p>` : ''}${ok ? listeAvis(avis(potager, p, auj)) : ''}`;
  typographie($('#indice'));
}
function validerCulture(f) {
  const erreur = (t) => (f.querySelector('.erreur').textContent = t);
  const p = lireFormulaire(f);
  if (!dateValide(p.date)) return erreur('Choisis une date.');
  if (Math.abs(versNumero(p.date) - auj) > 3660) return erreur("Vérifie l'année : cette date est à plus de dix ans.");
  if (f.duree.validity.badInput || (p.duree !== null && !(Number.isInteger(p.duree) && p.duree > 0 && p.duree <= 730))) { f.querySelector('.plis').open = true; return erreur('La durée doit être un nombre de jours entre 1 et 730.'); }
  const gene = conflit(potager, p, auj);
  if (gene) return erreur(`Place déjà prise par : ${nomDe(gene)}. Change la date, ou trace ailleurs.`);
  const neuf = !p.id;
  if (neuf) p.id = nouvelId('p');
  const e = espece(p.espece);
  plan.date = null;
  plan.variete = '';
  plan.espece = p.espece;
  if (!sauver(mettre('plantations', p), neuf ? '' : 'Modifié.')) return;
  if (neuf) feliciter(p, e);
  else feuille.close();
}
/** Une fois planté : Binette félicite, et propose un semis suivant quand c'est utile. */
function feliciter(p, e) {
  const r = reperes(p, auj);
  const date = p.mode === 'semis' && e.echelon && potager.reglages.astuces ? versIso(versNumero(p.date) + e.echelon) : null;
  const suite = date && e.exterieur.includes(+date.slice(5, 7));
  ouvrir(p.fait ? "C'est en terre !" : "C'est prévu !", `<div class="bravo">${imageLegume(e.dessin, 'saute')}<div>${mascotte('bravo', saisonDe(position(auj)))}</div></div>
    <p class="phrase">${r.pret ? `Rendez-vous vers le ${enClair(versIso(r.pret), true)} pour la récolte.` : p.fait ? 'Je garde un œil dessus avec toi.' : `Je te le rappelle ici le ${enClair(p.date)}.`}</p>
    ${suite ? `<div class="feu oui">Pour en récolter plus longtemps, sème un autre rang vers le ${enClair(date)}.</div>` : ''}
    <div class="actions"><button class="btn fort" data-act="fermer">Super !</button>${suite ? `<button class="btn clair" data-act="echelon" data-id="${e.id}" data-date="${date}">Prévoir ce semis</button><button class="btn clair" data-act="sans-astuce">Ne plus proposer</button>` : ''}</div>`);
}

const formGraine = (id, variete = '') => ouvrir('Ajouter des graines', `<form id="graine">${scenette(espece(id), 0.06)}<input type="hidden" name="espece" value="${id}" /><div class="ligne"><h3>${esc(espece(id).nom)}</h3><button type="button" class="btn clair" data-act="graine">Changer</button></div><label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" value="${esc(variete)}" /></label><div class="puces choix-variete">${pucesVarietes(id, variete)}</div><label>Stock<select name="stock">${options(STOCKS, 'ok')}</select></label><button class="btn fort large">Enregistrer</button></form>`);
const formPlante = () => ouvrir('Ajouter une plante', `<form id="plante-perso"><label>Nom<input name="nom" maxlength="60" autocomplete="off" required /></label><label>Son dessin ressemblera à<select name="dessin">${options(ESPECES.map((e) => [e.id, e.nom]).sort((a, b) => a[1].localeCompare(b[1], 'fr')), 'laitue')}</select></label><button class="btn fort">Enregistrer</button></form><p class="petit" style="margin-top:12px">Je n'aurai pas de conseil pour elle. Note la durée de ton sachet quand tu la planteras.</p>`);

function formArbre(a, depart) {
  const v = a ?? { espece: depart, nom: '', variete: '', plante: null, ne: null, lieu: '', mois: {} };
  const r = refArbre(v), [annee] = ceMois();
  const [y = '', m = ''] = v.plante?.split('-') ?? [];
  const mois = (k) => `<fieldset><legend>${NOM_SOIN[k]}</legend>${MOIS.map((n, i) => `<label class="puce"><input type="checkbox" name="${k}" value="${i + 1}"${moisArbre(v, k).includes(i + 1) ? ' checked' : ''} aria-label="${n}" /><span>${n.slice(0, n.startsWith('jui') ? 4 : 3)}</span></label>`).join('')}</fieldset>`;
  ouvrir(a ? 'Modifier' : 'Ajouter un arbre', `<form id="arbre" data-id="${a?.id ?? ''}" novalidate>${sceneArbre({ ...v, suivi: [] })}<input type="hidden" name="espece" value="${v.espece}" />
    <div class="ligne"><h3>${esc(v.espece === 'autre' ? 'Un autre arbre' : r.nom)}</h3>${a ? '' : '<button type="button" class="btn clair" data-act="arbre">Changer</button>'}</div>
    ${v.espece === 'autre' ? `<label>Son nom<input name="nom" maxlength="60" autocomplete="off" value="${esc(v.nom)}" /></label>` : ''}
    <label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" value="${esc(v.variete)}" /></label><div class="puces choix-variete">${pucesVarietes(r.base ?? r.id, v.variete)}</div>
    <div class="deux"><label>Planté en<input name="annee" type="number" inputmode="numeric" placeholder="${annee - 3}" value="${y}" /></label><label>Mois<select name="mois">${options([['', 'Je ne sais plus'], ...MOIS.map((n, i) => [String(i + 1).padStart(2, '0'), n])], m)}</select></label></div>
    <label>Âge approximatif, en années<input name="age" type="number" inputmode="numeric" placeholder="Si tu ne connais pas la date" value="${v.ne ? annee - v.ne : ''}" /></label>
    ${a ? `<details><summary>Lieu et mois</summary><label>Lieu<input name="lieu" maxlength="60" placeholder="Chez mamie, au fond du pré…" value="${esc(v.lieu)}" /></label>${SOINS.map(mois).join('')}</details>` : `<p class="petit">${v.espece === 'autre' ? 'Je n’ai pas de repère pour lui : tu pourras cocher ses mois ensuite avec « Modifier ».' : 'Je m’occupe du reste : taille, floraison, récolte et rappels.'}</p>`}
    <p class="erreur" role="alert"></p><button class="btn fort large">${a ? 'Enregistrer' : 'Ajouter à mon verger'}</button></form>`);
}

function noterArbre(id, type, note = '') {
  const a = trouver(id, 'arbres');
  // un seul arrosage gardé : seul le dernier compte
  const b = { ...a, suivi: [...a.suivi.filter((x) => type !== 'eau' || x.type !== 'eau'), { type, date: versIso(auj), note }] };
  if (sauver(mettre('arbres', b), "C'est noté !") && feuille.open) ficheArbre(b);
}

const FORMULAIRES = {
  jardin: (f) => {
    const nom = f.nom.value.trim();
    if (!nom) return;
    const ancien = f.dataset.id && jardin(potager, f.dataset.id);
    if (ancien) return void (sauver({ ...potager, jardins: potager.jardins.map((j) => (j === ancien ? { ...j, nom } : j)) }, 'Enregistré.') && feuille.close());
    const [cols, lignes] = f.taille.value.split('x').map(Number);
    const j = nouveauJardin(nouvelId('j'), nom, f.modele.value, cols, lignes, ici().pas);
    Object.assign(plan, { mode: 'dessiner', avant: null, main: false, pose: null });
    if (sauver({ ...potager, jardins: [...potager.jardins, j], actif: j.id }, 'Potager créé.')) { feuille.close(); aller('potager'); }
  },
  culture: validerCulture,
  graine: (f) => { if (sauver(mettre('graines', { id: nouvelId('g'), espece: f.espece.value, variete: f.variete.value.trim(), stock: f.stock.value }), 'Graines ajoutées.')) { feuille.close(); filtre.vue = 'miennes'; aller('graines'); } },
  'plante-perso': (f) => { const nom = f.nom.value.trim(); if (!nom) return; const id = nouvelId('e'); if (sauver(mettre('especes', { id, nom, dessin: f.dessin.value }), 'Plante ajoutée.')) { plan.espece = id; const c = choisir; choisir = null; if (c) c.suite(id, ''); else feuille.close(); } },
  idee: () => { if (ideePrete()) open(`${DEPOT}/new?${new URLSearchParams({ title: `[${idee.type}] ${idee.titre.trim()}`, body: texteIdee() })}`, '_blank', 'noopener'); },
  arbre: (f) => {
    const ancien = trouver(f.dataset.id, 'arbres');
    const [annee, mois] = ceMois();
    const nombre = (x) => (x.value.trim() || x.validity.badInput ? Number(x.value.trim() || NaN) : null);
    const y = nombre(f.annee), age = nombre(f.age);
    const non = (t, champ) => { f.querySelector('.erreur').textContent = t; champ.focus(); };
    if (y !== null && !(Number.isInteger(y) && y >= 1800 && y <= annee)) return non(`L'année doit être entre 1800 et ${annee}.`, f.annee);
    if (y === annee && Number(f.mois.value) > mois) return non('Ce mois n’est pas encore arrivé.', f.mois);
    if (y === null && f.mois.value) return non("Il me faut aussi l'année de plantation.", f.annee);
    if (age !== null && !(Number.isInteger(age) && age >= 0 && age <= 500)) return non("L'âge doit être un nombre d'années.", f.age);
    if (age !== null && y !== null && annee - age > y) return non(`Planté en ${y}, il a au moins ${pluriel(annee - y, 'an')}.`, f.age);
    const r = refArbre({ espece: f.espece.value });
    const l = (k) => [...f.querySelectorAll(`[name=${k}]:checked`)].map((x) => Number(x.value));
    const a = {
      id: ancien?.id ?? nouvelId('a'), espece: r.id, nom: f.nom?.value.trim() ?? '', variete: f.variete.value.trim(),
      plante: y === null ? null : `${y}${f.mois.value ? `-${f.mois.value}` : ''}`, ne: age === null ? null : annee - age, lieu: f.lieu?.value.trim() ?? '',
      mois: ancien ? Object.fromEntries(SOINS.map((k) => [k, l(k).join() === moisArbre(ancien, k).join() ? ancien.mois[k] : l(k)]).filter(([, x]) => x)) : {}, suivi: ancien?.suivi ?? [],
    };
    if (sauver(mettre('arbres', a), ancien ? 'Enregistré.' : 'Ajouté à ton verger.')) { feuille.close(); aller('verger'); ficheArbre(a); }
  },
  'note-arbre': (f) => { if (f.note.value.trim()) noterArbre(f.dataset.id, 'note', f.note.value.trim()); },
  ville: async (f) => {
    const nom = f.nom.value.trim();
    if (nom.length < 2) return;
    $('#lieux').innerHTML = '<p class="petit">Recherche…</p>';
    try {
      lieux = await chercherLieu(nom);
    } catch {
      if ($('#lieux')) $('#lieux').innerHTML = '<p class="petit">Recherche impossible. Vérifie ta connexion.</p>';
      return;
    }
    if ($('#lieux')) $('#lieux').innerHTML = lieux.map((l, i) => `<button class="btn clair" data-act="lieu" data-id="${i}">${esc(l.nom)}<small>${esc(l.detail)}</small></button>`).join('') || '<p class="petit">Aucune ville trouvée.</p>';
  },
};

// --- Actions

const fermerSi = (ok) => ok && feuille.close();
const visite = () => { aller('accueil'); lancer(saisonDe(position(auj)), () => { if (!potager.reglages.tutoVu) sauver({ ...potager, reglages: { ...potager.reglages, tutoVu: true } }); }); };
const verrouiller = () => Object.assign(plan, { mode: 'lire', pose: null, date: null, avant: null, main: false });
const poser = (id, copie) => { feuille.close(); voirJardin(trouver(id).jardin); plan.main = false; plan.pose = { p: trouver(id), copie }; aller('potager'); };

const ACTIONS = {
  onglet: ({ id }) => { verrouiller(); aller(id); },
  'modifier-plan': () => { plan.mode = 'planter'; afficher(); },
  'enregistrer-plan': () => { verrouiller(); if (sauver(potager, 'Potager enregistré.')) aller('potager'); },
  retour: () => { vu = auj; $('#temps').value = auj; majTemps(); },
  plus: () => ouvrir('Ajouter', `<div class="menu"><button class="btn fort" data-act="planter">Un semis ou une plantation</button><button class="btn clair" data-act="graine">Un sachet de graines</button><button class="btn clair" data-act="arbre">Un arbre fruitier</button></div>`),
  planter: () => { feuille.close(); plan.mode = 'planter'; plan.pose = null; aller('potager'); },
  dessiner: () => { plan.mode = 'dessiner'; aller('potager'); },
  mode: ({ id }) => { plan.mode = id; plan.date = null; afficher(); },
  forme: ({ id }) => { plan.forme = id; afficher(); },
  defaire: () => { const t = plan.avant; if (t) changerTerre(t, 'Geste annulé.'); },
  photo: () => $('#photo').click(),
  'oter-photo': () => { URL.revokeObjectURL(plan.photos[potager.actif]); delete plan.photos[potager.actif]; afficher(); dire('Photo retirée.'); },
  zoom: ({ id }) => zoomer(Number(id)),
  main: () => { plan.main = !plan.main; afficher(); },
  ajuster: ({ id, n }) => {
    const g = ajuster(potager, id, Number(n));
    if (g === 'taille') return dire(n > 0 ? 'C’est la taille maximale : 48 cases.' : 'C’est la taille minimale : 8 cases.');
    if (g === 'occupe') return dire('Il y a de la terre ou des cultures de ce côté.');
    plan.avant = null;
    delete plan.vues[potager.actif];
    sauver(g);
  },
  'voir-jardin': ({ id }) => voirJardin(id),
  'nouveau-jardin': () => formJardin(null),
  jardin: () => formJardin(ici()),
  'oter-jardin': ({ id }) => {
    const j = jardin(potager, id), n = potager.plantations.filter((p) => p.jardin === id).length;
    if (!confirm(`Supprimer définitivement « ${j.nom} »${n ? ` et ses ${pluriel(n, 'culture')}` : ''} ?`)) return;
    const jardins = potager.jardins.filter((x) => x.id !== id);
    plan.avant = plan.pose = null;
    fermerSi(sauver({ ...potager, jardins, actif: jardins[0].id, plantations: potager.plantations.filter((p) => p.jardin !== id) }, 'Potager supprimé.'));
  },
  'annuler-pose': () => { plan.pose = null; afficher(); },
  deplacer: ({ id }) => poser(id, false),
  dupliquer: ({ id }) => poser(id, true),
  fiche: ({ id }) => fiche(trouver(id)),
  modifier: ({ id }) => formulaire(trouver(id)),
  fermer: () => feuille.close(),
  jour: ({ date }) => { const f = $('#culture'); f.date.value = date; indice(); },
  fait: ({ id }) => {
    const p = { ...trouver(id), fait: true, date: versIso(auj) };
    const gene = conflit(potager, p, auj);
    if (gene) { feuille.close(); return dire(`La place est encore prise par : ${nomDe(gene)}.`); }
    fermerSi(sauver(mettre('plantations', p), "C'est noté !"));
  },
  recolte: ({ id }) => fermerSi(sauver(mettre('plantations', { ...trouver(id), recolteLe: versIso(auj) }), 'Bonne récolte !')),
  'annuler-recolte': ({ id }) => {
    const p = { ...trouver(id), recolteLe: null };
    const gene = conflit(potager, p, auj);
    feuille.close();
    if (gene) return dire(`La place est maintenant prise par : ${nomDe(gene)}.`);
    if (!surTerre(jardin(potager, p.jardin), p)) return dire('Il n’y a plus de terre à cet endroit.');
    sauver(mettre('plantations', p), 'Récolte annulée.');
  },
  retirer: ({ id }) => { if (confirm(`Retirer définitivement « ${nomDe(trouver(id))} » ?`)) fermerSi(sauver(oter('plantations', id), 'Retiré.')); },
  soin: ({ id, soin }) => noterArbre(id, soin),
  arrose: () => sauver({ ...potager, arroseLe: versIso(auj) }, 'Arrosage noté.'),
  echelon: ({ id, date }) => { feuille.close(); Object.assign(plan, { mode: 'planter', espece: id, variete: '', date, pose: null }); aller('potager'); },
  'sans-astuce': () => fermerSi(sauver({ ...potager, reglages: { ...potager.reglages, astuces: false } }, 'Astuces coupées. Tu peux les rétablir dans les réglages.')),
  vue: ({ id }) => { filtre.vue = id; afficher(); },
  'ce-mois': () => { filtre.mois = !filtre.mois; afficher(); },
  // sans plante choisie, on passe par la grande liste
  graine: ({ id }) => (id ? formGraine(id) : catalogue('Quelles graines ?', formGraine)),
  catalogue: () => catalogue('Que veux-tu planter ?', (id, variete) => { plan.espece = id; plan.variete = variete; feuille.close(); afficher(); }),
  'autre-plante': () => {
    const f = $('#culture');
    const p = lireFormulaire(f), ancien = trouver(f.dataset.id);
    catalogue('Choisis une plante', (id, variete) => {
      const q = { ...p, espece: id, variete: variete || (id === p.espece ? p.variete : '') };
      if (ancien) formulaire({ ...ancien, ...q });
      else formulaire(null, q);
    });
  },
  variete: ({ id }, b) => { const c = b.closest('form').variete; c.value = id; c.dispatchEvent(new Event('input', { bubbles: true })); },
  choisie: ({ id, variete }) => { const c = choisir; choisir = null; c.suite(id, variete); },
  'cat-choix': ({ id }, b) => { choisir.cat = id; b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); listerChoix(); },
  cat: ({ id }) => { filtre.cat = id; afficher(); },
  plante: ({ id }) => fichePlante(espece(id)),
  'planter-ca': ({ id }) => { feuille.close(); Object.assign(plan, { mode: 'planter', espece: id, variete: '', pose: null, date: null }); aller('potager'); },
  'arbre-ca': ({ id }) => formArbre(null, arbreDe(espece(id)).id),
  'voir-mois': () => { Object.assign(filtre, { vue: 'plantes', mois: true, cat: '', texte: '' }); aller('graines'); },
  'partager-idee': async () => {
    if (!ideePrete()) return;
    const text = `[${idee.type}] ${idee.titre.trim()}\n${texteIdee()}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Idée pour Binette', text });
      else { await navigator.clipboard.writeText(text); dire('Texte copié : colle-le où tu veux.'); }
    } catch (e) { if (e.name !== 'AbortError') dire('Partage impossible sur cet appareil.'); }
  },
  'nouvelle-plante': () => formPlante(),
  stock: ({ id, stock }) => sauver(mettre('graines', { ...trouver(id, 'graines'), stock }), 'Stock noté.'),
  'oter-graine': ({ id }) => { if (confirm('Retirer ces graines de la liste ?')) sauver(oter('graines', id), 'Retiré.'); },
  'oter-espece': ({ id }) => {
    if (potager.plantations.some((p) => p.espece === id) || potager.graines.some((g) => g.espece === id)) return dire('Cette plante est encore utilisée dans ton potager ou tes graines.');
    if (plan.espece === id) plan.espece = 'laitue';
    fermerSi(sauver(oter('especes', id), 'Retirée.'));
  },
  arbre: ({ id }) => (id ? formArbre(trouver(id, 'arbres')) : choisirArbre()),
  'arbre-choisi': ({ id }) => formArbre(null, id),
  'arbre-fiche': ({ id }) => ficheArbre(trouver(id, 'arbres')),
  'oter-suivi': ({ id, n }) => { const a = trouver(id, 'arbres'), b = { ...a, suivi: a.suivi.filter((_, i) => i !== Number(n)) }; if (sauver(mettre('arbres', b), 'Effacé.')) ficheArbre(b); },
  'oter-arbre': ({ id }) => { if (confirm('Retirer cet arbre ?')) fermerSi(sauver(oter('arbres', id), 'Retiré.')); },
  meteo: ficheMeteo,
  actualiser: () => majMeteo(true),
  lieu: ({ id }) => { const { nom, lat, lon } = lieux[id]; if (sauver({ ...potager, lieu: { nom, lat, lon } }, `Météo de ${nom}.`)) majMeteo(true); },
  'oublier-lieu': () => { meteo = {}; garderMeteo(meteo); sauver({ ...potager, lieu: null }, 'Ville oubliée.'); },
  tuto: visite,
  exporter: async () => { if (await exporter(potager, versIso(auj))) dire('Sauvegarde créée.'); },
  importer: () => $('#fichier').click(),
};

document.addEventListener('click', (ev) => {
  if (ev.target === feuille && ev.clientY < feuille.getBoundingClientRect().top) return feuille.close();
  const b = ev.target.closest('[data-act]');
  if (b) ACTIONS[b.dataset.act](b.dataset, b);
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'temps') { vu = Number(ev.target.value); majTemps(); }
  if (ev.target.id === 'cherche-plante') { choisir.texte = ev.target.value; listerChoix(); }
  if (ev.target.form?.id === 'idee') { idee[ev.target.name] = ev.target.value; $('#idee .erreur').textContent = ''; }
  if (ev.target.id === 'cherche-arbre') $('#choix-arbres').innerHTML = grilleArbres(ev.target.value);
  if (ev.target.form?.id === 'arbre') {
    ev.target.form.querySelector('.erreur').textContent = '';
    const r = refArbre({ espece: ev.target.form.espece.value });
    if (ev.target.name === 'variete') majVarietes(ev.target.form, r.base ?? r.id);
  }
  if (ev.target.form?.id === 'graine' && ev.target.name === 'variete') majVarietes(ev.target.form, ev.target.form.espece.value);
  if (ev.target.id === 'recherche') { filtre.texte = ev.target.value; $('#liste').innerHTML = listeGraines(); }
  if (ev.target.form?.id === 'culture') { ev.target.form.querySelector('.erreur').textContent = ''; indice(); }
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); FORMULAIRES[ev.target.id]?.(ev.target); });
document.addEventListener('change', async (ev) => {
  const c = ev.target;
  if (c.name === 'outil') { plan.espece = c.value; plan.variete = ''; }
  if (c.id === 'pas') sauver({ ...potager, jardins: potager.jardins.map((j) => (j.id === potager.actif ? { ...j, pas: Number(c.value) } : j)) });
  if (c.id === 'modele' && c.value) changerTerre(MODELES[c.value][1], 'Modèle appliqué.');
  if (c.id === 'astuces') sauver({ ...potager, reglages: { ...potager.reglages, astuces: c.checked } });
  if (c.id === 'photo' && c.files[0]) { plan.photos[potager.actif] = URL.createObjectURL(c.files[0]); afficher(); }
  if (c.id !== 'fichier' || !c.files[0]) return;
  try {
    const { potager: lu, ignorees } = await importer(c.files[0]);
    const n = (g) => `${pluriel(g.jardins.length, 'potager')}, ${pluriel(g.plantations.length, 'culture')}, ${pluriel(g.graines.length, 'sachet')}, ${pluriel(g.arbres.length, 'arbre')}`;
    if (confirm(`Remplacer ton potager (${n(potager)}) par ce fichier (${n(lu)}) ?`) && (Object.assign(plan, { avant: null, pose: null, vues: {} }), sauver(lu, `Import terminé${ignorees ? `, ${pluriel(ignorees, 'ligne')} illisible${ignorees > 1 ? 's' : ''}` : ''}.`))) majMeteo();
  } catch (e) {
    dire(e.message);
  }
  c.value = '';
});
// L'app peut rester ouverte plusieurs jours : on recale la date et la météo au retour.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const n = versNumero(aujourdhui());
  if (n !== auj) { auj = vu = n; if (!feuille.open && !$('#tuto') && !saisie()) afficher(); }
  majMeteo();
  navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}); // une app installée peut rester ouverte des jours
});
sombre.addEventListener('change', majTemps);
// Binette ouverte dans deux fenêtres : reprendre ce que l'autre vient d'enregistrer, au lieu de l'écraser.
addEventListener('storage', (e) => {
  if (e.key !== 'binette.potager' || !e.newValue) return;
  potager = charger();
  definirPerso(potager.especes);
  if (!feuille.open && !$('#tuto') && !saisie()) afficher();
});

afficher();
majMeteo();
if (!potager.reglages.tutoVu && (installe() || !installation())) visite();

// Mise à jour : dès qu'une nouvelle version est prête, on recharge, sauf si quelque chose est en cours.
const sw = navigator.serviceWorker;
let suivi = Boolean(sw?.controller);
sw?.addEventListener('controllerchange', () => {
  const occupe = feuille.open || $('#tuto') || plan.mode !== 'lire' || plan.pose || idee.titre || idee.texte || saisie();
  if (suivi && !occupe) location.reload();
  suivi = true;
});
sw?.register('sw.js').catch(() => {});
