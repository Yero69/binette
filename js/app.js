import { SOURCES_JEUNES } from './arbres.js';
import { ARBRES, CATEGORIES, ESPECES, SOURCES_CONSEILS, EN_POT, SOURCES_POT, calerSurGel, courante, definirPerso, espece, infoVariete, simple, toutes, varietesDe } from './especes.js';
import { lienVariete } from './varietes.js';
import {
  BACS, PARTS, UNITES, carnet, sauvegardeDue, ETAPES, MODELES, MOIS, bacDe, mini, nouveauBalcon, oterBac, poserBac, aFaire, aSemer, ageArbre, ajuster, attente, aujourdhui, avancement, avis, bonsVoisins, cases, chercher, conflit, croissance, dateValide, duMois, duree, enClair,
  groupes, historique, jardin, etapeArbre, moisArbre, dateSelonVariete, TYPES, varieteArbre, periode, nomArbre, nouveauJardin, position, premiersFruits, prochainSoin, refArbre, rythmeEau, redessiner, reperes, stade, surTerre, taches, voisins, versIso, versNumero, xy,
} from './potager.js';
import { mix, saisonDe, theme } from './saison.js';
import { CHUTE, dansLAir, dessiner, leCiel } from './scene.js';
import { mascotte } from './mascotte.js';
import { charger, enregistrer, exporter, garderMeteo, importer, lireMeteo } from './stockage.js';
import { alertes, archives, arrosage, chercherLieu, ciel, feuVert, gelees, nuit, previsions, resume } from './meteo.js';
import { brancher, dessinPlan, image, miniature, sous, trace } from './plan.js';
import { lancer } from './tuto.js';
import { imageLegume } from './legumes.js';
import { COLS_PLAQUE, FORMATS, LIGNES_PLAQUE, aRepiquer, bilan, contenu, marquer, moisRepiquage, numeros, oterPlaque, retaillerPlaque, semer, vider } from './godets.js';
import { BULBES, COLS_MAX, LIGNES_MAX, aPrevoir, enReserve, limite, nomCase, parUrgence, range, retailler } from './graines.js';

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
const plan = { mode: 'lire', forme: 'rang', espece: 'laitue', variete: '', pose: null, date: null, avant: null, photos: {}, vues: {}, main: false, bac: 'j60', tourne: false, bacPose: null, repiquage: null };
const semis = { plaque: null, choisis: new Set(), tire: null }; // plaque affichée et godets choisis
let triFrise = ''; // filtre de la frise : '' ou 0, 1, 2
const filtre = { vue: 'sachets', texte: '', mois: false, favoris: false, bientot: false, urgence: false, cat: '', etagere: null, aRanger: null };
const idee = { type: 'Idée', titre: '', texte: '' }; // gardée tant que l'app est ouverte
let choisir = null; // que faire de la plante choisie dans la grande liste

const ici = () => jardin(potager);
const balcon = (j = ici()) => j.type === 'balcon';
const annee = () => +versIso(auj).slice(0, 4);
const plusieurs = () => potager.jardins.length > 1;
const nomJardin = (p) => (plusieurs() ? jardin(potager, p.jardin).nom : '');
const trouver = (id, l = 'plantations') => potager[l].find((p) => p.id === id);
const nomDe = (p) => espece(p.espece).nom + (p.variete ? ` « ${p.variete} »` : '');
const metres = (n, pas = ici().pas) => String((n * pas) / 100).replace('.', ',') + ' m';
function place(p) {
  const j = jardin(potager, p.jardin), { pas } = j;
  if (balcon(j)) return bacDe(j, p)?.nom ?? 'Balcon';
  return p.w * p.h === 1 ? 'Une case' : Math.min(p.w, p.h) === 1 ? `Rang de ${metres(Math.max(p.w, p.h), pas)}` : `Zone de ${metres(p.w, pas)} × ${metres(p.h, pas)}`;
}
const verbe = (p) => (p.mode === 'semis' ? 'Semer' : 'Planter');
const moisActuel = () => +versIso(auj).slice(5, 7);
const mesures = () => (potager.lieu && meteo.lat === potager.lieu.lat && meteo.lon === potager.lieu.lon ? resume(meteo.previsions, auj) : null);
const gel = () => (potager.lieu && meteo.lat === potager.lieu.lat && meteo.lon === potager.lieu.lon ? meteo.gelees : null);

calerSurGel(gel());

/** Message en bas de l'écran, par-dessus les feuilles. defaire : propose « Annuler » pendant quelques secondes. */
function dire(texte, defaire = null) {
  const m = $('#message');
  taire();
  m.textContent = texte;
  dire.defaire = defaire;
  if (defaire) m.insertAdjacentHTML('beforeend', '<button data-act="defaire-message">Annuler</button>');
  m.showPopover?.();
  dire.t = setTimeout(taire, defaire ? 7000 : 3500);
}
function taire() {
  clearTimeout(dire.t);
  dire.defaire = null;
  $('#message').textContent = '';
  if ($('#message').matches(':popover-open')) $('#message').hidePopover();
}
/** Question posée par Binette ; la réponse est vraie ou fausse. */
function demander(texte, oui = 'Supprimer') {
  const q = $('#question');
  if (q.open) return Promise.resolve(false);
  q.innerHTML = `<div class="qui">${mascotte('montre', saisonDe(position(auj)))}</div><p id="question-texte">${esc(texte)}</p><div class="actions"><button class="btn ${oui === 'Supprimer' || oui === 'Retirer' ? 'danger' : 'fort'}" data-act="repondre" data-id="oui">${oui}</button><button class="btn clair" data-act="repondre">Annuler</button></div>`;
  typographie(q);
  q.returnValue = '';
  q.showModal();
  return new Promise((suite) => q.addEventListener('close', () => suite(q.returnValue === 'oui'), { once: true }));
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
  else if (dire.defaire) taire();
  afficher();
  return true;
}
/** Comme sauver, pour une suppression : « Annuler » remet tout en place, tant que rien d'autre n'a changé. */
function supprimer(suivant, texte) {
  const avant = potager;
  if (!sauver(suivant)) return false;
  const apres = potager;
  dire(texte, () => potager === apres && sauver(avant, 'Rétabli.'));
  return true;
}
const mettre = (l, x) => ({ ...potager, [l]: potager[l].some((y) => y.id === x.id) ? potager[l].map((y) => (y.id === x.id ? x : y)) : [...potager[l], x] });
const oter = (l, id) => ({ ...potager, [l]: potager[l].filter((x) => x.id !== id) });

/** Quelqu'un écrit-il ? On ne redessine pas la page sous ses doigts. */
let aRafraichir = false;
const rafraichir = () => { if (feuille.open || $('#question').open || $('#tuto') || saisie()) aRafraichir = true; else afficher(); };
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
    rafraichir();
  } else if (force) dire('Météo indisponible pour le moment.');
}

// --- Accueil

const SAISONS = { hiver: 'Hiver', printemps: 'Printemps', ete: 'Été', automne: 'Automne' };
function fenetre() {
  const d = new Date(versIso(auj) + 'T00:00:00Z');
  const mois = Array.from({ length: 13 }, (_, i) => Math.round(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 2 + i, 1) / 86400000));
  return { mois, de: mois[0], a: mois[12] };
}
const sombre = matchMedia('(prefers-color-scheme: dark)');

/** Ciel et chute : chaque calque est une image que le téléphone déplace sans la redessiner. On n'y retouche que si le temps change. */
function cielAnime(c, air, cercle, cle) {
  const d = $('#dessin');
  $('#rond').setAttribute('fill', cercle);
  if (d.dataset.cle === cle) return;
  d.dataset.cle = cle;
  const dessin = (l) => (l ?? []).map(trace).join('');
  $('#ciel-fixe').innerHTML = dessin(c?.fixe);
  for (const k of ['a', 'b']) {
    $(`#ciel-${k}`).innerHTML = dessin(c?.[k]);
    $(`#ciel-${k}`).setAttribute('class', c?.[k].length ? c.mouvement : 'vide');
    const x = dessin(air[k]);
    $(`#chute-${k}`).innerHTML = x && `<g>${x}</g><g transform="translate(0 ${CHUTE})">${x}</g>`;
    $(`#chute-${k}`).setAttribute('class', `chute ${air.chute || 'vide'}`);
  }
}
/** Le ciel s'arrête dès qu'il n'est plus à l'écran, pour ménager la batterie. */
const veille = new IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle('pause', !e.isIntersecting)));

