// Potager en perspective, dessiné en SVG d'après la maquette. Lecture seule : tout se modifie dans le plan 2D.
import { mix, saisonDe } from './saison.js';
const A = 17.4,
  B = 9.4,
  C = 19;
const P = (x, y, z) => [195 + (x - y - 1.5) * A, 146 + (x + y) * B - (z || 0) * C];
const pt = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
const poly = (...ps) => 'M' + ps.map(pt).join('L') + 'Z';
const SOL = [
  [0, '#e9f0f1'],
  [1.6, '#dfe8e4'],
  [2.5, '#a4c57e'],
  [4, '#86cb58'],
  [7, '#7fbf45'],
  [9, '#a9b64c'],
  [10.8, '#bfa85a'],
  [11.7, '#b9b98c'],
  [12, '#e9f0f1'],
];
/**
 * Ciel du moment, en calques : « fixe » ne bouge pas, « a » et « b » bougent doucement (mouvement : rayons, etoiles ou nuages).
 * genre est soleil, nuage, pluie ou neige ; peu : quelques nuages dans un ciel clair.
 */
export function leCiel(genre, nuit, peu = false) {
  const c = { fixe: [], a: [], b: [], mouvement: 'nuages' };
  const rond = (o, x, y, r, f) => o.push({ d: `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, f });
  const clair = genre === 'soleil';
  if (nuit) {
    [[92, 150, 1.8], [128, 104, 2.2], [168, 84, 1.5], [214, 98, 2], [262, 82, 1.6], [318, 138, 2], [60, 190, 1.5], [338, 188, 1.6]].forEach(([x, y, r], i) => rond(!clair ? c.fixe : i % 2 ? c.a : c.b, x, y, r, '#fff6d0'));
    if (genre !== 'pluie' && genre !== 'neige') c.fixe.push({ d: 'M272 92a21 21 0 1 0 19 30a17 17 0 1 1 -19 -30Z', f: '#ffe9a8' });
    if (clair) c.mouvement = 'etoiles';
  } else if (clair) {
    c.mouvement = 'rayons';
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, k = Math.cos(a), s = Math.sin(a); c.a.push({ d: `M${(276 + 25 * k).toFixed(1)} ${(112 + 25 * s).toFixed(1)}L${(276 + 32 * k).toFixed(1)} ${(112 + 32 * s).toFixed(1)}`, f: 'none', s: '#fff3bf', w: 3.5 }); }
    rond(c.fixe, 276, 112, 19, '#fff3bf');
  }
  const teinteN = nuit ? '#6f8597' : clair || genre === 'nuage' ? '#f4f8fa' : '#d3dee5';
  const nuage = (o, x, y, k) => o.push({ d: 'M-32 10a13 13 0 0 1 2-26a19 19 0 0 1 36-5a15 15 0 0 1 22 31z', f: teinteN, tr: `translate(${x} ${y}) scale(${k})` });
  if (!clair) { nuage(c.a, 96, 112, 1); nuage(c.b, 214, 88, 0.85); nuage(c.a, 300, 132, 0.95); }
  else if (peu) nuage(nuit ? c.fixe : c.b, 104, 108, 0.9);
  return c;
}

/** Hauteur du motif qui tombe : il est dessiné deux fois, l'un au-dessus de l'autre, pour boucler sans saut. */
export const CHUTE = 372;
/** Ce qui tombe : pluie, neige ou feuilles, en deux calques de vitesses différentes. */
export function dansLAir(t, genre = null) {
  const z = saisonDe(t), a = [], b = [];
  const R = (i, k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return v - Math.floor(v); };
  const n1 = (x) => x.toFixed(1);
  const poser = (i, s) => (i % 2 ? a : b).push(s);
  const chute = genre === 'pluie' ? 'pluie' : (genre ? genre === 'neige' : z === 'hiver') ? 'neige' : z === 'automne' ? 'feuilles' : '';
  if (chute === 'pluie') for (let i = 0; i < 44; i++) poser(i, { d: `M${n1(R(i, 2) * 386 + 3)} ${n1(R(i, 3) * CHUTE)}l-1 12`, f: 'none', s: '#cfe8f5', w: 2 });
  if (chute === 'neige')
    for (let i = 0; i < 46; i++) {
      const r = 1.4 + R(i, 1) * 2.2;
      poser(i, { d: `M${n1(R(i, 2) * 390 - r)} ${n1(R(i, 3) * CHUTE)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0Z`, f: '#ffffff' });
    }
  if (chute === 'feuilles')
    for (let i = 0; i < 18; i++) {
      const x = R(i, 2) * 370 + 10, y = R(i, 3) * CHUTE, w = R(i, 4) * 6.28, n = 9 + R(i, 5) * 5, k = Math.cos(w), q = Math.sin(w);
      const g = (u, v) => `${n1(x + u * k - v * q)} ${n1(y + u * q + v * k)}`;
      poser(i, { d: `M${g(0, 0)}Q${g(n * 0.5, -n * 0.5)} ${g(n, 0)}Q${g(n * 0.5, n * 0.5)} ${g(0, 0)}Z`, f: ['#f6b04a', '#f28a45', '#c9431f'][i % 3] });
    }
  return { chute, a, b };
}
const teinte = (T, t) => {
  let i = 0;
  while (i < T.length - 2 && t > T[i + 1][0]) i++;
  return mix(T[i][1], T[i + 1][1], Math.min(1, (t - T[i][0]) / (T[i + 1][0] - T[i][0])));
};
function outils(o) {
  const f = (d, c) => o.push({ d, f: c, s: 'none', w: 0 });
  const l = (d, c, w) => o.push({ d, f: 'none', s: c, w });
  const rond = (x, y, r, c, ry) =>
    f(
      `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${ry || r} 0 1 0 ${2 * r} 0a${r} ${ry || r} 0 1 0 ${-2 * r} 0Z`,
      c,
    );
  const boite = (x, y, w, d, z, h, c1, c2, c3) => {
    f(poly(P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)), c2);
    f(poly(P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)), c3);
    f(poly(P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)), c1);
  };
  const feuille = (x, y, a, n, w, c) => {
    const r = (a * Math.PI) / 180,
      ux = Math.sin(r),
      uy = -Math.cos(r),
      X = x + ux * n,
      Y = y + uy * n,
      mx = x + ux * n * 0.55,
      my = y + uy * n * 0.55;
    f(
      `M${x.toFixed(1)} ${y.toFixed(1)}Q${(mx - uy * w).toFixed(1)} ${(my + ux * w).toFixed(1)} ${X.toFixed(1)} ${Y.toFixed(1)}Q${(mx + uy * w).toFixed(1)} ${(my - ux * w).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z`,
      c,
    );
  };
  const V = {
    laitue(x, y, g) {
      const n = 4 + 8 * g;
      for (const a of [-80, 80, -45, 45]) feuille(x, y, a, n, n * 0.55, '#8fd14f');
      for (const a of [-20, 20]) feuille(x, y + 1, a, n * 0.8, n * 0.45, '#c4f08a');
    },
    carotte(x, y, g) {
      const n = 5 + 15 * g;
      if (g > 0.65) rond(x, y, 3.2, '#f57c2e', 2.2);
      for (const a of [-42, 42, -18, 18, 0]) feuille(x, y - 1, a, n, 2.6, a % 4 ? '#3f9a46' : '#5fae3a');
    },
    oignon(x, y, g) {
      const n = 5 + 17 * g;
      if (g > 0.55) rond(x, y - 1, 4.2, '#e9b25a', 3.6);
      for (const a of [-24, 24, -8, 10]) feuille(x, y - 3, a, n, 1.8, '#5fae7a');
    },
    poireau(x, y, g) {
      const n = 5 + 16 * g;
      l(`M${x} ${y}V${y - 3 - 5 * g}`, '#eef5df', 4);
      for (const a of [-46, 46, -20, 20]) feuille(x, y - 3 - 4 * g, a, n * 0.85, 3, '#4f9a86');
    },
    courgette(x, y, g) {
      const n = 6 + 15 * g;
      for (const a of [-86, 86, -52, 52, -16, 20])
        feuille(x, y - 2, a, n, n * 0.5, Math.abs(a) > 50 ? '#2f8a45' : '#5fae3a');
      if (g > 0.6) {
        rond(x + 4, y - 7, 3.6, '#ffcf4a');
        l(`M${x - 8} ${y + 2}L${x + 1} ${y + 4}`, '#1f6b45', 5);
      }
    },
    tomate(x, y, g) {
      l(`M${x} ${y}V${y - 38}`, '#c98a45', 2.6);
      const n = 1 + Math.round(g * 4);
      for (let k = 0; k < n; k++) {
        const h = y - 4 - k * 7.5;
        feuille(x, h, -64, 7 + 5 * g, 5, '#3f9a46');
        feuille(x, h - 2, 62, 7 + 5 * g, 5, '#5fae3a');
        if (g > 0.75) rond(x + (k % 2 ? 4.5 : -4.5), h + 1, 3.2, k % 3 ? '#e8432e' : '#f28a45');
      }
    },
  };
  V.soleil = (x, y) => {
    l(`M${x} ${y}V${y - 40}`, '#3f9a46', 3);
    feuille(x, y - 12, -60, 13, 6, '#5fae3a');
    feuille(x, y - 18, 60, 13, 6, '#3f9a46');
    for (let a = 0; a < 360; a += 40) feuille(x, y - 42, a, 10.5, 4.4, '#f2a81d');
    rond(x, y - 42, 5, '#6b4026');
  };
  V.nu = (x, y) => { // arbre sans feuilles
    l(`M${x} ${y}V${y - 38}`, '#7a5230', 4);
    for (const [h, a, b] of [[16, -13, -13], [20, 13, -14], [28, -9, -12], [31, 8, -12]]) l(`M${x} ${y - h}l${a} ${b}`, '#7a5230', 2.6);
  };
  V.bonhomme = (x, y) => {
    rond(x, y - 8, 9.5, '#ffffff'); rond(x, y - 8, 9.5, '#dfeaf0', 9.5); rond(x - 1.2, y - 9, 8.2, '#ffffff'); rond(x, y - 22, 6.6, '#ffffff');
    l(`M${x - 6} ${y - 16.5}h12`, '#d9463a', 3.4);
    rond(x - 2.2, y - 23, 1, '#2b3a3f'); rond(x + 2.2, y - 23, 1, '#2b3a3f'); l(`M${x} ${y - 21}l4 1`, '#f28a45', 2);
  };
  V.arbre = (x, y, g) => {
    const h = 14 + 16 * g, r = 7 + 7 * g;
    l(`M${x} ${y}V${y - h}`, '#7a5230', 3.6);
    rond(x, y - h - r * 0.4, r, '#3f9a46');
    rond(x - r * 0.3, y - h - r * 0.7, r * 0.6, '#5fae3a');
  };
  V.baies = (x, y, g) => {
    const r = 5 + 6 * g;
    rond(x, y - r * 0.8, r, '#3f9a46');
    rond(x - r * 0.3, y - r * 1.1, r * 0.55, '#5fae3a');
    if (g > 0.7) for (const [a, b] of [[-5, -6], [4, -10], [5, -4], [-1, -12]]) rond(x + a, y + b, 1.9, '#d92e44');
  };
  V.fleur = (x, y, g) => {
    const n = 5 + 11 * g;
    l(`M${x} ${y}V${y - n}`, '#3f9a46', 2);
    for (const a of [-60, 60]) feuille(x, y - 1, a, n * 0.6, 3, '#5fae3a');
    if (g > 0.5) { for (let a = 0; a < 360; a += 60) feuille(x, y - n, a, 5.5, 2.6, '#f5932a'); rond(x, y - n, 2.3, '#ffcf4a'); }
  };
  V.mais = (x, y, g) => {
    const n = 8 + 26 * g;
    l(`M${x} ${y}V${y - n}`, '#3f9a46', 2.6);
    for (const [a, k] of [[-50, 0.15], [50, 0.3], [-45, 0.5], [45, 0.65], [0, 0.9]]) feuille(x, y - n * k, a, 6 + 8 * g, 2.6, a > 0 ? '#5fae3a' : '#2f8a45');
    if (g > 0.75) l(`M${x + 2} ${y - n * 0.45}L${x + 5} ${y - n * 0.68}`, '#ffd34d', 4.2);
  };
  V.tournesol = (x, y, g) => {
    const n = 8 + 26 * g;
    l(`M${x} ${y}V${y - n}`, '#3f9a46', 2.6);
    feuille(x, y - n * 0.35, -60, 5 + 6 * g, 4, '#5fae3a');
    feuille(x, y - n * 0.5, 60, 5 + 6 * g, 4, '#3f9a46');
    if (g > 0.6) { for (let a = 0; a < 360; a += 45) feuille(x, y - n, a, 8, 3.4, '#f2a81d'); rond(x, y - n, 3.8, '#6b4026'); }
  };
  V.radis = (x, y, g) => {
    const n = 4 + 7 * g;
    if (g > 0.6) rond(x, y, 3.2, '#e2466b', 2.6);
    for (const a of [-55, 55, -15, 18]) feuille(x, y - 1, a, n, n * 0.4, '#5fae3a');
  };
  V.epinard = (x, y, g) => {
    const n = 4 + 9 * g;
    for (const a of [-75, 75, -38, 38, 0])
      feuille(x, y, a, n, n * 0.42, Math.abs(a) > 50 ? '#1f7a3f' : '#2f9a4d');
  };
  V.betterave = (x, y, g) => {
    const n = 5 + 11 * g;
    if (g > 0.6) rond(x, y, 4, '#8e2350', 3);
    for (const a of [-50, 50, -18, 18]) {
      feuille(x, y - 1, a, n, n * 0.32, '#3f9a46');
      const r = (a * Math.PI) / 180;
      l(
        `M${x} ${y - 1}L${(x + Math.sin(r) * n * 0.7).toFixed(1)} ${(y - 1 - Math.cos(r) * n * 0.7).toFixed(1)}`,
        '#b0305f',
        1.2,
      );
    }
  };
  V.haricot = (x, y, g) => {
    const n = 5 + 7 * g;
    l(`M${x} ${y}V${(y - 4 - 9 * g).toFixed(1)}`, '#3f9a46', 2);
    for (const [h, a] of [
      [2, -65],
      [2, 65],
      [8, -45],
      [8, 45],
      [9, 0],
    ])
      feuille(x, y - 2 - h * g, a, n, n * 0.5, a > 0 ? '#5fae3a' : '#3f9a46');
    if (g > 0.75) for (const u of [-5, 4]) l(`M${x + u} ${y - 8}q1.500 4 0 8`, '#c4f08a', 2.4);
  };
  return { f, l, rond, boite, feuille, V };
}

/** Une plante seule, pour les cartes et le plan. */
export function vignette(dessin, g = 1) {
  const o = [];
  outils(o).V[dessin](0, 0, g);
  return o;
}

/**
 * terre : liste de [x, y] en cases ; plants : { dessin, nombre, x, y, w, h, g } en cases.
 * bacs : pots et jardinières d'un balcon, { x, y, w, h, rond } ; null pour un potager en terre.
 * Le plan est recadré et mis à l'échelle pour remplir la pelouse, à droite de la cabane.
 */
export function dessiner(t, terreCases, plants, bacs = null, sol = null) {
  const o = [];
  const { f, l, rond, boite, feuille, V } = outils(o);
  // sol : « neige », « givre » (il gèle sans neiger), « nu » (hiver doux), ou null pour suivre la saison
  const herbe = sol === 'neige' ? '#edf3f4' : sol === 'givre' ? '#c9dccb' : sol === 'nu' ? '#9db36c' : teinte(SOL, t),
    z = saisonDe(t),
    neige = sol ? sol === 'neige' : ((z === 'hiver' && t < 1.8) || t >= 11.9),
    givre = sol === 'givre',
    terre = neige ? '#a58f80' : '#6b4026';
  const decorJardin = () => {
  boite(0, 0, 11, 8, -1.1, 0.8, '#6b4026', '#6b4026', '#55301b');
  boite(0, 0, 11, 8, -0.3, 0.3, herbe, mix(herbe, '#1f6b45', 0.25), mix(herbe, '#1f6b45', 0.42));
  for (const [x, y] of [[2.75, 2.9], [2.6, 1.7], [2.3, 4], [2.2, 5], [2.1, 6], [2.1, 7]]) {
    const p = P(x, y, 0);
    rond(p[0], p[1], 9, mix(herbe, '#ffffff', 0.45), 4.6);
  }
  if (z === 'printemps')
    for (const [x, y] of [
      [3.7, 3.6],
      [5.3, 4.35],
      [6.8, 3.6],
      [8.1, 4.38],
      [9.7, 3.62],
      [10.7, 4.3],
      [0.4, 4.2],
      [1.9, 4.3],
      [10.75, 6],
      [7.25, 6.3],
    ]) {
      const p = P(x, y, 0);
      for (const [a, b] of [
        [-2.4, 0],
        [2.4, 0],
        [0, -2],
        [0, 2],
      ])
        rond(p[0] + a, p[1] + b, 1.9, x > 5 ? '#ffffff' : '#ffd6e2');
      rond(p[0], p[1], 1.5, '#ffcf4a');
    }
  if (z === 'automne')
    for (const [x, y] of [
      [3.8, 3.7],
      [5.3, 4.3],
      [6.9, 3.6],
      [8.2, 4.3],
      [9.8, 3.7],
      [10.7, 4.4],
      [0.4, 4.1],
      [2, 4.3],
      [10.7, 6.2],
      [3.75, 6],
      [7.2, 6.6],
    ]) {
      const p = P(x, y, 0);
      feuille(p[0], p[1], x * 80, 9, 3.4, ['#f28a45', '#c9431f', '#f6b04a'][Math.round(x) % 3]);
    }
  // cabane
  const cx = 0.5,
    cy = 0.5,
    cw = 1.9,
    cd = 2,
    H = 1.55,
    F = 2.45;
  f(poly(P(cx + cw, cy, 0), P(cx + cw, cy + cd, 0), P(cx + cw, cy + cd, H), P(cx + cw, cy, H)), '#a8652f');
  f(
    poly(
      P(cx, cy + cd, 0),
      P(cx + cw, cy + cd, 0),
      P(cx + cw, cy + cd, H),
      P(cx + cw / 2, cy + cd, F),
      P(cx, cy + cd, H),
    ),
    '#e2a45c',
  );
  f(
    poly(
      P(cx + 0.6, cy + cd, 0),
      P(cx + 1.35, cy + cd, 0),
      P(cx + 1.35, cy + cd, 1.2),
      P(cx + 0.6, cy + cd, 1.2),
    ),
    '#7a4523',
  );
  f(
    poly(
      P(cx + cw / 2, cy - 0.15, F + 0.1),
      P(cx + cw / 2, cy + cd + 0.2, F + 0.1),
      P(cx - 0.25, cy + cd + 0.2, H - 0.12),
      P(cx - 0.25, cy - 0.15, H - 0.12),
    ),
    neige ? '#ffffff' : givre ? '#f3c3a2' : '#f28a45',
  );
  f(
    poly(
      P(cx + cw / 2, cy - 0.15, F + 0.1),
      P(cx + cw / 2, cy + cd + 0.2, F + 0.1),
      P(cx + cw + 0.25, cy + cd + 0.2, H - 0.12),
      P(cx + cw + 0.25, cy - 0.15, H - 0.12),
    ),
    neige ? '#dfeaee' : givre ? '#e0a380' : '#d96f2c',
  );
  };
  // balcon : plancher de bois, mur et garde-corps au fond, porte-fenêtre à la place de la cabane
  const decorBalcon = () => {
    const bois = neige ? '#e6e0d6' : '#d9a873', mur = '#f3e3cc', mur2 = '#e6cfb0';
    boite(0, 0, 11, 8, -0.7, 0.7, bois, '#a8652f', '#8a5126');
    for (let y = 1; y < 8; y++) l('M' + pt(P(0, y, 0)) + 'L' + pt(P(11, y, 0)), mix(bois, '#6b4026', 0.28), 1.4);
    f(poly(P(0, 0, 0), P(0, 8, 0), P(0, 8, 3.1), P(0, 0, 3.1)), mur);
    f(poly(P(0, 2.4, 0), P(0, 5.4, 0), P(0, 5.4, 2.7), P(0, 2.4, 2.7)), '#7a4523');
    for (const [a, b] of [[2.6, 3.8], [4, 5.2]]) f(poly(P(0, a, 0.25), P(0, b, 0.25), P(0, b, 2.5), P(0, a, 2.5)), '#a9d8e6');
    f(poly(P(0, 0, 3.1), P(0, 8, 3.1), P(0.35, 8, 3.1), P(0.35, 0, 3.1)), neige ? '#ffffff' : mur2);
    for (let x = 0.5; x <= 11; x += 0.75) l('M' + pt(P(x, 0, 0)) + 'L' + pt(P(x, 0, 1.3)), '#56707a', 2);
    l('M' + pt(P(0, 0, 1.3)) + 'L' + pt(P(11, 0, 1.3)), '#3d545d', 4);
  };
  if (bacs) decorBalcon();
  else decorJardin();
  // parcelles, de n'importe quelle forme
  const xs = terreCases.map((c) => c[0]), ys = terreCases.map((c) => c[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), larg = Math.max(...xs) - x0 + 1, haut = Math.max(...ys) - y0 + 1;
  const e = terreCases.length ? Math.min(7.5 / larg, (bacs ? 6.4 : 7.2) / haut, bacs ? 1.5 : 1) : 1;
  const ox = (bacs ? 2.4 : 3) + (7.5 - larg * e) / 2, oy = (bacs ? 0.9 : 0.4) + ((bacs ? 6.4 : 7.2) - haut * e) / 2;
  const X = (x) => ox + (x - x0) * e, Y = (y) => oy + (y - y0) * e;
  const la = new Set(terreCases.map((c) => c.join()));
  const Z = bacs ? 0.75 : 0.25;
  for (const b of [...(bacs ?? [])].sort((p, q) => p.x + p.y - q.x - q.y)) {
    const u = 0.08 * e, x = X(b.x) + u, y = Y(b.y) + u, w = b.w * e - 2 * u, h = b.h * e - 2 * u;
    if (b.rond) {
      const c = P(x + w / 2, y + h / 2, 0), r = (w / 2) * A * 1.38, ry = (w / 2) * B * 1.38, haut2 = Z * C;
      f(`M${(c[0] - r).toFixed(1)} ${(c[1] - haut2).toFixed(1)}L${(c[0] - r * 0.78).toFixed(1)} ${c[1].toFixed(1)}a${(r * 0.78).toFixed(1)} ${(ry * 0.78).toFixed(1)} 0 0 0 ${(r * 1.56).toFixed(1)} 0L${(c[0] + r).toFixed(1)} ${(c[1] - haut2).toFixed(1)}Z`, '#c9683c');
      rond(c[0], c[1] - haut2, r, '#e08a5a', ry);
      rond(c[0], c[1] - haut2, r * 0.82, terre, ry * 0.82);
    } else {
      boite(x, y, w, h, 0, Z, '#e2a45c', '#c98a45', '#a8652f');
      const v = Math.min(0.14, w / 5, h / 5);
      f(poly(P(x + v, y + v, Z), P(x + w - v, y + v, Z), P(x + w - v, y + h - v, Z), P(x + v, y + h - v, Z)), terre);
    }
  }
  // une bande par suite de cases : beaucoup plus léger sur un grand terrain
  const bandes = [];
  for (const [x, y] of [...terreCases].sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
    const s = bandes.at(-1);
    const pareil = (dy) => la.has(`${x},${y + dy}`) === la.has(`${x - 1},${y + dy}`);
    if (s && s.y === y && s.x + s.n === x && pareil(1) && pareil(-1)) s.n++;
    else bandes.push({ x, y, n: 1 });
  }
  for (const { x, y, n } of bacs ? [] : bandes) {
    const a = X(x), b = X(x + n), c = Y(y), d = Y(y + 1);
    const bord = (p, q) => l('M' + pt(p) + 'L' + pt(q), '#e2a45c', 3.4);
    if (!la.has(`${x},${y + 1}`)) f(poly(P(a, d, 0), P(b, d, 0), P(b, d, Z), P(a, d, Z)), '#c98a45');
    if (!la.has(`${x + n},${y}`)) f(poly(P(b, c, 0), P(b, d, 0), P(b, d, Z), P(b, c, Z)), '#a8652f');
    o.push({ d: poly(P(a, c, Z), P(b, c, Z), P(b, d, Z), P(a, d, Z)), f: terre, s: terre, w: 0.8 });
    l('M' + pt(P(a, (c + d) / 2, Z)) + 'L' + pt(P(b, (c + d) / 2, Z)), neige ? '#8a6f5f' : '#55301b', Math.min(4, 6 * e));
    if (!la.has(`${x},${y - 1}`)) bord(P(a, c, Z), P(b, c, Z));
    if (!la.has(`${x - 1},${y}`)) bord(P(a, c, Z), P(a, d, Z));
    if (!la.has(`${x},${y + 1}`)) bord(P(a, d, Z), P(b, d, Z));
    if (!la.has(`${x + n},${y}`)) bord(P(b, c, Z), P(b, d, Z));
  }
  const pl = [];
  const k = Math.max(0.55, Math.min(1, e / 0.8));
  // g va de 0 (semis) à 1 (prêt à récolter). Les plants suivent le grand côté.
  for (const { dessin, nombre, x, y, w, h, g } of plants) {
    const long = Math.max(w, h), court = Math.min(w, h);
    const n = Math.max(1, Math.round((long * e) / ((2.2 / (nombre - 1)) * k)));
    const rangs = Math.max(1, Math.min(court, Math.round((court * e) / 0.3)));
    for (let j = 0; j < rangs; j++)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) * long) / n, v = ((j + 0.5) * court) / rangs;
        const px = X(x + (w >= h ? u : v)), py = Y(y + (w >= h ? v : u));
        pl.push([px + py, dessin, px, py, Math.max(0.03, g * (0.9 + (0.1 * ((i * 7 + j * 3) % 3)) / 2)), k]);
      }
  }
  if (!bacs) pl.push([4.6, 'tonneau', 1.2, 3.4]);
  if (!bacs && z === 'ete') for (const y of [4.9, 5.9, 6.9]) pl.push([0.7 + y, 'soleil', 0.7, y, 1, 1]);
  if (!bacs && z === 'hiver') pl.push([6.3, 'nu', 0.8, 5.5, 1, 1]);
  if (!bacs && neige) pl.push([8.3, 'bonhomme', 1, 7.3, 1, 1]);
  pl.sort((a, b) => a[0] - b[0]);
  for (const [, dessin, px, py, g, q] of pl) {
    const p = P(px, py, ['tonneau', 'soleil', 'nu', 'bonhomme'].includes(dessin) ? 0 : Z);
    if (dessin === 'tonneau') {
      f(`M${p[0] - 11} ${p[1] - 22}V${p[1]}a11 5.500 0 0 0 22 0V${p[1] - 22}Z`, '#7a4523');
      rond(p[0], p[1] - 22, 11, '#a8652f', 5.5);
      rond(p[0], p[1] - 22, 8.5, neige ? '#ffffff' : givre ? '#d9f0f7' : '#7cc4dd', 4);
      l(`M${p[0] - 11} ${p[1] - 9}a11 5.500 0 0 0 22 0`, '#a9babf', 2.4);
      continue;
    }
    const debut = o.length;
    V[dessin](0, 0, g);
    for (let i = debut; i < o.length; i++) o[i].tr = `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${q.toFixed(2)})`;
  }
  return o;
}
