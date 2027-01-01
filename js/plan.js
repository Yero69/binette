// Plan 2D : dessin de la grille et tracé au doigt.
import { espece } from './especes.js';
import { legume } from './legumes.js';
import { bacDe, cases, jardin, stade, tracer, xy } from './potager.js';
import { vignette } from './scene.js';

const C = 24; // taille d'une case dans le dessin
export const trace = (s) => `<path d="${s.d}" fill="${s.f}"${s.w ? ` stroke="${s.s}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.tr ? ` transform="${s.tr}"` : ''}/>`;
export const image = (dessin, g) => vignette(dessin, g).map(trace).join('');
const COULEURS = { Prévu: '#ffcf4a', 'À récolter': '#f28a45' };

/** Regroupe les cases voisines d'une même ligne : [x, y, longueur]. */
export function suites(terre) {
  const l = [];
  for (const c of terre) {
    const [x, y] = xy(c), d = l.at(-1);
    if (d && d[1] === y && d[0] + d[2] === x) d[2]++;
    else l.push([x, y, 1]);
  }
  return l;
}

export function dessinPlan(potager, auj, photo) {
  const { id, cols, lignes, bacs, terre: cellules } = jardin(potager);
  const terre = suites(cellules).map(([x, y, n]) => `M${x * C} ${y * C}h${n * C}v${C}h${-n * C}z`).join('');
  let grille = '';
  for (let x = 0; x <= cols; x++) grille += `M${x * C} 0V${lignes * C}`;
  for (let y = 0; y <= lignes; y++) grille += `M0 ${y * C}H${cols * C}`;
  const actives = potager.plantations.filter((p) => p.jardin === id && !p.recolteLe).sort((a, b) => a.fait - b.fait || b.date.localeCompare(a.date));
  const cultures = actives.map((p) => {
    const e = espece(p.espece);
    const x = p.x * C, y = p.y * C, w = p.w * C, h = p.h * C;
    const c = COULEURS[stade(p, auj)] ?? '#8fd14f';
    const pot = bacDe({ bacs }, p), cote = Math.min(w, h) - 8;
    const plantes = pot?.rond ? `<use href="#l-${e.dessin}" x="${x + 4}" y="${y + 4}" width="${cote}" height="${cote}"/>` : cases(p).map((k) => { const [i, j] = xy(k); return `<use href="#l-${e.dessin}" x="${i * C + 2}" y="${j * C + 2}" width="${C - 4}" height="${C - 4}"/>`; }).join('');
    // une plante ajoutée par l'utilisateur emprunte un dessin : on écrit aussi son nom
    const long = Math.max(p.w, p.h);
    const nom = e.perso && long >= 3 ? e.nom.slice(0, long * 3).replace(/[&<]/g, '') : '';
    const l = nom.length * 6.4 + 10;
    const etiquette = nom ? `<g transform="translate(${x + w / 2} ${y + h / 2})${p.h > p.w ? ' rotate(-90)' : ''}"><rect x="${-l / 2}" y="-7.5" width="${l}" height="15" rx="7.5" fill="${c}"/><text y="4" text-anchor="middle">${nom}</text></g>` : '';
    return `<g><rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="7" fill="${c}" fill-opacity="${p.fait ? 0.35 : 0.12}" stroke="${c}" stroke-width="2"${p.fait ? '' : ' stroke-dasharray="5 4"'}/><g${p.fait ? '' : ' opacity="0.6"'}>${plantes}</g>${etiquette}</g>`;
  }).join('');
  return `<svg id="grille" viewBox="-1 -1 ${cols * C + 2} ${lignes * C + 2}" role="img" aria-label="Plan du potager, vu de dessus">
    <defs>${[...new Set(actives.map((p) => espece(p.espece).dessin))].map((d) => `<symbol id="l-${d}" viewBox="0 0 100 102">${legume(d)}</symbol>`).join('')}</defs>
    <rect width="${cols * C}" height="${lignes * C}" fill="var(--${bacs ? 'plancher' : 'herbe'})"/>
    ${photo ? `<image href="${photo}" width="${cols * C}" height="${lignes * C}" preserveAspectRatio="xMidYMid meet"/>` : ''}
 ${bacs ? '' : `<path d="${terre}" fill="#6b4026"${photo ? ' fill-opacity="0.45"' : ''}/>`}
    <path d="${grille}" fill="none" stroke="#fff" stroke-opacity="0.32" stroke-width="1"/>
    ${(bacs ?? []).map((b) => { const [x, y, w, h] = [b.x, b.y, b.w, b.h].map((n) => n * C); return b.rond ? `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 2 - 1}" fill="#c9683c"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 2 - 4}" fill="#6b4026"/>` : `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="5" fill="#c98a45"/><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="3" fill="#6b4026"/>`; }).join('')}
    ${cultures}<rect id="apercu" rx="7" fill-opacity="0.45" stroke-width="3" visibility="hidden"/></svg>`;
}

/** Aperçu d'une forme, pour choisir un potager. */
export const miniature = ({ cols, lignes, terre }) => `<svg class="mini" viewBox="0 0 ${cols} ${lignes}" aria-hidden="true"><rect width="${cols}" height="${lignes}" fill="var(--herbe)"/><path d="${suites(terre).map(([x, y, n]) => `M${x} ${y}h${n}v1h${-n}z`).join('')}" fill="#6b4026"/></svg>`;

/** Culture touchée : celle en place d'abord, puis la prochaine prévue. */
export const sous = (potager, [x, y]) =>
  potager.plantations.filter((p) => p.jardin === potager.actif && !p.recolteLe && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h).sort((a, b) => b.fait - a.fait || a.date.localeCompare(b.date))[0];

/** Fin du dernier geste : le « clic » que le téléphone envoie juste après ne doit pas ouvrir la culture posée. */
let dernierGeste = -1000;

/**
 * options() donne { forme, valide(zone), fini(zone, simpleTouche) } au moment du geste, ou null pour laisser défiler.
 * Quand options() est null, une simple touche appelle toucher(case).
 * Un doigt trace ; deux doigts déplacent la vue et zooment, par deplacer(dx, dy, facteur, x, y).
 */
export function brancher(svg, { cols, lignes }, options, deplacer, toucher) {
  const apercu = svg.querySelector('#apercu');
  let depart = null, o = null, zone = null;
  const doigts = new Map();
  const ou = (ev) => {
    const r = svg.getBoundingClientRect();
    const k = (cols * C + 2) / r.width;
    const borne = (n, max) => Math.max(0, Math.min(max - 1, Math.floor(n / C)));
    return [borne((ev.clientX - r.left) * k - 1, cols), borne((ev.clientY - r.top) * k - 1, lignes)];
  };
  const montrer = (ev) => {
    const ici = ou(ev);
    zone = o.taille ? { x: ici[0], y: ici[1], ...o.taille } : tracer(o.forme, depart, ici);
    if (o.caler) zone = o.caler(zone);
    const c = o.valide(zone) ? '#ffcf4a' : '#e8432e';
    for (const [k, v] of Object.entries({ x: zone.x * C, y: zone.y * C, width: zone.w * C, height: zone.h * C, fill: c, stroke: c, visibility: 'visible' })) apercu.setAttribute(k, v);
  };
  const cacher = () => { depart = null; apercu.setAttribute('visibility', 'hidden'); };
  const pince = () => { const [a, b] = [...doigts.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.button) return;
    if (ev.isPrimary) doigts.clear();
    o = options();
    if (!o) return;
    doigts.set(ev.pointerId, [ev.clientX, ev.clientY]);
    svg.setPointerCapture(ev.pointerId);
    if (doigts.size > 1) return cacher();
    depart = ou(ev);
    montrer(ev);
  });
  svg.addEventListener('pointermove', (ev) => {
    if (!doigts.has(ev.pointerId)) return;
    if (doigts.size === 2) {
      const a = pince();
      doigts.set(ev.pointerId, [ev.clientX, ev.clientY]);
      const b = pince();
      deplacer(b.x - a.x, b.y - a.y, b.d / a.d, b.x, b.y);
    } else if (depart) montrer(ev);
  });
  const lever = (ev) => {
    doigts.delete(ev.pointerId);
    if (!depart) return;
    if (ev.type === 'pointercancel') return cacher();
    montrer(ev);
    const fin = ou(ev);
    const touche = fin[0] === depart[0] && fin[1] === depart[1] ? fin : null;
    cacher();
    dernierGeste = ev.timeStamp;
    o.fini(zone, touche);
  };
  svg.addEventListener('click', (ev) => { if (!options() && ev.timeStamp - dernierGeste > 500) toucher(ou(ev)); });
  svg.addEventListener('pointerup', lever);
  svg.addEventListener('pointercancel', lever);
}