function majTemps() {
  const t = position(vu);
  const th = theme(t);
  const style = document.documentElement.style;
  for (const k in th) style.setProperty('--' + k, th[k]);
  for (const [k, n] of [['fort', 0.32], ['bouton', 0.22], ['fonce', 0.35]]) style.setProperty(`--${k}-b`, mix(th[k], '#000000', n));
  style.setProperty('--accent', sombre.matches ? th.doux : th.fort);
  if (sombre.matches) { style.setProperty('--page', mix(th.fond, '#0b100d', 0.82)); style.setProperty('--astuce', mix(th.fond, '#0b100d', 0.35)); }
  $('meta[name=theme-color]').content = th.fond;
  if (onglet !== 'accueil') return;
  const plants = potager.plantations.filter((p) => p.jardin === potager.actif).flatMap((p) => {
    const g = croissance(p, vu, auj);
    const e = espece(p.espece);
    return g === null ? [] : [{ dessin: e.port, nombre: e.nombre, x: p.x, y: p.y, w: p.w, h: p.h, g }];
  });
  // aujourd'hui, le ciel est celui qu'annonce la météo ; les autres jours, celui de la saison
  const m0 = vu === auj ? mesures() : null, genre = m0 ? ciel(m0.code)[2] : null, noir = m0 && nuit(meteo.previsions, Date.now());
  const froid = m0?.jours[m0.i].min <= 0;
  const sol = m0 && ['hiver', 'automne'].includes(saisonDe(t)) ? (genre === 'neige' ? 'neige' : froid ? 'givre' : saisonDe(t) === 'hiver' ? 'nu' : null) : null;
  $('#jardin').innerHTML = `<g transform="translate(0 -12)">${dessiner(t, ici().terre.map(xy), plants, ici().bacs, sol).map(trace).join('')}</g>`;
  cielAnime(m0 && leCiel(genre, noir, [1, 2].includes(m0.code)), dansLAir(t, genre), noir ? '#22384f' : th.cercle, `${genre}|${noir}|${m0?.code}|${saisonDe(t)}`);
  const ecart = vu - auj;
  const n = Math.abs(ecart);
  const temps = n < 14 ? pluriel(n, 'jour') : n < 60 ? `${Math.round(n / 7)} semaines` : `${Math.round(n / 30.4)} mois`;
  const quand = !ecart ? "Aujourd'hui" : (ecart > 0 ? 'Dans ' : 'Il y a ') + temps;
  $('#date').innerHTML = `${enClair(versIso(vu))}<small>${quand} · ${SAISONS[saisonDe(t)]}</small>`;
  $('#retour').hidden = !ecart;
  if ($('#alerte-haut')) $('#alerte-haut').hidden = Boolean(ecart);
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
  const g = groupes(potager, de, a, auj);
  const mot = (type, e) => `${e.n} ${type === 0 ? (e.plant ? 'à planter' : 'à semer') : type === 1 ? 'en terre' : 'à récolter'}`;
  const debut = versIso(de).slice(0, 4), fin = versIso(a - 1).slice(0, 4);
  const tri = triFrise === '' ? null : Number(triFrise);
  const gardees = tri === null ? [] : [...potager.plantations.filter((p) => (tri === 0 ? !p.fait : p.fait && !p.recolteLe)).map((p) => { const k = reperes(p, auj); return { p, n: tri === 2 ? k.pret : k.debut }; }).filter((x) => x.n !== null && x.n < a).sort((x, y) => x.n - y.n)];
  return `<section class="annee">${plusieurs() ? `<div class="jardins">${pucesJardins()}</div>` : ''}
    <div class="entete"><h2>L'année au potager</h2><strong class="petit">${debut === fin ? debut : `${debut} – ${fin}`}</strong></div>
    <div class="frise">
      <div class="mois">${mois.slice(0, 12).map((m, i) => `<div style="width:${pc(mois[i + 1] - m)}%">${MOIS[+versIso(m).slice(5, 7) - 1][0].toUpperCase()}</div>`).join('')}</div>
      <div class="saisons">${bandes.map((b) => `<div class="${b.s}" style="width:${pc(b.n)}%">${b.n > 60 ? SAISONS[b.s] : ''}</div>`).join('')}</div>
      <div class="evts">${g.map((l, type) => (tri === null || tri === type ? l : []).map((e) => `<div class="t${type}" style="left:${pc(e.de - de)}%;width:calc(${pc(e.a - e.de)}% - 2px);top:${type * 25}px">${mot(type, e)}</div>`).join('')).join('') || '<p class="petit">Tes semis et récoltes apparaîtront ici.</p>'}</div>
      <input type="range" id="temps" min="${de}" max="${a - 1}" step="1" value="${vu}" aria-label="Avancer ou reculer dans l'année" />
      <div class="curseur"></div>
    </div>
    ${potager.plantations.length ? `<div class="puces" role="group" aria-label="Filtrer la frise">${[['', 'Tout'], ['0', 'À semer'], ['1', 'En terre'], ['2', 'À récolter']].map(([k, n]) => `<button data-act="tri-frise" data-id="${k}" aria-pressed="${k === triFrise}">${n}</button>`).join('')}</div>` : ''}
    ${tri === null ? '' : `<div class="ruban">${gardees.map(({ p, n }) => `<button data-act="fiche" data-id="${p.id}">${imageLegume(espece(p.espece).dessin)}${esc(nomDe(p))}<small>${tri === 2 ? (n <= auj ? 'Prêt' : enClair(versIso(n))) : enClair(p.date)}</small></button>`).join('') || '<p class="petit">Rien ici pour le moment.</p>'}</div>`}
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
  reglages: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
  coeur: 'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500c0 3-2 6.500-9 11.500z',
  sachet: 'M6 4h12v16H6zM6 8h12M12 17c-2-1-2.500-3-.5-5 2 1.500 2.500 3.500.5 5z',
  pousse: 'M12 21v-9M12 12c-5 0-7-3-7-7 5 0 7 3 7 7zM12 14c4 0 6-2 6-6-4 0-6 2-6 6z',
  godets: 'M4 5h7l-1 6H5zM13 5h7l-1 6h-5zM4 14h7l-1 6H5zM13 14h7l-1 6h-5z',
  plan: 'M4 5h7v6H4zM14 5h6v6h-6zM4 14h7v5H4zM14 14h6v5h-6z',
  arbre: 'M12 21v-8M12 3a6 6 0 0 1 5.500 8.300A4.500 4.500 0 0 1 12 14a4.500 4.500 0 0 1-5.500-2.700A6 6 0 0 1 12 3z',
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

const SIGNES = {
  gel: 'M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9.500 3.500L12 6l2.500-2.500M9.500 20.500L12 18l2.500 2.500M3.200 10.500l3.400-.9-.9-3.400M20.800 13.500l-3.400.9.9 3.400M18.300 6.200l-.9 3.400 3.400.9M5.700 17.800l.9-3.400-3.400-.9',
  chaud: SVG.soleil,
  vent: 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2.500 2.500 0 1 1-2.500 2.500',
  pot: 'M5 9h14l-2 11H7zM4 6h16v3H4z',
};
const caseSoin = { semer: 'fait', recolter: 'recolte', taille: 'soin', recolte: 'soin', eau: 'soin' };
function carteTache({ id, type, ordre, pas }) {
  let titre, info;
  if (type === 'semer' || type === 'recolter') {
    const p = trouver(id);
    const retard = auj - ordre;
    titre = `${type === 'semer' ? verbe(p) : 'Récolter'} : ${nomDe(p)}`;
    info = type === 'recolter' ? `Prêt depuis le ${enClair(versIso(ordre))}, d'après l'estimation` : retard > 0 ? `Prévu le ${enClair(p.date)}, en retard` : retard === 0 ? "Aujourd'hui" : `Le ${enClair(p.date)}`;
  } else if (trouver(id, 'godets')) {
    const g = trouver(id, 'godets'), b = bilan(g), retard = auj - ordre, pl = trouver(g.plaque, 'plaques');
    titre = `${type === 'godets' ? 'Semer en godets' : 'Repiquer'} : ${nomDe(g)}`;
    info = `${type === 'godets' ? (retard > 0 ? `Prévu le ${enClair(g.date)}, en retard` : retard === 0 ? "Aujourd'hui" : `Le ${enClair(g.date)}`) : `${pluriel(b.leves, 'plant')}, c'est le mois de la mise en terre`} · ${pl.nom}`;
    return `<div class="carte ligne tache">${imageLegume(espece(g.espece).dessin)}<div><strong>${esc(titre)}</strong><div class="petit">${esc(info)}</div></div><button class="btn" data-act="${type === 'godets' ? 'semer-fait' : 'lot'}" data-id="${id}" aria-label="${type === 'godets' ? 'Fait' : 'Voir'} : ${esc(titre)}">${type === 'godets' ? 'Fait' : 'Voir'}</button></div>`;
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
  const l = taches(potager, auj).filter((t) => (t.type !== 'eau' || !humide) && (potager.reglages.verger || ['semer', 'recolter'].includes(t.type)));
  const enTerre = potager.plantations.filter((p) => p.fait && !p.recolteLe);
  const vide = !potager.plantations.length;
  const enPot = enTerre.filter((p) => balcon(jardin(potager, p.jardin)));
  const eau = m && enTerre.length > enPot.length ? arrosage(m, potager.arroseLe, auj) : null;
  const al = m ? alertes(m, [...new Set(enTerre.map((p) => espece(p.espece)).filter((e) => e.gelif).map((e) => e.pluriel.toLowerCase()))]) : [];
  // un pot sèche vite : le bilan d'eau de la pleine terre ne vaut pas pour lui
  const chaud = m?.jours[m.i].max;
  if (enPot.length && chaud >= 25) al.push(['Pense à tes pots', `${Math.round(chaud)}° aujourd'hui : touche la terre, et arrose si elle est sèche.`, 'pot', `${Math.round(chaud)}° aujourd'hui`]);
  // d'abord les plantes de l'utilisateur, puis les plus courantes
  const connues = new Set([...potager.favoris, ...[...potager.graines.filter((s) => s.stock !== 'vide'), ...potager.plantations].map((x) => x.espece)]);
  const possibles = aSemer(moisActuel()).filter((e) => e.cat !== 'arbre');
  const rang = (e) => (connues.has(e.id) ? 0 : courante(e) ? 1 : 2);
  const idees = [...possibles].sort((a, b) => rang(a) - rang(b)).slice(0, 5).map((e) => e.pluriel.toLowerCase());
  const cartes = l.map(carteTache);
  if (eau?.arroser) cartes.unshift(`<div class="carte ligne"><div><strong>Arroser le potager</strong><div class="petit">Il manque environ ${eau.manque} mm d'eau, sans vraie pluie d'ici deux jours.</div></div><button class="btn" data-act="arrose">J'ai arrosé</button></div>`);
  const astuceAccueil = `<div class="astuce"><div>${mascotte(vide ? 'salut' : 'montre', saisonDe(position(auj)))}</div><div>${vide
        ? `<strong>On commence par ton potager ?</strong><p>Où est-ce que tu cultives ?</p><button class="btn" data-act="dessiner">En pleine terre</button> <button class="btn" data-act="commencer-balcon">Sur un balcon</button>`
        : `<strong>En ${MOIS[moisActuel() - 1]}</strong><p>${idees.length ? `Tu peux semer ou planter : ${idees.join(', ')}.` : 'Rien à semer parmi les plantes que je connais.'}</p>${possibles.length > idees.length ? `<button class="btn" data-act="voir-mois">Voir les ${possibles.length} plantes du mois</button>` : ''}`}</div></div>`;
  return `<section class="scene">
      <div id="dessin" role="img" aria-label="Vue de ton potager"${potager.reglages.anime ? '' : ' class="fixe"'}><svg viewBox="0 0 390 372"><circle id="rond" cx="195" cy="222" r="180"/><g id="ciel-fixe"></g></svg><svg id="ciel-a" viewBox="0 0 390 372"></svg><svg id="ciel-b" viewBox="0 0 390 372"></svg><svg id="jardin" viewBox="0 0 390 372"></svg><svg id="chute-a" viewBox="0 0 390 744"></svg><svg id="chute-b" viewBox="0 0 390 744"></svg></div>
      <div class="haut"><h1>Binette</h1><div class="ligne">${badgeMeteo(m)}<div class="pile"><button class="aide" data-act="onglet" data-id="reglages" aria-label="Réglages">${icone(SVG.reglages)}</button><button class="aide" data-act="tuto" aria-label="Revoir la visite guidée">?</button></div></div></div>
      <div class="date"><div class="pastille" id="date"></div><button class="btn" id="retour" data-act="retour" hidden>Aujourd'hui</button>${al.length ? `<button class="alerte-haut ${al[0][2]}" id="alerte-haut" data-act="voir-alerte">${icone(SIGNES[al[0][2]])}<span>${al[0][0]}${al.length > 1 ? ` +${al.length - 1}` : ''}<small>${al[0][3]}</small></span></button>` : ''}</div>
    </section>
    ${frise()}
    <section class="bloc" id="afaire">
      ${installation()}
      ${al.map(([t, x, k]) => `<div class="carte alerte ${k}" role="status"><span class="signe">${icone(SIGNES[k])}</span><div><strong>${t}</strong><div>${x}</div></div></div>`).join('')}
      ${sauvegardeDue(potager, auj) ? `<div class="carte alerte sauve"><strong>Pense à sauvegarder ton potager</strong><div>${potager.sauveLe ? `Ta dernière sauvegarde date du ${enClair(potager.sauveLe, true)}.` : 'Tes données ne sont que sur ce téléphone.'} Enregistre le fichier dans iCloud Drive ou Fichiers.</div><div class="actions"><button class="btn fort" data-act="exporter">Sauvegarder</button><button class="btn clair" data-act="plus-tard">Plus tard</button></div></div>` : ''}
      <h2>À faire</h2>
      ${cartes.join('') || `<p class="petit">${vide ? 'Rien pour le moment.' : 'Rien à faire cette semaine.'}</p>`}
      ${eau && !eau.arroser ? `<div class="ligne petit"><span>${eau.manque >= 15 ? `Pluie attendue (${eau.pluie} mm) : pas besoin d'arroser.` : "Pas besoin d'arroser aujourd'hui."}</span><button class="btn clair" data-act="arrose">J'ai arrosé</button></div>` : ''}
      ${vide ? astuceAccueil : ''}${prevoir()}${vide ? '' : astuceAccueil}
    </section>`;
}

const ETAT_STOCK = { ok: 'Graines en stock', peu: 'Graines presque finies', passe: 'Graines périmées', vide: 'Graines épuisées', achat: 'Sur ta liste d’achats' };
/** Ce qui se sème ou se plante bientôt, assez tôt pour acheter les graines. */
function prevoir() {
  const mode = potager.reglages.prevoir || (potager.favoris.length ? 'favoris' : 'toutes');
  const tout = aPrevoir(potager, auj, mode === 'favoris'), l = tout.slice(0, 3);
  const ligne = (x) => {
    const e = espece(x.id);
    return `<div class="carte ligne tache">${imageLegume(e.dessin)}<div><strong>${esc(e.nom)}</strong><div class="petit">${x.texte} dès ${MOIS[x.mois - 1]}${x.stock ? ` · ${ETAT_STOCK[x.stock]}` : ''}</div></div>${(x.semis || BULBES.includes(x.id)) && potager.reglages.graines && !['ok', 'achat'].includes(x.stock) ? `<button class="btn clair" data-act="acheter" data-id="${x.id}" aria-label="Ajouter ${esc(e.nom)} à ma liste d'achats">À acheter</button>` : `<button class="btn clair" data-act="plante" data-id="${x.id}" aria-label="Voir ${esc(e.nom)}">Voir</button>`}</div>`;
  };
  return `<h2>À prévoir</h2>${choix('prevoir', [['favoris', 'Mes favoris'], ['toutes', 'Toutes les plantes']], mode)}
    ${l.map(ligne).join('') || `<p class="petit">${mode === 'favoris' && !potager.favoris.length ? 'Touche le cœur d’une plante pour la retrouver ici un peu avant sa période.' : 'Rien ne commence dans les six prochaines semaines.'}</p>`}
    ${tout.length > l.length || (mode === 'favoris' && !potager.favoris.length) ? `<button class="btn clair" data-act="voir-bientot">${tout.length > l.length ? `Voir les ${tout.length} plantes à prévoir` : 'Choisir mes favoris'}</button>` : ''}`;
}

// --- Potager : plan quadrillé

const entete = (titre, texte, pose = 'salut') => `<header class="titre-page"><h1>${titre}</h1><p>${texte}</p><div class="perche" aria-hidden="true">${mascotte(pose, saisonDe(position(auj)))}</div></header>`;
const choix = (nom, l, actuel) => `<div class="choix" role="group">${l.map(([k, n]) => `<button data-act="${nom}" data-id="${k}" aria-pressed="${k === actuel}">${n}</button>`).join('')}</div>`;
const options = (l, choisi) => l.map(([k, n]) => `<option value="${k}"${String(k) === String(choisi) ? ' selected' : ''}>${esc(n)}</option>`).join('');
const listePlantes = () => [...toutes()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((e) => [e.id, e.nom]);

/** Plantes du ruban : la choisie, celles de l'utilisateur, puis les plus courantes. */
function favorites(choisi) {
  const ids = new Set([choisi, ...potager.favoris, ...[...potager.plantations].reverse().map((p) => p.espece), ...potager.graines.map((g) => g.espece), ...potager.especes.map((e) => e.id)].slice(0, 18));
  for (const e of ESPECES) if (courante(e)) ids.add(e.id);
  return listePlantes().filter(([id]) => ids.has(id));
}
const ruban = (nom, choisi) => `<div class="ruban" role="radiogroup" aria-label="Plante">${favorites(choisi).map(([id, n]) => `<label><input type="radio" name="${nom}" value="${id}"${id === choisi ? ' checked' : ''} /><span>${imageLegume(espece(id).dessin)}${esc(n)}</span></label>`).join('')}</div>`;
/** Amène le choix actuel au milieu de chaque ruban, sans bouger la page. */
function centrer(racine) {
  for (const r of racine.querySelectorAll('.ruban')) {
    const l = r.querySelector(':checked')?.closest('label');
    if (l) r.scrollLeft = l.offsetLeft - (r.clientWidth - l.offsetWidth) / 2;
  }
  for (const r of racine.querySelectorAll('.puces')) {
    const b = r.querySelector('[aria-pressed=true]');
    if (b) r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2;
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
  if (plan.repiquage) {
    const g = trouver(plan.repiquage.lot, 'godets');
    return `<div class="carte ligne"><div><strong>Repiquage : ${esc(nomDe(g))}</strong><div class="petit">${pluriel(plan.repiquage.cases.length, 'godet')}. ${plan.forme === 'plant' ? 'Touche une case' : 'Trace sa place'} ${balcon() ? 'dans un pot' : 'sur la terre'}.</div></div><button class="btn clair" data-act="annuler-repiquage">Annuler</button></div>
      ${choix('forme', [['rang', 'Rang'], ['zone', 'Zone'], ['plant', 'Un plant']], plan.forme)}${balcon() && !ici().bacs.length ? '<p class="feu non">Pose d’abord un pot ou une jardinière.</p>' : ''}`;
  }
  if (plan.mode === 'planter')
    return `<div class="ligne"><h2>Que veux-tu planter ?</h2><button class="btn clair" data-act="catalogue">Tout voir</button></div>${ruban('outil', plan.espece)}
      ${choix('forme', [['rang', 'Rang'], ['zone', 'Zone'], ['plant', 'Un plant']], plan.forme)}
      <p class="petit">${plan.forme === 'plant' ? 'Touche une case' : 'Trace avec le doigt'} ${balcon() ? 'dans un pot ou une jardinière' : 'sur la terre'}. Pour ouvrir une culture, touche‑la.${plan.date ? ` <strong>Date prévue : ${enClair(plan.date)}.</strong>` : ''}</p>${balcon() && !ici().bacs.length ? '<p class="feu non">Pose d’abord un pot ou une jardinière.</p>' : ''}`;
  if (plan.mode === 'bacs')
    return `${plan.bacPose ? `<div class="carte ligne"><strong>Touche la nouvelle place</strong><button class="btn clair" data-act="annuler-bac">Annuler</button></div>` : `<div class="ruban bacs" role="radiogroup" aria-label="Pot ou jardinière">${Object.entries(BACS).map(([k, [n, w, h, rond]]) => `<label><input type="radio" name="bac" value="${k}"${k === plan.bac ? ' checked' : ''} /><span>${miniBac(w, h, rond)}${n}</span></label>`).join('')}</div>
      <p class="petit">Choisis un modèle, puis touche sa place sur le balcon. Touche un pot posé pour le déplacer ou le retirer.</p>
      ${BACS[plan.bac][1] === BACS[plan.bac][2] ? '' : `<button class="btn clair filtre" data-act="tourner" aria-pressed="${plan.tourne}">Le poser dans l'autre sens</button>`}`}`;
  return `${choix('mode', [['dessiner', 'Ajouter de la terre'], ['effacer', 'Enlever']], plan.mode)}
    <p class="petit">Glisse le doigt pour ${plan.mode === 'dessiner' ? 'ajouter' : 'enlever'} un rectangle. Pour un U, enlève le milieu d'un grand rectangle.</p>
    <div class="deux"><label>Partir d'un modèle<select id="modele"><option value="">Choisir…</option>${options(Object.entries(MODELES).map(([k, v]) => [k, v[0]]), '')}</select></label>
    <label>Une case mesure<select id="pas">${options([[25, '25 cm'], [50, '50 cm'], [100, '1 m']], ici().pas)}</select></label></div>
    <div class="actions"><button class="btn clair" data-act="defaire"${plan.avant ? '' : ' disabled'}>Annuler le dernier geste</button><button class="btn clair" data-act="jardin">Renommer ou supprimer</button></div>`;
}
const miniBac = (w, h, rond) => `<svg class="legume" viewBox="0 0 60 60" aria-hidden="true">${rond ? `<circle cx="30" cy="30" r="${w * 11}" fill="#c9683c"/><circle cx="30" cy="30" r="${w * 11 - 4}" fill="#6b4026"/>` : `<rect x="${30 - w * 4.8}" y="${30 - h * 4.8}" width="${w * 9.6}" height="${h * 9.6}" rx="3" fill="#c98a45"/><rect x="${33 - w * 4.8}" y="${33 - h * 4.8}" width="${w * 9.6 - 6}" height="${Math.max(3, h * 9.6 - 6)}" rx="2" fill="#6b4026"/>`}</svg>`;
const pucesJardins = (nouveau) => `<div class="puces" role="group" aria-label="Mes potagers">${potager.jardins.map((j) => `<button data-act="voir-jardin" data-id="${j.id}" aria-pressed="${j.id === potager.actif}">${esc(j.nom)}</button>`).join('')}${nouveau ? '<button class="ajout" data-act="nouveau-jardin">+ Nouveau</button>' : ''}</div>`;
const COTES = [['gauche', 'À gauche'], ['droite', 'À droite'], ['haut', 'En haut'], ['bas', 'En bas']];
const espace = () => `<div class="carte"><h3>Taille de l'espace : ${metres(ici().cols)} × ${metres(ici().lignes)}</h3>${balcon() ? '<button class="btn clair" data-act="jardin">Renommer ou supprimer ce balcon</button>' : ''}<p class="petit">${balcon() ? 'Ajuste-la à ton vrai balcon : une case mesure 20 cm.' : "Ajoute ou enlève de l'herbe autour de ton potager."}</p>
  <div class="cotes">${COTES.map(([k, n]) => `<div><button data-act="ajuster" data-id="${k}" data-n="-2" aria-label="Réduire ${n.toLowerCase()}">−</button><span>${n}</span><button data-act="ajuster" data-id="${k}" data-n="2" aria-label="Agrandir ${n.toLowerCase()}">+</button></div>`).join('')}</div></div>`;
const forme = () => !plan.pose && ['dessiner', 'effacer', 'bacs'].includes(plan.mode);
const libre = () => plan.main || (plan.mode === 'lire' && !plan.pose);
function barre() {
  const photo = forme() && !balcon();
  return `<div class="barre-plan"><button data-act="zoom" data-id="0.75" aria-label="Dézoomer">−</button><button data-act="zoom" data-id="1.34" aria-label="Zoomer">+</button>${plan.mode === 'lire' && !plan.pose ? '' : `<button data-act="main" id="main" aria-pressed="${plan.main}">Se déplacer</button>`}
    ${!photo ? '' : plan.photos[potager.actif] ? '<button class="oter" data-act="oter-photo">× Retirer la photo</button>' : `<button class="droite" data-act="photo">Photo en fond</button>`}<input type="file" id="photo" accept="image/*" hidden /></div>`;
}

/** Potager et verger partagent le même bouton du bas. */
const coteJardin = (o) => {
  const l = [['potager', 'Potager'], ...(potager.reglages.godets ? [['godets', 'Godets']] : []), ...(potager.reglages.verger ? [['verger', 'Verger']] : [])];
  return l.length > 1 ? choix('onglet', l, o) : '';
};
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
  return `${entete('Jardin', `${esc(ici().nom)} : ${metres(ici().cols)} sur ${metres(ici().lignes)}.`)}
    <section class="bloc">${plan.mode === 'lire' && !plan.pose ? coteJardin('potager') : ''}
      ${plan.mode === 'lire' || plan.pose || plan.repiquage ? pucesJardins(!plan.repiquage) : ''}
      ${plan.pose || plan.repiquage || plan.mode === 'lire' ? '' : `<div class="carte ligne en-cours"><strong>Modification en cours</strong><button class="btn fort" data-act="enregistrer-plan">Enregistrer</button></div>` + choix('mode', [['planter', 'Planter'], balcon() ? ['bacs', 'Pots et jardinières'] : [plan.mode === 'effacer' ? 'effacer' : 'dessiner', 'Dessiner la forme']], plan.mode)}
      ${outils()}
      ${barre()}
      <div class="grille${libre() ? ' libre' : ''}${plan.main ? ' main' : ''}" id="cadre">${dessinPlan(potager, auj, forme() ? plan.photos[potager.actif] : null)}</div>
      <div class="legende"><span style="--c:var(--semer)">Prévu</span><span style="--c:var(--terre)">En terre</span><span style="--c:var(--recolter)">À récolter</span></div>
      ${forme() ? espace() : ''}
      ${actives.length ? `<h2>Dans ton potager</h2><div class="cultures">${actives.map(carte).join('')}</div>` : ''}
      ${finis.length ? `<h2>Déjà récolté</h2><div class="cultures">${finis.map(carte).join('')}</div>` : ''}
      ${plan.mode === 'lire' ? carnetRecoltes() : ''}
    </section>`;
}
const nombre = (n) => String(n).replace('.', ',');
const quantite = (n, u) => `${nombre(n)} ${n < 2 && u.endsWith('s') ? u.slice(0, -1) : u}`;
function carnetRecoltes() {
  const l = carnet(potager);
  return l.length ? `<h2>Carnet de récoltes</h2>${l.map(([a, m]) => `<div class="carte"><strong>${a}</strong>${m.map(([id, s, n]) => `<div class="ligne carnet tache">${imageLegume(espece(id).dessin)}<div><strong>${esc(espece(id).pluriel ?? espece(id).nom)}</strong><div class="petit">${s.length ? s.map((x) => quantite(...x)).join(', ') + ' · ' : ''}${pluriel(n, 'récolte')}</div></div></div>`).join('')}</div>`).join('')}` : '';
}

