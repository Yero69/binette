// Plan 2D : dessin de la grille et tracé au doigt.
import { espece } from './especes.js';
import { legume } from './legumes.js';
import { COLS, LIGNES, cases, stade, tracer, xy } from './potager.js';
import { vignette } from './scene.js';

const C = 24; // taille d'une case dans le dessin
export const trace = (s) => `<path d="${s.d}" fill="${s.f}"${s.w ? ` stroke="${s.s}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.tr ? ` transform="${s.tr}"` : ''}/>`;
export const image = (dessin, g) => vignette(dessin, g).map(trace).join('');
const COULEURS = { Prévu: '#ffcf4a', 'À récolter': '#f28a45' };

export function dessinPlan(potager, auj, photo) {
  const terre = potager.plan.terre.map((c) => { const [x, y] = xy(c); return `<rect x="${x * C}" y="${y * C}" width="${C}" height="${C}"/>`; }).join('');
  let grille = '';
  for (let x = 0; x <= COLS; x++) grille += `M${x * C} 0V${LIGNES * C}`;
  for (let y = 0; y <= LIGNES; y++) grille += `M0 ${y * C}H${COLS * C}`;
  const actives = potager.plantations.filter((p) => !p.recolteLe).sort((a, b) => a.fait - b.fait || b.date.localeCompare(a.date));
  const cultures = actives.map((p) => {
    const e = espece(p.espece);
    const x = p.x * C, y = p.y * C, w = p.w * C, h = p.h * C;
    const c = COULEURS[stade(p, auj)] ?? '#8fd14f';
    const plantes = cases(p).map((k) => { const [i, j] = xy(k); return `<use href="#l-${e.dessin}" x="${i * C + 2}" y="${j * C + 2}" width="${C - 4}" height="${C - 4}"/>`; }).join('');
    // une plante ajoutée par l'utilisateur emprunte un dessin : on écrit aussi son nom
    const long = Math.max(p.w, p.h);
    const nom = e.perso && long >= 3 ? e.nom.slice(0, long * 3).replace(/[&<]/g, '') : '';
    const l = nom.length * 6.4 + 10;
    const etiquette = nom ? `<g transform="translate(${x + w / 2} ${y + h / 2})${p.h > p.w ? ' rotate(-90)' : ''}"><rect x="${-l / 2}" y="-7.5" width="${l}" height="15" rx="7.5" fill="${c}"/><text y="4" text-anchor="middle">${nom}</text></g>` : '';
    return `<g><rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="7" fill="${c}" fill-opacity="${p.fait ? 0.35 : 0.12}" stroke="${c}" stroke-width="2"${p.fait ? '' : ' stroke-dasharray="5 4"'}/><g${p.fait ? '' : ' opacity="0.6"'}>${plantes}</g>${etiquette}</g>`;
  }).join('');
  return `<svg id="grille" viewBox="-1 -1 ${COLS * C + 2} ${LIGNES * C + 2}" role="img" aria-label="Plan du potager, vu de dessus">
    <defs>${[...new Set(actives.map((p) => espece(p.espece).dessin))].map((d) => `<symbol id="l-${d}" viewBox="0 0 100 102">${legume(d)}</symbol>`).join('')}</defs>
    <rect width="${COLS * C}" height="${LIGNES * C}" fill="var(--herbe)"/>
    ${photo ? `<image href="${photo}" width="${COLS * C}" height="${LIGNES * C}" preserveAspectRatio="xMidYMid meet"/>` : ''}
    <g fill="#6b4026"${photo ? ' fill-opacity="0.45"' : ''}>${terre}</g>
    <path d="${grille}" fill="none" stroke="#fff" stroke-opacity="0.32" stroke-width="1"/>
    ${cultures}<rect id="apercu" rx="7" fill-opacity="0.45" stroke-width="3" visibility="hidden"/></svg>`;
}

/** Culture touchée : celle en place d'abord, puis la prochaine prévue. */
export const sous = (potager, [x, y]) =>
  potager.plantations.filter((p) => !p.recolteLe && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h).sort((a, b) => b.fait - a.fait || a.date.localeCompare(b.date))[0];

/** options() donne { forme, valide(zone), fini(zone, simpleTouche) } au moment du geste. */
export function brancher(svg, options) {
  const apercu = svg.querySelector('#apercu');
  let depart = null, o = null, zone = null;
  const ou = (ev) => {
    const r = svg.getBoundingClientRect();
    const k = (COLS * C + 2) / r.width;
    const borne = (n, max) => Math.max(0, Math.min(max - 1, Math.floor(n / C)));
    return [borne((ev.clientX - r.left) * k - 1, COLS), borne((ev.clientY - r.top) * k - 1, LIGNES)];
  };
  const montrer = (ev) => {
    const ici = ou(ev);
    zone = o.taille ? { x: ici[0], y: ici[1], ...o.taille } : tracer(o.forme, depart, ici);
    const c = o.valide(zone) ? '#ffcf4a' : '#e8432e';
    for (const [k, v] of Object.entries({ x: zone.x * C, y: zone.y * C, width: zone.w * C, height: zone.h * C, fill: c, stroke: c, visibility: 'visible' })) apercu.setAttribute(k, v);
  };
  const cacher = () => { depart = null; apercu.setAttribute('visibility', 'hidden'); };
  svg.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || ev.button) return;
    svg.setPointerCapture(ev.pointerId);
    o = options();
    depart = ou(ev);
    montrer(ev);
  });
  svg.addEventListener('pointermove', (ev) => { if (depart && ev.isPrimary) montrer(ev); });
  svg.addEventListener('pointerup', (ev) => {
    if (!depart || !ev.isPrimary) return;
    montrer(ev);
    const fin = ou(ev);
    const touche = fin[0] === depart[0] && fin[1] === depart[1] ? fin : null;
    cacher();
    o.fini(zone, touche);
  });
  svg.addEventListener('pointercancel', cacher);
}
