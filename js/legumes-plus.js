// Dessins des plantes de plus.js, avec les mêmes formes que legumes-base.js. Dessin dans un carré de 100.
import { feuille, visage } from './visage.js';
import { V1, V2, V3, V4, V5, p, t, o, tour, racine, rond, poire, long, feuilles, fleuri, tiges, pot, herbe, boutons, epis, fleur, grappe, mure, cerise, tubercule } from './legumes-base.js';

const tourne = (r, d) => `<g transform="rotate(${r} 50 56)">${d}</g>`;
// fruit ovale et penché : h = demi-hauteur
const ovale = (a, b, { w = 25, h = 34, r = 18, bout = '' } = {}) => t('M50 24Q50 12 57 7', '#7a5230', 5) + feuille(54, 15, 74, 28, 9, V2, V3) + feuille(50, 17, -74, 24, 8, V1, V2) + tourne(r, o(50, 58, w, a, h) + p(`M${50 + w * 0.3} ${58 - h * 0.95}C${50 + w * 1.15} ${58 - h * 0.7} ${50 + w * 1.15} ${58 + h * 0.7} ${50 + w * 0.05} ${58 + h}C${50 + w * 0.75} ${58 + h * 0.5} ${50 + w * 0.75} ${58 - h * 0.5} ${50 + w * 0.3} ${58 - h * 0.95}Z`, b) + o(50 - w * 0.45, 58 - h * 0.45, 4, '#fff8', 7) + bout) + visage(49, 60, 0.95);
const points = (c, l = [[30, 52], [66, 40], [72, 62], [40, 82], [60, 84], [28, 68]]) => l.map(([x, y]) => o(x, y, 1.8, c)).join('');
const etoile = (x, y, n, l, w, a, b, c) => Array.from({ length: n }, (_, i) => feuille(x, y, (i * 360) / n, l, w, a, b)).join('') + o(x, y, l * 0.3, c);
const ombelle = (c, l = [[50, 6], [27, 15], [73, 15]]) => l.map(([x, y]) => [[-8, 2], [-4, -2], [0, 0], [4, -2], [8, 2], [0, -5]].map(([a, b]) => o(x + a, y + 4 + b, 3.2, c)).join('')).join('');
// feuilles découpées sur tige claire
const dentelle = (a, b, c) => [[-42, 50], [42, 50], [-21, 60], [21, 60], [0, 66]].map(([r, n], i) => `<g transform="translate(50 80) rotate(${r})">${t(`M0 0V${-n}`, c, 4)}${[0.35, 0.55, 0.75, 0.95].map((k) => feuille(0, -n * k, -58, 15, 5, a, b) + feuille(0, -n * k, 58, 15, 5, i % 2 ? b : a, b)).join('')}${feuille(0, -n + 4, 0, 16, 7, a, b)}</g>`).join('') + p('M34 66Q50 58 66 66L62 92Q50 99 38 92Z', c) + visage(50, 77, 0.9);