// --- Semis en godets

const plaqueVue = () => potager.plaques.find((p) => p.id === semis.plaque) ?? potager.plaques[0];
const IMG_GODET = (x) => (!x ? '' : x.etat === 'rate' ? '<b>×</b>' : imageLegume(espece(x.lot.espece).dessin));
function pageGodets() {
  const p = plaqueVue();
  if (p) semis.plaque = p.id;
  const semes = potager.godets.reduce((n, l) => n + (l.fait ? bilan(l).total - bilan(l).rates : 0), 0);
  const tete = `${entete('Jardin', p ? `${pluriel(potager.plaques.length, 'plaque')}, ${semes ? `${pluriel(semes, 'godet')} en route` : 'rien de semé'}.` : 'Tes semis en godets, avant la mise en terre.')}<section class="bloc">${coteJardin('godets')}`;
  if (!p) return `${tete}<div class="astuce"><div>${mascotte('montre', saisonDe(position(auj)))}</div><div><strong>Tes semis en godets</strong><p>Crée ta plaque comme chez toi, note ce que tu sèmes dans chaque godet, puis repique au potager.</p><button class="btn" data-act="plaque">Créer une plaque</button></div></div></section>`;
  const la = contenu(potager, p.id);
  semis.choisis = new Set([...semis.choisis].filter((n) => n < p.cols * p.lignes));
  const lots = potager.godets.filter((l) => l.plaque === p.id).sort((a, b) => a.date.localeCompare(b.date));
  const cases = Array.from({ length: p.cols * p.lignes }, (_, n) => {
    const x = la.get(n), quoi = !x ? 'vide' : `${nomDe(x.lot)}, ${!x.lot.fait ? 'prévu' : { seme: 'semé', leve: 'levé', rate: 'rien n’a levé' }[x.etat]}`;
    return `<button class="godet ${x ? (x.lot.fait ? x.etat : 'prevu') : ''}" data-godet="${n}" aria-pressed="${semis.choisis.has(n)}" aria-label="Godet ${String.fromCharCode(65 + Math.floor(n / p.cols))}${(n % p.cols) + 1}, ${esc(quoi)}"><span>${IMG_GODET(x)}</span></button>`;
  }).join('');
  return `${tete}
    <div class="puces" role="group" aria-label="Mes plaques">${potager.plaques.map((x) => `<button data-act="voir-plaque" data-id="${x.id}" aria-pressed="${x === p}">${esc(x.nom)}</button>`).join('')}<button class="ajout" data-act="plaque">+ Nouvelle</button></div>
    <div class="ligne petit"><span>${p.cols} × ${p.lignes}, ${pluriel(p.cols * p.lignes, 'godet')}${p.lieu ? ` · ${esc(p.lieu)}` : ''}</span><button class="btn clair" data-act="plaque" data-id="${p.id}">Modifier</button></div>
    <div class="plaque" id="plaque" style="--cols:${p.cols}">${cases}</div>
    <div class="legende"><span style="--c:#d9b383">Semé</span><span style="--c:var(--terre)">Levé</span><span style="--c:var(--semer)">Prévu</span></div>
    <div class="choisis${semis.choisis.size ? ' actif' : ''}" id="choisis" aria-live="polite">${barreGodets()}</div>
    ${lots.length ? `<h2>Dans cette plaque</h2>${lots.map((l) => `<button class="carte ligne tache lot" data-act="lot" data-id="${l.id}">${imageLegume(espece(l.espece).dessin)}<div><strong>${esc(nomDe(l))}</strong><div class="petit">${resumeLot(l)}</div>${aRepiquer(l, moisActuel()) ? '<span class="etat t1">À repiquer ce mois-ci</span>' : ''}</div></button>`).join('')}` : ''}
  </section>`;
}
function resumeLot(l) {
  const b = bilan(l), j = auj - versNumero(l.date);
  return !l.fait ? `${pluriel(b.total, 'godet')}, prévu le ${enClair(l.date)}` : `${pluriel(b.total, 'godet')}, ${b.leves ? `${b.leves} levé${b.leves > 1 ? 's' : ''}` : 'rien de levé pour l’instant'} · semé ${j <= 0 ? "aujourd'hui" : `il y a ${pluriel(j, 'jour')}`}`;
}
/** Ce qu'on peut faire des godets choisis. */
function barreGodets() {
  const p = plaqueVue(), la = contenu(potager, p.id), l = [...semis.choisis].sort((a, b) => a - b);
  if (!l.length) return '<p class="petit">Touche des godets, ou glisse le doigt sur une ligne, pour les choisir.</p><div class="actions"><button class="btn clair" data-act="godets-tous">Tout choisir</button></div>';
  const de = (f) => l.filter((n) => f(la.get(n)));
  const libres = de((x) => !x || x.etat === 'rate'), attente = de((x) => x?.lot.fait && x.etat === 'seme'), leves = de((x) => x?.lot.fait && x.etat === 'leve'), pris = de((x) => x);
  const b = (act, t, c = 'clair') => `<button class="btn ${c}" data-act="godets-${act}">${t}</button>`;
  return `<strong>${pluriel(l.length, 'godet')} choisi${l.length > 1 ? 's' : ''}</strong><div class="actions">${libres.length ? b('semer', `Semer (${libres.length})`, 'fort') : ''}${attente.length ? b('leve', `Ça a levé (${attente.length})`, 'fort') : ''}${leves.length ? b('repiquer', `Repiquer (${leves.length})`, attente.length ? 'clair' : 'fort') : ''}${attente.length ? b('rate', "Rien n'a levé") : ''}${leves.length && !attente.length ? b('seme', 'Pas encore levé') : ''}${pris.length ? b('vider', `Vider (${pris.length})`) : ''}${b('aucun', 'Annuler')}</div>`;
}
/** Met à jour le choix sans redessiner la page sous le doigt. */
function majChoisis() {
  for (const b of document.querySelectorAll('[data-godet]')) b.setAttribute('aria-pressed', semis.choisis.has(Number(b.dataset.godet)));
  $('#choisis').innerHTML = barreGodets();
  $('#choisis').classList.toggle('actif', semis.choisis.size > 0);
}
function gesteGodets() {
  const el = $('#plaque');
  if (!el) return;
  const numero = (ev) => { const b = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-godet]'); return b ? Number(b.dataset.godet) : null; };
  const mettreG = (n, oui) => (oui ? semis.choisis.add(n) : semis.choisis.delete(n));
  el.addEventListener('pointerdown', (ev) => {
    const n = numero(ev);
    semis.tire = n === null || ev.button ? null : { n, oui: !semis.choisis.has(n), avant: new Set(semis.choisis), bouge: false, id: ev.pointerId };
  });
  el.addEventListener('pointermove', (ev) => {
    const t = semis.tire, n = t && ev.pointerId === t.id ? numero(ev) : null;
    if (n === null || (n === t.n && !t.bouge)) return;
    if (!t.bouge) { t.bouge = true; mettreG(t.n, t.oui); }
    mettreG(n, t.oui);
    majChoisis();
  });
  el.addEventListener('pointercancel', () => { if (semis.tire?.bouge) { semis.choisis = semis.tire.avant; majChoisis(); } semis.tire = null; });
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-godet]'), t = semis.tire;
    semis.tire = null;
    if (!b || t?.bouge) return; // le glissé a déjà choisi
    const n = Number(b.dataset.godet);
    mettreG(n, !semis.choisis.has(n));
    majChoisis();
  });
}
const apercuPlaque = (c, l) => `<div class="plaque mini-plaque" style="--cols:${c}" aria-hidden="true">${'<i class="godet"><span></span></i>'.repeat(c * l)}</div>`;
function formPlaque(p) {
  const c = p?.cols ?? 6, l = p?.lignes ?? 4, suite = (n) => Array.from({ length: n }, (_, i) => [i + 1, i + 1]);
  ouvrir(p ? 'Cette plaque' : 'Nouvelle plaque', `<form id="plaque-form" data-id="${p?.id ?? ''}"><label>Nom<input name="nom" maxlength="40" autocomplete="off" required value="${esc(p?.nom ?? `Plaque ${potager.plaques.length + 1}`)}" /></label>
    ${p ? '' : `<div class="puces" role="group" aria-label="Formats courants">${FORMATS.map(([a, b]) => `<button type="button" data-act="format-plaque" data-cols="${a}" data-lignes="${b}" aria-pressed="${a === c && b === l}">${a * b} godets</button>`).join('')}</div>`}
    <div class="deux"><label>Godets en largeur<select name="cols">${options(suite(COLS_PLAQUE), c)}</select></label><label>Godets en hauteur<select name="lignes">${options(suite(LIGNES_PLAQUE), l)}</select></label></div>
    <div id="apercu-plaque">${apercuPlaque(c, l)}</div>
    <label>Où est-elle ? (facultatif)<input name="lieu" maxlength="60" autocomplete="off" placeholder="Serre, rebord de fenêtre…" value="${esc(p?.lieu ?? '')}" /></label>
    <p class="erreur" role="alert"></p><button class="btn fort large">${p ? 'Enregistrer' : 'Créer'}</button></form>
    ${p ? `<div class="actions"><button class="btn danger" data-act="oter-plaque" data-id="${p.id}">Supprimer cette plaque</button></div>` : ''}`);
}
/** Semer dans les godets choisis, ou corriger un lot déjà noté. */
function formGodets(v) {
  const n = v.cases.length;
  ouvrir(v.id ? 'Modifier ce semis' : `Semer ${pluriel(n, 'godet')}`, `<form id="godets" novalidate data-id="${v.id ?? ''}" data-cases="${v.cases.join()}">
    <div class="ligne"><h3>Plante</h3><button type="button" class="btn clair" data-act="godets-plante">Tout voir</button></div>${ruban('espece', v.espece)}
    <div class="jours" role="group" aria-label="Date">${[[-1, 'Hier'], [0, "Aujourd'hui"], [7, 'Dans 7 jours']].map(([k, t]) => `<button type="button" data-act="jour" data-date="${versIso(auj + k)}">${t}</button>`).join('')}</div>
    <label>Date du semis<input type="date" name="date" value="${v.date}" /></label>
    <label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" value="${esc(v.variete)}" /></label><div class="puces choix-variete"></div>
    <div id="indice-godets"></div><p class="erreur" role="alert"></p><button class="btn fort large" id="valider-godets">Enregistrer</button></form>`);
  indiceGodets();
  centrer(feuille);
}
const lireGodets = (f) => ({ id: f.dataset.id, cases: f.dataset.cases.split(',').map(Number), espece: f.espece.value, variete: f.variete.value.trim(), date: f.date.value });
const enMois = (l) => (l?.length ? periode(l) : NR);
function indiceGodets() {
  const f = $('#godets'), v = lireGodets(f), e = espece(v.espece), ok = dateValide(v.date), m = ok ? +v.date.slice(5, 7) : 0;
  const abri = infoVariete(v.espece, v.variete)?.s ?? e.abri;
  majVarietes(f, v.espece);
  for (const b of f.querySelectorAll('.jours button')) b.setAttribute('aria-pressed', b.dataset.date === v.date);
  $('#valider-godets').textContent = v.id ? 'Enregistrer' : ok && versNumero(v.date) > auj ? 'Je le prévois' : "C'est semé !";
  $('#indice-godets').innerHTML = `<dl class="infos"><dt>${infoVariete(v.espece, v.variete)?.s ? 'Semis' : 'Semis sous abri'}</dt><dd>${enMois(abri)}</dd><dt>Mise en terre</dt><dd>${enMois(moisRepiquage(v))}</dd></dl>${ok && abri?.length && !abri.includes(m) ? `<p class="feu non">${MOIS[m - 1][0].toUpperCase()}${MOIS[m - 1].slice(1)} est en dehors de la période habituelle.</p>` : ''}${potager.reglages.graines && ok ? monSachet(v) : ''}`;
  typographie($('#indice-godets'));
}
function ficheLot(l) {
  const e = espece(l.espece), b = bilan(l), p = trouver(l.plaque, 'plaques'), vifs = b.total - b.rates, reste = vifs - b.leves;
  const o = (act, nom, d, c = '') => `<button class="outil ${c}" data-act="${act}" data-id="${l.id}">${icone(d)}${nom}</button>`;
  const ok = aRepiquer(l, moisActuel());
  ouvrir(esc(nomDe(l)), `${scenette(e, b.leves ? 0.3 : 0.06)}<p class="phrase">${!l.fait ? `À semer le ${enClair(l.date)}` : b.leves ? `${b.leves} levé${b.leves > 1 ? 's' : ''} sur ${b.total}` : 'On guette les premières pousses'}</p>
    ${l.fait ? '' : `<button class="btn fort large" data-act="semer-fait" data-id="${l.id}">C'est semé aujourd'hui</button>`}
    ${l.fait && b.leves ? `<button class="btn ${ok || !reste ? 'fort' : 'clair'} large" data-act="lot-repiquer" data-id="${l.id}">Repiquer ${b.leves > 1 ? `les ${b.leves} plants` : 'le plant'} au potager</button>` : ''}
    ${l.fait && reste ? `<button class="btn ${b.leves ? 'clair' : 'fort'} large" data-act="lot-leve" data-id="${l.id}">Tout a levé</button>` : ''}
    <div class="outils">${o('lot-choisir', 'Choisir des godets', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM14 17l2 2 4-4')}${o('lot-modifier', 'Modifier', 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4')}${o('lot-retirer', 'Retirer', 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', 'danger')}</div>
    <dl class="infos"><dt>Semis</dt><dd>${enClair(l.date, true)}</dd><dt>Godets</dt><dd>${b.total}${b.rates ? `, dont ${b.rates} sans levée` : ''}</dd><dt>Mise en terre</dt><dd>${enMois(moisRepiquage(l))}</dd><dt>Place</dt><dd>${esc(p.nom)}${p.lieu ? `, ${esc(p.lieu)}` : ''}</dd></dl>
    <p class="petit">Pour n'en repiquer qu'une partie, touche « Choisir des godets ».</p>
    <details class="carte plis"><summary>Conseils : ${esc(e.nom.toLowerCase())}</summary>${conseils(e)}</details>`);
}
function repiquer(id, cases) {
  const l = trouver(id, 'godets');
  feuille.close();
  verrouiller();
  semis.choisis = new Set();
  Object.assign(plan, { mode: 'planter', repiquage: { lot: id, cases }, espece: l.espece, variete: l.variete });
  aller('potager');
}


