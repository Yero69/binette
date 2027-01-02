// Météo du lieu, par Open-Meteo (gratuit pour un usage non commercial, données sous CC BY 4.0).
// Seules des coordonnées arrondies sont envoyées, jamais le contenu du potager.
import { versIso, versNumero } from './potager.js';

async function lire(url, params) {
  const r = await fetch(`${url}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('Météo indisponible');
  return r.json();
}
const arrondi = (n) => Math.round(n * 100) / 100;

export async function chercherLieu(nom) {
  const r = await lire('https://geocoding-api.open-meteo.com/v1/search', { name: nom, count: 6, language: 'fr' });
  return (r.results ?? []).map((l) => ({ nom: l.name, detail: [l.admin2 ?? l.admin1, l.country].filter(Boolean).join(', '), lat: arrondi(l.latitude), lon: arrondi(l.longitude) }));
}
export const previsions = (l) =>
  lire('https://api.open-meteo.com/v1/forecast', {
    latitude: l.lat, longitude: l.lon, timezone: 'auto', past_days: 7, forecast_days: 7,
    current: 'temperature_2m,weather_code', hourly: 'soil_temperature_6cm',
    daily: 'temperature_2m_min,temperature_2m_max,precipitation_sum,wind_gusts_10m_max,et0_fao_evapotranspiration,weather_code,sunrise,sunset',
  });
export const archives = (l, annee) =>
  lire('https://archive-api.open-meteo.com/v1/archive', { latitude: l.lat, longitude: l.lon, timezone: 'auto', start_date: `${annee - 10}-01-01`, end_date: `${annee - 1}-12-31`, daily: 'temperature_2m_min' });

const CIEL = [[0, 'Ciel clair', 'soleil'], [2, 'Peu nuageux', 'soleil'], [3, 'Couvert', 'nuage'], [48, 'Brouillard', 'nuage'], [67, 'Pluie', 'pluie'], [77, 'Neige', 'neige'], [82, 'Averses', 'pluie'], [86, 'Neige', 'neige'], [99, 'Orage', 'pluie']];
export const ciel = (code) => CIEL.find(([n]) => code <= n) ?? CIEL[2];

/** Fait-il nuit là-bas ? Faux si l'heure du soleil n'est pas connue. */
export function nuit(j, ms) {
  const la = new Date(ms + (j?.utc_offset_seconds ?? 0) * 1000).toISOString().slice(0, 16);
  const i = j?.daily?.time?.indexOf(la.slice(0, 10)) ?? -1, lever = j?.daily?.sunrise?.[i], coucher = j?.daily?.sunset?.[i];
  return Boolean(lever && coucher) && (la < lever || la >= coucher);
}

/** Met en forme les prévisions, ou null si elles ne couvrent pas aujourd'hui. */
export function resume(j, auj) {
  const i = j?.daily?.time?.indexOf(versIso(auj)) ?? -1;
  if (i < 0) return null;
  const d = j.daily;
  const jours = d.time.map((date, k) => ({
    date, min: d.temperature_2m_min[k], max: d.temperature_2m_max[k], pluie: d.precipitation_sum[k] ?? 0,
    vent: d.wind_gusts_10m_max[k] ?? 0, et0: d.et0_fao_evapotranspiration[k] ?? 0, code: d.weather_code[k] ?? 3,
  }));
  const sol = (j.hourly?.time ?? []).flatMap((h, k) => (h.startsWith(versIso(auj)) && Number.isFinite(j.hourly.soil_temperature_6cm[k]) ? [j.hourly.soil_temperature_6cm[k]] : []));
  return { temp: j.current?.temperature_2m ?? null, code: j.current?.weather_code ?? jours[i].code, sol: sol.length ? sol.reduce((a, b) => a + b) / sol.length : null, jours, i };
}

/** Alertes des trois prochains jours : [titre, conseil, genre, résumé]. sensibles : noms des cultures en place qui craignent le gel. */
export function alertes(m, sensibles) {
  const l = [];
  const quand = (k) => ["aujourd'hui", 'demain', 'après-demain'][k];
  const trois = m.jours.slice(m.i, m.i + 3);
  const premier = (test) => trois.findIndex(test);
  let k = premier((j) => j.min !== null && j.min <= 0);
  if (k >= 0) l.push(['Gel', `${Math.round(trois[k].min)}° attendu ${quand(k)}.${sensibles.length ? ` Protège : ${sensibles.join(', ')}.` : ''}`, 'gel', `${Math.round(trois[k].min)}° ${quand(k)}`]);
  k = premier((j) => j.max !== null && j.max >= 32);
  if (k >= 0) l.push(['Forte chaleur', `${Math.round(trois[k].max)}° ${quand(k)}. Arrose le soir, au pied.`, 'chaud', `${Math.round(trois[k].max)}° ${quand(k)}`]);
  k = premier((j) => j.vent >= 70);
  if (k >= 0) l.push(['Vent fort', `Rafales à ${Math.round(trois[k].vent)} km/h ${quand(k)}. Vérifie tes tuteurs.`, 'vent', `${Math.round(trois[k].vent)} km/h ${quand(k)}`]);
  return l;
}

/**
 * Bilan d'eau simple : évaporation moins pluie depuis le dernier arrosage, sur sept jours au plus.
 * On conseille d'arroser au-delà de 15 mm, sauf si une vraie pluie arrive.
 */
export function arrosage(m, arroseLe, auj) {
  const depuis = Math.max(arroseLe ? versNumero(arroseLe) : 0, auj - 7);
  let manque = 0;
  for (const j of m.jours) {
    const n = versNumero(j.date);
    if (n > depuis && n <= auj) manque = Math.max(0, manque + j.et0 - j.pluie);
  }
  const pluie = m.jours.slice(m.i + 1, m.i + 3).reduce((s, j) => s + j.pluie, 0);
  return { manque: Math.round(manque), pluie: Math.round(pluie), arroser: manque >= 15 && pluie < 5 };
}

/** Dates médianes du dernier gel de printemps et du premier gel d'automne sur dix ans, en « MM-JJ ». */
export function gelees(j) {
  const ans = {};
  (j?.daily?.time ?? []).forEach((date, k) => {
    const t = j.daily.temperature_2m_min[k];
    if (t === null || t > 0) return;
    const a = (ans[date.slice(0, 4)] ??= {});
    const md = date.slice(5);
    if (md < '07-01') a.dernier = md;
    else a.premier ??= md;
  });
  const mediane = (k) => {
    const l = Object.values(ans).map((a) => a[k]).filter(Boolean).sort();
    return l.length >= 5 ? l[Math.floor(l.length / 2)] : null;
  };
  return { dernier: mediane('dernier'), premier: mediane('premier') };
}

/** « C'est le moment » ou « Attends encore », seulement quand une condition est connue et mesurée. */
export function feuVert(e, m, gel, auj) {
  const mois = +versIso(auj).slice(5, 7);
  if (!m || !(e.exterieur ?? e.plantation)?.includes(mois) || (!e.sol && !e.gelif)) return null;
  if (e.sol && m.sol !== null && m.sol < e.sol) return { ok: false, texte: `Attends encore : sol à ${Math.round(m.sol)}°, il en faut ${e.sol}.` };
  const froid = m.jours.slice(m.i, m.i + 7).some((j) => j.min !== null && j.min <= 0);
  if (e.gelif && (froid || (gel?.dernier && versIso(auj).slice(5) < gel.dernier))) return { ok: false, texte: `Attends encore : ${froid ? 'du gel est annoncé' : 'le dernier gel habituel n’est pas passé'}.` };
  if (e.sol && m.sol === null) return null;
  return { ok: true, texte: `C'est le moment${e.sol ? ` : sol à ${Math.round(m.sol)}°` : ' : pas de gel annoncé'}.` };
}