export const DESSINS_PLUS = {
  'corn-salad': tour([-84, 84, -56, 56, -28, 28, 0], 50, 66, 48, 15, V2, V3) + tour([-112, 112], 50, 62, 34, 13, V3, V4) + tour([-42, 42, -14, 14], 50, 72, 36, 12, V1, V2) + o(50, 70, 21, V1) + visage(50, 69, 1),
  'jerusalem-artichoke': `<g transform="translate(7 7) scale(.86)">${tubercule('#d79a9a', '#b87482', o(22, 34, 15, '#d79a9a') + o(84, 30, 14, '#b87482') + o(88, 76, 14, '#b87482') + o(18, 78, 13, '#d79a9a'))}</g>`,
  crosne: feuille(50, 22, -40, 20, 7, V1, V2) + feuille(50, 22, 40, 20, 7, V2, V3) + [[50, 25, 13, 9], [50, 41, 20, 13], [50, 61, 25, 16], [50, 80, 18, 12], [50, 93, 9, 7]].map(([x, y, r, h], i) => o(x, y, r, i % 2 ? '#f7eed8' : '#efe2c2', h) + t(`M${x - r * 0.8} ${y + h * 0.6}Q${x} ${y + h * 1.15} ${x + r * 0.8} ${y + h * 0.6}`, '#cdb98c', 2.5)).join('') + visage(50, 60, 0.95),
  cardoon: tour([-58, 58, -34, 34, -12, 12], 50, 62, 56, 12, '#a9c0a0', '#86a384') + tiges('#dfe8cf', '#bccdb0', '#9fb598', '#9db894'),
  sorrel: feuilles('#7cc24a', '#5fa838', V4, '#d4604e', '#c94a4a'),
  purslane: [[-44, 46], [44, 46], [-20, 56], [20, 56], [0, 60]].map(([r, n]) => `<g transform="translate(50 84) rotate(${r})">${t(`M0 0V${-n}`, '#d98a72', 5)}${[0.5, 0.75].map((k) => o(-9, -n * k, 9, V2, 6) + o(9, -n * k, 9, V3, 6)).join('')}${o(0, -n - 3, 9, V1, 8)}</g>`).join('') + o(50, 74, 23, V2, 20) + visage(50, 74, 1),
  'nz-spinach': feuilles('#63a886', '#4a8f70', '#35745a', '#c9ead8'),
  romanesco: feuille(50, 92, -62, 48, 15, V2, V3) + feuille(50, 92, 62, 48, 15, V3, V4) + [[50, 30, 14], [34, 44, 13], [66, 44, 13], [20, 62, 13], [80, 62, 13], [50, 50, 15], [34, 66, 14], [66, 66, 14], [24, 80, 12], [76, 80, 12], [50, 78, 23]].map(([x, y, r]) => p(`M${x} ${y - r * 1.5}L${x + r} ${y + r * 0.4}Q${x} ${y + r * 1.3} ${x - r} ${y + r * 0.4}Z`, '#c8ea70') + p(`M${x} ${y - r * 1.5}L${x + r} ${y + r * 0.4}Q${x + r * 0.5} ${y + r * 0.9} ${x + r * 0.15} ${y + r * 0.84}Z`, '#98c846')).join('') + visage(49, 77, 0.95),
  chickpea: t('M50 24V10', V4, 5) + feuille(50, 20, -62, 26, 8, V1, V2) + feuille(50, 20, 62, 26, 8, V2, V3) + p('M50 20Q57 24 60 32C82 34 90 54 84 72C78 90 62 95 50 95C38 95 22 90 16 72C10 54 20 36 42 32Q44 24 50 20Z', '#ecd09a') + p('M60 32C82 34 90 54 84 72C78 90 62 95 48 95C78 84 78 48 60 32Z', '#d2af6e') + t('M50 30Q46 38 49 44', '#c09a58', 3) + visage(49, 64, 1.05),
  'ground-cherry': rond('#ffb03a', '#f0922a', { rx: 30, ry: 29, y: 58, extra: p('M14 58C14 86 34 98 50 99C40 86 30 80 30 60Q22 64 14 58ZM86 58C86 86 66 98 50 99C60 86 70 80 70 60Q78 64 86 58Z', '#e9cf94') + t('M22 66Q26 82 40 92M78 66Q74 82 60 92', '#c9a862', 2.5) }),
  horseradish: feuille(50, 36, -30, 40, 13, V2, V3) + feuille(50, 36, 30, 40, 13, V3, V4) + feuille(50, 36, 0, 38, 12, V1, V2) + `<g transform="translate(0 6) scale(1 .94)">${racine('#eadfc4', '#cdbd98', 0.86)}</g>` + t('M30 62L20 70M68 70L80 76M58 88L66 97', '#cdbd98', 4),
  mizuna: dentelle('#7cc850', '#55a83c', '#f0f6dc'),
  orach: feuilles('#b04a78', '#923560', '#74284c', '#efb0cb'),
  yacon: [[28, 44, -16], [72, 44, 16]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${o(0, 24, 15, '#a86b48', 30)}</g>`).join('') + t('M50 26V8', V4, 7) + feuille(50, 20, -66, 32, 11, V2, V3) + feuille(50, 20, 66, 32, 11, V3, V4) + o(50, 62, 25, '#c98a62', 35) + p('M58 29C80 40 78 88 50 97C66 80 68 50 58 29Z', '#a86b48') + t('M34 44H42M58 84H66M36 78H41', '#a86b48', 3) + visage(49, 60, 1),
  'garden-cress': [-34, -17, 0, 17, 34].map((r, i) => `<g transform="translate(50 58) rotate(${r})">${t('M0 0V-36', '#d9efb0', 3)}${o(-7, -38, 8, V2, 6) + o(7, -38, 8, i % 2 ? V2 : V3, 6) + o(0, -44, 6, V1)}</g>`).join('') + pot(),
  cornichon: long('#6fae3f', '#528f30', V2, -26, 1) + tourne(-26, points('#c9e38c', [[40, 32], [60, 36], [37, 72], [62, 76], [50, 86], [66, 56]])),
  patisson: t('M50 34Q49 22 57 15', V4, 8) + feuille(56, 28, 76, 26, 10, V2, V3) + [[16, 62], [30, 76], [50, 81], [70, 76], [84, 62]].map(([x, y], i) => o(x, y, 13, i > 2 ? '#e2dcbc' : '#f4f0da', 14)).join('') + o(50, 57, 38, '#fbf8e8', 25) + p('M62 33C90 38 92 72 62 81C84 66 80 46 62 33Z', '#e9e3c6') + t('M34 38Q26 46 24 54M50 34V40', '#d3cca6', 3) + visage(49, 60, 1.05),

  witloof: feuille(50, 96, -26, 74, 20, '#f2f0c8', '#dfe3a0') + feuille(50, 96, 26, 74, 20, '#e6e8b0', '#cdd88a') + p('M50 97C18 92 22 44 50 6C78 44 82 92 50 97Z', '#fdfbe8') + p('M50 6C78 44 82 92 50 97C66 78 66 34 50 6Z', '#eef0c4') + p('M50 6Q62 22 67 38Q50 24 33 38Q38 22 50 6Z', '#d6e07a') + t('M50 34V50', '#dfe3a8', 3) + visage(50, 70, 1),
  tarragon: herbe('#86b85c', '#639a44', 25, 3.5), chervil: herbe('#a9dc6c', '#84c04a', 12, 7), savory: herbe('#6fa35a', '#53873f', 15, 3, boutons('#d8b4e6', undefined, 4)), bay: herbe('#4a8a52', '#33703f', 24, 8.5), shiso: herbe('#8d4378', '#6c2f5c', 19, 13),
  hyssop: herbe('#6fa86a', '#53894f', 13, 3, epis('#5f7fe0')),
  'wild-garlic': tour([-46, 46, -22, 22], 50, 66, 58, 13, V2, V3) + t('M50 60V16', '#a9d97a', 4) + [[50, 12], [38, 20], [62, 20]].map(([x, y]) => etoile(x, y, 6, 10, 3.5, '#ffffff', '#e8eee0', '#ffe58a')).join('') + pot(),
  anise: herbe('#9ccf6c', '#78b24e', 11, 5, ombelle('#fffdf2')), caraway: herbe('#7fb562', '#5f9646', 15, 3, ombelle('#a8764a')),
  'fennel-herb': [-34, 34, -14, 14, 0].map((r) => `<g transform="translate(50 60) rotate(${r})">${t('M0 0V-44', '#8cc05a', 3.5)}${[-14, -24, -34].map((y) => t(`M0 ${y}L-11 ${y - 11}M0 ${y}L11 ${y - 11}`, '#6fa845', 2.5)).join('')}</g>`).join('') + ombelle('#ffd34d', [[50, 8], [24, 20], [76, 20]]) + pot(),

  cosmos: fleur(8, '#f7a1cf', '#e87fb8', '#ffcf4a', { l: 32, w: 14, r: 16 }),
  zinnia: fleur(14, '#f0506a', '#cf3450', '#cf3450', { l: 31, w: 9 }).replace('</g></g>', '</g></g>') + Array.from({ length: 12 }, (_, i) => feuille(50 + Math.sin((i * Math.PI) / 6) * 15, 42 - Math.cos((i * Math.PI) / 6) * 15, i * 30, 12, 6, '#ff8296', '#f0506a')).join('') + o(50, 42, 17, '#ffcf4a') + visage(50, 41, 0.75),
  cornflower: fleur(10, '#5b86f0', '#3f66d4', '#5a3fa8', { l: 32, w: 9, r: 17 }) + [0, 72, 144, 216, 288].map((r) => `<g transform="rotate(${r} 50 42)">${t('M50 8L45 2M50 8V0M50 8L55 2', '#5b86f0', 3)}</g>`).join(''),
  phacelia: t('M50 60V97', V3, 6) + tour([-62, 62], 50, 92, 34, 9, V2, V3) + [[22, 46], [78, 46], [26, 28], [74, 28], [38, 14], [62, 14], [50, 20], [32, 62], [68, 62]].map(([x, y]) => etoile(x, y, 5, 13, 5, '#b9a2f2', '#9a80dc', '#f4efff')).join('') + o(50, 44, 23, '#a78fe8') + visage(50, 44, 0.95),
  nigella: t('M50 60V97', V3, 6) + Array.from({ length: 14 }, (_, i) => `<g transform="rotate(${(i * 360) / 14} 50 42)">${t('M50 42V2M50 14L44 6M50 14L56 6', '#7fb86a', 2)}</g>`).join('') + fleur(7, '#9cc8f7', '#74a8e8', '#eaf5ff', { l: 29, w: 12, r: 17 }),
  'sweet-pea': t('M50 52V97', V3, 6) + tour([-60, 60], 50, 94, 34, 10, V2, V3) + t('M62 84Q80 84 80 70Q80 62 74 64', V2, 3) + p('M50 50C22 54 8 36 18 20C28 6 44 12 50 20C56 12 72 6 82 20C92 36 78 54 50 50Z', '#f79ac8') + p('M50 20C56 12 72 6 82 20C92 36 78 54 50 50C70 44 68 24 50 20Z', '#e678b0') + p('M50 30C66 30 72 46 64 58C58 68 42 68 36 58C28 46 34 30 50 30Z', '#fdd9ec') + visage(50, 47, 0.85),
  hollyhock: t('M50 50V97', V3, 7) + tour([-64, 64], 50, 96, 34, 12, V2, V3) + [[26, 78, 9], [74, 76, 9]].map(([x, y, r]) => o(x, y, r, '#d2548e') + o(x, y, r * 0.4, '#ffe08a')).join('') + Array.from({ length: 5 }, (_, i) => { const a = (i * 2 * Math.PI) / 5; return o(50 + Math.sin(a) * 20, 40 - Math.cos(a) * 20, 19, i % 2 ? '#ee78ae' : '#e4659f'); }).join('') + o(50, 40, 21, '#c23c7c') + visage(50, 40, 0.85),

  tayberry: tour([-75, 75, -38, 38, 0], 50, 22, 20, 7, V2, V3) + [[34, 28], [50, 25], [66, 28], [27, 42], [73, 42], [27, 58], [73, 58], [31, 74], [69, 74], [41, 86], [59, 86], [50, 89]].map(([x, y], i) => o(x, y, 11, i % 2 ? '#b0345c' : '#8f2449')).join('') + o(50, 57, 22, '#a82e55', 30) + t('M38 38Q42 33 47 33', '#fff8', 3) + visage(50, 58, 0.95),
  'sea-buckthorn': grappe('#ffa62e', '#ef8318', '#8a7a5a') + tour([-50, 50], 50, 26, 30, 4, '#a9bfa0', '#86a080'),
  goji: t('M50 4V30M50 12Q34 12 30 30M50 12Q66 12 70 30', '#7a5230', 4) + feuille(50, 16, -80, 30, 7, V2, V3) + feuille(50, 16, 80, 30, 7, V3, V4) + o(28, 50, 13, '#ea4a2c', 20) + o(72, 50, 13, '#cf3a20', 20) + o(50, 64, 22, '#f2552f', 32) + p('M58 34C80 46 76 92 50 96C66 80 68 54 58 34Z', '#cf3a20') + o(41, 46, 4, '#fff8', 7) + visage(49, 66, 0.9),
  'cornelian-cherry': t('M34 50Q40 24 60 8M70 56Q72 28 60 8', '#7a5230', 4) + feuille(60, 10, 84, 30, 11, V2, V3) + o(74, 72, 15, '#a81e2e', 21) + o(37, 70, 22, '#d8283a', 28) + p('M44 44C64 54 62 92 36 98C54 84 54 60 44 44Z', '#a81e2e') + o(27, 56, 4, '#fff8', 7) + visage(36, 71, 0.85),

  olive: t('M18 22Q50 12 84 24', '#8a7a5a', 5) + tour([-118, 118, -72, 72], 50, 18, 30, 6, '#a9bf8a', '#7f9a66') + o(78, 62, 15, '#4e3f5c', 20) + t('M78 42L74 20', '#8a7a5a', 3) + o(42, 64, 25, '#96b04a', 32) + p('M50 34C74 46 70 92 42 96C60 80 62 54 50 34Z', '#778f34') + o(31, 48, 4, '#fff8', 7) + visage(41, 66, 0.95),
  lemon: ovale('#ffd93b', '#eebb1e', { w: 28, h: 31, r: 30, bout: p('M38 86Q50 101 62 86ZM40 30Q50 18 60 30Z', '#ffd93b') }),
  orange: rond('#ff9d2b', '#ee7f16', { rx: 36, ry: 35, y: 60, extra: points('#e06f0c') }),
  mandarin: rond('#ff8a24', '#ea6a10', { rx: 38, ry: 29, y: 62, extra: points('#d95d08', [[26, 56], [72, 52], [34, 80], [66, 80]]) + tour([-58, 40], 50, 34, 30, 11, V2, V3) }),
  kumquat: ovale('#ffa52e', '#f08418', { w: 15, h: 21, r: -24 }).replace(/<g transform="translate\(49 60\).*$/, '') + o(66, 66, 21, '#ffb13c', 29) + p('M74 40C92 52 90 90 66 95C80 80 82 58 74 40Z', '#f08418') + o(57, 52, 3.5, '#fff8', 6) + visage(65, 67, 0.85),
  pomegranate: rond('#d8343f', '#b2222f', { rx: 36, ry: 33, y: 62, tige: '#b2222f' }).replace(/^.*?(<ellipse cx="50")/, '$1') + p('M36 32L34 12L43 20L50 8L57 20L66 12L64 32Q50 38 36 32Z', '#c42a36') + p('M44 30L47 20L50 26L53 20L56 30Z', '#f7c65a'),
  medlar: rond('#b27a48', '#8f5c32', { rx: 35, ry: 30, y: 66 }).replace(/^.*?(<ellipse cx="50")/, '$1') + p('M28 42L20 20L38 28L50 12L62 28L80 20L72 42Q50 54 28 42Z', '#8a9a5a') + o(50, 39, 13, '#6e4626', 6),
  loquat: poire('#ffb950', '#f0982c') + tour([-120, 118], 50, 20, 34, 9, V3, V4),
  kiwi: o(50, 54, 40, '#8a6238', 37) + o(50, 54, 35, '#a4d14e', 32) + o(50, 54, 21, '#eef7c8', 18) + Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return o(50 + Math.sin(a) * 26, 54 - Math.cos(a) * 23, 1.9, '#33401c', 2.6); }).join('') + visage(50, 54, 0.9),
  jujube: ovale('#b8502e', '#93391d', { w: 22, h: 29, r: 14 }),
  'strawberry-tree': rond('#ee4a35', '#cc3322', { rx: 33, ry: 32, y: 60, extra: points('#ffb07a', [[30, 46], [44, 36], [62, 38], [74, 54], [26, 64], [34, 82], [50, 89], [66, 82], [74, 70]]) + tour([-62], 50, 32, 30, 9, V3, V4) }),
  feijoa: ovale('#7fb069', '#5f9250', { w: 25, h: 33, r: 16, bout: p('M38 30L36 20L44 25L50 17L56 25L64 20L62 30Z', '#4a7a42') }),
  pistachio: p('M50 8C82 16 94 52 80 78C72 92 58 97 50 97C42 97 28 92 20 78C6 52 18 16 50 8Z', '#ecd8b0') + p('M50 8C82 16 94 52 80 78C72 92 58 97 50 97C78 74 78 34 50 8Z', '#cfb37e') + p('M50 12C76 30 80 70 50 93C20 70 24 30 50 12Z', '#a6cf62') + p('M50 12C76 30 80 70 50 93C66 68 66 36 50 12Z', '#84b046') + visage(49, 58, 0.95),
};
