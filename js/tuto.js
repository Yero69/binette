// Visite guidée : l'élément expliqué reste éclairé, le reste s'assombrit.
import { mascotte } from './mascotte.js';

const PAS = [
  [null, 'salut', "Salut, moi c'est Binette !", 'Je te fais visiter en une minute. Tu peux quitter quand tu veux avec la croix.'],
  ['.scene', 'montre', 'Ton potager', 'Il pousse tout seul, au rythme de ce que tu as planté.'],
  ['.annee', 'montre', 'La frise du temps', "Fais glisser ton doigt dessus : ton potager avance ou recule dans l'année."],
  ['#afaire', 'montre', 'Ta journée au jardin', 'Je regarde tes plantes, tes arbres et la météo, puis je te dis quoi faire.'],
  ['nav .plus', 'montre', 'Le bouton +', 'Un rang planté ? Un sachet de graines ? Un arbre ? Tout s’ajoute ici.'],
  [null, 'bravo', 'À toi de jouer !', "Commence par dessiner ton potager. Pour me revoir, touche le « ? » en haut de l'accueil."],
];

export function lancer(saison, fini) {
  const fond = [document.querySelector('#page'), document.querySelector('#nav')];
  const el = document.createElement('div');
  el.id = 'tuto';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Visite de Binette');
  document.body.append(el);
  fond.forEach((e) => (e.inert = true));
  let n = 0;
  const quitter = () => { el.remove(); removeEventListener('resize', montrer); removeEventListener('keydown', touche); fond.forEach((e) => (e.inert = false)); scrollTo(0, 0); fini(); };
  const touche = (ev) => ev.key === 'Escape' && quitter();
  function montrer() {
    const [cible, pose, titre, texte] = PAS[n];
    const c = cible && document.querySelector(cible);
    scrollTo(0, 0);
    if (c && !c.closest('nav')) { const r = c.getBoundingClientRect(); if (r.bottom > innerHeight * 0.6) scrollTo(0, r.top - 10); }
    const r = c?.getBoundingClientRect();
    const haut = r ? Math.max(6, r.top) : 0, bas = r ? Math.min(innerHeight - 6, r.bottom) : 0;
    el.innerHTML = `<div class="trou" style="${r ? `left:${Math.max(6, r.left)}px;top:${haut}px;width:${Math.min(innerWidth - 12, r.width)}px;height:${bas - haut}px` : 'left:50%;top:-40px;width:0;height:0'}"></div>
      <div class="bulle"><div class="perso">${mascotte(pose, saison)}</div><div class="carte"><button class="fermer" data-t="quitter" aria-label="Quitter la visite">×</button><h2>${titre}</h2><p>${texte}</p>
      <div class="ligne"><button class="btn clair" data-t="${n ? 'avant' : 'quitter'}">${n ? 'Retour' : 'Passer'}</button><span class="petit">${n + 1} / ${PAS.length}</span><button class="btn fort" data-t="apres">${n === 0 ? "C'est parti" : n === PAS.length - 1 ? 'Terminer' : 'Suivant'}</button></div></div></div>`;
    const bulle = el.querySelector('.bulle');
    const h = bulle.offsetHeight;
    let top = (innerHeight - h) / 2;
    if (r && c.closest('nav')) top = haut - h - 10;
    else if (r) {
      // la bulle va dessous ; la partie éclairée se raccourcit pour lui laisser la place
      const visible = Math.min(bas - haut, innerHeight - h - haut - 20);
      el.querySelector('.trou').style.height = `${visible}px`;
      top = haut + visible + 12;
    }
    bulle.style.top = `${Math.max(6, Math.min(top, innerHeight - h - 6))}px`;
    el.querySelector('[data-t=apres]').focus({ preventScroll: true });
  }
  el.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-t]')?.dataset.t;
    if (!a) return;
    if (a === 'quitter' || (a === 'apres' && n === PAS.length - 1)) return quitter();
    n += a === 'apres' ? 1 : -1;
    montrer();
  });
  addEventListener('resize', montrer);
  addEventListener('keydown', touche);
  montrer();
}
