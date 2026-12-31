import { ESPECES, espece } from './especes.js';
import { MOIS, RANGS, aSemer, aujourdhui, conflit, croissance, dateValide, duree, enClair, evenements, position, reperes, stade, taches, versIso, versNumero } from './potager.js';
import { saisonDe, theme } from './saison.js';
import { dansLAir, dessiner } from './scene.js';
import { mascotte } from './mascotte.js';
import { charger, enregistrer, exporter, importer } from './stockage.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const maj = (s) => s[0].toUpperCase() + s.slice(1);
const NR = 'Non renseigné';

let potager = charger();
let onglet = 'accueil';
let auj = versNumero(aujourdhui());
let vu = auj; // jour affiché par la scène

const trouver = (id) => potager.plantations.find((p) => p.id === id);
const nomDe = (p) => espece(p.espece).nom + (p.variete ? ` « ${p.variete} »` : '');
const lieu = (p) => `${potager.lits.find((l) => l.id === p.lit).nom}, rang ${p.rang + 1}`;
const verbe = (p) => (p.mode === 'semis' ? 'Semer' : 'Planter');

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
  dire(texte);
  afficher();
  return true;
}
const remplacer = (p) => ({ ...potager, plantations: potager.plantations.map((q) => (q.id === p.id ? p : q)) });

// --- Accueil

function fenetre() {
  const d = new Date(versIso(auj) + 'T00:00:00Z');
  const mois = Array.from({ length: 13 }, (_, i) => Math.round(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 2 + i, 1) / 86400000));
  return { mois, de: mois[0], a: mois[12] };
}
const trace = (s) => `<path d="${s.d}" fill="${s.f}"${s.w ? ` stroke="${s.s}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`;

function majTemps() {
  const t = position(vu);
  const th = theme(t);
  for (const k in th) document.documentElement.style.setProperty('--' + k, th[k]);
  $('meta[name=theme-color]').content = th.fond;
  if (onglet !== 'accueil') return;
  const plants = potager.plantations.flatMap((p) => {
    const g = croissance(p, vu, auj);
    const e = espece(p.espece);
    return g === null ? [] : [{ dessin: e.dessin, nombre: e.nombre, lit: potager.lits.find((l) => l.id === p.lit), rang: p.rang, g }];
  });
  $('#dessin').innerHTML = `<circle cx="195" cy="222" r="180" fill="${th.cercle}"/><g transform="translate(0 -12)">${dessiner(t, potager.lits, plants).map(trace).join('')}${dansLAir(t).map(trace).join('')}</g>`;
  const ecart = vu - auj;
  const n = Math.abs(ecart);
  const temps = n < 14 ? `${n} jour${n > 1 ? 's' : ''}` : n < 60 ? `${Math.round(n / 7)} semaines` : `${Math.round(n / 30.4)} mois`;
  const quand = !ecart ? "Aujourd'hui" : (ecart > 0 ? 'Dans ' : 'Il y a ') + temps;
  $('#date').innerHTML = `${enClair(versIso(vu))}<small>${quand}</small>`;
  $('#retour').hidden = !ecart;
  const { de, a } = fenetre();
  $('.curseur').style.left = `${((vu - de) / (a - de)) * 100}%`;
  $('#temps').setAttribute('aria-valuetext', `${enClair(versIso(vu), true)}, ${quand}`);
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
  const ev = evenements(potager, de, a, auj);
  const debut = versIso(de).slice(0, 4), fin = versIso(a - 1).slice(0, 4);
  return `<section class="annee">
    <div class="entete"><h2>L'année au potager</h2><strong class="petit">${debut === fin ? debut : `${debut} – ${fin}`}</strong></div>
    <div class="frise">
      <div class="mois">${mois.slice(0, 12).map((m, i) => `<div style="width:${pc(mois[i + 1] - m)}%">${MOIS[+versIso(m).slice(5, 7) - 1][0].toUpperCase()}</div>`).join('')}</div>
      <div class="saisons">${bandes.map((b) => `<div class="${b.s}" style="width:${pc(b.n)}%">${b.n > 60 ? NOMS[b.s] : ''}</div>`).join('')}</div>
      <div class="evts" style="height:${ev.length * 25}px">${ev.map((l, i) => l.barres.map((e) => `<div class="t${e.type}" style="left:${pc(e.de - de)}%;width:${pc(e.a - e.de)}%;top:${i * 25}px"></div>`).join('') + `<span style="${pc(l.debut - de) > 75 ? `right:${100 - pc(l.debut - de)}%` : `left:${pc(l.debut - de)}%`};top:${i * 25}px">${l.nom}</span>`).join('') || '<p class="petit">Tes semis et récoltes apparaîtront ici.</p>'}</div>
      <input type="range" id="temps" min="${de}" max="${a - 1}" step="1" value="${vu}" aria-label="Avancer ou reculer dans l'année" />
      <div class="curseur"></div>
    </div>
    <div class="legende"><span style="--c:var(--semer)">À semer</span><span style="--c:var(--terre)">En terre</span><span style="--c:var(--recolter)">À récolter (estimé)</span></div>
  </section>`;
}

