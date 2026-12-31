import { ARBRES, ESPECES, SOURCES_ARBRES, SOURCES_CONSEILS, definirPerso, espece, toutes } from './especes.js';
import {
  COLS, LIGNES, MODELES, MOIS, aSemer, attente, aujourdhui, avis, bonsVoisins, cases, conflit, croissance, dateValide, duMois, duree, enClair,
  groupes, historique, nomArbre, position, redessiner, reperes, stade, surTerre, taches, versIso, versNumero, xy,
} from './potager.js';
import { mix, saisonDe, theme } from './saison.js';
import { dansLAir, dessiner } from './scene.js';
import { mascotte } from './mascotte.js';
import { charger, enregistrer, exporter, garderMeteo, importer, lireMeteo } from './stockage.js';
import { alertes, archives, arrosage, chercherLieu, ciel, feuVert, gelees, previsions, resume } from './meteo.js';
import { brancher, dessinPlan, image, sous, trace } from './plan.js';
import { lancer } from './tuto.js';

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
const plan = { mode: 'planter', forme: 'rang', espece: 'laitue', pose: null, date: null, avant: null, photo: null };
const filtre = { vue: 'miennes', texte: '', mois: false };

const trouver = (id, l = 'plantations') => potager[l].find((p) => p.id === id);
const nomDe = (p) => espece(p.espece).nom + (p.variete ? ` « ${p.variete} »` : '');
const metres = (n) => String((n * potager.plan.pas) / 100).replace('.', ',') + ' m';
const place = (p) => (p.w * p.h === 1 ? 'Une case' : Math.min(p.w, p.h) === 1 ? `Rang de ${metres(Math.max(p.w, p.h))}` : `Zone de ${metres(p.w)} × ${metres(p.h)}`);
const verbe = (p) => (p.mode === 'semis' ? 'Semer' : 'Planter');
const moisActuel = () => +versIso(auj).slice(5, 7);
const mesures = () => (potager.lieu && meteo.lat === potager.lieu.lat && meteo.lon === potager.lieu.lon ? resume(meteo.previsions, auj) : null);
const gel = () => (potager.lieu && meteo.lat === potager.lieu.lat && meteo.lon === potager.lieu.lon ? meteo.gelees : null);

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
  if (texte) dire(texte);
  afficher();
  return true;
}
const mettre = (l, x) => ({ ...potager, [l]: potager[l].some((y) => y.id === x.id) ? potager[l].map((y) => (y.id === x.id ? x : y)) : [...potager[l], x] });
const oter = (l, id) => ({ ...potager, [l]: potager[l].filter((x) => x.id !== id) });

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
    if (!feuille.open && document.activeElement?.tagName !== 'INPUT') afficher();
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
  const plants = potager.plantations.flatMap((p) => {
    const g = croissance(p, vu, auj);
    const e = espece(p.espece);
    return g === null ? [] : [{ dessin: e.dessin, nombre: e.nombre, x: p.x, y: p.y, w: p.w, h: p.h, g }];
  });
  $('#dessin').innerHTML = `<circle cx="195" cy="222" r="180" fill="${th.cercle}"/><g transform="translate(0 -12)">${dessiner(t, potager.plan.terre.map(xy), plants).map(trace).join('')}${dansLAir(t).map(trace).join('')}</g>`;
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
  return `<section class="annee">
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

const caseSoin = { semer: 'fait', recolter: 'recolte', taille: 'soin', recolte: 'soin' };
function carteTache({ id, type, ordre }) {
  let titre, info;
  if (type === 'semer' || type === 'recolter') {
    const p = trouver(id);
    const retard = auj - ordre;
    titre = `${type === 'semer' ? verbe(p) : 'Récolter'} : ${nomDe(p)}`;
    info = type === 'recolter' ? `Prêt depuis le ${enClair(versIso(ordre))}, d'après l'estimation` : retard > 0 ? `Prévu le ${enClair(p.date)}, en retard` : retard === 0 ? "Aujourd'hui" : `Le ${enClair(p.date)}`;
  } else {
    const a = trouver(id, 'arbres');
    titre = `${type === 'taille' ? 'Tailler' : 'Récolter'} : ${nomArbre(a)}${a.variete ? ` « ${a.variete} »` : ''}`;
    info = `C'est la période${type === 'taille' ? ', hors gel' : ''}${a.lieu ? `. ${a.lieu}` : ''}`;
  }
  return `<div class="carte ligne"><div><strong>${esc(titre)}</strong><div class="petit">${esc(info)}</div></div><button class="btn" data-act="${caseSoin[type]}" data-id="${id}" data-soin="${type}" aria-label="Fait : ${esc(titre)}">Fait</button></div>`;
}

