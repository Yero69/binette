// Ambiance selon la saison. t = position dans l'année, de 0 (1er janvier) à 12.
export const mix = (a, b, k) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const TH = {
  hiver: {
    fond: '#2c5a70',
    cercle: '#8dbccd',
    fonce: '#1f4356',
    doux: '#d5ebf3',
    page: '#edf4f7',
    fort: '#2c5a70',
    bouton: '#b4d9e6',
    astuce: '#d3e8ef',
  },
  printemps: {
    fond: '#1f6b45',
    cercle: '#3aa06a',
    fonce: '#17553a',
    doux: '#d9efc6',
    page: '#f3f8ea',
    fort: '#1f6b45',
    bouton: '#8fd14f',
    astuce: '#dff2c4',
  },
  ete: {
    fond: '#17694f',
    cercle: '#ffcf4a',
    fonce: '#0f4f3b',
    doux: '#ffe9a8',
    page: '#fdf8e3',
    fort: '#17694f',
    bouton: '#ffcf4a',
    astuce: '#ffe9a8',
  },
  automne: {
    fond: '#7a3f1d',
    cercle: '#e09a4c',
    fonce: '#5c2e14',
    doux: '#f8dcb8',
    page: '#faf1e6',
    fort: '#8a4519',
    bouton: '#f5b87f',
    astuce: '#f9ddbd',
  },
};
const COUPES = [
  [2.65, 'hiver', 'printemps'],
  [5.7, 'printemps', 'ete'],
  [8.7, 'ete', 'automne'],
  [11.7, 'automne', 'hiver'],
];
export const saisonDe = (t) =>
  t < 2.65 || t >= 11.7 ? 'hiver' : t < 5.7 ? 'printemps' : t < 8.7 ? 'ete' : 'automne';
export const theme = (t) => {
  for (const [c, a, b] of COUPES)
    if (Math.abs(t - c) < 0.25) {
      const k = (t - c + 0.25) / 0.5,
        o = {};
      for (const q in TH[a]) o[q] = mix(TH[a][q], TH[b][q], k);
      return o;
    }
  return TH[saisonDe(t)];
};