function installation() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios || navigator.standalone) return '';
  return `<div class="carte"><strong>Installe d'abord Binette</strong><p class="petit">Dans Safari, touche Partager, puis « Sur l'écran d'accueil ». Ajoute ensuite tes plantations depuis l'icône : l'app installée a sa propre mémoire, séparée de Safari.</p></div>`;
}

function accueil() {
  const l = taches(potager, auj);
  const mois = +versIso(auj).slice(5, 7);
  const idees = aSemer(mois).map((e) => e.pluriel.toLowerCase());
  const vide = !potager.plantations.length;
  const saison = saisonDe(position(auj));
  return `<section class="scene">
      <svg id="dessin" viewBox="0 0 390 372" role="img" aria-label="Vue de ton potager"></svg>
      <h1>Binette</h1>
      <div class="date"><div class="pastille" id="date"></div><button class="btn" id="retour" data-act="retour" hidden>Aujourd'hui</button></div>
    </section>
    ${frise()}
    <section class="bloc">
      ${installation()}
      <h2>À faire</h2>
      ${l.map(({ id, type, ordre }) => {
        const p = trouver(id);
        const retard = auj - ordre;
        const info = type === 'recolter' ? `Prêt depuis le ${enClair(versIso(ordre))}, d'après l'estimation` : retard > 0 ? `Prévu le ${enClair(p.date)}, en retard` : retard === 0 ? "Aujourd'hui" : `Le ${enClair(p.date)}`;
        return `<div class="carte ligne"><div><strong>${type === 'semer' ? verbe(p) : 'Récolter'} : ${esc(nomDe(p))}</strong><div class="petit">${info}<br>${lieu(p)}</div></div><button class="btn" data-act="${type === 'semer' ? 'fait' : 'recolte'}" data-id="${id}">Fait</button></div>`;
      }).join('') || `<p class="petit">${vide ? 'Rien pour le moment.' : 'Rien à faire cette semaine.'}</p>`}
      <div class="astuce"><div>${mascotte(vide ? 'salut' : 'montre', saison)}</div><div>${vide
        ? `<strong>Salut, moi c'est Binette !</strong><p>Note ce que tu as planté, et ton potager poussera ici.</p><button class="btn" data-act="ajouter">Ajouter un rang</button>`
        : `<strong>En ${MOIS[mois - 1]}</strong><p>${idees.length ? `Tu peux semer ou planter : ${idees.join(', ')}.` : 'Rien à semer parmi les plantes que je connais.'}</p>`}</div></div>
    </section>`;
}

// --- Autres onglets

const entete = (titre, texte) => `<header class="titre-page"><h1>${titre}</h1><p>${texte}</p></header>`;

function pagePotager() {
  const finis = potager.plantations.filter((p) => p.recolteLe).sort((a, b) => b.recolteLe.localeCompare(a.recolteLe));
  const puce = (p) => {
    const s = stade(p, auj);
    return `<button class="${s === 'Prévu' ? 't0' : s === 'À récolter' ? 't2' : 't1'}" data-act="fiche" data-id="${p.id}">${esc(nomDe(p))}<small>${s === 'Prévu' ? `Prévu le ${enClair(p.date)}` : s}</small></button>`;
  };
  return `${entete('Potager', 'Vu de dessus. Touche un rang pour le modifier.')}
    <section class="bloc">${potager.lits.map((l) => `<div class="planche"><h2>${l.nom}</h2>${Array.from({ length: RANGS }, (_, r) => `<div class="rang">${potager.plantations.filter((p) => p.lit === l.id && p.rang === r && !p.recolteLe).sort((a, b) => a.date.localeCompare(b.date)).map(puce).join('')}<button class="ajout" data-act="ajouter" data-lit="${l.id}" data-rang="${r}" aria-label="Ajouter au rang ${r + 1}, ${l.nom}">+ Rang ${r + 1}</button></div>`).join('')}</div>`).join('')}
    ${finis.length ? `<h2>Déjà récolté</h2>${finis.map((p) => `<div class="carte ligne"><div><strong>${esc(nomDe(p))}</strong><div class="petit">Le ${enClair(p.recolteLe, true)}, ${lieu(p)}</div></div><button class="btn clair" data-act="fiche" data-id="${p.id}">Voir</button></div>`).join('')}` : ''}
    </section>`;
}

function calendrier(e) {
  const m0 = +versIso(auj).slice(5, 7);
  const ligne = (nom, mois, c) => `<span class="nom">${nom}</span>${mois ? MOIS.map((m, i) => `<i class="${mois.includes(i + 1) ? 'on' : ''}" style="--c:${c}"></i>`).join('') : `<span style="grid-column:2/-1;text-align:left;font-weight:500">${NR}</span>`}`;
  const lire = (nom, mois) => `${nom} : ${mois ? mois.map((m) => MOIS[m - 1]).join(', ') : NR}`;
  return `<div class="barre" role="img" aria-label="${[lire('Semis sous abri', e.abri), lire('Semis dehors', e.exterieur), lire('Plantation', e.plantation), lire('Récolte', e.recolte)].join('. ')}"><span></span>${MOIS.map((m, i) => `<span class="${i + 1 === m0 ? 'ici' : ''}">${m[0].toUpperCase()}</span>`).join('')}${ligne('Semis abri', e.abri, 'var(--semer)')}${ligne('Semis dehors', e.exterieur, 'var(--semer)')}${ligne('Plantation', e.plantation, 'var(--terre)')}${ligne('Récolte', e.recolte, 'var(--recolter)')}</div>`;
}
const jours = (d) => (d ? `${d[0] === d[1] ? d[0] : `${d[0]} à ${d[1]}`} jours` : NR);
const conseils = (e) => `${calendrier(e)}
  <dl class="infos"><dt>Récolte après semis</dt><dd>${jours(e.jours.semis)}</dd><dt>Récolte après plantation</dt><dd>${jours(e.jours.plant)}</dd><dt>Entre deux plants</dt><dd>${e.espacement}</dd></dl>
  ${e.note ? `<p class="petit">${e.note}</p>` : ''}
  <details><summary>Sources</summary>${e.sources.map((u) => `<a href="${u}" target="_blank" rel="noopener">${new URL(u).hostname.replace('www.', '')}</a>`).join('')}</details>`;

const pagePlantes = () => `${entete('Plantes', 'Dix espèces pour commencer. Repères généraux, à adapter à ta région.')}
  <section class="bloc">${ESPECES.map((e) => `<article class="carte"><h2>${e.nom}</h2>${conseils(e)}</article>`).join('')}</section>`;

const pageSauvegarde = () => `${entete('Sauvegarde', 'Tes données restent sur cet appareil.')}
  <section class="bloc">
    <div class="carte"><h2>Exporter</h2><p class="petit" style="margin:6px 0 12px">Crée un fichier avec tout ton potager, à garder dans Fichiers ou à t'envoyer. Fais-le de temps en temps : si l'app est supprimée, ses données le sont aussi.</p><button class="btn fort" data-act="exporter">Exporter mes données</button></div>
    <div class="carte"><h2>Importer</h2><p class="petit" style="margin:6px 0 12px">Remplace le potager actuel par celui d'un fichier exporté.</p><button class="btn clair" data-act="importer">Choisir un fichier</button><input type="file" id="fichier" accept=".json,application/json" hidden /></div>
  </section>`;

const PAGES = { accueil, potager: pagePotager, plantes: pagePlantes, sauvegarde: pageSauvegarde };
const ONGLETS = [
  ['accueil', 'Accueil', 'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z'],
  ['potager', 'Potager', 'M4 5h7v6H4zM14 5h6v6h-6zM4 14h7v5H4zM14 14h6v5h-6z'],
  null,
  ['plantes', 'Plantes', 'M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 12c0-4 2-7 7-7 0 5-2 7-7 7z'],
  ['sauvegarde', 'Sauvegarde', 'M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4 20h16'],
];

function afficher() {
  $('#page').innerHTML = PAGES[onglet]();
  $('#nav').innerHTML = ONGLETS.map((o) => (o
    ? `<button data-act="onglet" data-id="${o[0]}"${o[0] === onglet ? ' aria-current="page"' : ''}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${o[2]}"/></svg>${o[1]}</button>`
    : `<button class="plus" data-act="ajouter" aria-label="Ajouter une plantation"><svg aria-hidden="true" viewBox="0 0 24 24" stroke-width="3"><path d="M12 5v14M5 12h14"/></svg></button>`)).join('');
  majTemps();
}