function accueil() {
  const l = taches(potager, auj);
  const m = mesures();
  const enTerre = potager.plantations.filter((p) => p.fait && !p.recolteLe);
  const vide = !potager.plantations.length;
  const eau = m && enTerre.length ? arrosage(m, potager.arroseLe, auj) : null;
  const al = m ? alertes(m, [...new Set(enTerre.map((p) => espece(p.espece)).filter((e) => e.gelif).map((e) => e.pluriel.toLowerCase()))]) : [];
  const idees = aSemer(moisActuel()).map((e) => e.pluriel.toLowerCase());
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
        : `<strong>En ${MOIS[moisActuel() - 1]}</strong><p>${idees.length ? `Tu peux semer ou planter : ${idees.join(', ')}.` : 'Rien à semer parmi les plantes que je connais.'}</p>`}</div></div>
    </section>`;
}

// --- Potager : plan quadrillé

const entete = (titre, texte) => `<header class="titre-page"><div class="ligne"><h1>${titre}</h1><button class="aide" data-act="onglet" data-id="reglages" aria-label="Réglages et sauvegarde">${icone('M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6')}</button></div><p>${texte}</p></header>`;
const choix = (nom, l, actuel) => `<div class="choix" role="group">${l.map(([k, n]) => `<button data-act="${nom}" data-id="${k}" aria-pressed="${k === actuel}">${n}</button>`).join('')}</div>`;
const options = (l, choisi) => l.map(([k, n]) => `<option value="${k}"${String(k) === String(choisi) ? ' selected' : ''}>${esc(n)}</option>`).join('');
const listePlantes = () => [...toutes()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((e) => [e.id, e.nom]);

function outils() {
  if (plan.pose) return `<div class="carte ligne"><strong>Touche la nouvelle place : ${esc(nomDe(plan.pose.p))}</strong><button class="btn clair" data-act="annuler-pose">Annuler</button></div>`;
  if (plan.mode === 'planter')
    return `<label>1. Plante<select id="plante">${options(listePlantes(), plan.espece)}</select></label>
      ${choix('forme', [['rang', 'Rang'], ['zone', 'Zone'], ['plant', 'Un plant']], plan.forme)}
      <p class="petit">2. ${plan.forme === 'plant' ? 'Touche une case' : 'Trace avec le doigt'} sur la terre. Pour ouvrir une culture, touche-la.${plan.date ? ` <strong>Date prévue : ${enClair(plan.date)}.</strong>` : ''}</p>`;
  return `${choix('mode', [['dessiner', 'Ajouter de la terre'], ['effacer', 'Enlever']], plan.mode)}
    <p class="petit">Glisse le doigt pour ${plan.mode === 'dessiner' ? 'ajouter' : 'enlever'} un rectangle. Pour un U, enlève le milieu d'un grand rectangle.</p>
    <div class="deux"><label>Partir d'un modèle<select id="modele"><option value="">Choisir…</option>${options(Object.entries(MODELES).map(([k, v]) => [k, v[0]]), '')}</select></label>
    <label>Une case mesure<select id="pas">${options([[25, '25 cm'], [50, '50 cm'], [100, '1 m']], potager.plan.pas)}</select></label></div>
    <div class="actions"><button class="btn clair" data-act="defaire"${plan.avant ? '' : ' disabled'}>Annuler le dernier geste</button><button class="btn clair" data-act="photo">${plan.photo ? 'Retirer la photo' : 'Photo en fond'}</button><input type="file" id="photo" accept="image/*" hidden /></div>`;
}

function pagePotager() {
  const actives = potager.plantations.filter((p) => !p.recolteLe).sort((a, b) => a.date.localeCompare(b.date));
  const finis = potager.plantations.filter((p) => p.recolteLe).sort((a, b) => b.recolteLe.localeCompare(a.recolteLe));
  const carte = (p) => `<button class="carte ligne culture" data-act="fiche" data-id="${p.id}"><span><strong>${esc(nomDe(p))}</strong><span class="petit">${place(p)}, ${p.recolteLe ? `récolté le ${enClair(p.recolteLe, true)}` : p.fait ? `depuis le ${enClair(p.date)}` : `prévu le ${enClair(p.date)}`}</span></span><span class="etat ${{ Prévu: 't0', 'À récolter': 't2' }[stade(p, auj)] ?? 't1'}">${stade(p, auj)}</span></button>`;
  return `${entete('Potager', `Vu de dessus : ${metres(COLS)} sur ${metres(LIGNES)}.`)}
    <section class="bloc">
      ${plan.pose ? '' : choix('mode', [['planter', 'Planter'], [plan.mode === 'effacer' ? 'effacer' : 'dessiner', 'Dessiner la forme']], plan.mode)}
      ${outils()}
      <div class="grille">${dessinPlan(potager, auj, plan.mode === 'planter' ? null : plan.photo)}</div>
      <div class="legende"><span style="--c:var(--semer)">Prévu</span><span style="--c:var(--terre)">En terre</span><span style="--c:var(--recolter)">À récolter</span></div>
      ${actives.length ? `<h2>Dans ton potager</h2>${actives.map(carte).join('')}` : ''}
      ${finis.length ? `<h2>Déjà récolté</h2>${finis.map(carte).join('')}` : ''}
    </section>`;
}

function gestes() {
  const svg = $('#grille');
  if (!svg) return;
  brancher(svg, () => {
    if (plan.pose) {
      const { p, copie } = plan.pose;
      const essai = (z) => ({ ...p, ...z, id: copie ? '' : p.id, fait: copie ? true : p.fait, date: copie ? versIso(auj) : p.date });
      return {
        taille: { w: p.w, h: p.h },
        valide: (z) => surTerre(potager.plan, z) && !conflit(potager, essai(z), auj),
        fini: (z) => {
          if (!surTerre(potager.plan, z)) return dire('Il faut rester sur la terre.');
          const gene = conflit(potager, essai(z), auj);
          if (gene) return dire(`Place déjà prise par : ${nomDe(gene)}.`);
          plan.pose = null;
          if (copie) { afficher(); formulaire(null, { ...z, espece: p.espece, variete: p.variete, mode: p.mode, duree: p.duree }); }
          else sauver(mettre('plantations', { ...p, ...z }), 'Déplacé.');
        },
      };
    }
    if (plan.mode === 'planter')
      return {
        forme: plan.forme,
        valide: (z) => surTerre(potager.plan, z),
        fini: (z, touche) => {
          const p = touche && sous(potager, touche);
          if (p) return fiche(p);
          if (!surTerre(potager.plan, z)) return dire('Il faut rester sur la terre.');
          formulaire(null, { ...z, espece: plan.espece, date: plan.date ?? undefined });
        },
      };
    return {
      forme: 'zone',
      valide: () => true,
      fini: (z) => {
        const c = new Set(cases(z));
        const terre = plan.mode === 'dessiner' ? [...potager.plan.terre, ...c] : potager.plan.terre.filter((k) => !c.has(k));
        changerTerre(terre);
      },
    };
  });
}
function changerTerre(terre, texte) {
  const suivant = redessiner(potager, terre);
  if (!suivant) return dire('Des cultures sont en place ici. Déplace-les ou retire-les d’abord.');
  const avant = potager.plan.terre;
  plan.avant = avant;
  if (!sauver(suivant, texte)) plan.avant = null;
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
  const bons = bonsVoisins(e.id);
  const g = e.gelif && gel();
  return `${v ? `<p class="feu ${v.ok ? 'oui' : 'non'}">${v.texte}</p>` : ''}${calendrier(e)}
  <dl class="infos"><dt>Récolte après semis</dt><dd>${jours(e.jours.semis)}</dd><dt>Récolte après plantation</dt><dd>${jours(e.jours.plant)}</dd><dt>Entre deux plants</dt><dd>${e.espacement}</dd><dt>Famille</dt><dd>${e.famille}</dd>${e.gelif ? `<dt>Craint le gel</dt><dd>${g?.dernier ? `Dehors après le ${enClair('2000-' + g.dernier)}` : 'Oui'}</dd>` : ''}${bons.length ? `<dt>Bons voisins (tradition)</dt><dd>${bons.join(', ')}</dd>` : ''}</dl>
  ${e.note ? `<p class="petit">${e.note}</p>` : ''}${liens([...new Set([...e.sources, ...SOURCES_CONSEILS])])}`;
}
const badge = (e) => { const n = attente(e, moisActuel()); return n === null ? '' : `<span class="etat ${n ? 'gris' : 't0'}">${n ? `Dans ${n} mois` : 'À semer ce mois-ci'}</span>`; };
const dessinCarte = (e) => `<svg class="vignette" viewBox="-28 -44 56 52" aria-hidden="true">${image(e.dessin, 1)}</svg>`;
const STOCKS = [['ok', 'En stock'], ['peu', 'Presque vide'], ['vide', 'Épuisé']];

function listeGraines() {
  const q = filtre.texte.trim().toLowerCase();
  const garde = (e, v = '') => (e.nom + ' ' + v).toLowerCase().includes(q) && (!filtre.mois || attente(e, moisActuel()) === 0);
  if (filtre.vue === 'miennes') {
    const l = potager.graines.filter((s) => garde(espece(s.espece), s.variete)).sort((a, b) => espece(a.espece).nom.localeCompare(espece(b.espece).nom, 'fr'));
    return l.map((s) => { const e = espece(s.espece); return `<article class="carte"><div class="ligne debut">${dessinCarte(e)}<div><h3>${esc(nomDe(s))}</h3>${badge(e)}</div><button class="fermer" data-act="oter-graine" data-id="${s.id}" aria-label="Retirer ${esc(nomDe(s))}">×</button></div><div class="choix" role="group" aria-label="Stock">${STOCKS.map(([k, n]) => `<button data-act="stock" data-id="${s.id}" data-stock="${k}" aria-pressed="${s.stock === k}">${n}</button>`).join('')}</div></article>`; }).join('')
      || `<p class="petit">${potager.graines.length ? 'Aucune graine ne correspond.' : 'Note ici tes sachets pour savoir ce qu’il te reste.'}</p>`;
  }
  return toutes().filter((e) => garde(e)).map((e) => `<details class="carte plante"><summary>${dessinCarte(e)}<span><strong>${esc(e.nom)}</strong>${badge(e)}</span></summary>${conseils(e)}${e.perso ? `<div class="actions"><button class="btn danger" data-act="oter-espece" data-id="${e.id}">Retirer cette plante</button></div>` : ''}</details>`).join('') || '<p class="petit">Aucune plante ne correspond.</p>';
}
const pageGraines = () => `${entete('Graines', 'Tes sachets, et les plantes que je connais.')}
  <section class="bloc">${choix('vue', [['miennes', 'Mes graines'], ['plantes', 'Toutes les plantes']], filtre.vue)}
    <input type="search" id="recherche" placeholder="Rechercher" aria-label="Rechercher" value="${esc(filtre.texte)}" />
    <button class="btn clair filtre" data-act="ce-mois" aria-pressed="${filtre.mois}">À semer ce mois-ci</button>
    <div class="bloc nu" id="liste">${listeGraines()}</div>
    <button class="btn fort" data-act="${filtre.vue === 'miennes' ? 'graine' : 'nouvelle-plante'}">${filtre.vue === 'miennes' ? 'Ajouter des graines' : 'Ajouter une plante absente'}</button></section>`;

// --- Verger

const listeMois = (l) => (l.length ? l.map((m) => MOIS[m - 1]).join(', ') : NR);
const pageVerger = () => `${entete('Verger', 'Tes arbres fruitiers, où qu’ils soient.')}
  <section class="bloc">${potager.arbres.map((a) => `<article class="carte"><div class="ligne"><h2>${esc(nomArbre(a))}${a.variete ? ` « ${esc(a.variete)} »` : ''}</h2><button class="btn clair" data-act="arbre" data-id="${a.id}">Modifier</button></div>
    <dl class="infos">${a.lieu ? `<dt>Lieu</dt><dd>${esc(a.lieu)}</dd>` : ''}${a.annee ? `<dt>Planté en</dt><dd>${a.annee}</dd>` : ''}<dt>Taille</dt><dd>${listeMois(a.taille)}</dd><dt>Floraison</dt><dd>${listeMois(a.floraison)}</dd><dt>Récolte</dt><dd>${listeMois(a.recolte)}</dd></dl></article>`).join('') || '<p class="petit">Aucun arbre pour le moment.</p>'}
    <button class="btn fort" data-act="arbre">Ajouter un arbre</button>${liens(SOURCES_ARBRES)}</section>`;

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

const PAGES = { accueil, potager: pagePotager, verger: pageVerger, graines: pageGraines, reglages: pageReglages };
const ONGLETS = [
  ['accueil', 'Accueil', 'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z'],
  ['potager', 'Potager', 'M4 5h7v6H4zM14 5h6v6h-6zM4 14h7v5H4zM14 14h6v5h-6z'],
  null,
  ['verger', 'Verger', 'M12 21v-8M12 3a6 6 0 0 1 5.500 8.300A4.500 4.500 0 0 1 12 14a4.500 4.500 0 0 1-5.500-2.700A6 6 0 0 1 12 3z'],
  ['graines', 'Graines', 'M6 4h12v16H6zM6 8h12M12 17c-2-1-2.500-3-.5-5 2 1.500 2.500 3.500.5 5z'],
];

function afficher() {
  $('#page').innerHTML = PAGES[onglet]();
  $('#nav').innerHTML = ONGLETS.map((o) => (o
    ? `<button data-act="onglet" data-id="${o[0]}"${o[0] === onglet ? ' aria-current="page"' : ''}>${icone(o[2])}${o[1]}</button>`
    : `<button class="plus" data-act="plus" aria-label="Ajouter">${icone('M12 5v14M5 12h14')}</button>`)).join('');
  gestes();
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
function ouvrir(titre, contenu) {
  feuille.innerHTML = `<div class="ligne"><h2 id="feuille-titre">${titre}</h2><button class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>${contenu}`;
  if (!feuille.open) feuille.showModal();
  feuille.scrollTop = 0;
}
const listeAvis = (l) => l.map((a) => `<p class="feu ${a.bon ? 'oui' : 'non'}">${esc(a.texte)}</p>`).join('');

function fiche(p) {
  const e = espece(p.espece);
  const r = reperes(p, auj);
  const d = duree(p);
  const recolte = p.recolteLe ? enClair(p.recolteLe, true) : !d ? NR : r.pret === r.tard ? `Vers le ${enClair(versIso(r.pret), true)}` : `Du ${enClair(versIso(r.pret))} au ${enClair(versIso(r.tard), true)}`;
  const h = historique(potager, p);
  const b = (act, nom, c = 'clair') => `<button class="btn ${c}" data-act="${act}" data-id="${p.id}">${nom}</button>`;
  ouvrir(esc(nomDe(p)), `<dl class="infos"><dt>État</dt><dd>${stade(p, auj)}</dd><dt>${p.mode === 'semis' ? 'Semis' : 'Plantation'}</dt><dd>${enClair(p.date, true)}</dd><dt>${p.recolteLe ? 'Récolte' : 'Récolte estimée'}</dt><dd>${recolte}</dd><dt>Place</dt><dd>${place(p)}</dd>${h.length ? `<dt>Avant, ici</dt><dd>${esc(h.slice(0, 5).map((q) => `${espece(q.espece).nom} (${q.date.slice(0, 4)})`).join(', '))}</dd>` : ''}</dl>
    ${!d && !p.recolteLe ? '<p class="petit">Je n’ai pas de durée fiable pour ce départ. Tu peux noter celle de ton sachet avec « Modifier ».</p>' : ''}
    ${p.recolteLe ? '' : listeAvis(avis(potager, p, auj))}
    <div class="actions">${p.recolteLe ? b('annuler-recolte', 'Annuler la récolte') : `${p.fait ? b('recolte', 'Marquer comme récolté', 'fort') : b('fait', "C'est fait aujourd'hui", 'fort')}${b('modifier', 'Modifier')}${b('deplacer', 'Déplacer')}${b('dupliquer', 'Dupliquer')}`}${b('retirer', 'Retirer', 'danger')}</div>
    <h2 class="sous-titre">Repères : ${esc(e.nom.toLowerCase())}</h2>${conseils(e)}`);
}

let zoneForm = null;
function formulaire(p, z = {}) {
  zoneForm = p ? { x: p.x, y: p.y, w: p.w, h: p.h } : { x: z.x, y: z.y, w: z.w, h: z.h };
  const e = espece(z.espece ?? 'laitue');
  const v = p ?? { espece: e.id, variete: z.variete ?? '', mode: z.mode ?? (e.exterieur || !e.plantation ? 'semis' : 'plant'), date: z.date ?? versIso(auj), duree: z.duree ?? null };
  const varietes = [...new Set([...potager.graines, ...potager.plantations].map((g) => g.variete).filter(Boolean))];
  ouvrir(p ? 'Modifier' : place(zoneForm), `<form id="culture" novalidate data-id="${p?.id ?? ''}">
    <label class="demi">Plante<select name="espece">${options(listePlantes(), v.espece)}</select></label>
    <label class="demi">Départ<select name="mode">${options([['semis', 'Semis'], ['plant', 'Plant ou bulbille']], v.mode)}</select></label>
    <label>Date (à venir si c'est prévu)<input type="date" name="date" value="${v.date}" /></label>
    <label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" list="varietes" value="${esc(v.variete)}" /></label><datalist id="varietes">${varietes.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>
    <label>Jours avant récolte (facultatif)<input name="duree" type="number" inputmode="numeric" min="1" max="730" value="${v.duree ?? ''}" /></label>
    <div id="indice"></div>
    <p class="erreur" role="alert"></p>
    <button class="btn fort">Enregistrer</button></form>`);
  indice();
}
function lireFormulaire(f) {
  const ancien = trouver(f.dataset.id);
  const futur = dateValide(f.date.value) && versNumero(f.date.value) > auj;
  const n = f.duree.value.trim() ? Number(f.duree.value) : null;
  return { id: ancien?.id ?? '', espece: f.espece.value, variete: f.variete.value.trim(), ...zoneForm, mode: f.mode.value, date: f.date.value, fait: !futur && (ancien ? ancien.fait : true), duree: n, recolteLe: null };
}
function indice() {
  const f = $('#culture');
  const p = lireFormulaire(f);
  const e = espece(p.espece);
  const d = e.jours[p.mode];
  const feu = p.date === versIso(auj) && feuVert(e, mesures(), gel(), auj);
  $('#indice').innerHTML = `<p class="petit">${d ? `Repère pour « ${esc(e.nom)} » : ${jours(d)}. Laisse vide pour l'utiliser.` : 'Pas de durée fiable pour ce départ. Recopie celle de ton sachet pour obtenir une date de récolte.'}</p>${feu ? `<p class="feu ${feu.ok ? 'oui' : 'non'}">${feu.texte}</p>` : ''}${dateValide(p.date) ? listeAvis(avis(potager, p, auj)) : ''}`;
}
function validerCulture(f) {
  const erreur = (t) => (f.querySelector('.erreur').textContent = t);
  const p = lireFormulaire(f);
  if (!dateValide(p.date)) return erreur('Choisis une date.');
  if (f.duree.validity.badInput || (p.duree !== null && !(Number.isInteger(p.duree) && p.duree > 0 && p.duree <= 730))) return erreur('La durée doit être un nombre de jours entre 1 et 730.');
  const gene = conflit(potager, p, auj);
  if (gene) return erreur(`Place déjà prise par : ${nomDe(gene)}. Change la date, ou trace ailleurs.`);
  const neuf = !p.id;
  if (neuf) p.id = nouvelId('p');
  const e = espece(p.espece);
  plan.date = null;
  plan.espece = p.espece;
  if (!sauver(mettre('plantations', p), neuf ? `${e.nom} : ${p.fait ? "c'est en terre !" : "c'est prévu."}` : 'Modifié.')) return;
  feuille.close();
  if (neuf && p.mode === 'semis' && e.echelon && potager.reglages.astuces) echelonner(p, e);
}
function echelonner(p, e) {
  const date = versIso(versNumero(p.date) + e.echelon);
  if (!e.exterieur.includes(+date.slice(5, 7))) return;
  ouvrir('Étale tes récoltes', `<div class="astuce sans"><div>${mascotte('montre', saisonDe(position(auj)))}</div><p>Sème un autre rang de ${esc(e.pluriel.toLowerCase())} vers le ${enClair(date)} : tu en récolteras plus longtemps.</p></div>
    <div class="actions"><button class="btn fort" data-act="echelon" data-id="${e.id}" data-date="${date}">Prévoir ce semis</button><button class="btn clair" data-act="fermer">Plus tard</button><button class="btn clair" data-act="sans-astuce">Ne plus afficher</button></div>`);
}

const formGraine = () => ouvrir('Ajouter des graines', `<form id="graine"><label>Plante<select name="espece">${options(listePlantes(), 'carotte')}</select></label><label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" /></label><label>Stock<select name="stock">${options(STOCKS, 'ok')}</select></label><button class="btn fort">Enregistrer</button></form><p class="petit" style="margin-top:12px">Plante absente de la liste ? Ajoute-la d'abord dans « Toutes les plantes ».</p>`);
const formPlante = () => ouvrir('Ajouter une plante', `<form id="plante-perso"><label>Nom<input name="nom" maxlength="60" autocomplete="off" required /></label><label>Son dessin ressemblera à<select name="dessin">${options(ESPECES.map((e) => [e.id, e.nom]), 'laitue')}</select></label><button class="btn fort">Enregistrer</button></form><p class="petit" style="margin-top:12px">Je n'aurai pas de conseil pour elle. Note la durée de ton sachet quand tu la planteras.</p>`);

function formArbre(a) {
  const v = a ?? { espece: 'pommier', nom: '', variete: '', annee: null, lieu: '', ...ARBRES.find((x) => x.id === 'pommier') };
  const mois = (k, titre) => `<fieldset><legend>${titre}</legend>${MOIS.map((m, i) => `<label class="puce"><input type="checkbox" name="${k}" value="${i + 1}"${v[k].includes(i + 1) ? ' checked' : ''} aria-label="${m}" /><span>${m.slice(0, m.startsWith('jui') ? 4 : 3)}</span></label>`).join('')}</fieldset>`;
  ouvrir(a ? 'Modifier' : 'Ajouter un arbre', `<form id="arbre" data-id="${a?.id ?? ''}"><label>Arbre<select name="espece">${options(ARBRES.map((x) => [x.id, x.nom]), v.espece)}</select></label>
    <label id="nom-arbre"${v.espece === 'autre' ? '' : ' hidden'}>Nom<input name="nom" maxlength="60" value="${esc(a?.nom ?? '')}" /></label>
    <label class="demi">Variété<input name="variete" maxlength="60" autocomplete="off" value="${esc(v.variete)}" /></label><label class="demi">Planté en<input name="annee" type="number" inputmode="numeric" min="1800" max="2200" value="${v.annee ?? ''}" /></label>
    <label>Lieu<input name="lieu" maxlength="60" placeholder="Chez mamie, au fond du pré…" value="${esc(v.lieu)}" /></label>
    ${mois('taille', 'Taille')}${mois('floraison', 'Floraison')}${mois('recolte', 'Récolte')}
    <p class="petit">Mois habituels, à ajuster selon ta variété et ta région.</p><button class="btn fort">Enregistrer</button></form>${a ? `<div class="actions"><button class="btn danger" data-act="oter-arbre" data-id="${a.id}">Retirer cet arbre</button></div>` : ''}`);
}

const FORMULAIRES = {
  culture: validerCulture,
  graine: (f) => { if (sauver(mettre('graines', { id: nouvelId('g'), espece: f.espece.value, variete: f.variete.value.trim(), stock: f.stock.value }), 'Graines ajoutées.')) { feuille.close(); filtre.vue = 'miennes'; aller('graines'); } },
  'plante-perso': (f) => { const nom = f.nom.value.trim(); if (!nom) return; if (sauver(mettre('especes', { id: nouvelId('e'), nom, dessin: f.dessin.value }), 'Plante ajoutée.')) feuille.close(); },
  arbre: (f) => {
    const ancien = trouver(f.dataset.id, 'arbres');
    const l = (k) => [...f.querySelectorAll(`[name=${k}]:checked`)].map((x) => Number(x.value));
    const a = { id: ancien?.id ?? nouvelId('a'), espece: f.espece.value, nom: f.nom.value.trim(), variete: f.variete.value.trim(), annee: f.annee.value ? Number(f.annee.value) : null, lieu: f.lieu.value.trim(), taille: l('taille'), floraison: l('floraison'), recolte: l('recolte'), faits: ancien?.faits ?? {} };
    if (sauver(mettre('arbres', a), 'Arbre enregistré.')) { feuille.close(); aller('verger'); }
  },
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
const poser = (id, copie) => { feuille.close(); plan.pose = { p: trouver(id), copie }; plan.mode = 'planter'; aller('potager'); };

const ACTIONS = {
  onglet: ({ id }) => { plan.pose = null; aller(id); },
  retour: () => { vu = auj; $('#temps').value = auj; majTemps(); },
  plus: () => ouvrir('Ajouter', `<div class="menu"><button class="btn fort" data-act="planter">Un semis ou une plantation</button><button class="btn clair" data-act="graine">Un sachet de graines</button><button class="btn clair" data-act="arbre">Un arbre fruitier</button></div>`),
  planter: () => { feuille.close(); plan.mode = 'planter'; plan.pose = null; aller('potager'); },
  dessiner: () => { plan.mode = 'dessiner'; aller('potager'); },
  mode: ({ id }) => { plan.mode = id; plan.date = null; afficher(); },
  forme: ({ id }) => { plan.forme = id; afficher(); },
  defaire: () => { const t = plan.avant; if (t) changerTerre(t, 'Geste annulé.'); },
  photo: () => { if (plan.photo) { URL.revokeObjectURL(plan.photo); plan.photo = null; afficher(); } else $('#photo').click(); },
  'annuler-pose': () => { plan.pose = null; afficher(); },
  deplacer: ({ id }) => poser(id, false),
  dupliquer: ({ id }) => poser(id, true),
  fiche: ({ id }) => fiche(trouver(id)),
  modifier: ({ id }) => formulaire(trouver(id)),
  fermer: () => feuille.close(),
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
    if (!surTerre(potager.plan, p)) return dire('Il n’y a plus de terre à cet endroit.');
    sauver(mettre('plantations', p), 'Récolte annulée.');
  },
  retirer: ({ id }) => { if (confirm(`Retirer définitivement « ${nomDe(trouver(id))} » ?`)) fermerSi(sauver(oter('plantations', id), 'Retiré.')); },
  soin: ({ id, soin }) => { const a = trouver(id, 'arbres'); sauver(mettre('arbres', { ...a, faits: { ...a.faits, [soin]: +versIso(auj).slice(0, 4) } }), "C'est noté !"); },
  arrose: () => sauver({ ...potager, arroseLe: versIso(auj) }, 'Arrosage noté.'),
  echelon: ({ id, date }) => { feuille.close(); Object.assign(plan, { mode: 'planter', espece: id, date, pose: null }); aller('potager'); },
  'sans-astuce': () => fermerSi(sauver({ ...potager, reglages: { ...potager.reglages, astuces: false } }, 'Astuces coupées. Tu peux les rétablir dans les réglages.')),
  vue: ({ id }) => { filtre.vue = id; afficher(); },
  'ce-mois': () => { filtre.mois = !filtre.mois; afficher(); },
  graine: formGraine,
  'nouvelle-plante': formPlante,
  stock: ({ id, stock }) => sauver(mettre('graines', { ...trouver(id, 'graines'), stock }), 'Stock noté.'),
  'oter-graine': ({ id }) => { if (confirm('Retirer ces graines de la liste ?')) sauver(oter('graines', id), 'Retiré.'); },
  'oter-espece': ({ id }) => {
    if (potager.plantations.some((p) => p.espece === id) || potager.graines.some((g) => g.espece === id)) return dire('Cette plante est encore utilisée dans ton potager ou tes graines.');
    if (plan.espece === id) plan.espece = 'laitue';
    sauver(oter('especes', id), 'Retirée.');
  },
  arbre: ({ id }) => formArbre(trouver(id, 'arbres')),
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
  if (b) ACTIONS[b.dataset.act](b.dataset);
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'temps') { vu = Number(ev.target.value); majTemps(); }
  if (ev.target.id === 'recherche') { filtre.texte = ev.target.value; $('#liste').innerHTML = listeGraines(); }
  if (ev.target.form?.id === 'culture') indice();
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); FORMULAIRES[ev.target.id]?.(ev.target); });
document.addEventListener('change', async (ev) => {
  const c = ev.target;
  if (c.id === 'plante') plan.espece = c.value;
  if (c.id === 'pas') sauver({ ...potager, plan: { ...potager.plan, pas: Number(c.value) } });
  if (c.id === 'modele' && c.value) changerTerre(MODELES[c.value][1], 'Modèle appliqué.');
  if (c.id === 'astuces') sauver({ ...potager, reglages: { ...potager.reglages, astuces: c.checked } });
  if (c.id === 'photo' && c.files[0]) { plan.photo = URL.createObjectURL(c.files[0]); afficher(); }
  if (c.name === 'espece' && c.form?.id === 'arbre') {
    $('#nom-arbre').hidden = c.value !== 'autre';
    const x = ARBRES.find((y) => y.id === c.value);
    for (const k of ['taille', 'floraison', 'recolte']) for (const i of c.form.querySelectorAll(`[name=${k}]`)) i.checked = x[k].includes(Number(i.value));
  }
  if (c.id !== 'fichier' || !c.files[0]) return;
  try {
    const { potager: lu, ignorees } = await importer(c.files[0]);
    const n = (g) => `${pluriel(g.plantations.length, 'culture')}, ${pluriel(g.graines.length, 'sachet')}, ${pluriel(g.arbres.length, 'arbre')}`;
    if (confirm(`Remplacer ton potager (${n(potager)}) par ce fichier (${n(lu)}) ?`) && sauver(lu, `Import terminé${ignorees ? `, ${pluriel(ignorees, 'ligne')} illisible${ignorees > 1 ? 's' : ''}` : ''}.`)) majMeteo();
  } catch (e) {
    dire(e.message);
  }
  c.value = '';
});
// L'app peut rester ouverte plusieurs jours : on recale la date et la météo au retour.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const n = versNumero(aujourdhui());
  if (n !== auj) { auj = vu = n; if (!feuille.open && !$('#tuto')) afficher(); }
  majMeteo();
});
sombre.addEventListener('change', majTemps);

afficher();
majMeteo();
if (!potager.reglages.tutoVu && (installe() || !installation())) visite();
navigator.serviceWorker?.register('sw.js').catch(() => {});