const horsTerre = () => (balcon() ? 'Il faut rester dans un seul pot.' : 'Il faut rester sur la terre.');
function gestes() {
  const svg = $('#grille');
  if (!svg) return;
  cadrer();
  brancher(svg, ici(), () => {
    if (libre()) return null;
    if (plan.pose) {
      const { p, copie } = plan.pose;
      // un rang trop long pour le pot touché s'y adapte ; un pot rond se remplit en entier
      const caler = (z) => {
        const b = balcon() && bacDe(ici(), { x: z.x, y: z.y });
        if (!b || (!b.rond && surTerre(ici(), z))) return z;
        if (b.rond) return { x: b.x, y: b.y, w: b.w, h: b.h };
        const [l, c] = [Math.max(p.w, p.h), Math.min(p.w, p.h)], [w, h] = (b.w >= b.h ? [l, c] : [c, l]).map((n, i) => Math.min(n, i ? b.h : b.w));
        return { x: Math.min(z.x, b.x + b.w - w), y: Math.min(z.y, b.y + b.h - h), w, h };
      };
      const essai = (z) => ({ ...p, ...z, jardin: potager.actif, id: copie ? '' : p.id, fait: copie ? true : p.fait, date: copie ? versIso(auj) : p.date });
      return {
        taille: { w: p.w, h: p.h },
        caler,
        valide: (z) => surTerre(ici(), z) && !conflit(potager, essai(z), auj),
        fini: (z) => {
          if (!surTerre(ici(), z)) return dire(horsTerre());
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
          const p = touche && !plan.repiquage && sous(potager, touche);
          if (p) return fiche(p);
          const pot = balcon() && bacDe(ici(), { x: z.x, y: z.y });
          if (pot?.rond) z = { x: pot.x, y: pot.y, w: pot.w, h: pot.h }; // un pot rond se plante en entier
          if (!surTerre(ici(), z)) return dire(horsTerre());
          formulaire(null, { ...z, espece: plan.espece, variete: plan.variete, date: plan.date ?? undefined, mode: plan.repiquage ? 'plant' : undefined });
        },
      };
    if (plan.mode === 'bacs') {
      const pose = ici().bacs.find((b) => b.id === plan.bacPose);
      const [nom, a, b, rond = false] = BACS[plan.bac], [w, h] = pose ? [pose.w, pose.h] : plan.tourne ? [b, a] : [a, b];
      const essai = (z) => poserBac(potager, pose ? { ...pose, x: z.x, y: z.y } : { id: nouvelId('b'), nom, x: z.x, y: z.y, w, h, rond, prof: null });
      return {
        taille: { w, h },
        valide: (z) => Boolean(essai(z)),
        fini: (z, touche) => {
          const la = !pose && touche && bacDe(ici(), { x: touche[0], y: touche[1] });
          if (la) return ficheBac(la);
          const g = essai(z);
          if (!g) return dire('Pas assez de place ici.');
          plan.bacPose = null;
          sauver(g, pose ? 'Déplacé.' : `${nom} : posé.`);
        },
      };
    }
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
  if (!plan.pose && !plan.repiquage) plan.mode = 'lire';
  return sauver({ ...potager, actif: id });
}
const choisirLieu = () => ouvrir('Nouvel espace', `<div class="menu"><button class="btn fort" data-act="nouveau" data-id="terre">En pleine terre</button><button class="btn fort" data-act="nouveau" data-id="balcon">Sur un balcon ou une terrasse</button></div>`);
function formJardin(j, type = j?.type ?? 'terre') {
  const n = potager.jardins.length + 1, pots = type === 'balcon';
  const cultures = j ? potager.plantations.filter((p) => p.jardin === j.id).length : 0;
  ouvrir(j ? 'Cet espace' : pots ? 'Nouveau balcon' : 'Nouveau potager', `<form id="jardin" data-id="${j?.id ?? ''}" data-type="${type}"><label>Nom<input name="nom" maxlength="40" autocomplete="off" required value="${esc(j?.nom ?? (pots ? 'Mon balcon' : `Potager ${n}`))}" /></label>
    ${j ? '' : pots ? `<label>Taille<select name="taille">${options([['10x6', 'Petit : 2 m × 1,2 m'], ['15x8', 'Moyen : 3 m × 1,6 m'], ['20x10', 'Grand : 4 m × 2 m'], ['30x15', 'Terrasse : 6 m × 3 m']], '15x8')}</select></label><p class="petit">Tu poseras ensuite tes pots et tes jardinières, à leur vraie place.</p>` : `<div class="departs" role="radiogroup" aria-label="Forme de départ">${Object.entries(MODELES).map(([k, v], i) => `<label><input type="radio" name="modele" value="${k}"${i === 0 ? ' checked' : ''} /><span>${miniature({ cols: 16, lignes: 14, terre: v[1] })}<b>${v[0]}</b></span></label>`).join('')}</div>
    <label>Espace<select name="taille">${options([['16x14', 'Normal : 16 × 14 cases'], ['24x21', 'Grand : 24 × 21 cases'], ['32x28', 'Très grand : 32 × 28 cases']], '16x14')}</select></label><p class="petit">Tu pourras changer la forme et la taille quand tu veux.</p>`}
    <button class="btn fort large">${j ? 'Enregistrer' : pots ? 'Créer ce balcon' : 'Créer ce potager'}</button></form>
    ${j && plusieurs() ? `<div class="actions"><button class="btn danger" data-act="oter-jardin" data-id="${j.id}">Supprimer cet espace${cultures ? ` et ses ${pluriel(cultures, 'culture')}` : ''}</button></div>` : ''}`);
}
function ficheBac(b) {
  ouvrir(esc(b.nom), `<form id="bac" data-id="${b.id}" novalidate><label>Nom<input name="nom" maxlength="40" autocomplete="off" value="${esc(b.nom)}" /></label>
    <label>Profondeur de terre, en cm (facultatif)<input name="prof" type="number" inputmode="numeric" value="${b.prof ?? ''}" /></label><p class="petit">Elle me sert à te prévenir si un légume y serait à l'étroit.</p>
    <p class="erreur" role="alert"></p><button class="btn fort large">Enregistrer</button></form>
    <div class="actions"><button class="btn clair" data-act="bouger-bac" data-id="${b.id}">Déplacer</button><button class="btn danger" data-act="oter-bac" data-id="${b.id}">Retirer</button></div>`);
}

// --- Graines et bibliothèque

function calendrier(e) {
  // arbres et petits fruits : les repères du verger, et pas de semis s'il n'est pas connu
  const a = arbreDe(e), su = (l) => (l.length ? l : null);
  const lignes = [['Semis abri', e.abri, '--semer', 'Semis sous abri'], ['Semis dehors', e.exterieur, '--semer']].filter((l) => !a || l[1]);
  lignes.push(['Plantation', e.plantation, '--terre']);
  if (a) lignes.push(['Taille', su(a.taille), '--semer'], ['Floraison', su(a.floraison), '--fleur'], ['Récolte', su(a.recolte), '--recolter']);
  else if (e.floraison || (e.plus && e.cat === 'fleur')) lignes.push(['Floraison', e.floraison, '--fleur']);
  if (!a && (!e.plus || e.cat !== 'fleur')) lignes.push(['Récolte', e.recolte, '--recolter']);
  return `<div class="barre" role="img" aria-label="${lignes.map(([nom, mois, , long]) => `${long ?? nom} : ${mois ? mois.map((m) => MOIS[m - 1]).join(', ') : NR}`).join('. ')}"><span></span>${MOIS.map((m, i) => `<span class="${i + 1 === moisActuel() ? 'ici' : ''}">${m[0].toUpperCase()}</span>`).join('')}${lignes.map(([nom, mois, c]) => `<span class="nom">${nom}</span>${mois ? MOIS.map((_, i) => `<i class="${mois.includes(i + 1) ? 'on' : ''}" style="--c:var(${c})"></i>`).join('') : `<span class="nr">${NR}</span>`}`).join('')}</div>`;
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
  const a = arbreDe(e);
  return `${v ? `<p class="feu ${v.ok ? 'oui' : 'non'}">${v.texte}</p>` : ''}${calendrier(e)}
  ${e.base ? `<p class="petit">Mois calculés ${g2?.dernier && g2?.premier ? `d'après le gel habituel à ${esc(potager.lieu.nom)}` : 'pour un dernier gel vers le 20 avril et un premier vers le 31 octobre. Choisis ta ville dans les réglages pour les ajuster'}.</p>` : ''}
  <dl class="infos">${e.latin ? `<dt>Nom latin</dt><dd><em>${e.latin}</em></dd>` : ''}${a ? (a.fruits ? `<dt>Premiers fruits</dt><dd>${[...new Set(a.fruits)].join(' à ')} an${a.fruits[1] > 1 ? 's' : ''}</dd>` : '') : e.plus && e.cat === 'fleur' ? '' : `<dt>Récolte après semis</dt><dd>${jours(e.jours.semis)}</dd><dt>Récolte après plantation</dt><dd>${jours(e.jours.plant)}</dd>`}<dt>Entre deux plants</dt><dd>${e.espacement ?? NR}</dd>${EN_POT[e.id] ? `<dt>Terre en pot</dt><dd>${EN_POT[e.id][0] === EN_POT[e.id][1] ? '' : `${EN_POT[e.id][0]} à `}${EN_POT[e.id][1]} cm</dd>` : ''}<dt>Famille</dt><dd>${e.famille}</dd>${e.gelif ? `<dt>Craint le gel</dt><dd>${g?.dernier ? `Dehors après le ${enClair('2000-' + g.dernier)}` : 'Oui'}</dd>` : ''}${tests.bons.length ? `<dt>Bons voisins (essais et guides)</dt><dd>${tests.bons.join(', ')}</dd>` : ''}${tests.mauvais.length ? `<dt>À éloigner</dt><dd>${tests.mauvais.join(', ')}</dd>` : ''}${bons.length ? `<dt>Bons voisins (tradition)</dt><dd>${bons.join(', ')}</dd>` : ''}</dl>
  ${[e.note, a?.note].filter(Boolean).map((n) => `<p class="petit">${n}</p>`).join('')}${e.varietes.length ? `<details><summary>${pluriel(e.varietes.length, 'variété')}</summary><p class="varietes">${e.varietes.map((v) => `<span>${esc(v[0])}${v[1] ? ` <small>${jours(v.slice(1))}</small>` : infoVariete(e.id, v[0])?.r ? ` <small>${periode(infoVariete(e.id, v[0]).r)}</small>` : ''}</span>`).join('')}</p></details>` : ''}
  ${e.base ? '<p class="petit">Repères de guides universitaires, surtout nord-américains : à adapter à ta région.</p>' : ''}${liens([...new Set([...e.sources, ...(a?.sources ?? []), ...(e.base ? ['https://github.com/hedgerow-garden/hedgerow-data'] : courante(e) ? SOURCES_CONSEILS : []), ...(EN_POT[e.id] ? SOURCES_POT : [])])])}`;
}
const badge = (e) => { const n = attente(e, moisActuel()); return n === null ? '' : `<span class="etat ${n ? 'gris' : 't0'}">${n ? `Dans ${n} mois` : 'À semer ce mois-ci'}</span>`; };
const dessinCarte = (e) => imageLegume(e.dessin, 'vignette');
const STOCKS = [['ok', 'En stock'], ['peu', 'Presque vide'], ['vide', 'Épuisé']];
const placeDe = (s) => { const e = range(potager, s); return e ? `${potager.etageres.length > 1 ? `${e.nom}, ` : ''}${nomCase(e, s.place.n)}` : ''; };
function etiquettes(s) {
  const l = limite(s, annee());
  return `${l ? `<span class="etat ${{ passe: 'perime', cette: 't0', ok: 'gris' }[l]}">${{ passe: `Périmé depuis ${s.annee}`, cette: 'À finir cette année', ok: `Jusqu'en ${s.annee}` }[l]}</span>` : ''}${s.place ? `<span class="etat gris">${esc(placeDe(s))}</span>` : ''}`;
}
const parNom = (a, b) => espece(a.espece).nom.localeCompare(espece(b.espece).nom, 'fr');
function listeGraines() {
  const q = simple(filtre.texte);
  const tous = potager.graines.filter((s) => s.stock !== 'achat');
  const l = tous.filter((s) => simple(nomDe(s)).includes(q) && (!filtre.mois || attente(espece(s.espece), moisActuel()) === 0)).sort(parNom);
  return (filtre.urgence ? parUrgence(l) : l).map((s) => { const e = espece(s.espece); return `<article class="carte"><div class="ligne debut">${dessinCarte(e)}<div><h3>${esc(nomDe(s))}</h3><div class="etats">${badge(e)}${etiquettes(s)}</div></div></div><div class="choix" role="group" aria-label="Stock">${STOCKS.map(([k, n]) => `<button data-act="stock" data-id="${s.id}" data-stock="${k}" aria-pressed="${s.stock === k}">${n}</button>`).join('')}</div><div class="filtres suite"><button class="btn clair" data-act="sachet" data-id="${s.id}" aria-label="Modifier ${esc(nomDe(s))}">Modifier</button>${s.stock === 'vide' || limite(s, annee()) === 'passe' ? `<button class="btn clair" data-act="racheter" data-id="${s.id}">À racheter</button>` : ''}</div></article>`; }).join('')
    || `<p class="petit">${tous.length ? 'Aucune graine ne correspond.' : 'Note ici tes sachets pour savoir ce qu’il te reste.'}</p>`;
}
function listeAchats() {
  const l = potager.graines.filter((s) => s.stock === 'achat').sort(parNom);
  return l.map((s) => `<div class="carte ligne tache">${imageLegume(espece(s.espece).dessin)}<div><strong>${esc(nomDe(s))}</strong></div><button class="btn" data-act="achete" data-id="${s.id}" aria-label="Acheté : ${esc(nomDe(s))}">Acheté</button><button class="fermer" data-act="oter-graine" data-id="${s.id}" aria-label="Retirer ${esc(nomDe(s))}">×</button></div>`).join('')
    || '<p class="petit">Rien à acheter. « À prévoir », sur l’accueil, te propose des graines un peu avant la saison.</p>';
}
const etagereVue = () => potager.etageres.find((e) => e.id === filtre.etagere) ?? potager.etageres[0];
function pageEtagere() {
  const e = etagereVue();
  if (!e) return `<div class="astuce"><div>${mascotte('montre', saisonDe(position(auj)))}</div><div><strong>Range tes sachets comme chez toi</strong><p>Étagère, boîte à casiers, tiroirs : crée la tienne, puis pose chaque sachet dans sa case.</p><button class="btn" data-act="etagere">Créer mon rangement</button></div></div>`;
  const aRanger = potager.graines.filter((s) => s.stock !== 'achat' && !s.place).sort(parNom);
  const main = potager.graines.find((s) => s.id === filtre.aRanger);
  const cases = Array.from({ length: e.cols * e.lignes }, (_, n) => {
    const l = dansCase(e, n), pire = l.some((s) => limite(s, annee()) === 'passe') ? 'perime' : l.some((s) => limite(s, annee()) === 'cette') ? 't0' : '';
    return `<button class="casier" data-act="casier" data-n="${n}" aria-label="Case ${esc(nomCase(e, n))}, ${l.length ? l.map((s) => esc(nomDe(s))).join(', ') : 'vide'}"><span class="nom-case">${esc(nomCase(e, n))}</span><span class="sachets">${l.slice(0, 4).map((s) => imageLegume(espece(s.espece).dessin)).join('')}</span>${l.length > 4 ? `<small>+ ${l.length - 4}</small>` : ''}${pire ? `<i class="${pire}"></i>` : ''}</button>`;
  }).join('');
  return `<div class="puces" role="group" aria-label="Mes rangements">${potager.etageres.map((x) => `<button data-act="voir-etagere" data-id="${x.id}" aria-pressed="${x === e}">${esc(x.nom)}</button>`).join('')}<button class="ajout" data-act="etagere">+ Nouveau</button></div>
    ${main ? `<div class="carte ligne en-cours"><strong>Touche la case pour : ${esc(nomDe(main))}</strong><button class="btn clair" data-act="annuler-rangement">Annuler</button></div>` : ''}
    <div class="etagere${main ? ' choisir' : ''}" style="--cols:${e.cols}">${cases}</div>
    <div class="legende"><span style="--c:var(--semer)">À finir cette année</span><span style="--c:#c8452a">Périmé</span></div>
    ${aRanger.length ? `<h2>À ranger</h2><div class="ruban">${aRanger.map((s) => `<button data-act="ranger" data-id="${s.id}" aria-pressed="${s.id === filtre.aRanger}">${imageLegume(espece(s.espece).dessin)}${esc(nomDe(s))}</button>`).join('')}</div><p class="petit">Touche un sachet, puis sa case.</p>` : ''}
    <button class="btn clair" data-act="etagere" data-id="${e.id}">Modifier ce rangement</button>`;
}
const dansCase = (e, n) => parUrgence(potager.graines.filter((s) => s.stock !== 'achat' && s.place?.etagere === e.id && s.place.n === n));
function ficheCase(e, n) {
  const l = dansCase(e, n);
  ouvrir(`Case ${esc(nomCase(e, n))}`, `${l.map((s) => `<div class="ligne carnet tache">${imageLegume(espece(s.espece).dessin)}<div><strong>${esc(nomDe(s))}</strong><div class="etats">${etiquettes({ ...s, place: null })}</div></div><button class="btn clair" data-act="sachet" data-id="${s.id}">Voir</button><button class="btn clair" data-act="ranger" data-id="${s.id}" aria-label="Déplacer ${esc(nomDe(s))}">Déplacer</button></div>`).join('') || '<p class="petit" style="margin-top:12px">Cette case est vide.</p>'}
    <form id="casier" data-id="${e.id}" data-n="${n}"><label>Nom de la case (facultatif)<input name="nom" maxlength="20" autocomplete="off" placeholder="Tomates, tiroir du haut…" value="${esc(e.noms[n] ?? '')}" /></label><button class="btn fort large">Enregistrer</button></form>
    <div class="actions"><button class="btn clair" data-act="graine-ici" data-id="${e.id}" data-n="${n}">Ajouter un sachet ici</button></div>`);
}
const apercuEtagere = (c, l) => `<div class="etagere mini-etagere" style="--cols:${c}" aria-hidden="true">${'<span class="casier"></span>'.repeat(c * l)}</div>`;
function formEtagere(e) {
  const c = e?.cols ?? 3, l = e?.lignes ?? 4, suite = (n) => Array.from({ length: n }, (_, i) => [i + 1, i + 1]);
  ouvrir(e ? 'Ce rangement' : 'Nouveau rangement', `<form id="etagere" data-id="${e?.id ?? ''}"><label>Nom<input name="nom" maxlength="40" autocomplete="off" required placeholder="Étagère du garage, boîte à casiers…" value="${esc(e?.nom ?? 'Mon étagère')}" /></label>
    <div class="deux"><label>Cases en largeur<select name="cols">${options(suite(COLS_MAX), c)}</select></label><label>Cases en hauteur<select name="lignes">${options(suite(LIGNES_MAX), l)}</select></label></div>
    <div id="apercu-etagere">${apercuEtagere(c, l)}</div><p class="erreur" role="alert"></p><button class="btn fort large">${e ? 'Enregistrer' : 'Créer'}</button></form>
    ${e ? `<div class="actions"><button class="btn danger" data-act="oter-etagere" data-id="${e.id}">Supprimer ce rangement</button></div>` : ''}`);
}
/** Grille illustrée des plantes, partagée par la bibliothèque et par le choix d'une plante. */
function grillePlantes({ texte, cat, mois, favoris, bientot }, act, sansArbre) {
  const proches = bientot && new Set(aPrevoir(potager, auj).map((x) => x.id)), aime = new Set(potager.favoris);
  const l = toutes().filter((e) => (!favoris || aime.has(e.id)) && (!proches || proches.has(e.id)) && (!cat || e.cat === cat) && (!sansArbre || e.cat !== 'arbre') && (!mois || attente(e, moisActuel()) === 0))
    .map((e) => ({ e, v: chercher(e, texte) })).filter((x) => x.v).sort((a, b) => a.v.length - b.v.length || a.e.nom.localeCompare(b.e.nom, 'fr'));
  return `<div class="catalogue">${l.map(({ e, v }) => `<button type="button" data-act="${act}" data-id="${e.id}" data-variete="${esc(v[0] ?? '')}">${aime.has(e.id) ? `<span class="aime" role="img" aria-label="Favori">${icone(SVG.coeur)}</span>` : ''}${imageLegume(e.dessin)}<strong>${esc(e.nom)}</strong>${v.length ? `<small>${esc(v.slice(0, 2).join(', '))}</small>` : attente(e, moisActuel()) === 0 ? '<small class="mois-ci">Ce mois-ci</small>' : ''}</button>`).join('')}</div>${l.length ? '' : `<p class="petit">${favoris && !potager.favoris.length ? 'Ouvre une plante et touche son cœur pour l’ajouter à tes favoris.' : 'Aucune plante ne correspond.'}</p>`}`;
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
  const aime = potager.favoris.includes(e.id);
  ouvrir(esc(e.nom), `${scenette(e, 1)}<div class="outils">${b('favori', aime ? 'Favori' : 'Aimer', SVG.coeur, aime ? 'aimee' : '')}${e.cat === 'arbre' ? '' : b('planter-ca', 'Planter', SVG.pousse) + (potager.reglages.graines ? b('graine', "J'ai des graines", SVG.sachet) : '')}${arbreDe(e) && potager.reglages.verger ? b('arbre-ca', 'Au verger', SVG.arbre) : ''}${e.perso ? b('oter-espece', 'Retirer', 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', 'danger') : ''}</div>${conseils(e)}`);
}
const filtreur = (k, n) => `<button class="btn clair filtre" data-act="filtre" data-id="${k}" aria-pressed="${filtre[k]}">${n}</button>`;
const champRecherche = () => `<input type="search" id="recherche" placeholder="Rechercher" aria-label="Rechercher" value="${esc(filtre.texte)}" />`;
function pageGraines() {
  const mes = potager.graines.filter((s) => s.stock !== 'achat'), finir = mes.filter((s) => enReserve(s) && limite(s, annee()) === 'cette').length, achats = potager.graines.length - mes.length;
  return `${entete('Graines', mes.length ? `${pluriel(mes.length, 'sachet')}${finir ? `, dont ${finir} à finir cette année` : ''}.` : 'Tes sachets, bien rangés.')}
  <section class="bloc">${choix('vue', [['sachets', 'Sachets'], ['etagere', 'Étagère'], ['achats', `À acheter${achats ? ` (${achats})` : ''}`]], filtre.vue)}
    ${filtre.vue === 'etagere' ? pageEtagere() : filtre.vue === 'achats' ? `${listeAchats()}<button class="btn fort" data-act="achat">Ajouter à ma liste</button>`
      : `${champRecherche()}<div class="filtres">${filtreur('urgence', "À finir d'abord")}${filtreur('mois', 'À semer ce mois-ci')}</div><div class="bloc nu" id="liste">${listeGraines()}</div><button class="btn fort" data-act="graine">Ajouter des graines</button>`}</section>`;
}
const pagePlantes = () => `${entete('Plantes', `${ESPECES.length} plantes à découvrir.`)}
  <section class="bloc">${champRecherche()}${puces('cat', filtre.cat)}<div class="filtres">${filtreur('favoris', 'Favoris')}${filtreur('mois', 'Ce mois-ci')}${filtreur('bientot', 'Bientôt')}</div>
    <div class="bloc nu" id="liste">${grillePlantes(filtre, 'plante')}</div>
    <button class="btn fort" data-act="nouvelle-plante">Ajouter une plante absente</button></section>`;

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
  return `${entete('Jardin', l.length ? `${pluriel(l.length, 'arbre')}${prets ? `, dont ${prets} en âge de produire` : ''}.` : 'Tes arbres fruitiers, où qu’ils soient.')}
  <section class="bloc">${coteJardin('verger')}${!l.length ? `<div class="astuce"><div>${mascotte('salut', saisonDe(position(auj)))}</div><div><strong>Ton premier arbre ?</strong><p>Dis-moi lequel et quand tu l'as planté. Je m'occupe du calendrier.</p></div></div>` : `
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

const pageReglages = () => `${entete('Réglages', 'Tes données restent sur cet appareil.', 'montre')}
  <section class="bloc">
    <div class="carte"><h2>Ma ville</h2><p class="petit">${potager.lieu ? `Météo de <strong>${esc(potager.lieu.nom)}</strong>.` : 'Pour la météo, le gel et l’arrosage.'} Seule une position approximative est envoyée au service météo.</p>
      <form id="ville" class="ligne"><input name="nom" type="search" placeholder="Nom de la ville" aria-label="Nom de la ville" maxlength="80" /><button class="btn fort">Chercher</button></form>
      <div id="lieux"></div>${potager.lieu ? '<button class="btn clair" data-act="oublier-lieu">Ne plus utiliser la météo</button>' : ''}</div>
    <div class="carte"><h2>Ce que j'utilise</h2><p class="petit">Masque ce qui ne te sert pas. Rien n'est effacé.</p><label class="coche"><input type="checkbox" id="verger"${potager.reglages.verger ? ' checked' : ''} /> Mon verger</label><label class="coche"><input type="checkbox" id="avec-graines"${potager.reglages.graines ? ' checked' : ''} /> Mes graines</label><label class="coche"><input type="checkbox" id="avec-godets"${potager.reglages.godets ? ' checked' : ''} /> Mes semis en godets</label></div>
    <div class="carte"><h2>Confort</h2><label class="coche"><input type="checkbox" id="anime"${potager.reglages.anime ? ' checked' : ''} /> Animer le ciel et la météo</label><label class="coche"><input type="checkbox" id="astuces"${potager.reglages.astuces ? ' checked' : ''} /> Me proposer des semis échelonnés</label></div>
    <div class="carte"><h2>Mes données</h2><p class="petit">Garde une copie de tout ton potager dans Fichiers ou iCloud Drive : si l'app est supprimée, ses données le sont aussi.${potager.sauveLe ? ` Dernière sauvegarde : ${enClair(potager.sauveLe, true)}.` : ''}</p><label class="coche"><input type="checkbox" id="rappel"${potager.reglages.rappel ? ' checked' : ''} /> Me le rappeler toutes les deux semaines</label>
      <div class="actions"><button class="btn fort" data-act="exporter">Exporter mes données</button><button class="btn clair" data-act="importer">Importer un fichier</button></div><p class="petit suite">Importer remplace tout par le contenu du fichier.</p><input type="file" id="fichier" accept=".json,application/json" hidden /></div>
    <div class="carte"><h2>Aide</h2><div class="actions"><button class="btn clair" data-act="tuto">Revoir la visite</button><button class="btn clair" data-act="onglet" data-id="idees">Proposer une idée</button></div></div>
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

const PAGES = { accueil, potager: pagePotager, godets: pageGodets, verger: pageVerger, graines: pageGraines, plantes: pagePlantes, idees: pageIdees, reglages: pageReglages };
const ONGLETS = [
  ['accueil', 'Accueil', 'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z'],
  ['potager', 'Jardin', SVG.plan],
  null,
  ['graines', 'Graines', SVG.sachet],
  ['plantes', 'Plantes', SVG.pousse],
];

function afficher() {
  $('#page').innerHTML = PAGES[onglet]();
  typographie($('#page'));
  const actuel = { verger: 'potager', godets: 'potager', idees: 'accueil', reglages: 'accueil' }[onglet] ?? onglet;
  const nav = ONGLETS.filter((o) => o?.[0] !== 'graines' || potager.reglages.graines);
  if ($('#nav').childElementCount !== nav.length) $('#nav').innerHTML = nav.map((o) => (o ? `<button data-act="onglet" data-id="${o[0]}">${icone(o[2])}${o[1]}</button>` : `<button class="plus" data-act="plus" aria-label="Ajouter">${icone('M12 5v14M5 12h14')}</button>`)).join('');
  for (const b of $('#nav').children) b.dataset.id === actuel ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  aRafraichir = false;
  gestes();
  gesteGodets();
  veille.disconnect();
  if ($('#dessin')) veille.observe($('#dessin'));
  centrer($('#page'));
  majTemps();
}
function aller(o) {
  onglet = o;
  vu = auj;
  afficher();
  scrollTo(0, 0);
  const p = $('#page');
  p.classList.remove('entre');
  void p.offsetWidth; // relance l'animation
  p.classList.add('entre');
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
  feuille.innerHTML = `<div class="ligne poignee"><h2 id="feuille-titre">${titre}</h2><button class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>${contenu}`;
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
    ${a ? `<ol class="etapes">${ETAPES.map((n, i) => `<li class="${i < a.etape ? 'passee' : i === a.etape ? 'ici' : ''}"${i === a.etape ? ' aria-current="step"' : ''}>${i || p.mode === 'semis' ? n : 'Plantation'}</li>`).join('')}</ol><button class="btn clair" data-act="corriger" data-id="${p.id}">${p.releve ? 'Stade corrigé : le changer' : 'Ce n’est pas le bon stade ?'}</button>` : ''}
    ${p.recolteLe ? '' : `<button class="btn fort large" data-act="${p.fait ? 'recolte' : 'fait'}" data-id="${p.id}">${p.fait ? "J'ai récolté" : "C'est fait aujourd'hui"}</button>`}
    <div class="outils">${p.recolteLe ? b('annuler-recolte', 'Annuler', 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6') : `${b('modifier', 'Modifier', 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4')}${b('deplacer', 'Déplacer', 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3')}${b('dupliquer', 'Dupliquer', 'M9 9h11v11H9zM15 9V4H4v11h5')}`}${p.recolteLe ? b('recolte', 'Quantité', 'M4 9h16l-2 11H6zM8 9a4 4 0 0 1 8 0') : ''}${b('retirer', 'Retirer', 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', 'danger')}</div>
    ${p.recolteLe ? '' : listeAvis(avis(potager, p, auj))}
    <dl class="infos"><dt>${p.mode === 'semis' ? 'Semis' : 'Plantation'}</dt><dd>${enClair(p.date, true)}</dd><dt>${p.recolteLe ? 'Récolte' : 'Récolte estimée'}</dt><dd>${recolte}</dd>${p.godet ? `<dt>Semé en godets</dt><dd>${enClair(p.godet, true)}</dd>` : ''}${p.note ? `<dt>Note</dt><dd>${esc(p.note)}</dd>` : ''}<dt>Place</dt><dd>${place(p)}${nomJardin(p) ? `, ${esc(nomJardin(p))}` : ''}</dd>${h.length ? `<dt>Avant, ici</dt><dd>${esc(h.slice(0, 5).map((q) => `${espece(q.espece).nom} (${q.date.slice(0, 4)})`).join(', '))}</dd>` : ''}</dl>
    ${p.recoltes?.length ? `<h3 class="sous-titre">Récoltes</h3>${p.recoltes.map((x, i) => `<div class="ligne carnet"><div><strong>${x.n === null ? 'Sans quantité' : quantite(x.n, x.u)}</strong><div class="petit">${enClair(x.date, true)}</div></div><button class="fermer" data-act="oter-recolte" data-id="${p.id}" data-n="${i}" aria-label="Effacer cette récolte">×</button></div>`).join('')}` : ''}
    ${reperesVariete(infoVariete(p.espece, p.variete), true)}
    ${!r.pret && !p.recolteLe ? '<p class="petit">Je n’ai pas de durée fiable pour ce départ. Tu peux noter celle de ton sachet avec « Modifier ».</p>' : ''}
    <details class="carte plis"><summary>Conseils : ${esc(e.nom.toLowerCase())}</summary>${conseils(e)}</details>`);
}

function formRecolte(p) {
  const u = [...potager.plantations].reverse().find((x) => x.espece === p.espece && x.recoltes?.length)?.recoltes.at(-1).u ?? 'kg';
  ouvrir(`Récolter : ${esc(nomDe(p))}`, `<form id="recolte" novalidate data-id="${p.id}"><div class="bravo">${imageLegume(espece(p.espece).dessin, 'saute')}</div>
    <div class="deux"><label>Quantité (facultatif)<input name="n" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="1,5" /></label><label>Unité<select name="u">${options(UNITES.map((x) => [x, x]), u)}</select></label></div>
    <label>Date<input type="date" name="date" value="${p.recolteLe ?? versIso(auj)}" max="${versIso(auj)}" /></label><p class="erreur" role="alert"></p>
    ${p.recolteLe ? '<button class="btn fort large" value="encore">Enregistrer</button>' : '<button class="btn fort large" value="fini">C’est fini, tout est récolté</button><button class="btn clair large" value="encore">Il en reste à récolter</button>'}</form>`);
}
const formStade = (p) => ouvrir('Où en est ta plante ?', `<p class="petit">Choisis ce que tu vois aujourd'hui. La date de récolte sera recalculée.</p><div class="stades">${ETAPES.map((n, i) => `<button class="culture" data-act="stade" data-id="${p.id}" data-n="${i}" aria-pressed="${avancement(p, auj)?.etape === i}"><svg viewBox="-26 -46 52 56" aria-hidden="true">${image(espece(p.espece).port, PARTS[i])}</svg><strong>${i || p.mode === 'semis' ? n : 'Plantation'}</strong></button>`).join('')}</div>${p.releve ? `<div class="actions"><button class="btn clair" data-act="stade" data-id="${p.id}">Revenir à l'estimation</button></div>` : ''}`);

/** Variétés à toucher : d'abord celles déjà utilisées, puis celles dont je connais les mois, puis les autres. */
function pucesVarietes(id, saisie) {
  const q = simple(saisie);
  const miennes = [...parUrgence(potager.graines), ...potager.plantations, ...potager.arbres].filter((g) => (g.nom === undefined ? g.espece : refArbre(g).base ?? g.espece) === id).map((g) => g.variete);
  const l = [...new Map([...miennes, ...(espece(id)?.varietes ?? []).map((v) => v[0]), ...varietesDe(id).map((v) => v.nom)].filter(Boolean).map((n) => [simple(n), n]).reverse()).values()].reverse();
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
  const e = espece(z.espece ?? 'laitue'), lot = !p && plan.repiquage ? trouver(plan.repiquage.lot, 'godets') : null;
  const v = p ?? { espece: e.id, variete: z.variete ?? '', mode: z.mode ?? (e.exterieur || !e.plantation ? 'semis' : 'plant'), date: z.date ?? versIso(auj), duree: z.duree ?? null };
  ouvrir(p ? 'Modifier' : place({ ...zoneForm, jardin: potager.actif }), `<form id="culture" novalidate data-id="${p?.id ?? ''}">
    <div id="apercu-culture"></div>
    ${lot ? `<p class="phrase">${esc(nomDe(lot))}, ${pluriel(plan.repiquage.cases.length, 'godet')}</p><input type="hidden" name="espece" value="${v.espece}" /><input type="hidden" name="mode" value="plant" />` : `<div class="ligne"><h3>Plante</h3><button type="button" class="btn clair" data-act="autre-plante">Tout voir</button></div>
    ${ruban('espece', v.espece)}
    <div class="departs" role="radiogroup" aria-label="Départ">${[['semis', 'Je sème', 'des graines', 0.06], ['plant', 'Je plante', 'un plant, une bulbille', 0.45]].map(([k, n, x, g]) => `<label><input type="radio" name="mode" value="${k}"${k === v.mode ? ' checked' : ''} /><span><svg viewBox="-20 -26 40 34" aria-hidden="true"><path d="M-18 1Q0 -5 18 1V7H-18Z" fill="#6b4026"/>${k === 'semis' ? '<ellipse cx="-7" cy="-8" rx="3" ry="4" fill="#e2a45c"/><ellipse cx="1" cy="-14" rx="3" ry="4" fill="#e2a45c"/><ellipse cx="8" cy="-7" rx="3" ry="4" fill="#c07f3b"/>' : image('laitue', g)}</svg><b>${n}</b>${x}</span></label>`).join('')}</div>`}
    <div class="jours" role="group" aria-label="Date">${[[-1, 'Hier'], [0, "Aujourd'hui"], ...(lot ? [] : [[7, 'Dans 7 jours']])].map(([k, n]) => `<button type="button" data-act="jour" data-date="${versIso(auj + k)}">${n}</button>`).join('')}</div>
    <label>Date<input type="date" name="date" value="${v.date}" /></label>
    <label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" value="${esc(v.variete)}" /></label><div class="puces choix-variete"></div>
    <details class="plis"${v.duree ? ' open' : ''}><summary>Durée de ton sachet (facultatif)</summary>
    <label>Jours avant récolte<input name="duree" type="number" inputmode="numeric" min="1" max="730" value="${v.duree ?? ''}" /></label></details>
    <details class="plis"${v.note ? ' open' : ''}><summary>Une note (facultatif)</summary><label>Ta note<textarea name="note" rows="2" maxlength="300">${esc(v.note ?? '')}</textarea></label></details>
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
  // le stade noté ne vaut que pour la même plante, partie le même jour
  const meme = ancien?.releve && ancien.espece === f.espece.value && ancien.date === f.date.value && ancien.mode === f.mode.value && ancien.duree === n;
  const lot = !ancien && plan.repiquage && trouver(plan.repiquage.lot, 'godets'), note = f.note.value.trim(), godet = ancien?.godet ?? lot?.date;
  const plus = { ...(note ? { note } : {}), ...(godet ? { godet } : {}), ...(ancien?.recoltes ? { recoltes: ancien.recoltes } : {}), ...(meme ? { releve: ancien.releve } : {}) };
  return { ...plus, id: ancien?.id ?? '', espece: f.espece.value, variete: f.variete.value.trim(), ...zoneForm, jardin: ancien?.jardin ?? potager.actif, mode: f.mode.value, date: f.date.value, fait: !futur && (ancien ? ancien.fait : true), duree: n, recolteLe: null };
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
  $('#indice').innerHTML = `<p class="petit">${r?.pret ? `Récolte vers le <strong>${enClair(versIso(r.pret), true)}</strong>, d'après ${p.releve ? 'le stade que tu as noté' : p.duree ? 'ta durée' : dateSelonVariete(p, auj) ? 'les mois de ta variété' : 'mes repères'}.` : 'Je n’ai pas de durée fiable pour ce départ. Note celle de ton sachet ci-dessus pour obtenir une date de récolte.'}</p>${potager.reglages.graines && (p.mode === 'semis' || BULBES.includes(p.espece)) ? monSachet(p) : ''}${reperesVariete(infoVariete(p.espece, p.variete))}${feu ? `<p class="feu ${feu.ok ? 'oui' : 'non'}">${feu.texte}</p>` : ''}${ok ? listeAvis(avis(potager, p, auj)) : ''}`;
  typographie($('#indice'));
}
/** Le sachet à ouvrir en premier pour ce semis : celui dont la date limite est la plus proche. */
function monSachet(p) {
  const l = parUrgence(potager.graines.filter((s) => enReserve(s) && s.espece === p.espece && (!p.variete || simple(s.variete) === simple(p.variete))));
  if (!l.length) return '';
  const an = dateValide(p.date) ? +p.date.slice(0, 4) : annee(); // l'année du semis, pas forcément celle d'aujourd'hui
  const s = l.find((x) => limite(x, an) !== 'passe') ?? l[0], t = limite(s, an);
  return `<p class="feu ${t === 'passe' ? 'non' : 'oui'}">Ton sachet${s.variete ? ` « ${esc(s.variete)} »` : ''}${t === 'passe' ? (an > annee() ? ` sera périmé : il est à semer avant fin ${s.annee}` : ` est périmé depuis ${s.annee}`) : t === 'cette' ? (an > annee() ? ` sera à finir en ${s.annee}` : ' est à finir cette année') : t ? ` est bon jusqu'en ${s.annee}` : ' est en stock'}${s.place ? `. Il est rangé ici : ${esc(placeDe(s))}` : ''}.</p>`;
}
function validerCulture(f) {
  const erreur = (t) => (f.querySelector('.erreur').textContent = t);
  const p = lireFormulaire(f);
  if (!dateValide(p.date)) return erreur('Choisis une date.');
  if (Math.abs(versNumero(p.date) - auj) > 3660) return erreur("Vérifie l'année : cette date est à plus de dix ans.");
  if (f.duree.validity.badInput || (p.duree !== null && !(Number.isInteger(p.duree) && p.duree > 0 && p.duree <= 730))) { f.querySelector('.plis').open = true; return erreur('La durée doit être un nombre de jours entre 1 et 730.'); }
  const source = !p.id && plan.repiquage;
  if (source && !p.fait) return erreur('Un repiquage se note le jour même. Reviens à cette date, les godets restent dans ta plaque.');
  if (source && p.date < trouver(source.lot, 'godets').date) return erreur(`Ces godets ont été semés le ${enClair(trouver(source.lot, 'godets').date, true)} : le repiquage vient après.`);
  const gene = conflit(potager, p, auj);
  if (gene) return erreur(`Place déjà prise par : ${nomDe(gene)}. Change la date, ou trace ailleurs.`);
  const neuf = !p.id;
  if (neuf) p.id = nouvelId('p');
  const e = espece(p.espece);
  plan.date = null;
  plan.variete = '';
  plan.espece = p.espece;
  const suite = mettre('plantations', p);
  // les godets repiqués quittent la plaque en même temps que la culture arrive au potager
  if (source) { const lot = trouver(source.lot, 'godets'); Object.assign(suite, lot && vider(suite, lot.plaque, source.cases)); verrouiller(); plan.espece = p.espece; }
  if (!sauver(suite, neuf ? '' : 'Modifié.')) return;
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

/** s : sachet à modifier ou de départ, sans id s'il est nouveau. */
function formGraine(s) {
  const e = espece(s.espece), a = annee(), ans = [...new Set([...(s.annee ? [s.annee] : []), ...Array.from({ length: 11 }, (_, i) => a - 2 + i)])].sort();
  const place = s.place ? `${s.place.etagere}|${s.place.n}` : '';
  ouvrir(s.id ? 'Ce sachet' : 'Ajouter des graines', `<form id="graine" data-id="${s.id ?? ''}">${scenette(e, 0.06)}<input type="hidden" name="espece" value="${s.espece}" /><div class="ligne"><h3>${esc(e.nom)}</h3>${s.id ? '' : '<button type="button" class="btn clair" data-act="graine">Changer</button>'}</div><label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" value="${esc(s.variete ?? '')}" /></label><div class="puces choix-variete">${pucesVarietes(s.espece, s.variete ?? '')}</div>
    <div class="deux"><label>Stock<select name="stock">${options(STOCKS, s.stock === 'achat' ? 'ok' : s.stock ?? 'ok')}</select></label><label>À semer avant fin<select name="annee">${options([['', 'Pas notée'], ...ans.map((x) => [x, x])], s.annee ?? '')}</select></label></div>
    ${potager.etageres.length ? `<label>Rangé dans<select name="place"><option value="">Pas rangé</option>${potager.etageres.map((x) => `<optgroup label="${esc(x.nom)}">${options(Array.from({ length: x.cols * x.lignes }, (_, n) => [`${x.id}|${n}`, `Case ${nomCase(x, n)}`]), place)}</optgroup>`).join('')}</select></label>` : ''}
    <button class="btn fort large">Enregistrer</button></form>${s.id ? `<div class="actions"><button class="btn danger" data-act="oter-graine" data-id="${s.id}">Retirer ce sachet</button></div>` : ''}`);
}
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
    const pots = f.dataset.type === 'balcon', seul = potager.jardins[0];
    const j = pots ? nouveauBalcon(nouvelId('j'), nom, cols, lignes) : nouveauJardin(nouvelId('j'), nom, f.modele.value, cols, lignes);
    // le potager d'exemple, jamais touché, laisse sa place à un premier balcon
    const exemple = pots && !plusieurs() && !potager.plantations.length && !balcon(seul) && seul.nom === 'Mon potager' && seul.cols === 16 && seul.terre.join() === MODELES.u[1].join();
    Object.assign(plan, { mode: pots ? 'bacs' : 'dessiner', avant: null, main: false, pose: null, bacPose: null });
    if (sauver({ ...potager, jardins: exemple ? [j] : [...potager.jardins, j], actif: j.id }, pots ? 'Balcon créé.' : 'Potager créé.')) { feuille.close(); aller('potager'); }
  },
  culture: validerCulture,
  'plaque-form': (f) => {
    const nom = f.nom.value.trim(), lieu = f.lieu.value.trim(), cols = Number(f.cols.value), lignes = Number(f.lignes.value), id = f.dataset.id || nouvelId('t');
    if (!nom) return;
    const g = f.dataset.id ? retaillerPlaque(potager, id, cols, lignes) : { ...potager, plaques: [...potager.plaques, { id, nom, cols, lignes, lieu }] };
    if (!g) return void (f.querySelector('.erreur').textContent = 'Des godets occupés disparaîtraient. Vide-les d’abord.');
    Object.assign(semis, { plaque: id, choisis: new Set() });
    if (sauver({ ...g, plaques: g.plaques.map((p) => (p.id === id ? { ...p, nom, lieu } : p)) }, f.dataset.id ? 'Enregistré.' : 'Plaque créée.')) { feuille.close(); if (onglet !== 'godets') { verrouiller(); aller('godets'); } }
  },
  godets: (f) => {
    const v = lireGodets(f), erreur = (t) => void (f.querySelector('.erreur').textContent = t);
    if (!dateValide(v.date)) return erreur('Choisis une date.');
    if (Math.abs(versNumero(v.date) - auj) > 3660) return erreur("Vérifie l'année : cette date est à plus de dix ans.");
    const futur = versNumero(v.date) > auj, ancien = trouver(v.id, 'godets');
    if (ancien && futur && bilan(ancien).leves) return erreur('Des plants ont déjà levé : la date ne peut pas être à venir.');
    const lot = { id: ancien?.id ?? nouvelId('s'), plaque: ancien?.plaque ?? plaqueVue().id, espece: v.espece, variete: v.variete, date: v.date, fait: !futur && (ancien ? ancien.fait : true) };
    const g = ancien ? mettre('godets', { ...ancien, ...lot }) : semer(potager, lot, v.cases);
    if (!g) return erreur('Un de ces godets est déjà occupé.');
    semis.choisis = new Set();
    plan.espece = v.espece;
    fermerSi(sauver(g, ancien ? 'Enregistré.' : lot.fait ? `${pluriel(v.cases.length, 'godet')} semé${v.cases.length > 1 ? 's' : ''} !` : 'C’est prévu.'));
  },
  recolte: (f, b) => {
    const p = trouver(f.dataset.id), s = f.n.value.trim().replace(',', '.').replace(/\s/g, ''), n = s ? Number(s) : null, fini = b?.value !== 'encore', erreur = (t) => void (f.querySelector('.erreur').textContent = t);
    if (n !== null && !(n > 0 && n < 1e6)) return erreur('La quantité doit être un nombre, par exemple 1,5.');
    if (!dateValide(f.date.value) || versNumero(f.date.value) > auj) return erreur('Choisis une date, aujourd’hui au plus tard.');
    if (f.date.value < p.date) return erreur(`Cette culture a commencé le ${enClair(p.date, true)}.`);
    if (p.recolteLe && n === null) return erreur('Indique une quantité.');
    const garde = n !== null || !fini; // une fin de culture sans quantité n'ajoute pas de ligne
    const q = { ...p, recolteLe: p.recolteLe ?? (fini ? f.date.value : null), ...(garde ? { recoltes: [...(p.recoltes ?? []), { date: f.date.value, n, u: f.u.value }].sort((x, y) => x.date.localeCompare(y.date)) } : {}) };
    fermerSi(sauver(mettre('plantations', q), 'Bonne récolte !'));
  },
  graine: (f) => {
    const [etagere, n] = (f.place?.value ?? '').split('|'), ancien = trouver(f.dataset.id, 'graines');
    const s = { id: ancien?.id ?? nouvelId('g'), espece: f.espece.value, variete: f.variete.value.trim(), stock: f.stock.value, annee: Number(f.annee.value) || null, place: etagere ? { etagere, n: Number(n) } : null };
    if (sauver(mettre('graines', s), ancien ? 'Enregistré.' : 'Graines ajoutées.')) { feuille.close(); if (!ancien || filtre.vue === 'achats') { filtre.vue = 'sachets'; aller('graines'); } }
  },
  casier: (f) => {
    const noms = { ...potager.etageres.find((e) => e.id === f.dataset.id).noms }, nom = f.nom.value.trim();
    if (nom) noms[f.dataset.n] = nom; else delete noms[f.dataset.n];
    fermerSi(sauver({ ...potager, etageres: potager.etageres.map((e) => (e.id === f.dataset.id ? { ...e, noms } : e)) }, 'Enregistré.'));
  },
  etagere: (f) => {
    const nom = f.nom.value.trim(), cols = Number(f.cols.value), lignes = Number(f.lignes.value);
    if (!nom) return;
    const id = f.dataset.id || nouvelId('r');
    const g = f.dataset.id ? retailler(potager, id, cols, lignes) : { ...potager, etageres: [...potager.etageres, { id, nom, cols, lignes, noms: {} }] };
    if (!g) return void (f.querySelector('.erreur').textContent = 'Des sachets sont rangés dans les cases à enlever. Déplace-les d’abord.');
    filtre.etagere = id;
    fermerSi(sauver({ ...g, etageres: g.etageres.map((e) => (e.id === id ? { ...e, nom } : e)) }, 'Enregistré.'));
  },
  bac: (f) => {
    const v = f.prof.value.trim(), prof = v ? Number(v) : null;
    if (f.prof.validity.badInput || (prof !== null && !(Number.isInteger(prof) && prof > 0 && prof <= 200))) return void (f.querySelector('.erreur').textContent = 'La profondeur doit être un nombre de centimètres, entre 1 et 200.');
    const b = ici().bacs.find((x) => x.id === f.dataset.id);
    fermerSi(sauver(poserBac(potager, { ...b, nom: f.nom.value.trim() || b.nom, prof }), 'Enregistré.'));
  },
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
const verrouiller = () => (filtre.aRanger = null, Object.assign(plan, { mode: 'lire', pose: null, bacPose: null, date: null, avant: null, main: false, repiquage: null }));
const poser = (id, copie) => { feuille.close(); voirJardin(trouver(id).jardin); plan.main = false; plan.pose = { p: trouver(id), copie }; aller('potager'); };

function noterAchat(espece, variete) {
  if (potager.graines.some((s) => s.stock === 'achat' && s.espece === espece && simple(s.variete) === simple(variete))) { dire('Déjà sur ta liste d’achats.'); return true; }
  return sauver(mettre('graines', { id: nouvelId('g'), espece, variete, stock: 'achat', annee: null, place: null }), 'Ajouté à ta liste d’achats.');
}
const apercevoirPlaque = (f) => {
  const c = Number(f.cols.value), l = Number(f.lignes.value);
  $('#apercu-plaque').innerHTML = apercuPlaque(c, l);
  for (const b of f.querySelectorAll('[data-act=format-plaque]')) b.setAttribute('aria-pressed', Number(b.dataset.cols) === c && Number(b.dataset.lignes) === l);
};
function marquerChoisis(de, vers, texte) {
  const p = plaqueVue(), la = contenu(potager, p.id), l = [...semis.choisis].filter((n) => la.get(n)?.etat === de);
  semis.choisis = new Set();
  sauver(marquer(potager, p.id, l, vers), texte);
}
const ACTIONS = {
  onglet: ({ id }) => { verrouiller(); if (!['graines', 'plantes'].includes(id) || id !== onglet) Object.assign(filtre, { texte: '', mois: false }); aller(id); },
  'modifier-plan': () => { plan.mode = 'planter'; afficher(); },
  'enregistrer-plan': () => { verrouiller(); if (sauver(potager, 'Potager enregistré.')) aller('potager'); },
  retour: () => { vu = auj; $('#temps').value = auj; majTemps(); },
  plus: () => {
    const b = (act, d, nom, info, c = '') => `<button class="tuile ${c}" data-act="${act}"><span>${icone(d)}</span><div>${nom}<small>${info}</small></div></button>`, r = potager.reglages;
    ouvrir('Ajouter', `<div class="menu">${b('planter', SVG.pousse, 'Un semis ou une plantation', 'Au potager ou sur le balcon', 'premiere')}${r.godets ? b('vers-godets', SVG.godets, 'Un semis en godets', 'À repiquer plus tard') : ''}${r.graines ? b('graine', SVG.sachet, 'Un sachet de graines', 'Pour suivre ton stock') : ''}${r.verger ? b('arbre', SVG.arbre, 'Un arbre fruitier', 'Taille, floraison et récolte') : ''}${b('nouveau-jardin', SVG.plan, 'Un potager ou un balcon', 'Un nouvel espace à dessiner')}</div>`);
  },
  planter: () => { feuille.close(); verrouiller(); plan.mode = 'planter'; aller('potager'); },
  dessiner: () => { plan.mode = balcon() ? 'bacs' : 'dessiner'; aller('potager'); },
  'commencer-balcon': () => formJardin(null, 'balcon'),
  nouveau: ({ id }) => formJardin(null, id),
  tourner: () => { plan.tourne = !plan.tourne; afficher(); },
  'bouger-bac': ({ id }) => { feuille.close(); plan.bacPose = id; afficher(); },
  'annuler-bac': () => { plan.bacPose = null; afficher(); },
  'oter-bac': ({ id }) => {
    const g = oterBac(potager, id);
    feuille.close();
    if (!g) return dire('Une culture y pousse encore. Déplace-la ou retire-la d’abord.');
    sauver(g, 'Retiré.');
  },
  favori: ({ id }) => { const a = potager.favoris.includes(id); if (sauver({ ...potager, favoris: a ? potager.favoris.filter((x) => x !== id) : [...potager.favoris, id] }, a ? 'Retiré des favoris.' : 'Ajouté à tes favoris !')) fichePlante(espece(id)); },
  prevoir: ({ id }) => sauver({ ...potager, reglages: { ...potager.reglages, prevoir: id } }),
  'voir-bientot': () => { Object.assign(filtre, { mois: false, favoris: false, bientot: potager.favoris.length > 0 || potager.reglages.prevoir !== 'favoris', cat: '', texte: '' }); aller('plantes'); },
  acheter: ({ id }) => noterAchat(id, ''),
  achat: () => catalogue('Que faut-il acheter ?', (id, variete) => fermerSi(noterAchat(id, variete))),
  racheter: ({ id }) => sauver(mettre('graines', { ...trouver(id, 'graines'), stock: 'achat', annee: null }), 'Ajouté à ta liste d’achats.'),
  achete: ({ id }) => formGraine(trouver(id, 'graines')),
  sachet: ({ id }) => formGraine(trouver(id, 'graines')),
  etagere: ({ id }) => formEtagere(potager.etageres.find((e) => e.id === id)),
  'voir-etagere': ({ id }) => { filtre.etagere = id; afficher(); },
  ranger: ({ id }) => { feuille.close(); filtre.aRanger = filtre.aRanger === id ? null : id; afficher(); },
  'annuler-rangement': () => { filtre.aRanger = null; afficher(); },
  casier: ({ n }) => {
    const e = etagereVue(), s = trouver(filtre.aRanger, 'graines');
    if (!s) return ficheCase(e, Number(n));
    filtre.aRanger = null;
    sauver(mettre('graines', { ...s, place: { etagere: e.id, n: Number(n) } }), 'Rangé !');
  },
  'graine-ici': ({ id, n }) => catalogue('Quelles graines ?', (espece, variete) => formGraine({ espece, variete, place: { etagere: id, n: Number(n) } })),
  'oter-etagere': async ({ id }) => {
    if (!await demander('Supprimer ce rangement ? Tes sachets sont gardés, mais ne seront plus rangés.')) return;
    filtre.etagere = null;
    fermerSi(supprimer({ ...potager, etageres: potager.etageres.filter((e) => e.id !== id), graines: potager.graines.map((s) => (s.place?.etagere === id ? { ...s, place: null } : s)) }, 'Rangement supprimé.'));
  },
  filtre: ({ id }) => { filtre[id] = !filtre[id]; afficher(); },
  mode: ({ id }) => { plan.mode = id; plan.date = null; plan.bacPose = null; afficher(); },
  forme: ({ id }) => { plan.forme = id; afficher(); },
  defaire: () => { const t = plan.avant; if (t) changerTerre(t, 'Geste annulé.'); },
  photo: () => $('#photo').click(),
  'oter-photo': () => { URL.revokeObjectURL(plan.photos[potager.actif]); delete plan.photos[potager.actif]; afficher(); dire('Photo retirée.'); },
  zoom: ({ id }) => zoomer(Number(id)),
  main: () => { plan.main = !plan.main; afficher(); },
  ajuster: ({ id, n }) => {
    const g = ajuster(potager, id, Number(n));
    if (g === 'taille') return dire(n > 0 ? 'C’est la taille maximale : 48 cases.' : `C’est la taille minimale : ${mini(ici())} cases.`);
    if (g === 'occupe') return dire(balcon() ? 'Il y a un pot de ce côté.' : 'Il y a de la terre ou des cultures de ce côté.');
    plan.avant = null;
    delete plan.vues[potager.actif];
    sauver(g);
  },
  'voir-jardin': ({ id }) => voirJardin(id),
  'nouveau-jardin': choisirLieu,
  jardin: () => formJardin(ici()),
  'oter-jardin': async ({ id }) => {
    const j = jardin(potager, id), n = potager.plantations.filter((p) => p.jardin === id).length;
    if (!await demander(`Supprimer « ${j.nom} »${n ? ` et ses ${pluriel(n, 'culture')}` : ''} ?`)) return;
    const jardins = potager.jardins.filter((x) => x.id !== id);
    verrouiller();
    fermerSi(supprimer({ ...potager, jardins, actif: jardins[0].id, plantations: potager.plantations.filter((p) => p.jardin !== id) }, 'Potager supprimé.'));
  },
  'annuler-pose': () => { plan.pose = null; afficher(); },
  deplacer: ({ id }) => poser(id, false),
  dupliquer: ({ id }) => poser(id, true),
  fiche: ({ id }) => fiche(trouver(id)),
  modifier: ({ id }) => formulaire(trouver(id)),
  fermer: () => feuille.close(),
  jour: ({ date }) => { const f = $('#culture') ?? $('#godets'); f.date.value = date; f.id === 'godets' ? indiceGodets() : indice(); },
  fait: ({ id }) => {
    const p = { ...trouver(id), fait: true, date: versIso(auj) };
    const gene = conflit(potager, p, auj);
    if (gene) { feuille.close(); return dire(`La place est encore prise par : ${nomDe(gene)}.`); }
    fermerSi(sauver(mettre('plantations', p), "C'est noté !"));
  },
  recolte: ({ id }) => formRecolte(trouver(id)),
  'oter-recolte': ({ id, n }) => {
    const p = trouver(id), recoltes = p.recoltes.filter((_, i) => i !== Number(n));
    if (sauver(mettre('plantations', { ...p, recoltes }), 'Effacé.')) fiche(trouver(id));
  },
  corriger: ({ id }) => formStade(trouver(id)),
  stade: ({ id, n }) => {
    const { releve, ...p } = trouver(id), q = n === undefined ? p : { ...p, releve: { date: versIso(auj), etape: Number(n) } };
    const gene = conflit(potager, q, auj);
    if (sauver(mettre('plantations', q), gene ? `Noté. Attention, la place est prévue ensuite pour : ${nomDe(gene)}.` : 'C’est noté !')) fiche(trouver(id));
  },
  'tri-frise': ({ id }) => { triFrise = id; const garde = vu; afficher(); vu = garde; $('#temps').value = vu; majTemps(); },
  'voir-alerte': () => $('.alerte').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }),
  'plus-tard': () => sauver({ ...potager, rappelLe: versIso(auj + 7) }, 'Je t’en reparle dans une semaine.'),
  'vers-godets': () => { feuille.close(); verrouiller(); aller('godets'); if (!potager.plaques.length) formPlaque(); },
  plaque: ({ id }) => formPlaque(id && trouver(id, 'plaques')),
  'voir-plaque': ({ id }) => { Object.assign(semis, { plaque: id, choisis: new Set() }); afficher(); },
  'format-plaque': ({ cols, lignes }, b) => { const f = $('#plaque-form'); f.cols.value = cols; f.lignes.value = lignes; apercevoirPlaque(f); },
  'oter-plaque': async ({ id }) => {
    const n = contenu(potager, id).size;
    if (await demander(`Supprimer « ${trouver(id, 'plaques').nom} »${n ? ` et ses ${pluriel(n, 'godet')} occupé${n > 1 ? 's' : ''}` : ''} ?`)) fermerSi(supprimer(oterPlaque(potager, id), 'Plaque supprimée.'));
  },
  'godets-tous': () => { const p = plaqueVue(); semis.choisis = new Set(Array.from({ length: p.cols * p.lignes }, (_, n) => n)); majChoisis(); },
  'godets-aucun': () => { semis.choisis = new Set(); majChoisis(); },
  'godets-semer': () => { const la = contenu(potager, plaqueVue().id); formGodets({ cases: [...semis.choisis].filter((n) => !la.has(n) || la.get(n).etat === 'rate').sort((a, b) => a - b), espece: espece(plan.espece).cat === 'arbre' ? 'laitue' : plan.espece, variete: '', date: versIso(auj) }); },
  'godets-leve': () => marquerChoisis('seme', 'leve', 'Ça pousse !'),
  'godets-rate': () => marquerChoisis('seme', 'rate', 'Noté. Ces godets peuvent resservir.'),
  'godets-seme': () => marquerChoisis('leve', 'seme', 'C’est noté.'),
  'godets-vider': () => { const c = [...semis.choisis]; semis.choisis = new Set(); supprimer(vider(potager, plaqueVue().id, c), 'Godets vidés.'); },
  'godets-repiquer': () => {
    const la = contenu(potager, plaqueVue().id), l = [...semis.choisis].filter((n) => la.get(n)?.lot.fait && la.get(n).etat === 'leve'), ids = new Set(l.map((n) => la.get(n).lot.id));
    if (ids.size > 1) return dire('Choisis les godets d’une seule plante à la fois.');
    repiquer([...ids][0], l);
  },
  'godets-plante': () => { const v = lireGodets($('#godets')); catalogue('Que sèmes-tu ?', (id, variete) => formGodets({ ...v, espece: id, variete: variete || (id === v.espece ? v.variete : '') }), true); },
  lot: ({ id }) => ficheLot(trouver(id, 'godets')),
  'semer-fait': ({ id }) => fermerSi(sauver(mettre('godets', { ...trouver(id, 'godets'), fait: true, date: versIso(auj) }), 'C’est noté !')),
  'lot-leve': ({ id }) => { const l = trouver(id, 'godets'); fermerSi(sauver(marquer(potager, l.plaque, numeros(l, 'seme'), 'leve'), 'Ça pousse !')); },
  'lot-repiquer': ({ id }) => repiquer(id, numeros(trouver(id, 'godets'), 'leve')),
  'lot-choisir': ({ id }) => { const l = trouver(id, 'godets'); feuille.close(); Object.assign(semis, { plaque: l.plaque, choisis: new Set(numeros(l)) }); if (onglet === 'godets') afficher(); else { verrouiller(); aller('godets'); } $('#plaque').scrollIntoView({ block: 'center' }); },
  'lot-modifier': ({ id }) => { const l = trouver(id, 'godets'); formGodets({ ...l, cases: numeros(l) }); },
  'lot-retirer': async ({ id }) => { const l = trouver(id, 'godets'); if (await demander(`Retirer « ${nomDe(l)} » de la plaque ?`, 'Retirer')) fermerSi(supprimer(oter('godets', id), 'Retiré.')); },
  'annuler-repiquage': () => { verrouiller(); aller('godets'); },
  'annuler-recolte': ({ id }) => {
    const p = { ...trouver(id), recolteLe: null };
    const gene = conflit(potager, p, auj);
    feuille.close();
    if (gene) return dire(`La place est maintenant prise par : ${nomDe(gene)}.`);
    if (!surTerre(jardin(potager, p.jardin), p)) return dire('Il n’y a plus de terre à cet endroit.');
    sauver(mettre('plantations', p), 'Récolte annulée.');
  },
  retirer: async ({ id }) => { if (await demander(`Retirer « ${nomDe(trouver(id))} » du potager ? Si la récolte est faite, touche plutôt « J'ai récolté ».`, 'Retirer')) fermerSi(supprimer(oter('plantations', id), 'Retiré.')); },
  soin: ({ id, soin }) => noterArbre(id, soin),
  arrose: () => sauver({ ...potager, arroseLe: versIso(auj) }, 'Arrosage noté.'),
  echelon: ({ id, date }) => { feuille.close(); Object.assign(plan, { mode: 'planter', espece: id, variete: '', date, pose: null, repiquage: null }); aller('potager'); },
  'sans-astuce': () => fermerSi(sauver({ ...potager, reglages: { ...potager.reglages, astuces: false } }, 'Astuces coupées. Tu peux les rétablir dans les réglages.')),
  vue: ({ id }) => { filtre.vue = id; afficher(); },
  // sans plante choisie, on passe par la grande liste
  graine: ({ id }) => (id ? formGraine({ espece: id }) : catalogue('Quelles graines ?', (espece, variete) => formGraine({ espece, variete }))),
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
  'planter-ca': ({ id }) => { feuille.close(); verrouiller(); Object.assign(plan, { mode: 'planter', espece: id, variete: '', pose: null, date: null }); aller('potager'); },
  'arbre-ca': ({ id }) => formArbre(null, arbreDe(espece(id)).id),
  'voir-mois': () => { Object.assign(filtre, { mois: true, favoris: false, bientot: false, cat: '', texte: '' }); aller('plantes'); },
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
  'oter-graine': ({ id }) => { fermerSi(supprimer(oter('graines', id), 'Retiré.')); },
  'oter-espece': ({ id }) => {
    if (potager.plantations.some((p) => p.espece === id) || potager.graines.some((g) => g.espece === id) || potager.godets.some((g) => g.espece === id)) return dire('Cette plante est encore utilisée dans ton potager, tes godets ou tes graines.');
    if (plan.espece === id) plan.espece = 'laitue';
    fermerSi(sauver({ ...oter('especes', id), favoris: potager.favoris.filter((x) => x !== id) }, 'Retirée.'));
  },
  arbre: ({ id }) => (id ? formArbre(trouver(id, 'arbres')) : choisirArbre()),
  'arbre-choisi': ({ id }) => formArbre(null, id),
  'arbre-fiche': ({ id }) => ficheArbre(trouver(id, 'arbres')),
  'oter-suivi': ({ id, n }) => { const a = trouver(id, 'arbres'), b = { ...a, suivi: a.suivi.filter((_, i) => i !== Number(n)) }; if (sauver(mettre('arbres', b), 'Effacé.')) ficheArbre(b); },
  'oter-arbre': async ({ id }) => { if (await demander(`Retirer « ${nomArbre(trouver(id, 'arbres'))} » et son carnet ?`, 'Retirer')) fermerSi(supprimer(oter('arbres', id), 'Retiré.')); },
  repondre: ({ id }) => $('#question').close(id ?? ''),
  'defaire-message': () => { const f = dire.defaire; taire(); f?.(); },
  meteo: ficheMeteo,
  actualiser: () => majMeteo(true),
  lieu: ({ id }) => { const { nom, lat, lon } = lieux[id]; if (sauver({ ...potager, lieu: { nom, lat, lon } }, `Météo de ${nom}.`)) majMeteo(true); },
  'oublier-lieu': () => { meteo = {}; garderMeteo(meteo); sauver({ ...potager, lieu: null }, 'Ville oubliée.'); },
  tuto: () => { if (onglet !== 'accueil') { verrouiller(); aller('accueil'); } visite(); },
  exporter: async () => { if (await exporter(potager, versIso(auj))) sauver({ ...potager, sauveLe: versIso(auj), rappelLe: versIso(auj + 14) }, 'Sauvegarde créée.'); },
  importer: () => $('#fichier').click(),
};

// Un bouton touché s'enfonce, et reste enfoncé assez longtemps pour qu'on le voie.
const TOUCHES = 'button:not(.godet, :disabled), a.btn, summary, .ruban label, .departs label, label.puce';
let enfonce = null;
const relacher = () => { const e = enfonce; enfonce = null; if (e) setTimeout(() => e.b.classList.remove('presse'), Math.max(0, 130 - (performance.now() - e.t))); };
document.addEventListener('pointerdown', (ev) => { relacher(); const b = ev.target.closest?.(TOUCHES); if (b && !ev.button) { b.classList.add('presse'); enfonce = { b, t: performance.now() }; } });
for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, relacher);

// La feuille se referme aussi en la tirant vers le bas par son titre.
let tire = null;
feuille.addEventListener('pointerdown', (ev) => { if (ev.isPrimary && ev.target.closest('.poignee') && !ev.target.closest('button')) { tire = { y: ev.clientY, d: 0, t: ev.timeStamp }; feuille.setPointerCapture(ev.pointerId); } });
feuille.addEventListener('pointermove', (ev) => { if (!tire) return; tire.d = Math.max(0, ev.clientY - tire.y); feuille.style.transition = 'none'; feuille.style.transform = `translateY(${tire.d}px)`; });
const lacher = (ev) => {
  if (!tire) return;
  const { d, t } = tire;
  tire = null;
  feuille.style.transition = feuille.style.transform = '';
  if (ev.type === 'pointerup' && (d > 120 || (d > 40 && d / (ev.timeStamp - t) > 0.6))) feuille.close();
};
for (const e of ['pointerup', 'pointercancel']) feuille.addEventListener(e, lacher);
feuille.addEventListener('close', () => { if (aRafraichir) rafraichir(); });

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
  if (ev.target.id === 'recherche') { filtre.texte = ev.target.value; $('#liste').innerHTML = onglet === 'plantes' ? grillePlantes(filtre, 'plante') : listeGraines(); }
  if (ev.target.form?.id === 'etagere' && ev.target.tagName === 'SELECT') $('#apercu-etagere').innerHTML = apercuEtagere(Number(ev.target.form.cols.value), Number(ev.target.form.lignes.value));
  if (ev.target.form?.id === 'godets') { ev.target.form.querySelector('.erreur').textContent = ''; indiceGodets(); }
  if (ev.target.form?.id === 'recolte') ev.target.form.querySelector('.erreur').textContent = '';
  if (ev.target.form?.id === 'plaque-form' && ev.target.tagName === 'SELECT') apercevoirPlaque(ev.target.form);
  if (ev.target.form?.id === 'culture') { ev.target.form.querySelector('.erreur').textContent = ''; indice(); }
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); FORMULAIRES[ev.target.id]?.(ev.target, ev.submitter); });
document.addEventListener('change', async (ev) => {
  const c = ev.target;
  if (c.name === 'bac') { plan.bac = c.value; afficher(); }
  const cle = { verger: 'verger', 'avec-graines': 'graines', 'avec-godets': 'godets', rappel: 'rappel', anime: 'anime' }[c.id];
  if (cle) sauver({ ...potager, reglages: { ...potager.reglages, [cle]: c.checked } });
  if (c.name === 'outil') { plan.espece = c.value; plan.variete = ''; }
  if (c.id === 'pas') sauver({ ...potager, jardins: potager.jardins.map((j) => (j.id === potager.actif ? { ...j, pas: Number(c.value) } : j)) });
  if (c.id === 'modele' && c.value) changerTerre(MODELES[c.value][1], 'Modèle appliqué.');
  if (c.id === 'astuces') sauver({ ...potager, reglages: { ...potager.reglages, astuces: c.checked } });
  if (c.id === 'photo' && c.files[0]) { plan.photos[potager.actif] = URL.createObjectURL(c.files[0]); afficher(); }
  if (c.id !== 'fichier' || !c.files[0]) return;
  try {
    const { potager: lu, ignorees } = await importer(c.files[0]);
    const n = (g) => `${pluriel(g.jardins.length, 'potager')}, ${pluriel(g.plantations.length, 'culture')}, ${pluriel(g.graines.length, 'sachet')}, ${pluriel(g.arbres.length, 'arbre')}`;
    if (await demander(`Remplacer ton potager (${n(potager)}) par ce fichier (${n(lu)}) ?`, 'Remplacer') && (Object.assign(plan, { avant: null, pose: null, vues: {} }), sauver(lu, `Import terminé${ignorees ? `, ${pluriel(ignorees, 'ligne')} illisible${ignorees > 1 ? 's' : ''}` : ''}.`))) majMeteo();
  } catch (e) {
    dire(e.message);
  }
  c.value = '';
});
// L'app peut rester ouverte plusieurs jours : on recale la date et la météo au retour.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const n = versNumero(aujourdhui());
  if (n !== auj) { auj = vu = n; rafraichir(); }
  majMeteo();
  navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}); // une app installée peut rester ouverte des jours
});
sombre.addEventListener('change', majTemps);
// Binette ouverte dans deux fenêtres : reprendre ce que l'autre vient d'enregistrer, au lieu de l'écraser.
addEventListener('storage', (e) => {
  if (e.key !== 'binette.potager' || !e.newValue) return;
  potager = charger();
  definirPerso(potager.especes);
  rafraichir();
});

afficher();
majMeteo();
if (!potager.reglages.tutoVu && (installe() || !installation())) visite();

// Mise à jour : dès qu'une nouvelle version est prête, on recharge, sauf si quelque chose est en cours.
const sw = navigator.serviceWorker;
let suivi = Boolean(sw?.controller);
sw?.addEventListener('controllerchange', () => {
  const occupe = feuille.open || $('#question').open || dire.defaire || $('#tuto') || plan.mode !== 'lire' || plan.pose || semis.choisis.size || idee.titre || idee.texte || saisie();
  if (suivi && !occupe) location.reload();
  suivi = true;
});
sw?.register('sw.js').catch(() => {});
