// Visite guidée : l'élément expliqué reste éclairé, le reste s'assombrit.
import { mascotte } from './mascotte.js';

const PAS = [
  [null, 'salut', "Salut, moi c'est Binette !", 'Je te fais visiter en une minute. Tu peux quitter quand tu veux avec la croix.'],
  ['.scene', 'montre', 'Ton potager', 'Il pousse tout seul, au rythme de ce que tu as planté.'],
  ['.annee', 'montre', 'La frise du temps', "Fais glisser ton doigt dessus : ton potager avance ou recule dans l'année."],
  ['#afaire', 'montre', 'Ta journée au jardin', 'Je regarde tes plantes, tes arbres et la météo, puis je te dis quoi faire.'],
  ['nav .plus', 'montre', 'Le bouton +', 'Un rang planté ? Un sachet de graines ? Un arbre ? Tout s’ajoute ici.'],
  [null, 'bravo', 'À toi de jouer !', "Commence par dessiner ton potager ou ton balcon. Pour me revoir, ouvre les réglages, en haut de l'accueil."],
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
  let n = 0, cible = null, vu = '', suivi = 0;
  const quitter = () => { cancelAnimationFrame(suivi); el.remove(); removeEventListener('keydown', touche); fond.forEach((e) => (e.inert = false)); scrollTo(0, 0); fini(); };
  const touche = (ev) => ev.key === 'Escape' && quitter();
  function montrer() {
    const [c, pose, titre, texte] = PAS[n];
    cible = c;
    el.innerHTML = `<div class="trou"></div>
      <div class="bulle"><div class="perso">${mascotte(pose, saison)}</div><div class="carte"><button class="fermer" data-t="quitter" aria-label="Quitter la visite">×</button><h2>${titre}</h2><p>${texte}</p>
      <div class="ligne"><button class="btn clair" data-t="${n ? 'avant' : 'quitter'}">${n ? 'Retour' : 'Passer'}</button><span class="petit">${n + 1} / ${PAS.length}</span><button class="btn fort" data-t="apres">${n === 0 ? "C'est parti" : n === PAS.length - 1 ? 'Terminer' : 'Suivant'}</button></div></div></div>`;
    scrollTo(0, 0);
    const r = c && !c.startsWith('nav') && document.querySelector(c)?.getBoundingClientRect();
    if (r && r.bottom > innerHeight * 0.6) scrollTo(0, r.top - 10);
    vu = '';
    placer();
    el.querySelector('[data-t=apres]').focus({ preventScroll: true });
  }
  /** Place la lumière et la bulle d'après la position réelle de la cible, sans rien faire si rien n'a bougé. */
  function placer() {
    const cadre = el.getBoundingClientRect(), W = cadre.width, H = cadre.height;
    const bulle = el.querySelector('.bulle'), trou = el.querySelector('.trou');
    const r = cible && document.querySelector(cible)?.getBoundingClientRect();
    const h = bulle.offsetHeight;
    const etat = [W, H, h, r?.left, r?.top, r?.width, r?.height].join();
    if (etat === vu) return;
    vu = etat;
    let zone = [W / 2, -40, 0, 0], top = (H - h) / 2;
    if (r) {
      const x = Math.max(6, r.left - cadre.left), haut = Math.max(6, r.top - cadre.top), bas = Math.min(H - 6, r.bottom - cadre.top);
      // la bulle va dessous, et la partie éclairée se raccourcit pour lui laisser la place ; sinon dessus
      const visible = Math.min(bas - haut, H - h - haut - 20);
      const dessous = visible >= Math.min(90, bas - haut);
      zone = [x, haut, Math.min(W - 6, r.right - cadre.left) - x, Math.max(0, dessous ? visible : bas - haut)];
      top = dessous ? haut + visible + 12 : haut - h - 12;
    }
    ['left', 'top', 'width', 'height'].forEach((k, i) => (trou.style[k] = `${zone[i]}px`));
    bulle.style.top = `${Math.max(6, Math.min(top, H - h - 6))}px`;
  }
  // La page peut bouger derrière (météo reçue, police chargée, barre de Safari) : on suit la cible à chaque image.
  const suivre = () => { placer(); suivi = requestAnimationFrame(suivre); };
  el.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-t]')?.dataset.t;
    if (!a) return;
    if (a === 'quitter' || (a === 'apres' && n === PAS.length - 1)) return quitter();
    n += a === 'apres' ? 1 : -1;
    montrer();
  });
  addEventListener('keydown', touche);
  montrer();
  suivre();
}