// --- Fiche et formulaire

const feuille = $('#feuille');
function ouvrir(titre, contenu) {
  feuille.innerHTML = `<div class="ligne"><h2 id="feuille-titre">${titre}</h2><button class="fermer" data-act="fermer" aria-label="Fermer">×</button></div>${contenu}`;
  if (!feuille.open) feuille.showModal();
  feuille.scrollTop = 0;
}

function fiche(p) {
  const e = espece(p.espece);
  const r = reperes(p, auj);
  const d = duree(p);
  const recolte = p.recolteLe ? `Le ${enClair(p.recolteLe, true)}` : !d ? NR : r.pret === r.tard ? `Vers le ${enClair(versIso(r.pret), true)}` : `Du ${enClair(versIso(r.pret))} au ${enClair(versIso(r.tard), true)}`;
  ouvrir(esc(nomDe(p)), `<dl class="infos"><dt>État</dt><dd>${stade(p, auj)}</dd><dt>${p.mode === 'semis' ? 'Semis' : 'Plantation'}</dt><dd>${enClair(p.date, true)}</dd><dt>${p.recolteLe ? 'Récolte' : 'Récolte estimée'}</dt><dd>${recolte}</dd><dt>Place</dt><dd>${lieu(p)}</dd></dl>
    ${!d && !p.recolteLe ? `<p class="petit">Je n'ai pas de durée fiable pour ce départ. Tu peux noter celle de ton sachet avec « Modifier ».</p>` : ''}
    <div class="actions">${p.recolteLe ? `<button class="btn clair" data-act="annuler-recolte" data-id="${p.id}">Annuler la récolte</button>` : `${p.fait ? `<button class="btn fort" data-act="recolte" data-id="${p.id}">Marquer comme récolté</button>` : `<button class="btn fort" data-act="fait" data-id="${p.id}">C'est fait aujourd'hui</button>`}<button class="btn clair" data-act="modifier" data-id="${p.id}">Modifier</button>`}<button class="btn danger" data-act="retirer" data-id="${p.id}">Retirer</button></div>
    <h2 style="margin-top:22px;font-size:18px">Repères : ${e.nom.toLowerCase()}</h2>${conseils(e)}`);
}

function formulaire(p, place = {}) {
  const v = p ?? { espece: 'laitue', variete: '', mode: 'semis', date: versIso(auj), lit: place.lit ?? potager.lits[0].id, rang: Number(place.rang ?? 0), duree: null };
  if (!p && !place.lit) {
    // premier rang vide, pour éviter une recherche inutile
    const libre = potager.lits.flatMap((l) => [0, 1, 2].map((rang) => ({ lit: l.id, rang }))).find((c) => !potager.plantations.some((q) => q.lit === c.lit && q.rang === c.rang && !q.recolteLe));
    Object.assign(v, libre);
  }
  const opt = (l, choisi) => l.map(([k, n]) => `<option value="${k}"${String(k) === String(choisi) ? ' selected' : ''}>${n}</option>`).join('');
  ouvrir(p ? 'Modifier' : 'Ajouter un rang', `<form novalidate data-id="${p?.id ?? ''}">
    <label class="demi">Plante<select name="espece">${opt(ESPECES.map((e) => [e.id, e.nom]), v.espece)}</select></label>
    <label class="demi">Départ<select name="mode">${opt([['semis', 'Semis'], ['plant', 'Plant ou bulbille']], v.mode)}</select></label>
    <label>Date (à venir si c'est prévu)<input type="date" name="date" value="${v.date}" /></label>
    <label class="demi">Planche<select name="lit">${opt(potager.lits.map((l) => [l.id, l.nom]), v.lit)}</select></label>
    <label class="demi">Rang<select name="rang">${opt([0, 1, 2].map((r) => [r, `Rang ${r + 1}`]), v.rang)}</select></label>
    <label>Variété (facultatif)<input name="variete" maxlength="60" autocomplete="off" value="${esc(v.variete)}" /></label>
    <label>Jours avant récolte (facultatif)<input name="duree" type="number" inputmode="numeric" min="1" max="730" value="${v.duree ?? ''}" /></label>
    <p class="petit" id="indice"></p>
    <p class="erreur" role="alert"></p>
    <button class="btn fort">Enregistrer</button></form>`);
  indice();
}
function indice() {
  const f = feuille.querySelector('form');
  const e = espece(f.espece.value);
  const d = e.jours[f.mode.value];
  $('#indice').textContent = d ? `Repère pour « ${e.nom} » : ${jours(d)}. Laisse vide pour l'utiliser.` : `Pas de durée fiable pour ce départ. Recopie celle de ton sachet pour obtenir une date de récolte.`;
}

function valider(f) {
  const erreur = (t) => (f.querySelector('.erreur').textContent = t);
  const ancien = trouver(f.dataset.id);
  const date = f.date.value;
  if (!dateValide(date)) return erreur('Choisis une date.');
  const texte = f.duree.value.trim();
  const n = texte ? Number(texte) : null;
  if (f.duree.validity.badInput || (n !== null && !(Number.isInteger(n) && n > 0 && n <= 730))) return erreur('La durée doit être un nombre de jours entre 1 et 730.');
  const futur = versNumero(date) > auj;
  const p = {
    id: ancien?.id ?? `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    espece: f.espece.value, variete: f.variete.value.trim(), mode: f.mode.value, date, lit: f.lit.value, rang: Number(f.rang.value),
    fait: !futur && (ancien ? ancien.fait : true), duree: n, recolteLe: null,
  };
  const gene = conflit(potager, p, auj);
  if (gene) return erreur(`Ce rang est déjà pris par : ${nomDe(gene)}. Choisis une autre place ou une autre date.`);
  const suivant = ancien ? remplacer(p) : { ...potager, plantations: [...potager.plantations, p] };
  if (sauver(suivant, ancien ? 'Modifié.' : p.fait ? `${espece(p.espece).nom} : c'est en terre !` : `${espece(p.espece).nom} : c'est prévu.`)) feuille.close();
}

// --- Actions

const ACTIONS = {
  onglet: ({ id }) => { onglet = id; vu = auj; afficher(); scrollTo(0, 0); },
  retour: () => { vu = auj; $('#temps').value = auj; majTemps(); },
  ajouter: (d) => formulaire(null, d),
  fiche: ({ id }) => fiche(trouver(id)),
  modifier: ({ id }) => formulaire(trouver(id)),
  fermer: () => feuille.close(),
  fait: ({ id }) => {
    const p = { ...trouver(id), fait: true, date: versIso(auj) };
    const gene = conflit(potager, p, auj);
    if (gene) return dire(`Le rang est encore pris par : ${nomDe(gene)}.`);
    if (sauver(remplacer(p), "C'est noté !")) feuille.close();
  },
  recolte: ({ id }) => { if (sauver(remplacer({ ...trouver(id), recolteLe: versIso(auj) }), 'Bonne récolte !')) feuille.close(); },
  'annuler-recolte': ({ id }) => {
    const p = { ...trouver(id), recolteLe: null };
    const gene = conflit(potager, p, auj);
    if (gene) return alert(`Ce rang est maintenant pris par : ${nomDe(gene)}.`);
    if (sauver(remplacer(p), 'Récolte annulée.')) feuille.close();
  },
  retirer: ({ id }) => {
    if (!confirm(`Retirer définitivement « ${nomDe(trouver(id))} » ?`)) return;
    if (sauver({ ...potager, plantations: potager.plantations.filter((p) => p.id !== id) }, 'Retiré.')) feuille.close();
  },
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
  if (ev.target.form && (ev.target.name === 'espece' || ev.target.name === 'mode')) indice();
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); valider(ev.target); });
document.addEventListener('change', async (ev) => {
  if (ev.target.id !== 'fichier' || !ev.target.files[0]) return;
  try {
    const { potager: lu, ignorees } = await importer(ev.target.files[0]);
    const n = lu.plantations.length;
    if (confirm(`Remplacer ton potager actuel (${potager.plantations.length} plantations) par ce fichier (${n}) ?`)) sauver(lu, `Import terminé${ignorees ? `, ${ignorees} ligne(s) illisible(s) ignorée(s)` : ''}.`);
  } catch (e) {
    dire(e.message);
  }
  ev.target.value = '';
});
// L'app peut rester ouverte plusieurs jours : on recale la date au retour.
document.addEventListener('visibilitychange', () => {
  const n = versNumero(aujourdhui());
  if (document.hidden || n === auj) return;
  auj = vu = n;
  if (!feuille.open) afficher();
});

afficher();
navigator.serviceWorker?.register('sw.js').catch(() => {});
