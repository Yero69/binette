// Seul fichier qui sait où sont les données. Une sauvegarde en ligne le remplacera sans toucher au reste.
import { lireSauvegarde, potagerVide } from './potager.js';

const CLE = 'binette.potager';

// Mesures météo gardées pour l'affichage hors ligne. Elles ne font pas partie de la sauvegarde.
export function lireMeteo() {
  try {
    return JSON.parse(localStorage.getItem('binette.meteo')) ?? {};
  } catch {
    return {};
  }
}
export function garderMeteo(m) {
  try {
    localStorage.setItem('binette.meteo', JSON.stringify(m));
  } catch {
    // sans gravité : elle sera redemandée
  }
}

export function charger() {
  const texte = localStorage.getItem(CLE);
  if (!texte) return potagerVide();
  try {
    const brut = JSON.parse(texte);
    const { potager, ignorees } = lireSauvegarde(brut);
    if (brut.version !== potager.version) copier(`.v${brut.version}`, texte); // copie de l'ancien format, par prudence
    if (ignorees) copier('.avant-tri', texte); // des lignes illisibles vont être écartées
    return potager;
  } catch {
    copier('.illisible', texte); // ne rien perdre en repartant de zéro
    return potagerVide();
  }
}
/** Copie de secours. Une mémoire pleine ne doit pas empêcher d'ouvrir le potager. */
function copier(suffixe, texte) {
  try {
    localStorage.setItem(CLE + suffixe, texte);
  } catch {
    // les données d'origine restent en place jusqu'au prochain enregistrement
  }
}

export function enregistrer(potager) {
  localStorage.setItem(CLE, JSON.stringify(potager));
  navigator.storage?.persist?.().catch(() => {});
}

export async function exporter(potager, date) {
  const nom = `binette-${date}.json`;
  const fichier = new File([JSON.stringify(potager, null, 2)], nom, { type: 'application/json' });
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false;
    }
  }
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(fichier);
  lien.download = nom;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
  return true;
}

export const importer = async (fichier) => {
  let brut;
  try {
    brut = JSON.parse(await fichier.text());
  } catch {
    throw new Error('Ce fichier n’est pas une sauvegarde Binette.');
  }
  return lireSauvegarde(brut);
};
